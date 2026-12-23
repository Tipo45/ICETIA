
import {
  mutation,
  query,
  internalQuery,
  internalMutation,
  action,
} from "./_generated/server";

import { v } from "convex/values";
import { ConvexError } from "convex/values";
import { getAuthUserId, invalidateSessions } from "@convex-dev/auth/server";
import { logActivity } from "./editorial";
import { internal } from "./_generated/api";

// Hash an invitation token before storing or looking it up.
async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function generateToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// Check that the caller is an active Super Admin.
async function requireSuperAdmin(ctx: any) {
  const userId = await getAuthUserId(ctx);

  if (!userId) {
    throw new ConvexError("You must be logged in.");
  }

  const user = await ctx.db.get(userId);

  if (
    !user ||
    user.role !== "super-admin"
  ) {
    throw new ConvexError(
      "Only active Super Admins can perform this action."
    );
  }

  return user;
}

export const createAdminInvitation = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    role: v.union(
      v.literal("editor"),
      v.literal("reviewer")
    ),
  },

  handler: async (ctx, args) => {
    const superAdmin = await requireSuperAdmin(ctx);

    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();

    if (!name || !email) {
      throw new ConvexError(
        "Name and email are required."
      );
    }

    // Prevent duplicate administrator accounts.
    const existingUser = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .first();

    if (existingUser) {
      throw new ConvexError(
        "An account with this email already exists."
      );
    }

    // Invalidate previous unused invitations for this email.
    const previousInvitations = await ctx.db
      .query("adminInvitations")
      .withIndex("by_email", (q) => q.eq("email", email))
      .collect();

    for (const invitation of previousInvitations) {
      if (!invitation.used) {
        await ctx.db.patch(invitation._id, {
          used: true,
        });
      }
    }

    const token = generateToken();
    const tokenHash = await hashToken(token);

    const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

    const invitationId = await ctx.db.insert(
      "adminInvitations",
      {
        name,
        email,
        role: args.role,
        tokenHash,
        expiresAt,
        used: false,
        createdAt: Date.now(),
        createdBy: superAdmin._id,
      }
    );

    return {
      invitationId,
      token,
      email,
      name,
      role: args.role,
      expiresAt,
    };
  },
});

export const getInvitation = query({
  args: {
    token: v.string(),
  },

  handler: async (ctx, args) => {
    if (!args.token) {
      return { valid: false };
    }

    const tokenHash = await hashToken(args.token);

    const invitation = await ctx.db
      .query("adminInvitations")
      .withIndex("by_token_hash", (q) =>
        q.eq("tokenHash", tokenHash)
      )
      .unique();

    if (
      !invitation ||
      invitation.used ||
      invitation.expiresAt <= Date.now()
    ) {
      return { valid: false };
    }

    return {
      valid: true,
      name: invitation.name,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
    };
  },
});

export const getInvitationForPasswordSignup = internalQuery({
  args: {
    token: v.string(),
    email: v.string(),
  },

  handler: async (ctx, args) => {

    const tokenHash = await hashToken(args.token);

    const invitation = await ctx.db
      .query("adminInvitations")
      .withIndex("by_token_hash", (q) =>
        q.eq("tokenHash", tokenHash)
      )
      .unique();

    if (
      !invitation ||
      invitation.used ||
      invitation.expiresAt <= Date.now() ||
      invitation.email !== args.email.trim().toLowerCase()
    ) {
      return null;
    }

    return {
      name: invitation.name,
      email: invitation.email,
      role: invitation.role,
    };
  },
});

