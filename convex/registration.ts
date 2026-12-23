import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { ConvexError } from "convex/values";
import { Resend } from "@convex-dev/resend";
import { components, internal } from "./_generated/api";
import { registrationConfirmationEmail, reminderEmail, submissionSuccessEmail, ticketEmail } from "./emailTemplate";
import { Doc, Id } from "./_generated/dataModel";
import { Email } from "@convex-dev/auth/providers/Email";
import { Resend as ResendAPI } from "resend";
import {
    RandomReader,
    generateRandomString,
} from "@oslojs/crypto/random";
import { verifyAdminEmail } from "./emailTemplate";
import { logActivity } from "./editorial";
import { generateInvitationToken } from "./paperSubmission";
import { getAuthUserId } from "@convex-dev/auth/server";


export const resend: Resend = new Resend(components.resend, {
    testMode: false,
});

export const registerAuthor = mutation({
    args: {
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        institution: v.optional(v.string()),
        country: v.optional(v.string()),
        department: v.optional(v.string()),
        degree: v.optional(v.union(
            v.literal("BSc"),
            v.literal("MSc"),
            v.literal("MPhil"),
            v.literal("PhD"),
            v.literal("Professor"),
            v.literal("Other")
        )),
        paperTrack: v.optional(v.union(
            v.literal("Cybersecurity, Privacy & Digital Trust"),
            v.literal("Artificial Intelligence and Machine Learning"),
            v.literal("Smart Systems, Internet of Things and Embedded Computing"),
            v.literal("Computing, Cloud, Edge and Distributed Systems"),
            v.literal("Data Science, Analytics and Big Data"),
            v.literal("Software Development"),
            v.literal("Health Informatics, Digital Health and Medical Laboratory Technology"),
            v.literal("Emerging Technologies and Digital Transformation"),
            v.literal("Computing for Sustainable Development"),
            v.literal("Information Systems, Governance and Society"),
        )),
        paperTitle: v.optional(v.string()),
        paperFileId: v.optional(v.id("_storage")),
        coAuthors: v.optional(v.array(v.object({
            firstName: (v.string()),
            lastName: (v.string()),
            email: (v.string()),
            institution: (v.string()),
            country: v.optional(v.string()),
            department: v.optional(v.string()),
            degree: v.optional(v.union(
                v.literal("BSc"),
                v.literal("MSc"),
                v.literal("MPhil"),
                v.literal("PhD"),
                v.literal("Professor"),
                v.literal("Other")
            )),
        }))),

    },

    handler: async (ctx, args) => {
        const registrationNumber = `ICETIA2027-${crypto
            .randomUUID()
            .slice(0, 8)
            .toUpperCase()}`;



        const amount = 40000;


        const existing = await ctx.db
            .query("registrations")
            .withIndex("by_email", q => q.eq("email", args.email))
            .unique();


        if (existing?.paymentStatus === "paid") {
            throw new ConvexError("This email has already completed registration.");
        }

        if (existing?.paymentStatus === "pending") {
            throw new ConvexError("A payment is already pending for this email.");
        }

        const registrationId = await ctx.db.insert("registrations", {
            registrationNumber,

            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            category: "author",
            institution: args.institution,
            country: args.country,
            degree: args.degree,
            paperTrack: args.paperTrack,
            paperTitle: args.paperTitle,
            paperFileId: args.paperFileId,
            coAuthors: args.coAuthors ?? [],
            department: args.department,
            amount,

            paymentStatus: "pending",

            paymentReference: undefined,
            paidAt: undefined,

            ticketSent: false,
            confirmationEmailSent: false,
        });

        return { registrationId, registrationNumber };
    },
});

export const generateUploadUrl = mutation(async (ctx) => {
    return await ctx.storage.generateUploadUrl();
});

export const registerParticipant = mutation({
    args: {
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        institution: v.string(),
        country: v.string(),
    },
    handler: async (ctx, args) => {

        const registrationNumber = `ICETIA2027-${crypto
            .randomUUID()
            .slice(0, 8)
            .toUpperCase()}`;

        // const amount = 10;
        const amount = 40000;

        const existing = await ctx.db
            .query("registrations")
            .withIndex("by_email", q => q.eq("email", args.email))
            .unique();


        if (existing?.paymentStatus === "paid") {
            throw new ConvexError("This email has already completed registration.");
        }

        if (existing?.paymentStatus === "pending") {
            throw new ConvexError("A payment is already pending for this email.");
        }

        const registrationId = await ctx.db.insert("registrations", {
            registrationNumber,

            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            institution: args.institution,
            country: args.country,
            category: "participant",
            amount,
            paymentStatus: "pending",

            paymentReference: undefined,
            paidAt: undefined,

            ticketSent: false,
            confirmationEmailSent: false,
        });

        return { registrationId, registrationNumber };
    },
});

export const registerStudent = mutation({
    args: {
        firstName: v.string(),
        lastName: v.string(),
        email: v.string(),
        department: v.string(),
        institution: v.string(),
        country: v.string(),
    },
    handler: async (ctx, args) => {

        const registrationNumber = `ICETIA2027-${crypto
            .randomUUID()
            .slice(0, 8)
            .toUpperCase()}`;

        const amount = 30000;

        const existing = await ctx.db
            .query("registrations")
            .withIndex("by_email", q => q.eq("email", args.email))
            .unique();


        if (existing?.paymentStatus === "paid") {
            throw new ConvexError("This email has already completed registration.");
        }

        if (existing?.paymentStatus === "pending") {
            throw new ConvexError("A payment is already pending for this email.");
        }

        const registrationId = await ctx.db.insert("registrations", {
            registrationNumber,

            firstName: args.firstName,
            lastName: args.lastName,
            email: args.email,
            department: args.department,
            institution: args.institution,
            country: args.country,
            category: "student",
            amount,
            paymentStatus: "pending",

            paymentReference: undefined,
            paidAt: undefined,

            ticketSent: false,
            confirmationEmailSent: false,
        });

        return { registrationId, registrationNumber };
    },
});

