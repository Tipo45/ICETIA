
// "use node";

import { ConvexError, v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { resend } from "./registration";
import { submissionSuccessEmail } from "./emailTemplate";
import { internal } from "./_generated/api";


export async function generateInvitationToken() {
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);

  const token = Array.from(randomBytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  const hashBuffer = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  const tokenHash = Array.from(
    new Uint8Array(hashBuffer)
  )
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  return { token, tokenHash };
}

export const getSubmissionForEmail = internalQuery({
  args: {
    submissionId: v.id("submittedPapers"),
  },

  handler: async (ctx, args) => {
    return await ctx.db.get(args.submissionId);
  },
});

export const markConfirmationEmailSent = internalMutation({
  args: {
    submissionId: v.id("submittedPapers"),
  },

  handler: async (ctx, args) => {
    const submission = await ctx.db.get(args.submissionId);

    if (!submission) {
      throw new ConvexError("Submission not found.");
    }

    await ctx.db.patch(args.submissionId, {
      confirmationEmailSent: true,
    });
  },
});

export const sendSubmissionSuccessEmail = internalAction({
  args: {
    submissionId: v.id("submittedPapers"),
  },

  handler: async (ctx, args) => {
    const submission = await ctx.runQuery(
      internal.paperSubmission.getSubmissionForEmail,
      {
        submissionId: args.submissionId,
      }
    );

    if (!submission) {
      throw new Error("Submission not found.");
    }

    const body = submissionSuccessEmail({
      fullName: submission.fullName,
      paperTitle: submission.paperTitle,
    });

    await resend.sendEmail(ctx, {
      from: "ICETIA <conference@icetiaconference.org>",
      to: submission.email,
      subject: "ICETIA 2027 Conference Submission Success",
      text: body,
    });

    await ctx.runMutation(
      internal.paperSubmission.markConfirmationEmailSent,
      {
        submissionId: args.submissionId,
      }
    );
  },
});