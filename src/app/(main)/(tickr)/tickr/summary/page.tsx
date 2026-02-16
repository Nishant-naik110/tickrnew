"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ReportingToolTable from "@/components/mf/ReportingToolTable";
import { Maximize } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Eye, Pencil, Download, ListRestart, Trash2 } from "lucide-react";
import {
  useCreativeListTableApi,
  useFeedbackApi,
  useEditApi,
  useReviewersApi,
  useApproversApi,
  useTakeActionApi,
  useSPfiltersApi,
  useDeleteApi,
} from "../../hooks/usetickr";
import { Button } from "@/components/ui/button";
import { useDateRange } from "@/components/mf/DateRangeContext";
import { usePackage } from "@/components/mf/PackageContext";
import { FilterPill, FilterState } from "@/components/mf/Filters";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import ResizableTable from "@/components/mf/TableComponent";


type ModalType = "edit" | "review" | "approver" | "feedback" | "approve-reject" | null;

function Page() {
  const router = useRouter();
  const { selectedPackage } = usePackage();
  const { startDate, endDate } = useDateRange();

  const [searchTerm, setSearchTerm] = useState("");
   const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  // const [limit, setLimit] = useState(10);
const [recordLimit, setRecordLimit] = useState(10);
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [selectedFileType, setSelectedFileType] = useState<string>("all");
  const [selectedPlatform, setSelectedPlatform] = useState<string>("all");
  const [selectedPlacement, setSelectedPlacement] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [selectedAnalysis, setSelectedAnalysis] = useState<string>("all");

  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const openMedia = (url?: string) => {
    if (!url) return;
    setMediaUrl(url);
    setMediaOpen(true);
  };
  const closeMedia = () => {
    setMediaOpen(false);
    setMediaUrl(undefined);
  };

  const handleDownloadMedia = () => {
    if (!mediaUrl) {
      window.alert("No media available for download.");
      return;
    }

    // Direct download using the file URL
    const link = document.createElement("a");
    link.href = mediaUrl;
    link.download = mediaUrl.split('/').pop() || 'download';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
    }, 100);
  };

  const formatDate = (d?: string | Date | null) => {
    if (!d) return new Date().toISOString().split("T")[0];
    const dt = typeof d === "string" ? new Date(d) : new Date(d);
    if (Number.isNaN(dt.getTime())) return new Date().toISOString().split("T")[0];
    return dt.toISOString().split("T")[0];
  };
  const safeStartDate = formatDate(startDate);
  const safeEndDate = formatDate(endDate ?? startDate);

  const getFilterLabels = (filterData: FilterState | null | undefined): string[] => {
    if (!filterData) return [];
    const filters = filterData.filters || [];
    return filters.filter((f) => f.checked).map((f) => String(f.label ?? ""));
  };

  const tablePayload = useMemo(
    () => ({
      package_name: selectedPackage,
      start_date: safeStartDate,
      end_date: safeEndDate,
      record_limit: String(recordLimit),
      page_number: String(currentPage),
      brand: selectedBrand,
      platform: selectedPlatform,
      placement: selectedPlacement,
      status: selectedStatus,
      file_type: selectedFileType,
      analysis: selectedAnalysis,
      search_term: debouncedSearchTerm,
    }),
    [
      selectedPackage,
      safeStartDate,
      safeEndDate,
      recordLimit,
      currentPage,
      selectedBrand,
      selectedPlatform,
      selectedPlacement,
      selectedStatus,
      selectedFileType,
      selectedAnalysis,
      debouncedSearchTerm,
    ],
  );


  const { data: tabledata, isLoading: tableloading, isFetching: tableFetching, refetch: refetchTable } = useCreativeListTableApi(tablePayload);


  const tableRows = useMemo(() => {
    if (!tabledata) return [];
    if (Array.isArray(tabledata)) return tabledata;
    if (Array.isArray(tabledata.data)) return tabledata.data;
    if (Array.isArray(tabledata.rows)) return tabledata.rows;
    return [];
  }, [tabledata]);

  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [modalType, setModalType] = useState<ModalType>(null);


  const [editPayload, setEditPayload] = useState<{ current_status?: string }>({ current_status: "" });
  const [editEnabled, setEditEnabled] = useState(false);
  const { data: editdata, isLoading: editloading } = useEditApi(editPayload, editEnabled);

  // Reviewers
  const [reviewerPayload, setReviewerPayload] = useState<{ package_name?: string }>({ package_name: selectedPackage });
  const [reviewerEnabled, setReviewerEnabled] = useState(false);
  const { data: reviewdata, isLoading: reviewloading } = useReviewersApi(reviewerPayload, reviewerEnabled);

  // Approvers
  const [approverPayload, setApproverPayload] = useState<{ package_name?: string }>({ package_name: selectedPackage });
  const [approverEnabled, setApproverEnabled] = useState(false);
  const { data: approverdata, isLoading: approverloading } = useApproversApi(approverPayload, approverEnabled);

  // Feedback
  const [feedbackPayload, setFeedbackPayload] = useState<{ creative_id?: string }>({ creative_id: "" });
  const [feedbackEnabled, setFeedbackEnabled] = useState(false);
  const { data: feedbackData, isLoading: feedbackLoading } = useFeedbackApi(feedbackPayload, feedbackEnabled);

  // TAKE ACTION (submit)
  const [takeActionPayload, setTakeActionPayload] = useState<any>(null);
  const [takeActionEnabled, setTakeActionEnabled] = useState(false);
  const { data: takeActionData, isLoading: takeActionLoading } = useTakeActionApi(takeActionPayload ?? {}, takeActionEnabled);

  // local modal-specific states
  const [selectedReviewer, setSelectedReviewer] = useState<{ label?: string; value?: any } | null>(null);
  const [reviewerFeedbackText, setReviewerFeedbackText] = useState<string>("");
  const [selectedApprover, setSelectedApprover] = useState<{ label?: string; value?: any } | null>(null);
  const [approverFeedbackText, setApproverFeedbackText] = useState<string>("");
  const [takeActionFeedback, setTakeActionFeedback] = useState<string>("");
  const [selectedActionType, setSelectedActionType] = useState<"select" | "review" | "approver" | "approve-reject">("select");
  const [originalRowStatus, setOriginalRowStatus] = useState<string>("");
  const [selectedActionValue, setSelectedActionValue] = useState<string>("");

  //delete api
  const [deleteJobId, setDeleteJobId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [deletePayload, setDeletePayload] = useState<any>(null);
  const [deleteEnabled, setDeleteEnabled] = useState(false);

  const { data: deleteData, isLoading: deleteLoading, } = useDeleteApi(deletePayload ?? {}, deleteEnabled);

  useEffect(() => {
    if (!deleteEnabled) return;

    if (!deleteLoading && deleteData) {
      refetchTable();
      setDeleteEnabled(false);
      setDeleteOpen(false);
      setDeleteJobId(null);
    }
  }, [deleteLoading, deleteData, deleteEnabled, refetchTable]);


  useEffect(() => {
    setSearchTerm("");
    setDebouncedSearchTerm("");
    setCurrentPage(1);
  }, [selectedPackage, startDate, endDate]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 1500);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const STATUS_OPTIONS = useMemo(() => {
    const raw = Array.isArray(editdata?.data) ? editdata.data : [];
    return raw.map((i: any) => ({ label: i.label ?? String(i), value: i.value ?? i.label ?? String(i) }));
  }, [editdata]);

  const REVIEWER_OPTIONS = useMemo(() => {
    const raw = Array.isArray(reviewdata?.data) ? reviewdata.data : Array.isArray(reviewdata) ? reviewdata : [];
    return raw.map((r: any) => {
      const label = (r.Name && String(r.Name).trim()) || String(r.Email ?? r.email ?? r.name ?? r.label ?? "");
      const value = String(r.Email ?? r.email ?? r.id ?? r.value ?? label);
      return { label: label || value, value };
    });
  }, [reviewdata]);

  const APPROVER_OPTIONS = useMemo(() => {
    const raw = Array.isArray(approverdata?.data) ? approverdata.data : Array.isArray(approverdata) ? approverdata : [];
    return raw.map((r: any) => {
      const label = (r.Name && String(r.Name).trim()) || String(r.Email ?? r.email ?? r.name ?? r.label ?? "");
      const value = String(r.Email ?? r.email ?? r.id ?? r.value ?? label);
      return { label: label || value, value };
    });
  }, [approverdata]);

  const baseFilterPayload = useMemo(
    () => ({
      package_name: selectedPackage,
      start_date: safeStartDate,
      end_date: safeEndDate,
    }),
    [selectedPackage, safeStartDate, safeEndDate],
  );

  const { data: brandFilterData, refetch: refetchBrandFilters } = useSPfiltersApi(
    { ...baseFilterPayload, column_name: "Brand" },
    !!selectedPackage,
  );
  const { data: fileTypeFilterData, refetch: refetchFileTypeFilters } = useSPfiltersApi(
    { ...baseFilterPayload, column_name: "File Type" },
    !!selectedPackage,
  );
  const { data: platformFilterData, refetch: refetchPlatformFilters } = useSPfiltersApi(
    { ...baseFilterPayload, column_name: "Platform" },
    !!selectedPackage,
  );
  const { data: placementFilterData, refetch: refetchPlacementFilters } = useSPfiltersApi(
    { ...baseFilterPayload, column_name: "Placement" },
    !!selectedPackage,
  );
  const { data: statusFilterData, refetch: refetchStatusFilters } = useSPfiltersApi(
    { ...baseFilterPayload, column_name: "Status" },
    !!selectedPackage,
  );
  const { data: analysisFilterData, refetch: refetchAnalysisFilters } = useSPfiltersApi(
    { ...baseFilterPayload, column_name: "Analysis" },
    !!selectedPackage,
  );

  const brandOptions = useMemo(
    () =>
      (brandFilterData?.data ?? brandFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it.Brand ?? it),
        value: String(it.value ?? it.label ?? it.Brand ?? it),
      })),
    [brandFilterData],
  );

  const fileTypeOptions = useMemo(
    () =>
      (fileTypeFilterData?.data ?? fileTypeFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it.Type ?? it),
        value: String(it.value ?? it.label ?? it.Type ?? it),
      })),
    [fileTypeFilterData],
  );

  const platformOptions = useMemo(
    () =>
      (platformFilterData?.data ?? platformFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it.Platform ?? it),
        value: String(it.value ?? it.label ?? it.Platform ?? it),
      })),
    [platformFilterData],
  );

  const placementOptions = useMemo(
    () =>
      (placementFilterData?.data ?? placementFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it.Placement ?? it),
        value: String(it.value ?? it.label ?? it.Placement ?? it),
      })),
    [placementFilterData],
  );

  const statusOptions = useMemo(
    () =>
      (statusFilterData?.data ?? statusFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it.Status ?? it),
        value: String(it.value ?? it.label ?? it.Status ?? it),
      })),
    [statusFilterData],
  );

  const analysisOptions = useMemo(
    () =>
      (analysisFilterData?.data ?? analysisFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it.Analysis ?? it),
        value: String(it.value ?? it.label ?? it.Analysis ?? it),
      })),
    [analysisFilterData],
  );

  const brandFilters = useMemo(
    () =>
      brandOptions.map((opt) => ({
        label: opt.label,
        checked: selectedBrand === "all" || selectedBrand === opt.value,
      })),
    [brandOptions, selectedBrand],
  );

  const fileTypeFilters = useMemo(
    () =>
      fileTypeOptions.map((opt) => ({
        label: opt.label,
        checked: selectedFileType === "all" || selectedFileType === opt.value,
      })),
    [fileTypeOptions, selectedFileType],
  );

  const platformFilters = useMemo(
    () =>
      platformOptions.map((opt) => ({
        label: opt.label,
        checked: selectedPlatform === "all" || selectedPlatform === opt.value,
      })),
    [platformOptions, selectedPlatform],
  );

  const placementFilters = useMemo(
    () =>
      placementOptions.map((opt) => ({
        label: opt.label,
        checked: selectedPlacement === "all" || selectedPlacement === opt.value,
      })),
    [placementOptions, selectedPlacement],
  );

  const statusFilters = useMemo(
    () =>
      statusOptions.map((opt) => ({
        label: opt.label,
        checked: !selectedStatus || selectedStatus === opt.value,
      })),
    [statusOptions, selectedStatus],
  );

  const analysisFilters = useMemo(
    () =>
      analysisOptions.map((opt) => ({
        label: opt.label,
        checked: selectedAnalysis === "all" || selectedAnalysis === opt.value,
      })),
    [analysisOptions, selectedAnalysis],
  );

  function openModal(type: Exclude<ModalType, null>, row: any) {
    setEditingRow(row);
    setModalType(type);

    if (type === "review") {
      setReviewerPayload({ package_name: selectedPackage });
      setReviewerEnabled(true);
    } else if (type === "approver") {
      setApproverPayload({ package_name: selectedPackage });
      setApproverEnabled(true);
    } else if (type === "edit") {
      const originalStatus = row?.Status ?? row?.status ?? "";
      setOriginalRowStatus(originalStatus);
      setEditPayload({ current_status: originalStatus });
      setEditEnabled(true);
      setSelectedActionType("select");
      setSelectedActionValue("");
    } else if (type === "feedback") {
      setFeedbackPayload({ creative_id: row?.Creative_ID ?? row?.creative_id ?? "" });
      setFeedbackEnabled(true);
    }
  }

  function closeModal() {
    setModalType(null);
    setEditingRow(null);

    setEditEnabled(false);
    setReviewerEnabled(false);
    setApproverEnabled(false);
    setFeedbackEnabled(false);

    setSelectedReviewer(null);
    setReviewerFeedbackText("");
    setSelectedApprover(null);
    setApproverFeedbackText("");
    setTakeActionFeedback("");
    setSelectedActionType("select");
    setOriginalRowStatus("");
    setSelectedActionValue("");
  }

  useEffect(() => {
    if (!takeActionEnabled) return;
    if (!takeActionLoading && takeActionData) {
      // If API completed with data (not an error), refetch the table and all filter APIs
      // This handles responses like {"message":"Status updated successfully"}
      // If there's data, the API call was successful, so we should refresh everything
      refetchTable();
      refetchBrandFilters();
      refetchFileTypeFilters();
      refetchPlatformFilters();
      refetchPlacementFilters();
      refetchStatusFilters();
      refetchAnalysisFilters();

      setTakeActionEnabled(false);
      closeModal();
    }
  }, [takeActionLoading, takeActionData, takeActionEnabled, refetchTable, refetchBrandFilters, refetchFileTypeFilters, refetchPlatformFilters, refetchPlacementFilters, refetchStatusFilters, refetchAnalysisFilters]);

  function shouldShowActions(row: any): boolean {
    if (!row) return false;
    const truthy = (v: any) => {
      if (v === true) return true;
      if (v === false) return false;
      if (v === 1 || v === "1" || v === "true" || v === "True" || v === "yes" || v === "y") return true;
      return false;
    };
    const norm: any = {
      can_take_action: row.can_take_action ?? row.canTakeAction ?? row.actionable ?? row.action_available ?? row.actions_allowed ?? row.actionable_flag ?? row.can_act,
      actions: row.actions ?? row.Actions ?? row.allowed_actions ?? row.permitted_actions ?? row.allowedActions ?? row.allowedActionsList,
      permissions: row.permissions ?? row.permission ?? row.meta?.permissions ?? row.attributes?.permissions,
      allowed_actions: row.allowed_actions ?? row.allowedActions ?? row.meta?.allowed_actions ?? row.attributes?.allowed_actions,
      statusRaw: row.Status ?? row.status ?? row.state ?? row.workflow_state ?? "",
      meta: row.meta ?? row.attributes ?? {},
    };

    if (typeof norm.can_take_action === "boolean") return norm.can_take_action;
    if (norm.can_take_action !== undefined && truthy(norm.can_take_action)) return true;
    if (norm.can_take_action !== undefined && !truthy(norm.can_take_action)) return false;

    if (norm.permissions && typeof norm.permissions === "object") {
      for (const k of Object.keys(norm.permissions)) if (truthy(norm.permissions[k])) return true;
    }

    if (Array.isArray(norm.actions) && norm.actions.length > 0) return true;
    if (norm.actions && typeof norm.actions === "object" && Object.keys(norm.actions).length > 0) return true;

    if (norm.allowed_actions && typeof norm.allowed_actions === "object") {
      for (const k of Object.keys(norm.allowed_actions)) if (truthy(norm.allowed_actions[k])) return true;
    }

    const status = String(norm.statusRaw ?? "").trim().toLowerCase();
    const terminal = ["archived", "deleted", "completed", "approved", "rejected", "closed", "cancelled"];
    if (status && terminal.includes(status)) return false;
    const actionableStatuses = ["pending", "in_progress", "to_review", "needs_review", "ready", "open", "draft"];
    if (status && actionableStatuses.includes(status)) return true;

    if (norm.meta && typeof norm.meta === "object") {
      const hintKeys = ["actionable", "can_take_action", "canAct", "permitted_actions", "allowed_actions"];
      for (const k of hintKeys) {
        if (norm.meta[k] !== undefined && truthy(norm.meta[k])) return true;
      }
    }

    return true;
  }

  async function handleOpenDetails(row: any) {
    const jobId = row.Creative_ID ?? row.job_id ?? "";
    if (!jobId) return;
    // const pkg = encodeURIComponent(row.Package ?? row.package ?? selectedPackage);
    const job = encodeURIComponent(jobId);
    const brand = encodeURIComponent(Array.isArray(row.Brand) ? row.Brand[0] : row.Brand ?? "");
    const platform = encodeURIComponent(Array.isArray(row.Platform) ? row.Platform[0] : row.Platform ?? "");
    const placement = encodeURIComponent(Array.isArray(row.Placement) ? row.Placement[0] : row.Placement ?? "");
    router.push(`/case-details?job_id=${job}&brand=${brand}&platform=${platform}&placement=${placement}`);
  }

  function submitViaHook(payload: any, source: "review" | "approver" | "takeAction" = "takeAction") {
    setTakeActionPayload(payload);
    setTakeActionEnabled(true);
  }

  function buildActionPayloadSimple({
    creativeId,
    action,
    reviewerEmail,
    reviewerName,
    approverEmail,
    approverName,
    feedback,
  }: {
    creativeId: string;
    action: string;
    reviewerEmail?: string;
    reviewerName?: string;
    approverEmail?: string;
    approverName?: string;
    feedback?: string;
  }) {
    const creator_email = (editingRow?.creator_email ?? editingRow?.creatorEmail ?? editingRow?.creator ?? "") as string;
    const creator_name = (editingRow?.creator_name ?? editingRow?.creatorName ?? editingRow?.creator ?? "") as string;

    const payload = {
      creative_id: String(creativeId ?? ""),
      action: String(action ?? ""),
      package_name: selectedPackage,
      creator_email: String(creator_email ?? ""),
      creator_name: String(creator_name ?? ""),
      reviewer_email: String(reviewerEmail ?? ""),
      reviewer_name: String(reviewerName ?? ""),
      approver_email: String(approverEmail ?? ""),
      approver_name: String(approverName ?? ""),
      feedback: String(feedback ?? ""),
      status: "",
    };

    return payload;
  }


  async function handleSubmitSendForReview() {
    const creativeId = editingRow?.Creative_ID ?? editingRow?.creative_id ?? "";
    const payload = buildActionPayloadSimple({
      creativeId,
      action: "Send for Review",
      reviewerEmail: selectedReviewer?.value ?? "",
      reviewerName: selectedReviewer?.label ?? "",
      feedback: reviewerFeedbackText ?? "",
    });
    submitViaHook(payload, "review");
  }

  async function handleSubmitSendToApproval() {
    const creativeId = editingRow?.Creative_ID ?? editingRow?.creative_id ?? "";
    const payload = buildActionPayloadSimple({
      creativeId,
      action: "Send for Approval",
      reviewerEmail: selectedReviewer?.value ?? "",
      reviewerName: selectedReviewer?.label ?? "",
      approverEmail: selectedApprover?.value ?? "",
      approverName: selectedApprover?.label ?? "",
      feedback: approverFeedbackText ?? "",
    });
    submitViaHook(payload, "approver");
  }

  async function handleSubmitApprove() {
    const creativeId = editingRow?.Creative_ID ?? editingRow?.creative_id ?? "";
    const payload = buildActionPayloadSimple({
      creativeId,
      action: "Approve",
      feedback: takeActionFeedback ?? "",
    });
    submitViaHook(payload, "takeAction");
  }

  async function handleSubmitReject() {
    const creativeId = editingRow?.Creative_ID ?? editingRow?.creative_id ?? "";
    const payload = buildActionPayloadSimple({
      creativeId,
      action: "Reject",
      feedback: takeActionFeedback ?? "",
    });
    submitViaHook(payload, "takeAction");
  }

  const columns: Column<Record<string, any>>[] = [
    { title: "Creative ID", key: "Creative_ID" },
    {
      title: "Name",
      key: "Name",
      render: (row: any) => {
        const name = row?.Name ?? row?.name ?? "";

        const isDashFromBackend = name === "-";

        return (
          <div
            className={
              isDashFromBackend
                ? "flex justify-center text-gray-400 text-base font-medium"
                : "text-left"
            }
          >
            {name}
          </div>
        );
      },
    },
    { title: "Created Date", key: "Created_Date" },
    { title: "Creative File Type", key: "Type" },
    { title: "Brands/Groups", key: "Brand" },
    { title: "Platform", key: "Platform" },
    { title: "Placement", key: "Placement" },
    { title: "Validation Status", key: "Status" },
    { title: "Creative Author", key: "creator_name" },
    { title: "Text/Caption", key: "Text" },
    { title: "Reviewer", key: "reviewer_name" },
    { title: "Approver", key: "approver_name" },
    { title: "Rejected By", key: "rejected_by" },
    { title: "Creative version", key: "Creative_Version" },
    {
      title: "Feedback",
      key: "Feedback",
      render: (row) => {
        const hasFeedback = Array.isArray(row?.Feedback) && row.Feedback.length > 0;
        if (!hasFeedback) return <span className="text-gray-400">No Feedback</span>;
        return (
          <button
            onClick={(e) => {
              e.stopPropagation();
              openModal("feedback", row);
            }}
            className="text-primary underline cursor-pointer"
          >
            View Feedback
          </button>
        );
      },
    },
    {
      title: "Action",
      key: "Action",
      render: (c: any) => {
        const url = c.File_link ?? c.file_url ?? c.File_link_url ?? c.image_url ?? c.url ?? "";

        const isActionObj = c.isAction ?? c.actionFlags ?? {};
        const truthy = (v: any) => {
          if (v === true) return true;
          if (v === 1 || v === "1" || String(v).toLowerCase() === "true") return true;
          return false;
        };
        const canView = truthy(isActionObj.view);
        const canEdit = truthy(isActionObj.edit);
        const canRevalidate = truthy(isActionObj.revalidate);
        const canDownload = truthy(isActionObj.download);

        const getIconClassName = (baseClass: string, allowed: boolean) => {
          if (!allowed) {
            return `${baseClass} text-gray-400 cursor-not-allowed`;
          }
          return `${baseClass} cursor-pointer hover:scale-125 transition-transform`;
        };

        const handleClick = (e: React.MouseEvent, allowed: boolean, handler: () => void) => {
          e.stopPropagation();
          if (!allowed) return;
          handler();
        };
        const canDelete = truthy(isActionObj.delete);
        return (
          <div className="overflow-visible">
            <Popover>
              <PopoverTrigger asChild>
                <div className="inline-flex items-center gap-1 p-2 text-sm text-primary">
                  <div title="Preview">
                    <Maximize
                      className="w-4 h-4 cursor-pointer hover:scale-125 transition-transform"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (url) openMedia(url);
                      }}
                    />
                  </div>

                  <div title="View Details">
                    <Eye
                      className={getIconClassName("w-4 h-4", canView)}
                      onClick={(e) => {
                        handleClick(e, canView, async () => {
                          await handleOpenDetails(c);
                        });
                      }}
                    />
                  </div>

                  <div title="Edit">
                    <Pencil
                      className={getIconClassName("w-4 h-4", canEdit)}
                      onClick={(e) => {
                        handleClick(e, canEdit, () => {
                          openModal("edit", c);
                        });
                      }}
                    />
                  </div>

                  <div title="Re-validate Creative">
                    <ListRestart
                      className={getIconClassName("w-4 h-4", canRevalidate)}
                      onClick={(e) => {
                        handleClick(e, canRevalidate, () => {
                          const jobId = c.Creative_ID ?? c.creative_id ?? "";
                          if (jobId) {
                            router.push(`/tickr/validate-creative?parent_job_id=${jobId}`);
                          }
                        });
                      }}
                    />
                  </div>

                  <div title="Download PDF" className="">
                    <Download
                      className={getIconClassName("w-4 h-4", canDownload)}
                      onClick={(e) => {
                        handleClick(e, canDownload, () => {
                          const pdfUrl = c.download_pdf ?? c.downloadPdf ?? c.Download_PDF ?? "";
                          if (pdfUrl) {
                            window.open(pdfUrl, "_blank", "noopener,noreferrer");
                          }
                        });
                      }}
                    />
                  </div>
                  <div title="Delete Creative">
                    <Trash2
                      className={
                        canDelete
                          ? "w-4 h-4 text-primary cursor-pointer hover:scale-125 transition-transform"
                          : "w-4 h-4 text-gray-400 cursor-not-allowed"
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!canDelete) return;

                        setDeleteJobId(c.Creative_ID);
                        setDeleteOpen(true);
                      }}
                    />
                  </div>


                </div>
              </PopoverTrigger>
              <PopoverContent className="hidden" />
            </Popover>
          </div>
        );
      },
    },
  ];



  const renderMediaModal = () => {
    if (!mediaOpen || !mediaUrl) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/60" onClick={() => closeMedia()} />
        <div className="relative z-10 max-w-[95%] max-h-[95%] w-full rounded bg-white p-3">
          <Button
            onClick={() => closeMedia()}
            className="absolute right-3 top-3 z-20 rounded-lg bg-transparent text-black hover:bg-gray-100 p-1"
            aria-label="Close"
            variant="outline"
          >
            ✕
          </Button>
          <div className="flex items-start justify-center gap-4 w-full h-full">
            {(() => {
              const url = mediaUrl || "";
              const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
              const isVideo = ["mp4", "mov", "mkv", "webm", "avi", "mpeg"].includes(ext);
              return (
                <>
                  {isVideo ? (
                    <video src={url} controls className="max-w-full max-h-[80vh] rounded" autoPlay />
                  ) : (
                    <img src={url} alt="preview" className="max-w-full max-h-[80vh] object-contain rounded" />
                  )}
                  {/* <Button
                    
                    className="rounded-lg bg-transparent hover:bg-gray-100 p-2 mt-0"
                    aria-label="Download"
                    
                  > */}
                    <Download 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadMedia();
                    }}
                    // title="Download"
                    className="w-6 h-6 text-primary mt-2" />
                  {/* </Button> */}
                </>
              );
            })()}
          </div>
        </div>
      </div>
    );
  };

    const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleLimitChange = (limit: number) => {
    setRecordLimit(limit);
    setCurrentPage(1);
  };

  return (
    <div className="bg-grey-700 p-2">
      <div className="w-full max-w-full gap-2 bg-white p-2 rounded shadow dark:bg-gray-900">
        <div className="">
          <FilterPill
            id="brand"
            title="Brands"
            filters={brandFilters}
            loading={!brandFilterData}
            isSearchable={true}
            onSubmit={(_id: string, data: FilterState) => {
              const labels = getFilterLabels(data);
              if (labels.length === 0 || labels.length === brandOptions.length) {
                setSelectedBrand("all");
              } else {
                const values = labels.map((label) => {
                  const match = brandOptions.find(
                    (o) => o.label.toLowerCase() === label.toLowerCase(),
                  );
                  return match?.value ?? label;
                });
                setSelectedBrand(values.join(","));
              }
              setCurrentPage(1);
            }}
          />

          <FilterPill
            id="fileType"
            title="File Type"
            filters={fileTypeFilters}
            loading={!fileTypeFilterData}
            isSearchable={true}
            onSubmit={(_id: string, data: FilterState) => {
              const labels = getFilterLabels(data);
              if (labels.length === 0 || labels.length === fileTypeOptions.length) {
                setSelectedFileType("all");
              } else {
                const values = labels.map((label) => {
                  const match = fileTypeOptions.find(
                    (o) => o.label.toLowerCase() === label.toLowerCase(),
                  );
                  return match?.value ?? label;
                });
                setSelectedFileType(values.join(","));
              }
              setSelectedPlatform("all");
              setSelectedPlacement("all");
              setCurrentPage(1);
            }}
          />

          <FilterPill
            id="platform"
            title="Platform"
            filters={platformFilters}
            loading={!platformFilterData}
            isSearchable={true}
            onSubmit={(_id: string, data: FilterState) => {
              const labels = getFilterLabels(data);
              if (labels.length === 0 || labels.length === platformOptions.length) {
                setSelectedPlatform("all");
              } else {
                const values = labels.map((label) => {
                  const match = platformOptions.find(
                    (o) => o.label.toLowerCase() === label.toLowerCase(),
                  );
                  return match?.value ?? label;
                });
                setSelectedPlatform(values.join(","));
              }
              setSelectedPlacement("all");
              setCurrentPage(1);
            }}
          />

          <FilterPill
            id="placement"
            title="Placement"
            filters={placementFilters}
            loading={!placementFilterData}
            isSearchable={true}
            onSubmit={(_id: string, data: FilterState) => {
              const labels = getFilterLabels(data);
              if (labels.length === 0 || labels.length === placementOptions.length) {
                setSelectedPlacement("all");
              } else {
                const values = labels.map((label) => {
                  const match = placementOptions.find(
                    (o) => o.label.toLowerCase() === label.toLowerCase(),
                  );
                  return match?.value ?? label;
                });
                setSelectedPlacement(values.join(","));
              }
              setCurrentPage(1);
            }}
          />

          <FilterPill
            id="status"
            title="Status"
            filters={statusFilters}
            loading={!statusFilterData}
            isSearchable={true}
            onSubmit={(_id: string, data: FilterState) => {
              const labels = getFilterLabels(data);
              if (labels.length === 0 || labels.length === statusOptions.length) {
                setSelectedStatus("");
              } else {
                const values = labels.map((label) => {
                  const match = statusOptions.find(
                    (o) => o.label.toLowerCase() === label.toLowerCase(),
                  );
                  return match?.value ?? label;
                });
                setSelectedStatus(values.join(","));
              }
              setCurrentPage(1);
            }}
          />
        </div>
      </div>
      <div className="w-full max-w-full dark:bg-gray-900 bg-white rounded-lg shadow mr-4 mt-2">
        <ResizableTable
          columns={columns}
          data={tableRows}
          isLoading={tableloading || tableFetching}
          isSearchable={true}
            onSearch={(searchTerm: string) => {
              setSearchTerm(searchTerm || "");
            }}
          onLimitChange={handleLimitChange}
          onPageChange={handlePageChange}
          pageNo={currentPage}
          totalPages={tabledata?.Total_pages}
          containerHeight={550}
          emptyStateMessage="No data found!"
          isPaginated={true}
          totalRecords={tabledata?.Total_records}
          limit={recordLimit}
        />

        {renderMediaModal()}

        {modalType === "feedback" && editingRow && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
            <div className="absolute inset-0 bg-black/60" onClick={() => closeModal()} />
            <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Feedback</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {editingRow?.Creative_ID ?? editingRow?.creative_id ?? "Selected creative"}
                  </p>
                </div>
                <Button
                  onClick={() => closeModal()}
                  disabled={takeActionLoading}
                  className="rounded-full bg-transparent text-gray-500 hover:bg-gray-100 px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Close"
                  variant="outline"
                >
                  ✕
                </Button>
              </div>

              <div className="px-5 py-4 max-h-[60vh] overflow-y-auto space-y-3">
                {feedbackLoading ? (
                  <div className="py-10 text-center text-sm text-gray-500">Loading feedback…</div>
                ) : !feedbackData || !Array.isArray(feedbackData.data) || feedbackData.data.length === 0 ? (
                  <div className="py-8 text-center text-sm text-gray-500">
                    No feedback available for this creative.
                  </div>
                ) : (
                  feedbackData.data.map((f: any, i: number) => (
                    <div
                      key={i}
                      className="rounded-xl border border-gray-100 bg-gray-50/60 px-4 py-3 shadow-md"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-primary/10 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                              {f.status ?? "Feedback"}
                            </span>
                            {f.date && (
                              <span className="text-[11px] text-gray-400 px-2">
                                {f.date}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            From{" "}
                            <span className="font-medium text-gray-700">
                              {f.from ?? f.creator_name ?? "—"}
                            </span>{" "}
                            to{" "}
                            <span className="font-medium text-gray-700">
                              {f.to ?? "—"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-2 rounded-lg bg-white px-3 py-2 text-sm text-gray-800 whitespace-pre-wrap">
                        {f.feedback ?? "—"}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex justify-end border-t border-gray-100 px-5 py-1">
                <Button
                  onClick={() => closeModal()}
                  className="bg-primary text-white hover:bg-primary-600 px-4 py-2 rounded-lg"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        {modalType === "edit" && editingRow && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6">
            <div className="absolute inset-0 bg-black/60" onClick={() => closeModal()} />
            <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white shadow-xl">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <div className="flex items-center justify-center p-2 gap-2">
                <div className="h-6 w-1 bg-gradient-to-b from-primary to-secondary rounded-full dark:from-primary dark:to-white" />
                  <h2 className="text-subHeader font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent dark:text-white dark:bg-none">
                    Take Action
                 </h2>
            <div className="h-6 w-1 bg-gradient-to-b from-secondary to-primary rounded-full dark:from-white dark:to-primary" />
            </div>
                <Button
                  onClick={() => closeModal()}
                  disabled={takeActionLoading}
                  className="rounded-full bg-transparent text-gray-500 hover:bg-gray-100 px-2 py-1 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Close"
                  variant="outline"
                >
                  ✕
                </Button>
              </div>

              <div className="px-5 py-4 space-y-4 max-h-[60vh] overflow-y-auto">
                <div>
                  <label className="block text-sm font-medium mb-2 text-gray-800">Select Action</label>
                  <Select
                    value={selectedActionValue}
                    onValueChange={(val: string) => {
                      setSelectedActionValue(val);
                      const lowered = String(val ?? "").toLowerCase();
                      if (lowered.includes("approve") || lowered.includes("reject")) {
                        setSelectedActionType("approve-reject");
                      } else if (lowered.includes("review")) {
                        setSelectedActionType("review");
                        setReviewerPayload({ package_name: selectedPackage });
                        setReviewerEnabled(true);
                      } else if (lowered.includes("approval")) {
                        setSelectedActionType("approver");
                        setApproverPayload({ package_name: selectedPackage });
                        setApproverEnabled(true);
                      } else {
                        setSelectedActionType("select");
                      }
                    }}
                  >
                    <SelectTrigger className="rounded-xl w-full data-[state=open]:border-gray-600 data-[state=open]:ring-1 data-[state=open]:ring-gray-600">
                      <SelectValue placeholder={editloading ? "Loading..." : selectedActionValue ? "" : "Select Action"} />
                    </SelectTrigger>
                    <SelectContent>
                      {editloading ? (
                        <div className="p-2 text-gray-500 text-sm">Loading...</div>
                      ) : STATUS_OPTIONS.length === 0 ? (
                        <div className="p-2 text-gray-500 text-sm">No actions</div>
                      ) : (
                        STATUS_OPTIONS.map((opt: any) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {selectedActionType === "review" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Select Reviewer</label>
                      <Select
                        value={selectedReviewer?.value ?? ""}
                        onValueChange={(v: string) => {
                          const sel =
                            REVIEWER_OPTIONS.find((o: any) => String(o.value) === String(v)) ?? null;
                          setSelectedReviewer(sel);
                        }}
                      >
                        <SelectTrigger className="rounded-xl w-full data-[state=open]:border-gray-600 data-[state=open]:ring-1 data-[state=open]:ring-gray-600">
                          <SelectValue
                            placeholder={reviewloading ? "Loading..." : "Select Reviewer"}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {reviewloading ? (
                            <div className="p-2 text-sm text-gray-500">Loading...</div>
                          ) : REVIEWER_OPTIONS.length === 0 ? (
                            <div className="p-2 text-sm text-gray-500">No reviewers</div>
                          ) : (
                            REVIEWER_OPTIONS.map((opt: any) => (
                              <SelectItem key={String(opt.value)} value={String(opt.value)}>
                                {opt.label}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Feedback</label>
                      <textarea
                        value={reviewerFeedbackText}
                        onChange={(e) => setReviewerFeedbackText(e.target.value)}
                        rows={4}
                        className="w-full rounded-xl border px-3 py-2 text-sm"
                        placeholder="Write feedback (optional)"
                      />
                    </div>
                  </div>
                )}

                {selectedActionType === "approver" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium mb-2">Select Approver</label>
                      <Select
                        value={selectedApprover?.value ?? ""}
                        onValueChange={(v: string) => {
                          const sel =
                            APPROVER_OPTIONS.find((o: any) => String(o.value) === String(v)) ??
                            null;
                          setSelectedApprover(sel);
                        }}
                      >
                        <SelectTrigger className="w-full data-[state=open]:border-gray-600 data-[state=open]:ring-1 data-[state=open]:ring-gray-600 rounded-xl">
                          <SelectValue
                            placeholder={approverloading ? "Loading..." : "Select Approver"}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {approverloading ? (
                            <div className="p-2 text-sm text-gray-500">Loading...</div>
                          ) : APPROVER_OPTIONS.length === 0 ? (
                            <div className="p-2 text-sm text-gray-500">No approvers</div>
                          ) : (
                            APPROVER_OPTIONS.map((opt: any) => (
                              <SelectItem key={String(opt.value)} value={String(opt.value)}>
                                {opt.label}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Feedback</label>
                      <textarea
                        value={approverFeedbackText}
                        onChange={(e) => setApproverFeedbackText(e.target.value)}
                        rows={4}
                        className="w-full rounded-xl border px-3 py-2 text-sm"
                        placeholder="Write feedback (optional)"
                      />
                    </div>
                  </div>
                )}

                {selectedActionType === "approve-reject" && (
                  <div className="space-y-3 rounded-xl">
                    <div>
                      <label className="block text-sm font-medium mb-2">Feedback</label>
                      <textarea
                        rows={4}
                        value={takeActionFeedback}
                        onChange={(e) => setTakeActionFeedback(e.target.value)}
                        className="w-full rounded-xl border px-3 py-2 text-sm"
                        placeholder="Write feedback (optional)"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 px-5 py-3">
                <Button
                  className="bg-transparent hover:bg-gray-100 px-4 py-2 rounded-lg"
                  onClick={() => closeModal()}
                >
                  Cancel
                </Button>
                {selectedActionType === "review" && (
                  <Button
                    className=""
                    onClick={async () => {
                      await handleSubmitSendForReview();
                    }}
                  >
                    {takeActionLoading ? "Processing..." : "Save Changes"}
                  </Button>
                )}
                {selectedActionType === "approver" && (
                  <Button
                    className=""
                    onClick={async () => {
                      await handleSubmitSendToApproval();
                    }}
                  >
                    {takeActionLoading ? "Processing..." : "Save Changes"}
                  </Button>
                )}
                {selectedActionType === "approve-reject" && (
                  <Button
                    className=""
                    onClick={async () => {
                      const chosen = String(selectedActionValue ?? "").toLowerCase();
                      if (chosen.includes("approve")) {
                        await handleSubmitApprove();
                      } else if (chosen.includes("reject")) {
                        await handleSubmitReject();
                      }
                    }}
                    disabled={takeActionLoading}
                  >
                    {takeActionLoading
                      ? "Processing..."
                      : String(selectedActionValue ?? "")
                        .toLowerCase()
                        .includes("approve")
                        ? "Approve"
                        : "Reject"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
  <DialogContent className="sm:max-w-md">
    <DialogHeader>
      <DialogTitle className="text-dark">
        Delete Creative?
      </DialogTitle>
      <DialogDescription>
        This action cannot be undone. The creative will be permanently removed.
      </DialogDescription>
    </DialogHeader>

    <DialogFooter className="flex justify-end gap-2">
      <Button
        // variant="ghost"
        className="bg-primary border-none"
        onClick={() => {
          setDeleteOpen(false);
          setDeleteJobId(null);
        }}
      >
        Cancel
      </Button>

      <Button
      // className="rounded-xl"
        // variant="destructive"
        disabled={deleteLoading}
        onClick={() => {
          setDeletePayload({
            package_name: selectedPackage,
            job_id: deleteJobId,
          });
          setDeleteEnabled(true);
        }}
      >
        {deleteLoading ? "Deleting..." : "Delete"}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

    </div>
  );
}


export default Page;