export const acceptInvitation = mutation({
  args: {
    token: v.string(),
  },

  handler: async (ctx, args) => {
     console.log("1. Starting invitation acceptance");

    const userId = await getAuthUserId(ctx);
    console.log("2. Authenticated user:", !!userId);

    if (!userId) {
      throw new ConvexError(
        "You must be authenticated to accept this invitation."
      );
    }

    const user = await ctx.db.get(userId);
    console.log("3. User retrieved:", !!user);

    if (!user) {
      throw new ConvexError(
        "Authenticated user account not found."
      );
    }

    if (!user.email) {
      throw new ConvexError(
        "Authenticated user account does not have an email address."
      );
    }

    const startHash = Date.now();
    const tokenHash = await hashToken(args.token);

    console.log("4. Token hashed in:", Date.now() - startHash, "ms");

    const invitation = await ctx.db
      .query("adminInvitations")
      .withIndex("by_token_hash", (q) =>
        q.eq("tokenHash", tokenHash)
      )
      .unique();

      console.log("5. Invitation retrieved:", !!invitation);

    if (
      !invitation ||
      invitation.used ||
      invitation.expiresAt <= Date.now()
    ) {
      throw new ConvexError(
        "This invitation is invalid, expired, or already used."
      );
    }

    const email = user.email.trim().toLowerCase();
    const invitedEmail = invitation.email.trim().toLowerCase();

    if (email !== invitedEmail) {
      throw new ConvexError(
        "This invitation belongs to a different email address."
      );
    }

    // Prevent an already-active account from claiming another role.
    if (user.status === "active" || user.role) {
      throw new ConvexError(
        "This account has already been activated or assigned a role."
      );
    }

    await ctx.db.patch(userId, {
      name: invitation.name,
      email: invitedEmail,
      role: invitation.role,
      status: "active",
    });

    await ctx.db.patch(invitation._id, {
      used: true,
      acceptedAt: Date.now(),
      userId: userId,
    });

    return {
      success: true,
      userId,
      role: invitation.role,
    };
  },
});

export const cancelInvitation = mutation({
  args: {
    invitationId: v.id("adminInvitations"),
  },

  handler: async (ctx, args) => {
    await requireSuperAdmin(ctx);

    const invitation = await ctx.db.get(args.invitationId);

    if (!invitation) {
      throw new ConvexError("Invitation not found.");
    }

    await ctx.db.delete(args.invitationId);

    return { success: true };
  },
});

export const getMemberForDeletion = internalQuery({
  args: {
    adminId: v.id("users"),
    memberId: v.id("users"),
  },

  handler: async (ctx, args) => {
    const admin = await ctx.db.get(args.adminId);

    if (
      !admin ||
      admin.role !== "super-admin"
    ) {
      throw new ConvexError("You don't have permission to perform this action.");
    }

    const member = await ctx.db.get(args.memberId);

    if (
      !member ||
      !["editor", "reviewer"].includes(member.role ?? "")
    ) {
      throw new ConvexError("Team member not found.");
    }

    if (member._id === admin._id) {
      throw new ConvexError("You cannot delete your own account.");
    }

    return true;
  },
});

export const permanentlyDeleteTeamMember = internalMutation({
  args: {
    adminId: v.id("users"),
    memberId: v.id("users"),
  },

  handler: async (ctx, args) => {
    const admin = await ctx.db.get(args.adminId);

    if (
      !admin ||
      admin.role !== "super-admin" ||
      admin.status !== "active"
    ) {
      throw new ConvexError("Unauthorized access.");
    }

    const member = await ctx.db.get(args.memberId);

    if (
      !member ||
      !["editor", "reviewer"].includes(member.role ?? "")
    ) {
      throw new ConvexError("Team member not found.");
    }

    await logActivity(ctx, {
      adminId: admin._id,
      actorName: admin.name ?? "Unknown user",
      actorEmail: admin.email,
      actorRole: admin.role,

      action: "team_member_deleted",
      category: "team",

      description: `Permanently deleted the ${member.role} account belonging to ${member.name ?? member.email}.`,

      entityId: String(member._id),
      entityType: "user",

      metadata: {
        memberName: member.name,
        memberEmail: member.email,
        memberRole: member.role,
      },
    });

    // Delete all invitations belonging to this email.
    if (member.email) {
      const invitations = await ctx.db
        .query("adminInvitations")
        .withIndex("by_email", (q) =>
          q.eq("email", member.email!.trim().toLowerCase())
        )
        .collect();

      for (const invitation of invitations) {
        await ctx.db.delete(invitation._id);
      }
    }

    // Permanently delete the user document.
    await ctx.db.delete(member._id);

    return { success: true };
  },
});