export const sendMail = mutation({
    args: {
        registrationId: v.id("registrations"),
    },
    handler: async (ctx, args) => {

        const registration = await ctx.db.get(args.registrationId);

        if (!registration) {
            throw new ConvexError("Registration not found.");
        }

        const existing = await ctx.db
            .query("registrations")
            .withIndex("by_email", q => q.eq("email", registration.email))
            .unique();

        if (!existing) {
            throw new ConvexError("No registration found for this email.");
        }

        const subject = "ICETIA 2027 Registration Confirmation";

        const body = registrationConfirmationEmail({
            registrationNumber: existing.registrationNumber
        });

        await resend.sendEmail(ctx, {
            from: "icetia <conference@icetiaconference.org>",
            to: registration.email,
            subject: subject,
            text: body,
        });

    }
});

export const sendConferenceTicket = mutation({
    args: {
        registrationId: v.id("registrations"),
    },

    handler: async (ctx, args) => {
        const registration = await ctx.db.get(args.registrationId);


        if (!registration) {
            throw new ConvexError("Registration not found.");
        }

        const qrCode =
            `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                registration.registrationNumber
            )}`;

        const subject = "ICETIA 2027 Conference Ticket";

        const body = ticketEmail({
            firstName: registration.firstName,
            registrationNumber: registration.registrationNumber,
            qrCode,
        });

        await resend.sendEmail(ctx, {
            from: "icetia <conference@icetiaconference.org>",
            to: registration.email,
            subject: subject,
            html: body,
        });

        await ctx.db.patch(registration._id, {
            ticketSent: true,
        });
    },
});

export const getRegistrationForEmail = internalQuery({
    args: {
        registrationId: v.id("registrations"),
    },

    handler: async (ctx, args) => {
        const registration = await ctx.db.get(
            args.registrationId
        );

        if (!registration) return null;

        return {
            _id: registration._id,
            registrationNumber: registration.registrationNumber,
            firstName: registration.firstName,
            lastName: registration.lastName,
            email: registration.email,
            category: registration.category,
            amount: registration.amount,
            coAuthors: registration.coAuthors,
            paymentStatus: registration.paymentStatus,
        };
    },
});

export const getSubmittedPapers = query({
    args: {
        search: v.optional(v.string()),
        paperTrack: v.optional(v.string()),
        status: v.optional(
            v.union(
                v.literal("submitted"),
                v.literal("under_review"),
                v.literal("accepted"),
                v.literal("rejected"),
                v.literal("revision_required")
            )
        ),
    },

    handler: async (ctx, args) => {
        // Authenticate super-admin
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (!currentUser || currentUser.role !== "super-admin") {
            throw new ConvexError(
                "Only super-admins can view submitted papers."
            );
        }

        let papers = await ctx.db
            .query("submittedPapers")
            .collect();

        // Search by name, email or title
        if (args.search) {
            const search = args.search.toLowerCase().trim();

            papers = papers.filter(paper =>
                paper.fullName.toLowerCase().includes(search) ||
                paper.email.toLowerCase().includes(search) ||
                paper.paperTitle.toLowerCase().includes(search)
            );
        }

        // Filter by track
        if (args.paperTrack) {
            papers = papers.filter(
                paper => paper.paperTrack === args.paperTrack
            );
        }

        // Filter by status
        if (args.status) {
            papers = papers.filter(
                paper => paper.status === args.status
            );
        }

        return Promise.all(
            papers
                .sort((a, b) => b._creationTime - a._creationTime)
                .slice(0, 10)
                .map(async (paper) => ({
                    ...paper,

                    paperUrl: paper.paperFileId
                        ? await ctx.storage.getUrl(paper.paperFileId)
                        : null,
                }))
        );
    },
});

export const getParticipants = query({
    args: {
        search: v.optional(v.string()),
        category: v.optional(
            v.union(
                v.literal("author"),
                v.literal("participant"),
                v.literal("student")
            )
        ),
        country: v.optional(v.string()),
        paymentDate: v.optional(v.number()),
        paperTrack: v.optional(v.string()),
    },

    handler: async (ctx, args) => {
        let participants = await ctx.db
            .query("registrations")
            .collect();

        participants = participants.filter(
            p => p.category === "author" || p.paymentStatus !== "pending"
        );

        participants = participants.filter(
            p => p.paymentStatus !== "pending"
        );

        if (args.search) {
            const search = args.search.toLowerCase();

            participants = participants.filter(p =>
                p.firstName.toLowerCase().includes(search) ||
                p.lastName.toLowerCase().includes(search) ||
                p.email.toLowerCase().includes(search) ||
                p.registrationNumber.toLowerCase().includes(search)
            );
        }

        if (args.category) {
            participants = participants.filter(
                p => p.category === args.category
            );
        }

        if (args.country) {
            participants = participants.filter(
                p => p.country === args.country
            );
        }

        if (args.paperTrack) {
            participants = participants.filter(
                p => p.paperTrack === args.paperTrack
            );
        }


        if (args.paymentDate) {
            const selected = new Date(args.paymentDate);

            participants = participants.filter(p => {
                if (!p.paidAt) return false;

                const paid = new Date(p.paidAt);

                return (
                    paid.getFullYear() === selected.getFullYear() &&
                    paid.getMonth() === selected.getMonth() &&
                    paid.getDate() === selected.getDate()
                );
            });
        }

        return Promise.all(
            participants
                .sort((a, b) => b._creationTime - a._creationTime)
                .slice(0, 5)
                .map(async (participant) => {

                    // Get papers belonging to this participant
                    const papers = await ctx.db
                        .query("submittedPapers")
                        .withIndex("by_email", q =>
                            q.eq("email", participant.email)
                        )
                        .collect();

                    return {
                        ...participant,

                        registrationPaper: {
                            paperTrack: participant.paperTrack ?? null,
                            paperTitle: participant.paperTitle ?? null,
                            paperFileId: participant.paperFileId ?? null,
                            paperUrl: participant.paperFileId
                                ? await ctx.storage.getUrl(participant.paperFileId)
                                : null,
                        },

                        submittedPapers: await Promise.all(
                            papers.map(async (paper) => ({
                                ...paper,
                                paperUrl: paper.paperFileId
                                    ? await ctx.storage.getUrl(paper.paperFileId)
                                    : null,
                            }))
                        ),
                    };
                })
        );
    },
});

