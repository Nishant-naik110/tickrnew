"use client";
import React, { useEffect, useMemo, useState, useRef } from "react";
import { Check, X, Download, Loader2, ArrowLeft } from "lucide-react";
import { MFSingleSelect } from "@/components/mf/MFSingleSelect";
import RadialBars from "@/components/mf/charts/RadialChart";
import { Button } from "@/components/ui/button";
import StatCard from "@/components/ui/statCard";
import { Skeleton } from "@/components/v2/skeleton";
import { StatsCardsSkeleton, RadialChartSkeleton } from "@/components/v2/chartskeleton";
import AttractiveCard, { StatCardItem, StatsData } from "@/components/ui/attractive-card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useCaseDetailsApi, useReValidateApi, useSaveChangesApi, useVersionApi } from "../hooks/usetickr";
import { useRouter, useSearchParams } from "next/navigation";
import { usePackage } from "@/components/mf/PackageContext";


import StatCard2 from "@/components/ui/statsCard2";

export default function CaseStudyPage() {
  const router = useRouter();
  const { selectedPackage } = usePackage()
  const searchparams = useSearchParams();
  const jobId = searchparams.get("job_id");
  const brand = searchparams.get("brand");
  const platform = searchparams.get("platform");
  const placement = searchparams.get("placement");

  const prevEffectiveJobIdRef = useRef<string | null>(null);

  const DEFAULT_TABS = ["ASCI Guidelines", "Platform Best Practices", "Greenwashing"];

  const [selectedCard, setSelectedCard] = useState<any>(null);
  const [filter, setFilter] = useState<"all" | "compliance" | "non-compliance">("all");
  const [activeTab, setActiveTab] = useState<string>(DEFAULT_TABS[0]);

  const [overrides, setOverrides] = useState<Record<string, { tick: string; manually_approved?: boolean }>>({});

  const [savePayload, setSavePayload] = useState<any>({});
  // const [saveCounter, setSaveCounter] = useState<number>(0);

  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingSavePayload, setPendingSavePayload] = useState<any>(null);
  const [saveActionType, setSaveActionType] = useState<"approve" | "reject" | null>(null);

  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [selectedVersionJobId, setSelectedVersionJobId] = useState<string | null>(null);
  
  // Refs for measuring tab widths
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tabsContainerRef = useRef<HTMLDivElement | null>(null);
  const [toggleStyle, setToggleStyle] = useState<{ width: number; left: number }>({ width: 0, left: 0 });

  const openMedia = (url?: string) => {
    if (!url) return;
    setMediaUrl(url);
    setMediaOpen(true);
  };
  const closeMedia = () => {
    setMediaOpen(false);
    setMediaUrl(undefined);
  };

  const complianceValue = filter === "all" ? "all" : filter === "compliance" ? true : false;

  // Use selected version's job_id if selected, otherwise use original jobId
  const effectiveJobId = selectedVersionJobId || jobId;


  // Memoize casePayload to ensure React Query sees a stable object reference
  // This prevents unnecessary re-renders and duplicate API calls
  const casePayload = useMemo(() => ({
    job_id: effectiveJobId,
    package_name: selectedPackage,
    brand: brand ?? "",
    platform: platform ?? "",
    placement: placement ?? "",
    compliance: complianceValue
  }), [effectiveJobId, selectedPackage, brand, platform, placement, complianceValue]);

  const { data: hookDataRaw, isLoading: hookLoading, refetch: refetchtickapi } = useCaseDetailsApi(casePayload, !!effectiveJobId);
  const revalidatePayload = { job_id: jobId, package_name: selectedPackage };
  const { data: revalidatedata, isLoading: revalidateloading, refetch: revalidateRefetch } = useReValidateApi(revalidatePayload, false);

  const {
    data: savedata,
    isLoading: saveloading,
  } = useSaveChangesApi(savePayload, !!savePayload?.job_id);

  const hookData = useMemo(() => {
    if (!hookDataRaw) return null;

    const data = (hookDataRaw as any).data && typeof (hookDataRaw as any).data === "object"
      ? (hookDataRaw as any).data
      : hookDataRaw;

    if (data && effectiveJobId) {
      const dataJobId = data.job_id ?? data.Job_ID ?? data.jobId ?? null;
      if (dataJobId && dataJobId !== effectiveJobId) {
        return null;
      }
    }

    return data;
  }, [hookDataRaw, effectiveJobId]);

  const casedata = hookData;

  const parentJobIdFromResponse = useMemo(() => {
    if (!casedata) return null;

    const parentId =
      casedata?.parent_job_id ??
      null;

    return parentId || effectiveJobId || jobId || null;
  }, [casedata, effectiveJobId, jobId]);



  const versionPayload = useMemo(() => ({
    package_name: selectedPackage,
    parent_job_id: parentJobIdFromResponse
  }), [selectedPackage, parentJobIdFromResponse]);

  const shouldFetchVersions = !!(parentJobIdFromResponse);
  const { data: versionData, isLoading: versionLoading } = useVersionApi(versionPayload, shouldFetchVersions);

  const dynamicTabs = useMemo(() => {
    const tabsObj = casedata?.Tabs ?? casedata?.tabs ?? {};
    const keys = Object.keys(tabsObj ?? {});
    return keys.length > 0 ? keys : DEFAULT_TABS;
  }, [casedata]);

  useEffect(() => {
    if (!savedata) return;

    const ok =
      savedata.status === "success" ||
      savedata.ok === true ||
      savedata?.data?.success === true;

    if (ok) {
      setOverrides({});

      setSavePayload({});

      refetchtickapi();
    }
  }, [savedata, refetchtickapi]);


  useEffect(() => {
    if (!dynamicTabs.includes(activeTab)) {
      setActiveTab(dynamicTabs[0]);
    }
  }, [dynamicTabs]);

  // Update toggle position and width when activeTab or dynamicTabs change
  useEffect(() => {
    const updateTogglePosition = () => {
      const activeIndex = dynamicTabs.indexOf(activeTab);
      if (activeIndex === -1 || !tabsContainerRef.current) return;

      const containerRect = tabsContainerRef.current.getBoundingClientRect();
      const activeTabElement = tabRefs.current[activeTab];
      
      if (!activeTabElement) return;

      // Get position relative to container
      const activeTabRect = activeTabElement.getBoundingClientRect();
      const relativeLeft = activeTabRect.left - containerRect.left;
      const activeTabWidth = activeTabRect.width;
      
      setToggleStyle({
        width: activeTabWidth,
        left: relativeLeft,
      });
    };

    // Small delay to ensure DOM is updated
    const timeoutId = setTimeout(updateTogglePosition, 0);
    
    // Also update on window resize and when tabs change
    window.addEventListener('resize', updateTogglePosition);
    
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', updateTogglePosition);
    };
  }, [activeTab, dynamicTabs]);

  useEffect(() => {
    prevEffectiveJobIdRef.current = effectiveJobId;
  }, [effectiveJobId]);

  useEffect(() => {
    if (effectiveJobId && filter) {
      refetchtickapi();
    }
  }, [filter]);


  const tabsObj = casedata?.Tabs ?? casedata?.tabs ?? {};
  const activeTabData = Array.isArray(tabsObj?.[activeTab]) ? tabsObj[activeTab] : [];

  const entryStatus = (entry: any) => {
    const tickRaw = (entry?.tick ?? entry?.status ?? "")?.toString().toLowerCase();
    const mvRaw = (entry?.model_value ?? "")?.toString().toLowerCase();
    if (tickRaw) {
      return tickRaw === "green" || tickRaw === "pass" || tickRaw === "true" || tickRaw === "yes";
    }
    if (mvRaw) {
      return mvRaw === "yes" || mvRaw === "true" || mvRaw.includes("yes") || mvRaw.includes("true");
    }
    return false;
  };

  const groupedByHeading = useMemo(() => {
    const map: Record<string, Array<{ heading: string; text: string; status: boolean; raw: any }>> = {};
    activeTabData.forEach((entry: any) => {
      const heading = (entry?.question_heading ?? entry?.info_title ?? "Other").toString();
      const text = (entry?.question_text ?? entry?.question_heading ?? entry?.info_title ?? JSON.stringify(entry)).toString();
      const status = entryStatus(entry);
      if (!map[heading]) map[heading] = [];
      map[heading].push({ heading, text, status, raw: entry });
    });
    const orderedHeadings: Array<{ group: string; items: Array<any> }> = [];
    const seen = new Set<string>();
    activeTabData.forEach((entry: any) => {
      const heading = (entry?.question_heading ?? entry?.info_title ?? "Other").toString();
      if (!seen.has(heading)) {
        seen.add(heading);
        orderedHeadings.push({ group: heading, items: map[heading] ?? [] });
      }
    });
    return orderedHeadings;
  }, [activeTabData]);

  // Helper function to check if a tab name indicates non-compliance
  // Uses regex to match various formats: "non compliance", "non-compliance", "non_compliance", etc.
  // Normalizes the tab name by removing spaces, hyphens, and underscores, then checks for "non" + "complian" pattern
  const isNonComplianceTab = useMemo(() => {
    const normalizedTab = activeTab.toLowerCase().trim().replace(/[_\s-]/g, "");
    // Match patterns like: "noncompliance", "noncompliant", "noncomply", etc.
    // The regex matches "non" followed by "complian", "compli", or "comply"
    return /^non(complian|compli|comply)/i.test(normalizedTab);
  }, [activeTab]);

  const filteredGrouped = useMemo(() => {
    if (groupedByHeading.length === 0) return [];

    if (isNonComplianceTab || filter === "non-compliance") {
      const result = groupedByHeading
        .map((g) => ({ ...g, items: g.items.filter((it) => !it.status) }))
        .filter((g) => g.items.length > 0);
      return result;
    }

    if (filter === "all") return groupedByHeading;
    const wantPass = filter === "compliance";
    return groupedByHeading
      .map((g) => ({ ...g, items: g.items.filter((it) => (wantPass ? it.status : !it.status)) }))
      .filter((g) => g.items.length > 0);
  }, [groupedByHeading, filter, isNonComplianceTab]);

  const tabCounts = useMemo(() => {
    const map: Record<string, { total: number; pass: number; fail: number }> = {};
    Object.entries(tabsObj || {}).forEach(([k, arr]) => {
      if (!Array.isArray(arr)) {
        map[k] = { total: 0, pass: 0, fail: 0 };
        return;
      }
      let pass = 0;
      arr.forEach((entry: any) => {
        if (entryStatus(entry)) pass++;
      });
      map[k] = { total: arr.length, pass, fail: arr.length - pass };
    });
    return map;
  }, [tabsObj]);

  // Prepare version options for dropdown (must be before early returns)
  const versionOptions = useMemo(() => {
    const options: Array<{ title: string; value: string; disabled?: boolean }> = [];

    if (versionData?.data && Array.isArray(versionData.data) && versionData.data.length > 0) {

      // Use versions from API - include status in title and set disabled based on flag
      versionData.data.forEach((v: any) => {
        const version = v.creative_version ?? "";
        const status = v.status ?? "";

        let versionTitle = version;
        if (version && !version.toLowerCase().startsWith('v')) {
          versionTitle = `v${version}`;
        }

        const title = status ? `${versionTitle} - ${status}` : versionTitle;

        options.push({
          title,
          value: v.job_id ?? "",
          disabled: v.flag === false, // Disable options where flag is false
        });
      });
    }

    return options;
  }, [versionData, casedata, jobId]);

  // Track if this is initial load to prevent overriding user selections
  const isInitialLoadRef = useRef(true);

  // Set the current version as selected ONLY on initial load
  useEffect(() => {
    if (isInitialLoadRef.current && versionOptions.length > 0 && jobId && !selectedVersionJobId) {
      // Check if URL jobId exists in versionOptions
      const currentJobOption = versionOptions.find((v: any) => v.value === jobId);
      if (currentJobOption) {
        setSelectedVersionJobId(jobId);
      }
      isInitialLoadRef.current = false;
    }
  }, [versionOptions, jobId, selectedVersionJobId]);

  // Update URL when selectedVersionJobId changes (user selects a version)
  // This keeps the URL in sync with the selected version
  useEffect(() => {
    if (selectedVersionJobId && selectedVersionJobId !== jobId && !isInitialLoadRef.current) {
      const params = new URLSearchParams(searchparams.toString());
      params.set("job_id", selectedVersionJobId);

      // Update URL without causing a page reload
      router.replace(`?${params.toString()}`, { scroll: false });
    }
  }, [selectedVersionJobId, jobId, searchparams, router]);

  // const score_dict = useMemo(() => {
  //   return (
  //     casedata?.Scores?.score_dict ??
  //     casedata?.scores?.score_dict ??
  //     []
  //   );
  // }, [casedata]);

  // // 🔹 Map score_dict → StatsCards data (ALWAYS runs)
  // const statsCardsData = useMemo(() => {
  //   if (!Array.isArray(score_dict)) return {};

  //   return score_dict.reduce<Record<string, StatCardItem>>(
  //     (acc, item: any) => {
  //       acc[item.label] = {
  //         count: Number(item.score ?? 0),
  //         // percentage: `${Number(item.score ?? 0).toFixed(2)}%`,
  //         color_code: item.color ?? "#7C3AED",
  //       };
  //       return acc;
  //     },
  //     {}
  //   );
  // }, [score_dict]);






  if (!jobId) return <div className="p-4"></div>;

  // Initial load: show skeleton layout (same structure as content)
  if (!casedata && hookLoading) {
    return (
      <div className="bg-gray-100 p-2 min-h-screen dark:bg-gray-700">
        <div className="mb-2 flex items-center justify-between">
          <Button
            onClick={() => router.push("/tickr/summary")}
            variant="ghost"
            className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 p-2"
          >
            <ArrowLeft className="w-4 h-4 mr-1 text-primary" />
            <p className="text-primary">Back</p>
          </Button>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24 rounded" />
            <Skeleton className="h-10 w-[160px] rounded-xl" />
          </div>
        </div>

        <div className="grid md:grid-cols-3 grid-cols-1 gap-2">
          {/* StatCard skeleton */}
          <div className="bg-white rounded-lg p-4 flex flex-col h-[320px] dark:bg-gray-900 shadow relative">
            <Skeleton className="w-full flex-1 min-h-[180px] rounded-md animate-pulse" />
            <div className="mt-3 space-y-2">
              <Skeleton className="h-4 w-3/4 rounded" />
              <Skeleton className="h-3 w-full rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
            </div>
          </div>

          {/* AttractiveCard skeleton (stats cards) */}
          <div className="shadow bg-white rounded p-2 flex flex-col h-[320px] dark:bg-background border rounded-lg">
            <StatsCardsSkeleton
              cardCount={3}
              cardHeight={96}
              gridCols={{ mobile: 1, tablet: 1, desktop: 1 }}
            />
          </div>

          {/* Radial chart skeleton */}
          <div className="transition-all duration-300 shadow-md border rounded-lg bg-white dark:bg-gray-900 p-2">
            <RadialChartSkeleton height="300px" footerItemCount={4} />
          </div>
        </div>

        {/* Tabs section skeleton */}
        <div className="max-w-full mx-auto w-full bg-white rounded p-2 mt-2 dark:bg-gray-900 shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="relative inline-flex gap-1 p-1 rounded-2xl bg-gray-100 dark:bg-gray-800">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-9 w-28 sm:w-32 rounded-xl" style={{ animationDelay: `${i * 80}ms` }} />
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <Skeleton className="h-10 w-[180px] rounded-xl" />
              <Skeleton className="h-7 w-7 rounded" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="rounded-lg overflow-hidden">
              <Skeleton className="h-10 w-full rounded-t-lg" />
              <div className="bg-white dark:bg-gray-800 border border-t-0 border-gray-200 dark:border-gray-700 rounded-b">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between px-4 py-3 ${i < 8 ? "border-b border-gray-100 dark:border-gray-700" : ""}`}
                  >
                    <Skeleton className="h-4 flex-1 max-w-[85%] rounded" style={{ animationDelay: `${i * 50}ms` }} />
                    <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" style={{ animationDelay: `${i * 50 + 20}ms` }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="flex p-2 items-center justify-center mt-2 gap-4">
            <Skeleton className="h-9 w-24 rounded" />
            <Skeleton className="h-4 w-40 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!casedata) return <div className="p-4"></div>;

  const numberChecks =
    Number(casedata?.["Number of Checks"] ?? casedata?.Number_of_checks ?? casedata?.number_of_checks ?? 0) || 0;
  const avgQuality =
    Number(casedata?.["Average Quality Score"] ?? casedata?.Average_Quality_Score ?? casedata?.average_quality_score ?? 0) ||
    0;
  const compliancePctRaw =
    (casedata?.["Compliance Percentage"] ??
      casedata?.["Compliance_%"] ??
      casedata?.compliance_percentage ??
      casedata?.compliance ??
      "0%")?.toString() ?? "";
  const compliancePct = Number(compliancePctRaw.replace?.("%", "") ?? compliancePctRaw) || 0;

  // Stats for AttractiveCard from API response
  const statsData: StatsData = {
    checks: {
      title: "Number of Checks",
      count: numberChecks,
      color_code: " #3B82F6",
    },
    compliance: {
      title: "Compliance Percentage",
      count: compliancePct,
      percentage: "%",
      color_code: "#22C55E",
    },
    quality: {
      title: "Average Quality Score",
      count: avgQuality,
      color_code: "#F59E0B",
    },
  };

  // Dynamic mapping from Scores response
  const scoresData = casedata?.Scores ?? casedata?.scores ?? null;

  let radialChartData: any[] = [];
  let chartConfig: Record<string, { label: string; color: string }> = {};
  let totalForCenter = 0;

  if (scoresData?.score_dict && Array.isArray(scoresData.score_dict)) {
    // New dynamic structure
    const scoreDict = scoresData.score_dict;
    const dynamicData: Record<string, any> = { label: "summary" };

    scoreDict.forEach((item: any) => {
      const key = (item.label ?? "").toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
      const score = Number(item.score ?? 0) || 0;
      dynamicData[key] = score;
      chartConfig[key] = {
        label: item.label ?? key,
        color: item.color ?? "#9891e7ff"
      };
    });

    radialChartData = [dynamicData];
    const sumOfScores = Object.entries(dynamicData).reduce((sum: number, [key, val]) => {
      if (key === "label") return sum;
      return sum + (Number(val) || 0);
    }, 0);
    totalForCenter = Number(scoresData.total_score ?? 0) || sumOfScores;
  } else {
    const emailScore = Number(casedata?.["Email Score"] ?? casedata?.email_score ?? 0) || 0;
    const brandScore = Number(casedata?.["Brand Score"] ?? casedata?.brand_score ?? 0) || 0;
    const modelScore = Number(casedata?.["Model Score"] ?? casedata?.model_score ?? 0) || 0;
    const textScore = Number(casedata?.["Text Score"] ?? casedata?.text_score ?? 0) || 0;
    radialChartData = [{ label: "summary", text: textScore, legal: modelScore, brand: brandScore, email: emailScore }];
    chartConfig = {
      text: { label: "Text Score", color: "#9891e7ff" },
      legal: { label: "Model Score", color: "#82f2a3ff" },
      brand: { label: "Brand Score", color: "#83abecff" },
      email: { label: "Email Score", color: "#eeb76bff" },
    };
    totalForCenter = textScore + modelScore + brandScore + emailScore;
  }

  const handleClick = async () => {
    try {
      if (!jobId) return;
      const job = encodeURIComponent(jobId);
      //  const pkg = encodeURIComponent(selectedPackage);
      router.push(`/tickr/validate-creative?parent_job_id=${job}`);
    } catch (e) {
      console.error("revalidate error", e);
    }
  };

  const handleDownloadPdf = () => {
    const url = casedata?.download_pdf ?? casedata?.download ?? casedata?.downloadUrl;
    if (!url) {
      window.alert("No PDF available for this case.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDownloadMedia = () => {
    const url = casedata?.file_url ?? selectedCard?.imageUrl;
    if (!url) {
      window.alert("No media available for download.");
      return;
    }

    // Direct download using the file URL
    const link = document.createElement("a");
    link.href = url;
    link.download = url.split('/').pop() || 'download';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
    }, 100);
  };

  const getKeyFor = (raw: any) => {
    if (raw?.question_id !== undefined && raw?.question_id !== null) return String(raw.question_id);
    if (raw?.question_no !== undefined && raw?.question_no !== null) return String(raw.question_no);
    return (raw?.question_text ?? raw?.question_heading ?? JSON.stringify(raw)).slice(0, 64);
  };

  const setOverride = (raw: any, chooseTick: "green" | "cross" | "flip" = "flip") => {
    const key = getKeyFor(raw);
    setOverrides((prev) => {
      const current = prev[key];
      let newTick: "green" | "cross";
      if (chooseTick === "flip") {
        if (current) {
          newTick = current.tick === "green" ? "cross" : "green";
        } else {
          const originalTick = (raw?.tick ?? raw?.status ?? "")?.toString().trim().toLowerCase();
          newTick = originalTick === "green" ? "cross" : "green";
        }
      } else {
        newTick = chooseTick;
      }
      if (current?.tick === newTick) {
        const next = { ...prev };
        delete next[key];
        return next;
      }
      return { ...prev, [key]: { tick: newTick, manually_approved: true } };
    });
  };

  const renderClickableStatus = (raw: any) => {
    const key = getKeyFor(raw);
    const override = overrides[key];
    const origTick = (raw?.tick ?? raw?.status ?? "")?.toString().trim().toLowerCase();
    const manuallyApproved = raw?.manually_approved === true || String(raw?.manually_approved).toLowerCase() === "true" ? true : raw?.manually_approved === null ? null : raw?.manually_approved;

    if (origTick === "please_validate" || origTick === "please validate") {
      const greenSelected = override?.tick === "green";
      const crossSelected = override?.tick === "cross";
      return (
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOverride(raw, "green")}
            className={`inline-flex items-center justify-center h-8 w-8 rounded-full cursor-pointer transition-all ${greenSelected ? "bg-green-100 ring-2 ring-green-600" : "hover:bg-gray-100"
              }`}
            title="Mark as green"
          >
            <Check className={`h-6 w-6 ${greenSelected ? "text-green-700" : "text-green-600"}`} />
          </button>
          <button
            type="button"
            onClick={() => setOverride(raw, "cross")}
            className={`inline-flex items-center justify-center h-8 w-8 rounded-full cursor-pointer transition-all ${crossSelected ? "bg-red-100 ring-2 ring-red-600" : "hover:bg-gray-100"
              }`}
            title="Mark as cross"
          >
            <X className={`h-6 w-6 ${crossSelected ? "text-red-700" : "text-red-600"}`} />
          </button>
        </div>
      );
    }

    const effectiveTick = origTick;
    const isGreen = effectiveTick === "green";
    const isManualYellow = manuallyApproved === true;

    if (isGreen) {
      return (
        <div
          className="inline-flex items-center justify-center h-8 w-8"
          title={isManualYellow ? "Manually approved (green)" : "Compliant"}
        >
          <Check className={`h-6 w-6 ${isManualYellow ? "text-yellow-500" : "text-green-600"}`} />
        </div>
      );
    }

    return (
      <div
        className="inline-flex items-center justify-center h-8 w-8"
        title={isManualYellow ? "Manually approved (cross)" : "Non-compliant"}
      >
        <X className={`h-6 w-6 ${isManualYellow ? "text-yellow-500" : "text-red-600"}`} />
      </div>
    );
  };

  const handleSave = () => {
    if (!jobId) {
      window.alert("Missing job id — cannot save.");
      return;
    }

    const update_data: Record<string, Array<{ question_id?: any; tick: string }>> = {};
    const processedQuestionIds = new Set<string>();
    let hasGreenTick = false;
    let hasCrossTick = false;

    Object.entries(tabsObj || {}).forEach(([tabName, arr]) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((entry: any) => {
        const key = getKeyFor(entry);
        const override = overrides[key];
        if (!override) return;

        const qid = entry?.question_id ?? entry?.question_no;
        const qidString = String(qid);

        if (processedQuestionIds.has(qidString)) return;
        processedQuestionIds.add(qidString);

        if (override.tick === "green") {
          hasGreenTick = true;
        } else if (override.tick === "cross") {
          hasCrossTick = true;
        }

        const tabKey = tabName;
        if (!update_data[tabKey]) update_data[tabKey] = [];

        update_data[tabKey].push({
          ...(qid !== undefined ? { question_id: qid } : {}),
          tick: override.tick,
        });
      });
    });

    if (Object.keys(update_data).length === 0) {
      window.alert("No changes to save.");
      return;
    }

    const payload = {
      job_id: jobId,
      update_data,
    };

    let actionType: "approve" | "reject" | null = null;
    if (hasGreenTick && hasCrossTick) {
      actionType = "approve";
    } else if (hasGreenTick) {
      actionType = "approve";
    } else if (hasCrossTick) {
      actionType = "reject";
    }

    setPendingSavePayload(payload);
    setSaveActionType(actionType);
    setConfirmDialogOpen(true);
  };

  const handleConfirmSave = () => {
    if (!pendingSavePayload) return;


    setSavePayload({
      ...pendingSavePayload,
      _ts: Date.now(), // 🔴 FORCE PAYLOAD CHANGE
    });
    // setSaveCounter((s) => s + 1);
    setConfirmDialogOpen(false);
    setPendingSavePayload(null);
    setSaveActionType(null);
  };

  const handleCancelSave = () => {
    setConfirmDialogOpen(false);
    setPendingSavePayload(null);
    setSaveActionType(null);
  };

  const getHighlightBgClass = (color?: string | null) => {
    if (color === "red") return "bg-red-100 dark:bg-red-900/30";
    if (color === "green") return "bg-green-100 dark:bg-green-900/30";
    return ""; // keep default
  };

  const status =
    casedata?.Status ??
    "N/A";

  const passed = casedata?.mandatory_passed_count ?? "N/A";
  const failed = casedata?.mandatory_failed_count ?? "N/A";
  const showMandatoryBox = casedata?.show_mandatory_box === true;


  return (
    <div className="bg-gray-100 p-2 min-h-screen dark:bg-gray-700">
      <div className="mb-2 flex items-center justify-between">
        <Button
          onClick={() => router.push("/tickr/summary")}
          
          className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100 p-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1 text-white" />
          <p className="text-white">Back</p>
        </Button>

        <div className="flex items-end gap-4">
          {(casedata?.is_revalidate === true || casedata?.isRevalidate === true) && (
            <Button
              onClick={handleClick}
              className="relative z-10 bg-gradient-to-b from-primary to-secondary dark:from-primary dark:to-purple-500 hover:bg-primary-700 text-white shadow-md hover:shadow-lg transition-all duration-200"
            >
              Re-Validate Creative
            </Button>
          )}

          <div className="flex items-center gap-2 ">
            <label
              className="text-subBody font-semibold whitespace-nowrap dark:text-white"
            >
              Creative Version:
            </label>
            <MFSingleSelect
              items={versionOptions.length > 0 ? versionOptions : []}
              value={selectedVersionJobId ?? jobId ?? ""}
              onValueChange={(value: string) => {
                const newJobId = value || null;
                setSelectedVersionJobId(newJobId);
              }}


              placeholder={(() => {
                const currentVersion = casedata?.Creative_Version ?? casedata?.creative_version ?? casedata?.version ?? "";
                return currentVersion ? `v${currentVersion}` : "Select version";
              })()}
              className="w-[160px] rounded-xl shadow-sm px-3 py-2.5 text-sm font-medium flex items-center justify-between border-2 border-primary/30 bg-white hover:border-primary/50 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 dark:bg-gray-800 dark:border-primary/40 dark:hover:border-primary/60"
            />
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 grid-cols-1 gap-2 ">
        <div className="bg-white rounded-lg p-4 flex flex-col h-[320px] dark:bg-gray-900 shadow relative">
          <StatCard2
            fileName={selectedCard?.fileName ?? casedata?.Name ?? ""}
            imageUrl={casedata?.file_url ?? selectedCard?.imageUrl ?? ""}
            width="w-full"
            height="h-full"

            observations={numberChecks}
            brand={Array.isArray(casedata?.Brand) ? casedata.Brand.join(", ") : casedata?.Brand ?? ""}
            platform={Array.isArray(casedata?.Platform) ? casedata.Platform.join(", ") : casedata?.Platform ?? ""}
            placement={Array.isArray(casedata?.Placement) ? casedata.Placement.join(", ") : casedata?.Placement ?? ""}
            creativeId={casedata?.Creative_ID ?? casedata?.creative_id ?? jobId ?? ""}
            version={casedata?.Creative_Version ?? casedata?.creative_version ?? casedata?.version ?? ""}
            onPreviewClick={() => {
              const url = casedata?.file_url ?? selectedCard?.imageUrl;
              if (url) openMedia(url);
            }}
            onDownloadClick={handleDownloadMedia}
          />
        </div>

        <div className="shadow bg-white rounded p-2 flex flex-col h-[320px] dark:bg-background border rounded-lg">
          <div className="flex flex-col gap-2">
            <AttractiveCard 
            data={statsData}
            cardHeight={96}
            gridCols={{ mobile: 1, tablet: 1, desktop: 1 }}
            />

          </div>
        </div>


        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg">
          <RadialBars
            chartData={radialChartData}
            chartConfig={chartConfig}
            centerValue={totalForCenter}
            centerLabel="Total Score"
            isHeader={false}
            onExpand={() => { }}
          />
        </div>
      </div>

      {showMandatoryBox && (
        <div className="max-w-full bg-white rounded-md shadow mt-2 p-4">
          <div className="flex items-start justify-between gap-4">

            <div className="flex items-center gap-2">
              <span className="text-body font-semibold text-gray-700">
                Status:
              </span>
              <span
                className="truncate text-sm font-medium text-gray-900"
                title={status}
              >
                {status}
              </span>
            </div>

            <div className="flex items-center gap-2 me-6 pe-6">
              <span className="text-body font-semibold text-gray-700">
                Mandatory passed count:
              </span>
              <span className="text-sm font-medium text-gray-900">
                {passed}
              </span>
            </div>

            <div className="flex items-center gap-2 me-6 pe-6">
              <span className="text-body font-semibold text-gray-700">
                Mandatory failed count:
              </span>
              <span className="text-sm font-medium text-gray-900">
                {failed}
              </span>
            </div>

          </div>
        </div>
      )}





      <div className="max-w-full mx-auto w-full bg-white rounded p-2 mt-2 dark:bg-gray-900 shadow">
        <div className="flex items-center justify-between mb-3">
          <div 
            ref={tabsContainerRef}
            className="relative inline-flex items-center gap-1 p-1 rounded-2xl  bg-gray-100 dark:bg-gray-800  shadow-inner"
          >
            <div
              className="absolute top-1 bottom-1 rounded-xl bg-gradient-to-b from-primary to-secondary dark:from-primary dark:to-purple-500 shadow-md transition-all duration-300 ease-out"
              style={{
                width: `${toggleStyle.width}px`,
                left: `${toggleStyle.left}px`,
              }}
            />
            {dynamicTabs.map((tab) => {
              const isActive = activeTab === tab;
              const counts = tabCounts[tab] ?? { total: (tabsObj?.[tab] ?? []).length };

              return (
                <button
                  key={tab}
                  ref={(el) => {
                    tabRefs.current[tab] = el;
                  }}
                  onClick={() => setActiveTab(tab)}
                  className={`
        relative z-10
        flex items-center gap-2
        px-5 py-2
        rounded-xl
        text-sm font-semibold
        transition-colors duration-200
        whitespace-nowrap
        ${isActive
                      ? "text-white dark:text-white"
                      : "text-gray-600 dark:text-gray-300 hover:text-gray-900"
                    }
      `}
                >
                  <span>{tab}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full
          ${isActive
                        ? "bg-white text-primary"
                        : "bg-gray-300 dark:bg-gray-700 text-gray-700 dark:text-gray-200"
                      }
        `}
                  >
                    {counts.total}
                  </span>
                </button>
              );
            })}

          </div>

          <div className="flex gap-2 items-center">


            <div className="relative">
              <MFSingleSelect
                items={[
                  { title: "All", value: "all" },
                  { title: "Compliant", value: "compliance" },
                  { title: "Non Compliant", value: "non-compliance" },
                ]}
                value={filter === "all" ? undefined : filter}
                onValueChange={(v: string) => setFilter(v as any)}
                placeholder="Compliance Status"
                className="w-[180px] rounded-xl shadow-sm px-3 py-2 text-sm flex items-center justify-between border border-gray-500 dark:border-gray-700"
              />
            </div>


            <div onClick={handleDownloadPdf} title="Download PDF" className="cursor-pointer">
              <Download className="h-7 w-7 text-primary " />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {filteredGrouped.length === 0 ? (
            <div className="p-4 text-sm text-gray-500">No checks available</div>
          ) : (
            filteredGrouped.map((group, gi) => (
              <div key={gi} className="rounded-lg overflow-hidden">
                <div className="bg-gray-200 dark:bg-gray-900 dark:text-white px-4 py-3 text-sm font-semibold border border-gray-200 dark:border-gray-700">
                  {group.group}
                </div>

                <div className="bg-white dark:bg-gray-800 dark:text-white border border-t-0 border-gray-200 dark:border-gray-700 rounded-b">
                  {group.items.map((item: any, idx: number) => {
                    const isLast = idx === group.items.length - 1;
                    return (
                      <div
                        key={idx}
                        className={`flex items-center justify-between px-4 py-3 dark:text-white
    ${getHighlightBgClass(item.raw?.highlight_color)}
    ${isLast ? "" : "border-b border-gray-100 dark:border-gray-700 hover:shadow-lg transition-shadow"}
  `}
                      >
                        <div className="text-subHeader">{item.text}</div>

                        <div className="flex items-center gap-3">
                          {renderClickableStatus(item.raw)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex p-2 items-center justify-center mt-2 gap-4">
          {(casedata?.action ?? casedata?.Action ?? "").toString().toLowerCase() === "edit" && (
            <Button onClick={handleSave} disabled={saveloading || Object.keys(overrides).length === 0}>
              {saveloading ? "Saving..." : `Save (${Object.keys(overrides).length})`}
            </Button>
          )}
          <div className="text-sm text-gray-500">{Object.keys(overrides).length > 0 ? `${Object.keys(overrides).length} change(s) ready to save` : ""}</div>
        </div>
      </div>

      {mediaOpen && mediaUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => closeMedia()} />
          <div className="relative z-10 max-w-[95%] max-h-[95%] w-full rounded bg-white p-3">
            <Button onClick={() => closeMedia()} className="absolute right-3 top-3 z-20 rounded-lg bg-transparent text-black hover:bg-gray-100 p-1" aria-label="Close">✕</Button>
            <div className="flex items-center justify-center w-full h-full">
              {(() => {
                const url = mediaUrl || "";
                const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
                const isVideo = ["mp4", "mov", "mkv", "webm", "avi", "mpeg"].includes(ext);
                return isVideo ? (
                  <video src={url} controls className="max-w-full max-h-[80vh] rounded" autoPlay />
                ) : (
                  <img src={url} alt="preview" className="max-w-full max-h-[80vh] object-contain rounded" />
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {saveActionType === "approve"
                ? "Confirm Approval"
                : saveActionType === "reject"
                  ? "Confirm Rejection"
                  : "Confirm Save"}
            </DialogTitle>
            <DialogDescription>
              {saveActionType === "approve"
                ? "Are you sure you want to approve the selected checks?"
                : saveActionType === "reject"
                  ? "Are you sure you want to reject the selected checks?"
                  : "Are you sure you want to save the changes?"}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              // variant="outline"
              onClick={handleCancelSave}
              disabled={saveloading}
              className="min-w-[100px]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSave}
              disabled={saveloading}
              className={`min-w-[100px] ${saveActionType === "reject"
                ? "bg-primary hover:bg-primary-700 text-white"
                : "bg-primary hover:bg-primary-700 text-white"
                }`}
            >
              {saveloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "OK"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
