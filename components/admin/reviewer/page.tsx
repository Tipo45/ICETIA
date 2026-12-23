
"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
// import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LuArrowDownToLine, LuArrowUpRight, LuBell, LuBookOpen, LuCalendarDays, LuCheck, LuChevronRight, LuCircleAlert, LuCircleCheck, LuClipboardCheck, LuClock3, LuEye, LuFileText, LuLayoutDashboard, LuLogOut, LuMenu, LuRefreshCw, LuSearch, LuSend, LuShieldCheck, LuUser, LuUserRound, LuUsers, LuX } from "react-icons/lu";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useRouter } from "next/navigation";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { AssignmentStatus, Page, PaperReview, Recommendation, Review } from "../Superadmin/types";

const navItems: {
  id: Page;
  label: string;
  icon: React.ElementType;
}[] = [
    { id: "overview", label: "Overview", icon: LuLayoutDashboard },
    { id: "reviews", label: "My Reviews", icon: LuFileText },
    { id: "profile", label: "My Profile", icon: LuUser },
  ];

export default function ReviewerDashboardPage() {

  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const reviewer = useQuery(api.registration.getCurrentReviewer);
  const assignments = useQuery(api.admin.getMyReviewerAssignments);
  type ReviewerAssignment =
    NonNullable<typeof assignments>[number];
  const [activePage, setActivePage] = useState<Page>("overview");
  const [reviews, setReviews] = useState("");
  const [selectedAssignment, setSelectedAssignment] =
    useState<ReviewerAssignment | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [selectedReview, setSelectedReview] =
    useState<PaperReview | null>(null);

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [submissionDialogOpen, setSubmissionDialogOpen] =
    useState(false);

  const [recommendation, setRecommendation] =
    useState<Recommendation | "">("");
  const [commentsToAuthor, setCommentsToAuthor] = useState("");
  const [confidentialComments, setConfidentialComments] =
    useState("");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const stats = {
    pending: assignments?.filter(
      (a) => a.status === "under_review"
    ).length ?? 0,

    submitted: assignments?.filter(
      (a) =>
        a.status === "reviews_completed" ||
        a.status === "completed"
    ).length ?? 0,

    invitations: 0,
  };

  const filteredReviews = useMemo(() => {
    return (assignments ?? []).filter((assignment) => {
      const search = searchQuery.toLowerCase();

      const matchesSearch =
        (assignment.paper?.paperTitle ?? "")
          .toLowerCase()
          .includes(search) ||
        (assignment._id ?? "")
          .toLowerCase()
          .includes(search) ||
        (assignment.paper?.paperTrack ?? "")
          .toLowerCase()
          .includes(search);

      const matchesStatus =
        statusFilter === "all" ||
        assignment.review?.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [assignments, searchQuery, statusFilter]);

  const openReview = (assignment: ReviewerAssignment) => {
    console.log("Selected assignment:", assignment);
    console.log("Individual review:", assignment.review);
    setSelectedAssignment(assignment);
    setSelectedReview(assignment.review ?? null);

    setRecommendation(
      assignment.review?.recommendation ?? ""
    );

    setCommentsToAuthor(
      assignment.review?.comments ?? ""
    );

    setConfidentialComments(
      assignment.review?.confidentialComments ?? ""
    );

    setReviewDialogOpen(true);
  };

  const submitReview = useMutation(api.editorial.updateReviewStatus);

  const handleSaveReview = async () => {
    if (!selectedReview || !recommendation) {
      console.log("Validation failed");
      return;
    }

    try {

      await submitReview({
        reviewId: selectedReview._id,
        status: "submitted",
        recommendation,
        comments: commentsToAuthor,
        confidentialComments,
      });

      setReviewDialogOpen(false);
      setSubmissionDialogOpen(false);

      toast.success("Your review has been submitted successfully.");
    } catch (error) {
      console.error("Error submitting review:", error);
      toast.error("Failed to submit review. Please try again.");
    }
  };

  const navigate = (page: Page) => {
    setActivePage(page);
    setMobileMenuOpen(false);
  };

  const initials = (reviewer?.name ?? "")
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);

      await signOut();

      router.replace("/admin/login/reviewer");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  };


  const Sidebar = () => (
    <div className="flex h-full flex-col bg-[#071B33] text-white">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500">
          <LuBookOpen className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="font-bold tracking-wide">ICETIA 2027</p>
          <p className="text-xs text-slate-400">
            Reviewer Portal
          </p>
        </div>
      </div>

      <div className="px-4 py-6">
        <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          Workspace
        </p>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;

            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-3 text-sm transition ${active
                  ? "bg-cyan-500 text-white shadow-lg shadow-cyan-950/20"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto border-t border-white/10 p-4">
        <div className="mb-4 flex items-center gap-3 rounded-lg bg-white/5 p-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-cyan-500 text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {reviewer?.name ?? "Reviewer Account"}
            </p>
            <p className="text-xs text-slate-400 break-all">
              {reviewer?.email ?? "Loading..."}
            </p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-500 transition hover:bg-white/5 hover:text-white"
        >
          {isLoggingOut ?
            <LuRefreshCw className="h-4 w-4 animate-spin" />
            :
            <LuLogOut className="h-4 w-4" />
          }
          Sign out
        </button>
      </div>
    </div>
  );

  const PageHeader = ({
    title,
    description,
  }: {
    title: string;
    description: string;
  }) => (
    <div className="mb-7">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        {title}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );

  const StatCard = ({
    title,
    value,
    description,
    icon: Icon,
    iconClass,
  }: {
    title: string;
    value: number;
    description: string;
    icon: React.ElementType;
    iconClass: string;
  }) => (
    <Card className="border-slate-200 shadow-sm">
      <CardContent className="flex items-start justify-between p-5">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {description}
          </p>
        </div>
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );

  const StatusBadge = ({
    status,
  }: {
    status: AssignmentStatus;
  }) => {
    const styles: Record<AssignmentStatus, string> = {
      assigned: "bg-blue-50 text-blue-700",
      editor_assigned: "bg-indigo-50 text-indigo-700",
      under_review: "bg-amber-50 text-amber-700",
      reviews_completed: "bg-emerald-50 text-emerald-700",
      completed: "bg-green-50 text-green-700",
    };

    const labels: Record<AssignmentStatus, string> = {
      assigned: "Assigned",
      editor_assigned: "Editor Assigned",
      under_review: "Under Review",
      reviews_completed: "Reviews Completed",
      completed: "Completed",
    };

    return (
      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  const ReviewTable = ({
    items,
  }: {
    items: ReviewerAssignment[];
  }) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-190 text-left text-sm">
        <thead>
          <tr className="border-b bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <th className="px-5 py-4 font-semibold">Manuscript</th>
            <th className="px-5 py-4 font-semibold">Track</th>
            <th className="px-5 py-4 font-semibold">Deadline</th>
            <th className="px-5 py-4 font-semibold">Status</th>
            <th className="px-5 py-4 text-right font-semibold">
              Action
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">


          {items.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="px-5 py-12 text-center text-sm text-slate-500"
              >
                No reviews match your search.
              </td>
            </tr>
          ) : (
            assignments?.map((assignment) => (
              <tr
                key={assignment._id}
                className="transition hover:bg-slate-50/70"
              >
                <td className="max-w-[320px] px-5 py-4">
                  <p className="line-clamp-2 font-semibold text-slate-800">
                    {assignment.paper?.paperTitle}
                  </p>
                </td>

                <td className="max-w-45 px-5 py-4 text-xs text-slate-600">
                  {assignment.paper?.paperTrack}
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-600">
                  {assignment.reviewDeadline
                    ? new Date(assignment.reviewDeadline).toLocaleDateString("en-GB", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                    : "N/A"}
                </td>

                <td className="px-5 py-4">
                  <StatusBadge status={assignment.status} />
                </td>

                <td className="px-5 py-4 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openReview(assignment)}
                    className="gap-2"
                  >
                    View
                    <LuChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const renderOverview = () => (
    <>
      <PageHeader
        title="Reviewer Overview"
        description="Manage your manuscript assignments and review submissions."
      />

      {assignments === undefined ?
        (<p>Loading assignments...</p>)
        : assignments.length === 0 ?
          (
            <p>No papers have been assigned to you yet.</p>
          ) :
          (
            <div className="grid gap-4 tablet:grid-cols-2 2xl:grid-cols-3">
              <StatCard
                title="Assigned Papers"
                value={assignments.length}
                description="Your active assignments"
                icon={LuFileText}
                iconClass="bg-blue-50 text-blue-600"
              />
              <StatCard
                title="Pending Reviews"
                value={stats.pending}
                description="Awaiting your action"
                icon={LuClock3}
                iconClass="bg-amber-50 text-amber-600"
              />
              <StatCard
                title="Submitted Reviews"
                value={stats.submitted}
                description="Successfully completed"
                icon={LuCircleCheck}
                iconClass="bg-emerald-50 text-emerald-600"
              />
              {/* <StatCard
                title="New Invitations"
                value={stats.invitations}
                description="Awaiting your response"
                icon={LuCircleAlert}
                iconClass="bg-violet-50 text-violet-600"
              /> */}
            </div>)}

      <div className="mt-7 grid gap-6 2xl:grid-cols-3">
        <Card className="2xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">
                Recent Assignments
              </CardTitle>
              <CardDescription>
                Your latest assigned manuscripts
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("reviews")}
              className="text-cyan-700"
            >
              View all
              <LuChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <ReviewTable items={assignments?.slice(0, 3) ?? []} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Review Summary
            </CardTitle>
            <CardDescription>
              Your current review activity
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">

            <Separator />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <LuClock3 className="h-4 w-4" />
                </div>
                <span className="text-sm text-slate-600">
                  Awaiting action
                </span>
              </div>
              <span className="font-semibold">
                {stats.pending}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <LuCheck className="h-4 w-4" />
                </div>
                <span className="text-sm text-slate-600">
                  Completed
                </span>
              </div>
              <span className="font-semibold">
                {stats.submitted}
              </span>
            </div>

            <div className="rounded-lg border border-cyan-100 bg-cyan-50 p-3">
              <p className="text-xs leading-relaxed text-cyan-900">
                Please submit your reviews before their respective
                deadlines to help maintain the conference review
                schedule.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-base">
            Upcoming Deadlines
          </CardTitle>
          <CardDescription>
            Reviews that still require your attention
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {(assignments ?? []).filter((assignment) =>
            ["accepted", "in_progress"].includes(assignment.status)
          )
            .map((assignment) => (
              <div
                key={assignment._id}
                className="flex flex-col gap-3 rounded-lg border border-slate-100 p-4 tablet:flex-row tablet:items-center tablet:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                    <LuCalendarDays className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      {assignment.paper?.paperTitle}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Deadline: {assignment.reviewDeadline
                        ? new Date(assignment.reviewDeadline).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric"
                        })
                        : "N/A"
                      }
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openReview(assignment)}
                >
                  Continue review
                </Button>
              </div>
            ))}

          {stats.pending === 0 && (
            <p className="py-6 text-center text-sm text-slate-500">
              You have no pending reviews.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );

  const renderReviews = () => (
    <>
      <PageHeader
        title="My Reviews"
        description="View your manuscript assignments, respond to invitations and submit evaluations."
      />

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-center 2xl:justify-between">
            <div>
              <CardTitle className="text-base">
                Assigned Manuscripts
              </CardTitle>
              <CardDescription>
                {filteredReviews.length} manuscript(s) found
              </CardDescription>
            </div>

            <div className="flex flex-col gap-3 tablet:flex-row">
              <div className="relative">
                <LuSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(event) =>
                    setSearchQuery(event.target.value)
                  }
                  placeholder="Search manuscripts..."
                  className="pl-9 tablet:w-64"
                />
              </div>

              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger className="tablet:w-48">
                  <SelectValue placeholder="Filter status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    All statuses
                  </SelectItem>
                  <SelectItem value="invited">
                    Invitation pending
                  </SelectItem>
                  <SelectItem value="accepted">
                    Accepted
                  </SelectItem>
                  <SelectItem value="in_progress">
                    In progress
                  </SelectItem>
                  <SelectItem value="submitted">
                    Submitted
                  </SelectItem>
                  <SelectItem value="declined">
                    Declined
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ReviewTable items={filteredReviews} />
        </CardContent>
      </Card>
    </>
  );

  const renderProfile = () => (
    <>
      <PageHeader
        title="My Profile"
        description="View your reviewer account information."
      />

      <div className="grid gap-6 2xl:grid-cols-3">

        <Card className="2xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Account Information
            </CardTitle>
            <CardDescription>
              Your registered reviewer details
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 tablet:grid-cols-2">
            <div>
              <Label className="text-xs text-slate-500">
                Full name
              </Label>
              <p className="mt-2 text-sm font-medium">
                {reviewer?.name ?? "Loading..."}
              </p>
            </div>
            <div>
              <Label className="text-xs text-slate-500">
                Email address
              </Label>
              <p className="mt-2 text-sm font-medium">
                {reviewer?.email ?? "Loading..."}
              </p>
            </div>
            <div>
              <Label className="text-xs text-slate-500">
                Account role
              </Label>
              <p className="mt-2 text-sm font-medium capitalize">
                {reviewer?.role ?? "Loading..."}
              </p>
            </div>
            <div>
              <Label className="text-xs text-slate-500">
                Conference
              </Label>
              <p className="mt-2 text-sm font-medium">
                ICETIA 2027
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/admin/login/reviewer");
    }
  }, [isAuthenticated, isLoading, router]);


  if (!isAuthenticated || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07111f] text-white">
        <div className="text-center">
          <LuRefreshCw className="mx-auto h-7 w-7 animate-spin text-cyan-400" />
          <p className="mt-4 text-sm text-slate-300">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 2xl:block">
        <Sidebar />
      </aside>

      <div className="2xl:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 tablet:px-7">
          <div className="flex items-center gap-3">
            <Sheet
              open={mobileMenuOpen}
              onOpenChange={setMobileMenuOpen}
            >
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="2xl:hidden"
                >
                  <LuMenu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 border-0 bg-[#071B33] p-0"
              >
                <Sidebar />
              </SheetContent>
            </Sheet>

            <div>
              <p className="text-sm font-semibold text-slate-800">
                ICETIA 2027
              </p>
              <p className="text-xs text-slate-500">
                Reviewer Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Separator
              orientation="vertical"
              className="h-7"
            />

            <div className="hidden items-center gap-2 tablet:flex">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-cyan-100 text-xs text-cyan-800">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Reviewer
                </p>
                <p className="text-[10px] text-slate-500">
                  {reviewer?.name ?? "Loading..."}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] p-4 tablet:p-7">
          {activePage === "overview" && renderOverview()}
          {activePage === "reviews" && renderReviews()}
          {activePage === "profile" && renderProfile()}
        </main>
      </div>

      <Dialog
        open={reviewDialogOpen}
        onOpenChange={setReviewDialogOpen}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto tablet:max-w-3xl">
          {selectedAssignment && (
            <>
              <DialogHeader>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {/* <StatusBadge status={selectedReview.status} /> */}
                </div>

                <DialogTitle className="text-left text-lg leading-relaxed">
                  {selectedAssignment.paper?.paperTitle}
                </DialogTitle>

                <DialogDescription className="text-left">
                  {selectedAssignment.paper?.paperTrack}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                <div className="grid gap-3 rounded-lg bg-slate-50 p-4 tablet:grid-cols-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      Assigned date
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {selectedAssignment._creationTime
                        ? new Date(selectedAssignment._creationTime).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                        : "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">
                      Review deadline
                    </p>
                    <p className="mt-1 text-sm font-medium">
                      {selectedAssignment.reviewDeadline
                        ? new Date(selectedAssignment.reviewDeadline).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                        : "N/A"}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-slate-800">
                    Abstract
                  </h3>
                  <p className="text-sm leading-7 text-slate-600">
                    {selectedAssignment.paper?.abstract}
                  </p>
                </div>

                {/* <a
                  href={selectedAssignment.paper?.paperUrl ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex w-full tablet:w-auto items-center justify-center rounded-md border border-input px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground ${!selectedAssignment.paper?.paperUrl
                    ? "pointer-events-none opacity-50"
                    : ""
                    }`}
                  aria-disabled={!selectedAssignment.paper?.paperUrl}
                >
                  <LuArrowUpRight className="mr-2 h-4 w-4" />
                  View manuscript
                </a> */}

                {/* <Button
                  variant="outline"
                  className="w-full tablet:w-auto"
                  disabled={!selectedAssignment.paper?.paperUrl}
                  onClick={() => {
                    const fileUrl = selectedAssignment.paper?.paperUrl;

                    if (!fileUrl) return;

                    const link = document.createElement("a");
                    link.href = fileUrl;
                    link.download = `${selectedAssignment.paper?.paperTitle || "manuscript"}.pdf`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                >
                  <LuArrowDownToLine className="mr-2 h-4 w-4" />
                  Download manuscript
                </Button> */}

                <Button
                  variant="outline"
                  className="w-full tablet:w-auto"
                  disabled={!selectedAssignment.paper?.paperUrl}
                  onClick={async () => {
                    const fileUrl = selectedAssignment.paper?.paperUrl;

                    if (!fileUrl) return;

                    try {
                      const response = await fetch(fileUrl);

                      if (!response.ok) {
                        throw new Error("Failed to download manuscript");
                      }

                      const blob = await response.blob();
                      const blobUrl = window.URL.createObjectURL(blob);

                      const link = document.createElement("a");
                      link.href = blobUrl;
                      link.download = `${selectedAssignment.paper?.paperTitle || "manuscript"}.pdf`;

                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);

                      window.URL.revokeObjectURL(blobUrl);
                    } catch (error) {
                      console.error("Download error:", error);
                      toast.error("Unable to download manuscript.");
                    }
                  }}
                >
                  <LuArrowDownToLine className="mr-2 h-4 w-4" />
                  Download manuscript
                </Button>

                {["submitted", "under_review"].includes(
                  selectedAssignment.status
                ) && (
                    <>
                      <Separator />

                      <div>
                        <h3 className="mb-3 text-sm font-semibold text-slate-800">
                          Submit Your Evaluation
                        </h3>

                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label>
                              Overall recommendation
                            </Label>
                            <Select
                              value={recommendation}
                              onValueChange={(value) =>
                                setRecommendation(
                                  value as Recommendation
                                )
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select your recommendation" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="accept">
                                  Accept
                                </SelectItem>
                                <SelectItem value="minor_revision">
                                  Minor Revision
                                </SelectItem>
                                <SelectItem value="major_revision">
                                  Major Revision
                                </SelectItem>
                                <SelectItem value="reject">
                                  Reject
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>
                              Comments to the author
                            </Label>
                            <Textarea
                              rows={5}
                              value={commentsToAuthor}
                              onChange={(event) =>
                                setCommentsToAuthor(event.target.value)
                              }
                              placeholder="Provide constructive feedback, observations and suggestions for improvement..."
                            />
                            <p className="text-xs text-slate-400">
                              These comments may be shared with the author.
                            </p>
                          </div>

                          <div className="space-y-2">
                            <Label>
                              Confidential comments to the editor
                            </Label>
                            <Textarea
                              rows={4}
                              value={confidentialComments}
                              onChange={(event) =>
                                setConfidentialComments(
                                  event.target.value
                                )
                              }
                              placeholder="Provide confidential observations for the editor..."
                            />
                            <p className="text-xs text-slate-400">
                              These comments are only visible to the editorial team.
                            </p>
                          </div>

                          <Button
                            className="w-full bg-[#071B33] hover:bg-[#102d50]"
                            disabled={
                              !recommendation ||
                              !commentsToAuthor.trim()
                            }
                            onClick={() =>
                              setSubmissionDialogOpen(true)
                            }
                          >
                            <LuSend className="mr-2 h-4 w-4" />
                            Submit Review
                          </Button>
                        </div>
                      </div>
                    </>
                  )}

                {/* {selectedAssignment.status === "submitted" && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                    <div className="flex items-center gap-2 text-emerald-800">
                      <LuCircleCheck className="h-5 w-5" />
                      <p className="text-sm font-semibold">
                        Review submitted
                      </p>
                    </div>
                    <p className="mt-2 text-xs text-emerald-700">
                      Your evaluation has been recorded. Contact
                      the editorial team if you need to make a
                      correction.
                    </p>
                    {selectedAssignment.recommendation && (
                      <p className="mt-3 text-sm font-medium text-emerald-900">
                        Recommendation:{" "}
                        {selectedAssignment.recommendation.replace(
                          "_",
                          " "
                        )}
                      </p>
                    )}
                  </div>
                )} */}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setReviewDialogOpen(false)}
                >
                  Close
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={submissionDialogOpen}
        onOpenChange={setSubmissionDialogOpen}
      >
        <DialogContent className="tablet:max-w-md">
          <DialogHeader>
            <DialogTitle>Submit your review?</DialogTitle>
            <DialogDescription>
              Once submitted, your evaluation will be sent to the
              editorial team. You may not be able to edit it
              afterwards.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs text-slate-500">
              Your recommendation
            </p>
            <p className="mt-1 font-semibold capitalize text-slate-900">
              {recommendation.replace("_", " ")}
            </p>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setSubmissionDialogOpen(false)}
            >
              Go back
            </Button>
            <Button
              onClick={handleSaveReview}
              className="bg-[#071B33] hover:bg-[#102d50]"
            >
              <LuSend className="mr-2 h-4 w-4" />
              Confirm submission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