export const deleteParticipant = mutation({
    args: {
        registrationId: v.id("registrations"),
    },

    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (currentUser?.role !== "super-admin") {
            throw new ConvexError("You don't have permission to perform this action.");
        }

        const registration: Doc<"registrations"> | null =
            await ctx.db.get(args.registrationId);

        if (!registration) {
            throw new ConvexError("Registration not found.");
        }

        if (registration.paperFileId) {
            await ctx.storage.delete(registration.paperFileId);
        }

        const papers = await ctx.db
            .query("submittedPapers")
            .withIndex("by_email", q =>
                q.eq("email", registration.email)
            )
            .collect();

        for (const paper of papers) {
            if (paper.paperFileId) {
                await ctx.storage.delete(paper.paperFileId);
            }

            await ctx.db.delete(paper._id);
        }

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,

            action: "registration_deleted",
            category: "participant",

            description: `Deleted the registration belonging to ${registration.firstName} ${registration.lastName} (${registration.email}).`,

            entityId: String(registration._id),
            entityType: "registration",

            metadata: {
                participantName: `${registration.firstName} ${registration.lastName}`,
                participantEmail: registration.email,
                registrationNumber: registration.registrationNumber,
                deletedPapersCount: papers.length,
            },
        });


        await ctx.db.delete(args.registrationId);

        return {
            success: true,
            deletedPapers: papers.length,
        };
    },
});

export const sendReminder = mutation({
    args: {
        registrationId: v.id("registrations"),
    },

    handler: async (ctx, args) => {

        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("Unauthorized access.");
        }

        const user = await ctx.db.get(identity.subject as any);

        if (!user) {
            throw new ConvexError("Admin account not found or inactive.");
        }

        const registration = await ctx.db.get(args.registrationId);

        if (!registration) {
            throw new ConvexError("Participant not found.");
        }

        const existing = await ctx.db
            .query("registrations")
            .withIndex("by_email", q => q.eq("email", registration.email))
            .unique();

        if (!existing) {
            throw new ConvexError("No registration found for this email.");
        }

        const subject = "ICETIA 2027 Conference Reminder";

        const body = reminderEmail({
            registrationNumber: existing.registrationNumber,
            paymentStatus: existing.paymentStatus === "paid" ? "Paid" : "Pending"
        })

        await resend.sendEmail(ctx, {
            from: "icetia <conference@icetiaconference.org>",
            to: registration.email,
            subject: subject,
            text: body,
        });

        return { success: true };
    },
});

export const submitPaper = mutation({
    args: {
        email: v.string(),
        fullName: v.string(),
        paperTrack: v.string(),
        paperTitle: v.string(),
        abstract: v.string(),
        paperFileId: v.id("_storage"),
    },

    handler: async (ctx, args) => {

        const email = args.email.trim().toLowerCase();

        // 4. Prevent multiple papers under the same track
        const existingPaper = await ctx.db
            .query("submittedPapers")
            .withIndex("by_email_and_track", (q) =>
                q
                    .eq("email", args.email)
                    .eq("paperTrack", args.paperTrack)
            )
            .first();

        if (existingPaper) {
            throw new ConvexError(
                "You have already submitted a paper under this track."
            );
        }

        // 5. Save the paper
        const paperId = await ctx.db.insert("submittedPapers", {
            email,
            fullName: args.fullName,
            paperTrack: args.paperTrack,
            paperTitle: args.paperTitle,
            abstract: args.abstract,
            paperFileId: args.paperFileId,
            status: "submitted",
            confirmationEmailSent: false,
        });



        // Mark confirmation email as sent/queued
        await ctx.scheduler.runAfter(
            0,
            internal.paperSubmission.sendSubmissionSuccessEmail,
            {
                submissionId: paperId,
            }
        );

        return {
            success: true,
            paperId,
            message: "Your paper has been submitted successfully.",
        };
    },
});

export const deleteSubmittedPaper = mutation({
    args: {
        paperId: v.id("submittedPapers"),
    },

    handler: async (ctx, args) => {
        // Verify admin authorization
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (!currentUser || currentUser.role !== "super-admin") {
            throw new ConvexError("Only super-admins can delete papers.");
        }

        const paper = await ctx.db.get(args.paperId);

        if (!paper) {
            throw new ConvexError("Paper submission not found.");
        }

        // Delete uploaded PDF
        if (paper.paperFileId) {
            await ctx.storage.delete(paper.paperFileId);
        }

        // Delete associated assignments
        const assignments = await ctx.db
            .query("paperAssignments")
            .withIndex("by_submitted_paper", q =>
                q.eq("submittedPaperId", args.paperId)
            )
            .collect();

        for (const assignment of assignments) {
            await ctx.db.delete(assignment._id);
        }

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,
            action: "paper_deleted",
            category: "paper",
            description: `Deleted the paper submission titled "${paper.paperTitle}" submitted by ${paper.fullName} (${paper.email}).`,
            entityId: String(paper._id),
            entityType: "paper",
            metadata: {
                paperTitle: paper.paperTitle,
                paperAuthor: paper.fullName,
                paperEmail: paper.email,
                paperTrack: paper.paperTrack,
                deletedAssignmentsCount: assignments.length,
            },
        }
        )

        // Delete paper record
        await ctx.db.delete(args.paperId);

        return {
            success: true,
            message: "Paper deleted successfully.",
        };
    },
});