export const deleteTeamMember = action({
  args: {
    memberId: v.id("users"),
  },

  handler: async (ctx, args) => {
    const adminId = await getAuthUserId(ctx);

    if (!adminId) {
      throw new ConvexError("You must be logged in.");
    }

    // Validate permissions and target before invalidating sessions.
    await ctx.runQuery(
      internal.admin.getMemberForDeletion,
      {
        adminId,
        memberId: args.memberId,
      }
    );

    // Revoke all active sessions across the member's devices.
    await invalidateSessions(ctx, {
      userId: args.memberId,
    });

    // Deactivate the account and record the activity.
    await ctx.runMutation(
      internal.admin.permanentlyDeleteTeamMember,
      {
        adminId,
        memberId: args.memberId,
      }
    );

    return { success: true };
  },
});

export const getMyReviewerAssignments = query({
  args: {},

  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);

    if (!userId) {
      throw new ConvexError("You must be logged in.");
    }

    const reviewer = await ctx.db.get(userId);

    if (
      !reviewer ||
      reviewer.role !== "reviewer" ||
      reviewer.status !== "active"
    ) {
      throw new ConvexError(
        "You are not authorized to access reviewer assignments."
      );
    }

    // Get all assignments
    const assignments = await ctx.db
      .query("paperAssignments")
      .collect();

    // Keep assignments belonging to this reviewer
    const reviewerAssignments = assignments.filter(
      (assignment) => assignment.reviewerIds.includes(userId)
    );

    // Retrieve the actual paper details for each assignment
    const results = await Promise.all(
      reviewerAssignments.map(async (assignment) => {
        let paper = null;

        if (assignment.paperSource === "registration") {
          if (assignment.registrationId) {
            const registration = await ctx.db.get(
              assignment.registrationId
            );

            if (registration) {
              paper = {
                paperTitle: registration.paperTitle,
                paperTrack: registration.paperTrack,
                paperUrl: registration.paperFileId
                  ? await ctx.storage.getUrl(registration.paperFileId)
                  : null,
                source: "registration" as const,
              };
            }
          }
        }

        if (assignment.paperSource === "call-for-papers") {
          if (assignment.submittedPaperId) {
            const submittedPaper = await ctx.db.get(
              assignment.submittedPaperId
            );

            if (submittedPaper) {
              paper = {
                paperTitle: submittedPaper.paperTitle,
                paperTrack: submittedPaper.paperTrack,
                abstract: submittedPaper.abstract ?? "",
                paperUrl: submittedPaper.paperFileId
                  ? await ctx.storage.getUrl(submittedPaper.paperFileId)
                  : null,
                source: "call-for-papers" as const,
              };
            }
          }
        }

        const review = await ctx.db
          .query("paperReviews")
          .withIndex("by_assignment_reviewer", (q) =>
            q
              .eq("assignmentId", assignment._id)
              .eq("reviewerId", userId)
          )
          .unique();

        return {
          ...assignment,

          paper,

          review: review
            ? {
              _id: review._id,
              status: review.status,
              recommendation: review.recommendation,
              comments: review.comments,
              confidentialComments:
                review.confidentialComments,
            }
            : null,

          // Assignment-level review progress
          isPendingReview:
            assignment.status !== "reviews_completed" &&
            assignment.status !== "completed",
        };
      })
    );

    return results.sort(
      (a, b) => b._creationTime - a._creationTime
    );
  },
});