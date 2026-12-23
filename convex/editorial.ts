import {
    mutation,
    MutationCtx,
    query,
} from "./_generated/server";

import {
    v,
    ConvexError,
} from "convex/values";
import { Id } from "./_generated/dataModel";
import { getAuthUserId } from "@convex-dev/auth/server";

type AuditCategory =
    | "team"
    | "assignment"
    | "paper"
    | "review"
    | "decision"
    | "email"
    | "auth"
    | "system"
    | "participant";

type LogActivityArgs = {
    adminId?: Id<"users">;
    actorName: string;
    actorEmail?: string;
    actorRole?: "super-admin" | "editor" | "reviewer";

    action: string;
    category: AuditCategory;
    description: string;

    entityId?: string;
    entityType?: string;

    metadata?: unknown;
};

export async function logActivity(
    ctx: MutationCtx,
    args: LogActivityArgs
) {
    await ctx.db.insert("adminActivityLogs", {
        ...args,
        createdAt: Date.now(),
    });
}

export const getAuditLogs = query({
    args: {},

    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;

        const currentUser = await ctx.db.get(userId);

        if (!currentUser || currentUser.role !== "super-admin") {
            throw new ConvexError(
                "Only super-admins can view the activity log."
            );
        }

        return await ctx.db
            .query("adminActivityLogs")
            .withIndex("by_actor", q =>
                q.eq("adminId", userId)
            )
            .order("desc")
            .collect();
    },
});

export const getEditorialDashboard = query({
    args: {},

    handler: async (ctx, args) => {


        const [papers, users, assignments] = await Promise.all([
            ctx.db.query("submittedPapers").collect(),
            ctx.db.query("users").collect(),
            ctx.db.query("paperAssignments").collect(),
        ]);

        const editors = users.filter(
            (user) => user.role === "editor"
        );

        const reviewers = users.filter(
            (user) => user.role === "reviewer"
        );

        const reviews = await ctx.db.query("paperReviews").collect();

        return {
            totalPapers: papers.length,

            submitted: papers.filter(
                (paper) => paper.status === "submitted"
            ).length,

            underReview: papers.filter(
                (paper) => paper.status === "under_review"
            ).length,

            accepted: papers.filter(
                (paper) => paper.status === "accepted"
            ).length,

            rejected: papers.filter(
                (paper) => paper.status === "rejected"
            ).length,

            revisionRequired: papers.filter(
                (paper) => paper.status === "revision_required"
            ).length,

            totalEditors: editors.length,
            totalReviewers: reviewers.length,

            pendingAssignments: assignments.filter(
                (assignment) => assignment.status === "assigned"
            ).length,

            pendingReviews: reviews.filter(
                (review) =>
                    review.status === "pending" ||
                    review.status === "in_progress"
            ).length,
        };
    },
});

export const getEditorialPapers = query({
    args: {},

    handler: async (ctx, args) => {

        const papers = await ctx.db
            .query("submittedPapers")
            .collect();

        return await Promise.all(
            papers.map(async (paper) => {
                const registration = await ctx.db.get(
                    paper._id
                );

                const assignment = await ctx.db
                    .query("paperAssignments")
                    .withIndex("by_submitted_paper", (q) =>
                        q.eq("submittedPaperId", paper._id)
                    )
                    .unique();

                // const reviews = await ctx.db
                //     .query("paperReviews")
                //     .withIndex("by_assignment", (q) =>
                //         q.eq("assignmentId", assignment?._id)
                //     )
                //     .collect();

                const editor = assignment
                    ? await ctx.db.get(assignment.editorId)
                    : null;

                const reviewers = assignment
                    ? await Promise.all(
                        assignment.reviewerIds.map((id) =>
                            ctx.db.get(id)
                        )
                    )
                    : [];

                return {
                    ...paper,

                    paperUrl: paper.paperFileId
                        ? await ctx.storage.getUrl(paper.paperFileId)
                        : null,

                    authorName: registration
                        ? `${registration.fullName}`
                        : "Unknown author",

                    authorEmail: registration?.email ?? "",

                    assignment,

                    editorName: editor?.name ?? null,

                    reviewers: reviewers.filter(Boolean),

                    // reviews,
                };
            })
        );
    },
});

export const updateReviewStatus = mutation({
    args: {
        reviewId: v.id("paperReviews"),
        status: v.union(
            v.literal("pending"),
            v.literal("accepted"),
            v.literal("declined"),
            v.literal("in_progress"),
            v.literal("submitted")
        ),
        recommendation: v.optional(v.union(
            v.literal("accept"),
            v.literal("minor_revision"),
            v.literal("major_revision"),
            v.literal("reject")
        )),
        comments: v.optional(v.string()),
        confidentialComments: v.optional(v.string()),
    },

    handler: async (ctx, args) => {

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


        const review = await ctx.db.get(args.reviewId);

        if (!review) {
            throw new ConvexError("Review not found.");
        }

        await ctx.db.patch(args.reviewId, {
            status: args.status,
            recommendation: args.recommendation,
            comments: args.comments,
            confidentialComments: args.confidentialComments,
        });

        // await logActivity(
        //     ctx,
        //     // // admin._id,
        //     // "REVIEW_UPDATED",
        //     `Updated review status to ${args.status}.`,
        //     review.paperId,
        //     review.reviewerId
        // );

        return { success: true };
    },
});

// --------------------------------------------------
// EDITORIAL DECISIONS
// --------------------------------------------------

// export const makeEditorialDecision = mutation({
//     args: {
//         paperId: v.id("submittedPapers"),
//         editorId: v.id("users"),
//         decision: v.union(
//             v.literal("accepted"),
//             v.literal("rejected"),
//             v.literal("revision_required")
//         ),
//         comments: v.optional(v.string()),
//     },

//     handler: async (ctx, args) => {

//         const paper = await ctx.db.get(args.paperId);

//         if (!paper) {
//             throw new ConvexError("Paper not found.");
//         }

//         const editor = await ctx.db.get(args.editorId);

//         if (!editor || editor.role !== "editor") {
//             throw new ConvexError("Invalid editor.");
//         }

//         const assignment = await ctx.db
//             .query("paperAssignments")
//             .withIndex("by_submitted_paper", (q) =>
//                 q.eq("submittedPaperId", args.paperId)
//             )
//             .unique();

//         if (!assignment || assignment.editorId !== args.editorId) {
//             throw new ConvexError(
//                 "This editor is not assigned to the paper."
//             );
//         }

//         const reviews = await ctx.db
//             .query("paperReviews")
//             .withIndex("by_assignment", (q) =>
//                 q.eq("assignmentId",)
//             )
//             .collect();

//         if (
//             reviews.length > 0 &&
//             reviews.some((review) => review.status !== "submitted")
//         ) {
//             throw new ConvexError(
//                 "All assigned reviewers must submit their reviews before a final decision."
//             );
//         }

//         await ctx.db.insert("editorialDecisions", {
//             paperId: args.paperId,
//             editorId: args.editorId,
//             decision: args.decision,
//             comments: args.comments,
//             decidedAt: Date.now(),
//         });

//         await ctx.db.patch(args.paperId, {
//             status: args.decision,
//         });

//         await ctx.db.patch(assignment._id, {
//             status: "completed",
//         });

//         // await logActivity(
//         //     ctx,
//         //     admin._id,
//         //     "EDITORIAL_DECISION",
//         //     `Paper "${paper.paperTitle}" decision: ${args.decision}.`,
//         //     args.paperId,
//         //     args.editorId
//         // );

//         return { success: true };
//     },
// });