export const updateSubmission = mutation({
    args: {
        paperId: v.id("submittedPapers"),
        fullName: v.string(),
        email: v.string(),
        paperTitle: v.string(),
        abstract: v.string(),
        paperFileId: v.id("_storage"),
    },

    handler: async (ctx, args) => {
        const paper = await ctx.db.get(args.paperId);

        if (!paper) {
            throw new ConvexError("Paper submission not found.");
        }

        // Ensure the email matches the original submission
        if (
            paper.email.toLowerCase() !==
            args.email.trim().toLowerCase()
        ) {
            throw new ConvexError(
                "You are not authorized to update this submission."
            );
        }

        // Only allow updates when a revision has been requested
        if (paper.status !== "revision_required") {
            throw new ConvexError(
                "This paper is not currently eligible for revision."
            );
        }

        await ctx.db.patch(args.paperId, {
            fullName: args.fullName,
            paperTitle: args.paperTitle,
            abstract: args.abstract,
            paperFileId: args.paperFileId,
            status: "submitted",
        });

        return {
            success: true,
            paperId: args.paperId,
            message: "Your revised paper has been submitted successfully.",
        };
    },
});

export const submitWorkshopPaper = mutation({
    args: {
        email: v.string(),
        fullName: v.string(),
        paperTrack: v.string(),
        paperTitle: v.string(),
        abstract: v.string(),
        paperFileId: v.id("_storage"),
    },

    handler: async (ctx, args) => {

        // 4. Prevent multiple papers under the same track
        const existingPaper = await ctx.db
            .query("submittedWorkShopPapers")
            .withIndex("by_email_and_track", (q) =>
                q
                    .eq("email", args.email)
                    .eq("paperTrack", args.paperTrack)
            )
            .first();

        if (existingPaper) {
            throw new ConvexError(
                "You have already submitted a paper under this track."
            );
        }

        // 5. Save the paper
        const paperId = await ctx.db.insert("submittedWorkShopPapers", {
            email: args.email,
            fullName: args.fullName,
            paperTrack: args.paperTrack,
            paperTitle: args.paperTitle,
            abstract: args.abstract,
            paperFileId: args.paperFileId,
            status: "under_review",
        });

        return {
            success: true,
            paperId,
            message: "Your paper has been submitted successfully.",
        };
    },
});

export const updateWorkshopPaperSubmission = mutation({
    args: {
        paperId: v.id("submittedWorkShopPapers"),
        fullName: v.string(),
        email: v.string(),
        paperTitle: v.string(),
        abstract: v.string(),
        paperFileId: v.id("_storage"),
    },

    handler: async (ctx, args) => {
        const paper = await ctx.db.get(args.paperId);

        if (!paper) {
            throw new ConvexError("Paper submission not found.");
        }

        // Ensure the email matches the original submission
        if (
            paper.email.toLowerCase() !==
            args.email.trim().toLowerCase()
        ) {
            throw new ConvexError(
                "You are not authorized to update this submission."
            );
        }

        // Only allow updates when a revision has been requested
        if (paper.status !== "revision_required") {
            throw new ConvexError(
                "This paper is not currently eligible for revision."
            );
        }

        await ctx.db.patch(args.paperId, {
            fullName: args.fullName,
            paperTitle: args.paperTitle,
            abstract: args.abstract,
            paperFileId: args.paperFileId,
            status: "submitted",
        });

        return {
            success: true,
            paperId: args.paperId,
            message: "Your revised paper has been submitted successfully.",
        };
    },
});

export const getEligibleRegistration = internalQuery({
    args: {
        registrationNumber: v.string(),
    },

    handler: async (ctx, args) => {
        const registration = await ctx.db
            .query("registrations")
            .withIndex("by_registration_number", (q) =>
                q.eq("registrationNumber", args.registrationNumber)
            )
            .unique();

        if (!registration) {
            throw new Error("Registration number not found.");
        }

        if (registration.category !== "author") {
            throw new Error("Only registered authors can submit papers.");
        }

        if (registration.paymentStatus !== "paid") {
            throw new Error("Payment must be confirmed before paper submission.");
        }

        return {
            registrationId: registration._id,
            registrationNumber: registration.registrationNumber,
            email: registration.email,
            category: registration.category,
            paymentStatus: registration.paymentStatus,
        };
    },
});

export const getCurrentAdmin = query({
    args: {},

    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) return null;

        const userId = identity.subject.split("|")[0] as Id<"users">;

        const user = await ctx.db.get(userId);

        if (!user) return null;

        return {
            id: user._id,
            name: user.name,
            email: user.email,
        };
    },
});

export const getCurrentEditor = query({
    args: {},

    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) return null;

        const userId = identity.subject.split("|")[0] as Id<"users">;

        const user = await ctx.db.get(userId);



        if (!user || user.role !== "editor" || user.status !== "active") {
            throw new ConvexError(
                "You are not authorized to access the editor dashboard."
            );
        }

        return {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
        };
    },
});

export const getCurrentReviewer = query({
    args: {},

    handler: async (ctx) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) return null;

        const userId = identity.subject.split("|")[0] as Id<"users">;

        const user = await ctx.db.get(userId);

        if (!user || user.role !== "reviewer" || user.status !== "active") {
            throw new ConvexError(
                "You are not authorized to access the reviewer dashboard."
            );
        }

        return {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role,
        };
    },
});

export const handleSaveMember = mutation({
    args: {
        name: v.optional(v.string()),
        email: v.optional(v.string()),
        role: v.union(
            v.literal("editor"),
            v.literal("reviewer")
        ),
    },

    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (
            !currentUser ||
            currentUser.role !== "super-admin"
        ) {
            throw new ConvexError(
                "Only active super-admins can create team members."
            );
        }

        const email = args.email?.trim().toLowerCase();

        if (!email) {
            throw new ConvexError("Email address is required.");
        }

        const existingUser = await ctx.db
            .query("users")
            .withIndex("email", (q) => q.eq("email", email))
            .first();

        if (existingUser) {
            throw new ConvexError(
                "A user with this email address already exists."
            );
        }

        // Generate secure invitation token.
        const { token, tokenHash } = await generateInvitationToken();

        const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

        // Save invitation.
        const memberId = await ctx.db.insert("adminInvitations", {
            name: args.name ?? "",
            email,
            role: args.role,
            tokenHash,
            expiresAt,
            used: false,
            createdAt: Date.now(),
            createdBy: userId,
        });

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,
            action: "team_member_created",
            category: "team",
            description: `Invited ${args.name ?? email} for ${args.role}.`,
            entityId: String(memberId),
            entityType: "user",
            metadata: {
                memberName: args.name,
                memberEmail: email,
                memberRole: args.role,
            },
        });

        // Send invitation email.
        await ctx.scheduler.runAfter(
            0,
            internal.verify.sendTeamMemberInvitationEmail,
            {
                name: args.name ?? "",
                email,
                role: args.role,
                token,
            }
        );

        return {
            success: true,
            memberId,
            message: `${args.role === "editor" ? "Editor" : "Reviewer"} invited successfully.`,
        };
    },
});

export const updateTeamMember = mutation({
    args: {
        memberId: v.id("users"),
        name: v.string(),
        email: v.string(),
        role: v.union(
            v.literal("editor"),
            v.literal("reviewer")
        ),
    },

    handler: async (ctx, args) => {
        // Authenticate current user
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;

        const currentUser = await ctx.db.get(userId);

        if (!currentUser || currentUser.role !== "super-admin") {
            throw new ConvexError(
                "Only super-admins can update team members."
            );
        }

        // Find member
        const member = await ctx.db.get(args.memberId);

        if (!member) {
            throw new ConvexError("Team member not found.");
        }

        if (
            member.role !== "editor" &&
            member.role !== "reviewer"
        ) {
            throw new ConvexError(
                "This user is not an editor or reviewer."
            );
        }

        const email = args.email;

        if (!email) {
            throw new ConvexError("Email address is required.");
        }

        // Prevent duplicate email addresses
        const existingUser = await ctx.db
            .query("users")
            .withIndex("email", (q) => q.eq("email", email))
            .first();

        if (existingUser && existingUser._id !== args.memberId) {
            throw new ConvexError(
                "Another user already uses this email address."
            );
        }

        // Update member
        await ctx.db.patch(args.memberId, {
            name: args.name.trim(),
            email,
            role: args.role,
        });

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,

            action: "team_member_updated",
            category: "team",

            description: `Updated the account details for ${member.name ?? "a team member"}.`,

            entityId: String(args.memberId),
            entityType: "user",

            metadata: {
                updatedFields: {
                    name: args.name,
                    email: args.email,
                    role: args.role,
                },
            },
        });

        return {
            success: true,
            message: "Team member updated successfully.",
        };
    },
});

export const toggleTeamMemberStatus = mutation({
    args: {
        memberId: v.id("users"),
    },

    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (currentUser?.role !== "super-admin") {
            throw new ConvexError("You don't have permission to perform this action.");
        }

        const member = await ctx.db.get(args.memberId);

        if (!member || !["editor", "reviewer"].includes(member.role ?? "")) {
            throw new ConvexError("Team member not found.");
        }

        const newStatus = member.status === "inactive" ? "active" : "inactive";

        await ctx.db.patch(args.memberId, {
            status: newStatus,
        });

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,

            action: "team_member_updated",
            category: "team",

            description: `Updated the active status for ${member.name ?? "a team member"}.`,

            entityId: String(args.memberId),
            entityType: "user",

            metadata: {
                updatedFields: {
                    status: newStatus,
                },
            },
        });

        return { success: true, status: newStatus };
    },
});

export const viewTeamMembers = query({
    args: {
        search: v.optional(v.string()),
        role: v.optional(v.union(
            v.literal("editor"),
            v.literal("reviewer")
        ))
    },
    handler: async (ctx, args) => {

        const userId = await getAuthUserId(ctx);

        if (!userId) {
            throw new ConvexError("You must be logged in.");
        }

        const currentUser = await ctx.db.get(userId);

        if (
            !currentUser ||
            currentUser.role !== "super-admin"
        ) {
            throw new ConvexError(
                "You are not authorized to access team members."
            );
        }

        const users = await ctx.db.query("users").collect();

        const activeMembers = users
            .filter(
                (member) =>
                    (member.role === "editor" ||
                        member.role === "reviewer") &&
                    member.status === "active"
            )
            .map((member) => ({
                id: member._id,
                memberType: "user" as const,
                name: member.name ?? "Unnamed Member",
                email: member.email ?? "No email address",
                role: member.role as "editor" | "reviewer",
                status: "active" as const,
                createdAt: member._creationTime,
            }));

        // 2. Fetch invitations that haven't been accepted or expired.
        const invitations = await ctx.db
            .query("adminInvitations")
            .collect();

        const pendingInvitations = invitations
            .filter(
                (invitation) =>
                    !invitation.used &&
                    invitation.expiresAt > Date.now() &&
                    !activeMembers.some(
                        (member) =>
                            member.email.toLowerCase() ===
                            invitation.email.toLowerCase()
                    )
            )
            .map((invitation) => ({
                id: invitation._id,
                memberType: "invitation" as const,
                name: invitation.name,
                email: invitation.email,
                role: invitation.role,
                status: "pending" as const,
                createdAt: invitation.createdAt,
            }));

        // 3. Combine both sources.
        let team = [
            ...activeMembers,
            ...pendingInvitations,
        ];

        // 4. Apply role filter.
        if (args.role) {
            team = team.filter(
                (member) => member.role === args.role
            );
        }

        // 5. Apply search filter.
        if (args.search?.trim()) {
            const search = args.search.trim().toLowerCase();

            team = team.filter(
                (member) =>
                    member.name.toLowerCase().includes(search) ||
                    member.email.toLowerCase().includes(search)
            );
        }

        // 6. Sort and limit results.
        return team
            .sort((a, b) => b.createdAt - a.createdAt)
            .slice(0, 5);
    },
});

export const handleSaveAssignment = mutation({
    args: {
        paperSource: v.union(
            v.literal("registration"),
            v.literal("call-for-papers")
        ),
        registrationId: v.optional(v.id("registrations")),
        submittedPaperId: v.optional(v.id("submittedPapers")),
        editorId: v.id("users"),
        reviewerIds: v.array(v.id("users")),
        status: v.union(
            v.literal("assigned"),
            v.literal("editor_assigned"),
            v.literal("under_review"),
            v.literal("reviews_completed"),
            v.literal("completed")
        ),
        reviewDeadline: v.optional(v.number()),
        editorDeadline: v.optional(v.number()),
    },

    handler: async (ctx, args) => {
        // Authenticate super-admin
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (!currentUser || currentUser.role !== "super-admin") {
            throw new ConvexError(
                "Only super-admins can create assignments."
            );
        }

        // Validate registration
        let title: string;
        let track: string;
        // Validate paper according to its source
        if (args.paperSource === "registration") {
            if (!args.registrationId || args.submittedPaperId) {
                throw new ConvexError("Invalid registration paper reference.");
            }
            const registration = await ctx.db.get(args.registrationId);

            if (
                !registration ||
                !registration.paperTitle ||
                !registration.paperTrack
            ) {
                throw new ConvexError("Registration paper not found.");
            }
            title = registration.paperTitle;
            track = registration.paperTrack;

        } else {
            if (!args.submittedPaperId || args.registrationId) {
                throw new ConvexError("Submitted paper ID is required.");
            }

            const submittedPaper = await ctx.db.get(
                args.submittedPaperId
            );

            if (!submittedPaper) {
                throw new ConvexError("Submitted paper not found.");
            }
            title = submittedPaper.paperTitle;
            track = submittedPaper.paperTrack;
        }

        // Validate editor
        const editor = await ctx.db.get(args.editorId);

        if (!editor || editor.role !== "editor") {
            throw new ConvexError("Please select a valid editor.");
        }

        if (editor.status === "inactive") {
            throw new ConvexError("The selected editor is inactive.");
        }

        // Validate reviewers
        const reviewerIds = args.reviewerIds;

        if (new Set(reviewerIds).size !== reviewerIds.length) {
            throw new ConvexError("Duplicate reviewers are not allowed.");
        }

        if (reviewerIds.includes(args.editorId)) {
            throw new ConvexError(
                "An editor cannot also review the same paper."
            );
        }

        for (const reviewerId of reviewerIds) {
            const reviewer = await ctx.db.get(reviewerId);

            if (
                !reviewer ||
                reviewer.role !== "reviewer" ||
                reviewer.status === "inactive"
            ) {
                throw new ConvexError(
                    "One or more selected reviewers are invalid or inactive."
                );
            }
        }

        // Prevent duplicate assignments for the same paper
        const existingAssignments = await ctx.db
            .query("paperAssignments")
            .collect();

        const alreadyAssigned = existingAssignments.some(
            (assignment) => {
                if (assignment.paperSource !== args.paperSource) {
                    return false;
                }

                if (args.paperSource === "registration") {
                    return (
                        assignment.registrationId === args.registrationId
                    );
                }

                return (
                    assignment.submittedPaperId === args.submittedPaperId
                );
            }
        );

        if (alreadyAssigned) {
            throw new ConvexError(
                "This paper already has an assignment. Update the existing assignment instead."
            );
        }

        // Validate deadlines
        const now = Date.now();

        if (
            args.reviewDeadline !== undefined &&
            args.reviewDeadline <= now
        ) {
            throw new ConvexError(
                "The review deadline must be in the future."
            );
        }

        if (
            args.editorDeadline !== undefined &&
            args.editorDeadline <= now
        ) {
            throw new ConvexError(
                "The editor deadline must be in the future."
            );
        }

        // Create assignment
        const assignmentId = await ctx.db.insert(
            "paperAssignments",
            {
                paperSource: args.paperSource,
                registrationId: args.registrationId,
                submittedPaperId: args.submittedPaperId,
                editorId: args.editorId,
                reviewerIds,
                assignedBy: userId,
                status: args.status,
                reviewDeadline: args.reviewDeadline,
                editorDeadline: args.editorDeadline,
            }
        );

        for (const reviewerId of reviewerIds) {
            await ctx.db.insert("paperReviews", {
                assignmentId,
                paperSource: args.paperSource,
                reviewerId,
                status: "pending",
            });
        }

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,

            action: "paper_assignment_created",
            category: "assignment",

            description: `Created an editorial assignment for "${title}" and assigned it to ${editor.name}.`,

            entityId: String(assignmentId),
            entityType: "paperAssignment",

            metadata: {
                title,
                track,
                editorId: args.editorId,
                editorName: editor.name,
                reviewerIds: args.reviewerIds,
                paperSource: args.paperSource,
            },
        });

        return {
            success: true,
            assignmentId,
            message: "Paper assignment created successfully.",
        };
    },
});

export const updateAssignment = mutation({
    args: {
        assignmentId: v.id("paperAssignments"),
        paperSource: v.union(
            v.literal("registration"),
            v.literal("call-for-papers")
        ),
        registrationId: v.optional(v.id("registrations")),
        submittedPaperId: v.optional(v.id("submittedPapers")),
        editorId: v.id("users"),
        reviewerIds: v.optional(v.array(v.id("users"))),
        status: v.union(
            v.literal("assigned"),
            v.literal("editor_assigned"),
            v.literal("under_review"),
            v.literal("reviews_completed"),
            v.literal("completed")
        ),
        reviewDeadline: v.optional(v.number()),
        editorDeadline: v.optional(v.number()),
    },

    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (!currentUser || currentUser.role !== "super-admin") {
            throw new ConvexError(
                "Only super-admins can update assignments."
            );
        }

        // Find existing assignment
        const assignment = await ctx.db.get(args.assignmentId);

        if (!assignment) {
            throw new ConvexError("Assignment not found.");
        }


        let title: string;
        let track: string;

        // Validate paper according to source
        if (args.paperSource === "registration") {
            if (!args.registrationId || args.submittedPaperId) {
                throw new ConvexError("Invalid registration paper reference.");
            }

            const registration = await ctx.db.get(args.registrationId);

            if (
                !registration ||
                !registration.paperTitle ||
                !registration.paperTrack
            ) {
                throw new ConvexError("Registration paper not found.");
            }

            title = registration.paperTitle;
            track = registration.paperTrack;

        } else {
            if (!args.submittedPaperId || args.registrationId) {
                throw new ConvexError("Invalid submitted paper reference.");
            }

            const submittedPaper = await ctx.db.get(
                args.submittedPaperId
            );

            if (!submittedPaper) {
                throw new ConvexError("Submitted paper not found.");
            }

            title = submittedPaper.paperTitle;
            track = submittedPaper.paperTrack;

        }

        // Validate editor
        const editor = await ctx.db.get(args.editorId);

        if (
            !editor ||
            editor.role !== "editor" ||
            editor.status === "inactive"
        ) {
            throw new ConvexError("Please select a valid active editor.");
        }

        // Validate reviewers
        const reviewerIds = args.reviewerIds ?? [];

        if (new Set(reviewerIds).size !== reviewerIds.length) {
            throw new ConvexError("Duplicate reviewers are not allowed.");
        }

        if (reviewerIds.includes(args.editorId)) {
            throw new ConvexError(
                "An editor cannot also review the same paper."
            );
        }

        for (const reviewerId of reviewerIds) {
            const reviewer = await ctx.db.get(reviewerId);

            if (
                !reviewer ||
                reviewer.role !== "reviewer" ||
                reviewer.status === "inactive"
            ) {
                throw new ConvexError(
                    "One or more selected reviewers are invalid or inactive."
                );
            }
        }

        // Prevent another assignment for the same paper
        const existingAssignments = await ctx.db
            .query("paperAssignments")
            .collect();

        const duplicateAssignment = existingAssignments.find(
            (item) => {
                if (item._id === args.assignmentId) return false;
                if (item.paperSource !== args.paperSource) return false;

                if (args.paperSource === "registration") {
                    return item.registrationId === args.registrationId;
                }

                return item.submittedPaperId === args.submittedPaperId;
            }
        );

        if (duplicateAssignment) {
            throw new ConvexError(
                "Another assignment already exists for this paper."
            );
        }

        // Validate deadlines
        const now = Date.now();

        if (
            args.reviewDeadline !== undefined &&
            args.reviewDeadline <= now
        ) {
            throw new ConvexError(
                "The review deadline must be in the future."
            );
        }

        if (
            args.editorDeadline !== undefined &&
            args.editorDeadline <= now
        ) {
            throw new ConvexError(
                "The editor deadline must be in the future."
            );
        }

        // Update assignment
        await ctx.db.patch(args.assignmentId, {
            paperSource: args.paperSource,
            registrationId: args.registrationId,
            submittedPaperId: args.submittedPaperId,
            editorId: args.editorId,
            reviewerIds,
            status: args.status,
            reviewDeadline: args.reviewDeadline,
            editorDeadline: args.editorDeadline,
        });

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,

            action: "paper_assignment_updated",
            category: "assignment",

            description: `Updated an editorial assignment for "${title}" and assigned it to ${editor.name}.`,

            entityId: String(args.assignmentId),
            entityType: "paperAssignment",

            metadata: {
                updatedFields: {
                    title,
                    track,
                    editorId: args.editorId,
                    editorName: editor.name,
                    reviewerIds: args.reviewerIds,
                    paperSource: args.paperSource,
                }
            },
        });


        return {
            success: true,
            message: "Assignment updated successfully.",
        };
    },
});

export const viewAssignments = query({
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
                "Only super-admins can view paper assignments."
            );
        }

        const assignments = await ctx.db
            .query("paperAssignments")
            .collect();

        const results = await Promise.all(
            assignments.sort((a, b) => b._creationTime - a._creationTime)
                .slice(0, 5).map(async (assignment) => {

                    let registration = null;
                    let paper = null;

                    if (assignment.paperSource === "registration") {
                        if (!assignment.registrationId) {
                            throw new ConvexError(
                                "Registration ID is missing from assignment."
                            );
                        }

                        registration = await ctx.db.get(
                            assignment.registrationId
                        );

                        if (!registration) {
                            throw new ConvexError(
                                "Cannot find registration."
                            );
                        }

                        const paperUrl = registration.paperFileId
                            ? await ctx.storage.getUrl(
                                registration.paperFileId
                            )
                            : null;

                        paper = {
                            id: registration._id,
                            paperSource: "registration" as const,
                            paperTitle: registration.paperTitle,
                            paperTrack: registration.paperTrack,
                            paperUrl,
                        };

                    } else if (assignment.paperSource === "call-for-papers") {
                        if (!assignment.submittedPaperId) {
                            throw new ConvexError(
                                "Submitted paper ID is missing from assignment."
                            );
                        }

                        const submittedPaper = await ctx.db.get(
                            assignment.submittedPaperId
                        );

                        if (!submittedPaper) {
                            throw new ConvexError(
                                "Cannot find submitted paper."
                            );
                        }

                        const paperUrl = submittedPaper.paperFileId
                            ? await ctx.storage.getUrl(
                                submittedPaper.paperFileId
                            )
                            : null;

                        paper = {
                            ...submittedPaper,
                            id: submittedPaper._id,
                            paperSource: "call-for-papers" as const,
                            paperUrl,
                        };

                    }

                    // Get editor
                    const editor = await ctx.db.get(assignment.editorId);

                    // Get reviewers
                    const reviewers = await Promise.all(
                        assignment.reviewerIds.map(async (reviewerId) => {
                            const reviewer = await ctx.db.get(reviewerId);

                            return reviewer
                                ? {
                                    id: reviewer._id,
                                    name: reviewer.name ?? "Unnamed Reviewer",
                                    email: reviewer.email ?? "",
                                    role: reviewer.role,
                                }
                                : null;
                        })
                    );

                    // Get assigning admin
                    const assignedBy = await ctx.db.get(
                        assignment.assignedBy
                    );

                    return {
                        ...assignment,

                        paper,

                        editor: editor
                            ? {
                                id: editor._id,
                                name: editor.name ?? "Unnamed Editor",
                                email: editor.email ?? "",
                                role: editor.role,
                            }
                            : null,

                        reviewers: reviewers.filter(
                            (reviewer) => reviewer !== null
                        ),

                        assignedByUser: assignedBy
                            ? {
                                id: assignedBy._id,
                                name: assignedBy.name ?? "Unknown Admin",
                                email: assignedBy.email ?? "",
                            }
                            : null,

                        registration,
                    };
                })
        );

        return results;
    },
});

export const deleteAssignments = mutation({
    args: {
        assignmentId: v.id("paperAssignments"),
    },

    handler: async (ctx, args) => {
        const identity = await ctx.auth.getUserIdentity();

        if (!identity) {
            throw new ConvexError("You must be logged in.");
        }

        const userId = identity.subject.split("|")[0] as Id<"users">;
        const currentUser = await ctx.db.get(userId);

        if (
            !currentUser ||
            currentUser.role !== "super-admin"
        ) {
            throw new ConvexError("You don't have permission to perform this action.");
        }

        const assignment = await ctx.db.get(args.assignmentId);

        if (!assignment) {
            throw new ConvexError("Assignment not found.");
        }

        // Get the assigned editor
        const editor = await ctx.db.get(assignment.editorId);

        // Get the paper title and track
        let title = "Unknown paper";
        let track = "Unknown track";

        if (assignment.paperSource === "registration") {
            if (assignment.registrationId) {
                const registration = await ctx.db.get(assignment.registrationId);

                if (registration) {
                    title = registration.paperTitle ?? title;
                    track = registration.paperTrack ?? track;
                }
            }
        } else if (
            assignment.paperSource === "call-for-papers" &&
            assignment.submittedPaperId
        ) {
            const paper = await ctx.db.get(assignment.submittedPaperId);

            if (paper) {
                title = paper.paperTitle;
                track = paper.paperTrack;
            }
        }

        await logActivity(ctx, {
            adminId: userId,
            actorName: currentUser.name ?? "Unknown user",
            actorEmail: currentUser.email,
            actorRole: currentUser.role,

            action: "paper_assignment_deleted",
            category: "assignment",

            description: `Deleted the editorial assignment for "${title}", assigned to ${editor?.name ?? "Unknown editor"}.`,

            entityId: String(assignment._id),
            entityType: "assignment",

            metadata: {
                title,
                track,
                editorId: assignment.editorId,
                editorName: editor?.name ?? "Unknown editor",
                reviewerIds: assignment.reviewerIds,
                paperSource: assignment.paperSource,
            },
        });

        // Delete the assignment once.
        await ctx.db.delete(assignment._id);

        return {
            success: true,
            assignmentId: assignment._id,
            message: "Paper assignment deleted successfully.",
        };
    },
});

export const ResendOTP = Email({
    id: "resend-otp",

    apiKey: process.env.RESEND_API_KEY,

    // OTP expires after 10 minutes
    maxAge: 60 * 10,

    async generateVerificationToken() {
        const random: RandomReader = {
            read(bytes) {
                crypto.getRandomValues(
                    new Uint8Array(bytes.buffer as ArrayBuffer, bytes.byteOffset, bytes.byteLength)
                );
            },
        };

        return generateRandomString(random, "0123456789", 6);
    },

    async sendVerificationRequest({
        identifier: email,
        provider,
        token,
    }) {
        const resend = new ResendAPI(provider.apiKey);

        const { error } = await resend.emails.send({
            from:
                "ICETIA <conference@icetiaconference.org>",
            to: [email],
            subject: "ICETIA 2027 Admin Email Verification",
            text: verifyAdminEmail({
                email,
                otp_code: token,
            }),
        });

        if (error) {
            throw new Error(JSON.stringify(error));
        }
    },
});