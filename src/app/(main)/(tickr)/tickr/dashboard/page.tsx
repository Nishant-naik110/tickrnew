"use client";
import domToImage from "dom-to-image";
import React, { useMemo, useState, useCallback, useRef, useEffect } from "react";
import AttractiveCard from "@/components/ui/attractive-card";
import DonutChart from "@/components/mf/charts/DonutChart";
import HorizontalVerticalBarChart from "@/components/mf/charts/HorizontalVerticalBarChart";
import ProgressBarCahrt1 from "@/components/mf/charts/ProgressBarCahrt1";
import StackedBarWithLine from "@/components/mf/charts/StackedBarwithLine";
import { FilterPill } from "@/components/mf/Filters";
import ChartAreaGradient from "@/components/ui/Areachart";
import DynamicBarChart, { DynamicBarChartV2 } from "@/components/mf/charts/DynamicBarChart";
import { Card } from "@/components/ui/card";
import { usePackage } from "@/components/mf/PackageContext";
import { useDateRange } from "@/components/mf/DateRangeContext";
import { downloadURI, onExpand, downloadFileFromUrl } from "@/lib/utils";
import { BadgeInfo, BarChart3, BookCheck, Calendar, File, Percent, ReplaceAll, ShieldCheck, Star, TicketCheck, Trello, } from "lucide-react";

import {
  horizontalBarChartConfig,
} from "./apicallpage";
import { useAnalysissApi, useBrandsApi, useBrandWiseApi, useCountApi, useCreativeBarApi, useDonutApi, useFileTypeApi, useHVbarApi, useMonthWiseApi, usePPSgraphApi, useProgressApi, useQualityApi, useStackedBarApi, usePlatformsApi } from "../../hooks/usetickr";
import DoubleLineChart from "@/components/mf/charts/DoubleLineChart";
import HeaderRow from "@/components/mf/HeaderRow";
import { Loader2 } from "lucide-react";
import ChartBarStacked from "@/components/mf/charts/stackedBarChart";
import StackedBarChart from "@/components/mf/charts/stackedBarChart";
import StatsCards from "@/components/ui/statCard";
import HorizontalVerticalBarChartV2 from "@/components/mf/charts/HorizontalVerticalBarChart";
import ProgressBarChart from "@/components/mf/charts/ProgressBarCahrt1";

function Page() {

  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [selectedFrequency, setSelectedFrequency] = useState<string>("daily");
  const [selectedFileType, setSelectedFileType] = useState("image");
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedAnalysis, setSelectedAnalysis] = useState<string | null>(null);
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const { selectedPackage } = usePackage();
  const { startDate, endDate } = useDateRange();

  const onExport = useCallback(
    async (s: string, title: string, key: string) => {
      const ref = cardRefs.current[key];
      if (!ref) return;

      switch (s) {
        case "png":
          const screenshot = await domToImage.toPng(ref);
          downloadURI(screenshot, title + ".png");
          break;
        default:
      }
    },
    []
  );
  const handleExpand = (key: string) => {
    onExpand(key, cardRefs, expandedCard, setExpandedCard);
  };
  const getFilterValue = (filterData: any, originalFilters: any[]) => {
    if (!filterData) return "all";
    if (filterData?.is_select_all) return "all";

    const filters = filterData?.filters;
    if (!Array.isArray(filters)) return "all";

    const selectedFilters = filters.filter((item: any) => Boolean(item?.checked));

    if (selectedFilters.length === 0 || selectedFilters.length === filters.length) return "all";

    // FilterPill only passes label and checked, so we need to look up the value from original filter data
    const selectedLabel = selectedFilters[0]?.label;
    if (!selectedLabel) return "all";

    // Look up the value from the original filter data based on label
    const matchingFilter = originalFilters.find((f: any) => {
      const filterLabel = f.label ?? f.value ?? "";
      return filterLabel === selectedLabel || f.value === selectedLabel;
    });

    // Return the value field if found, otherwise return the label (shouldn't happen with proper API response)
    return matchingFilter?.value ?? selectedLabel;
  };

  // Convert filter values to arrays for API payload
  const brandForApi = selectedBrand ? [selectedBrand] : ["all"];
  const analysisForApi = selectedAnalysis ? [selectedAnalysis] : ["all"];
  const platformForApi = selectedPlatform ? [selectedPlatform] : ["all"];

  const platformDisplay = useMemo(() => {
    const platformValue = Array.isArray(platformForApi) ? platformForApi[0] : platformForApi;
    if (platformValue === "all" || !platformValue) return "All Platforms";
    const platformStr = String(platformValue);
    return platformStr.charAt(0).toUpperCase() + platformStr.slice(1);
  }, [platformForApi]);

  const stackedPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    graph_type: selectedFrequency,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const donutPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const progressPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const countPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    analysis: analysisForApi,
    brand: brandForApi,
    platform: platformForApi,
  }

  const hvbarPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    brand: ["all"],
    analysis: analysisForApi,
    
    ...(platformForApi && platformForApi[0] !== "all" && { platform: [platformForApi[0].toLowerCase()] }),
  };

  const ppsPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    platform: platformForApi[0] === "all" ? ["mobile"] : [platformForApi[0].toLowerCase()],
    brand: brandForApi,
    analysis: analysisForApi,
    kwargs: {
      brand: brandForApi
    }
  }

  const creativeBarPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const brandWisePayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const qualityPayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    file_type: selectedFileType,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const fileTypePayload = {
    package_name: selectedPackage
  }

  const brandPayload = {
    package_name: selectedPackage
  }

  const analysisPayload = {
    package_name: selectedPackage,
    brand: brandForApi  
  }

  const monthwisePayload = {
    package_name: selectedPackage,
    start_date: startDate,
    end_date: endDate,
    brand: brandForApi,
    analysis: analysisForApi,
    platform: platformForApi,
  }

  const platformPayload = {
    package_name: selectedPackage,
    file_type: selectedFileType || "all",
  }

  const { data: stackeddata, isLoading: stackedloading } = useStackedBarApi(stackedPayload);
  const { data: donutdata, isLoading: donutloading, refetch: donutrefetch } = useDonutApi(donutPayload);
  const { data: progressdata, isLoading: progressloading } = useProgressApi(progressPayload);
  const { data: countdata, isLoading: coundloading } = useCountApi(countPayload);
  const { data: hvbardata, isLoading: hvbarloading } = useHVbarApi(hvbarPayload);
  const { data: ppsdata, isLoading: ppsloading } = usePPSgraphApi(ppsPayload);
  const { data: creativedata, isLoading: creativeloading } = useCreativeBarApi(creativeBarPayload);
  const { data: branddata, isLoading: brandloading } = useBrandWiseApi(brandWisePayload);
  const { data: qualitydata, isLoading: qualityloading } = useQualityApi(qualityPayload);
  const { data: filedata, isLoading: fileloading } = useFileTypeApi(fileTypePayload);
  const { data: brandFdata, isLoading: brandFloading } = useBrandsApi(brandPayload);
  const { data: analysisdata, isLoading: analysisloading } = useAnalysissApi(analysisPayload, true);
  const { data: monthwisedata, isLoading: monthwiseloading } = useMonthWiseApi(monthwisePayload);
  const { data: platformFilterData, isLoading: platformFilterLoading } = usePlatformsApi(platformPayload, !!selectedPackage);

  // Generic CSV Export handler
  const handleCsvExport = useCallback(
    async (endpoint: string, payload: any, filename: string) => {
      try {
        const csvPayload = { ...payload, export_type: "csv" };
        const token = localStorage.getItem("IDToken") || "";
        
        if (!token) {
          console.error("No authentication token available");
          return;
        }

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: token,
          },
          body: JSON.stringify(csvPayload),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} - ${response.statusText}`);
        }

        const data = await response.json();
        
        if (data?.url) {
          const file = data.url.split("?")[0].split("/").pop() || `${filename}_export.csv`;
          downloadFileFromUrl(data.url, file);
        } else {
          console.error("No URL returned in export response");
        }
      } catch (error) {
        console.error("CSV export failed:", error);
      }
    },
    []
  );

  // CSV Export handlers for each chart
  const handleDonutCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/file_types_graph_list`,
      donutPayload,
      "FileTypes"
    ),
    [donutPayload, handleCsvExport]
  );

  const handleStackedCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/status_graph_list`,
      stackedPayload,
      "ApprovalsTrend"
    ),
    [stackedPayload, handleCsvExport]
  );

  const handleProgressCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/platform_graph`,
      progressPayload,
      "PlatformShare"
    ),
    [progressPayload, handleCsvExport]
  );

  const handleHvbarCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/placement_graph`,
      hvbarPayload,
      "Placements"
    ),
    [hvbarPayload, handleCsvExport]
  );

  const handlePpsCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/analysis_graph_list`,
      ppsPayload,
      "TotalCreatives"
    ),
    [ppsPayload, handleCsvExport]
  );

  const handleQualityCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/quality_score_graph`,
      qualityPayload,
      "QualityMetrics"
    ),
    [qualityPayload, handleCsvExport]
  );

  const handleCreativeBarCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/brand_wise_score_graph_monthly`,
      creativeBarPayload,
      "CreativeScorecard"
    ),
    [creativeBarPayload, handleCsvExport]
  );

  const handleMonthwiseCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/total_creatives_validated_monthly`,
      monthwisePayload,
      "MonthOnMonthTrend"
    ),
    [monthwisePayload, handleCsvExport]
  );

  const handleBrandWiseCsvExport = useCallback(
    () => handleCsvExport(
      `${process.env.NEXT_PUBLIC_TICKR}/dashboard/brand_wise_score_graph_list`,
      brandWisePayload,
      "BrandWiseScore"
    ),
    [brandWisePayload, handleCsvExport]
  );

  const brandFilters = useMemo(() => {
    const filters = (brandFdata?.data ?? brandFdata ?? []).map((f: any) => {
      if (selectedBrand === null || selectedBrand === "all") {
        return { ...f, checked: true };
      }
      return {
        ...f,
        checked: f.value === selectedBrand || f.label === selectedBrand
      };
    });

    return filters;
  }, [brandFdata, selectedBrand]);

  const analysisFilters = useMemo(() => {
    const filters = (analysisdata?.data ?? analysisdata ?? []).map((f: any) => {
      if (selectedAnalysis === null || selectedAnalysis === "all") {
        return { ...f, checked: true };
      }
      return {
        ...f,
        checked: f.value === selectedAnalysis || f.label === selectedAnalysis
      };
    });

    return filters;
  }, [analysisdata, selectedAnalysis]);

  const platformOptions = useMemo(
    () =>
      (platformFilterData?.data ?? platformFilterData ?? []).map((it: any) => ({
        label: String(it.label ?? it.value ?? it),
        value: String(it.value ?? it.label ?? it),
      })),
    [platformFilterData],
  );

  const platformFilters = useMemo(() => {
    const filters = platformOptions.map((f: any) => {
      if (selectedPlatform === null || selectedPlatform === "all") {
        return { ...f, checked: true };
      }
      return {
        ...f,
        checked: f.value === selectedPlatform || f.label === selectedPlatform
      };
    });

    return filters;
  }, [platformOptions, selectedPlatform]);


  const stackedChartData = (stackeddata?.data ?? []).map((row: any) => ({
    month: row.label,
    rejected: row.rejected ?? 0,
    approved: row.approved ?? 0,
    in_progress: row.in_progress ?? 0,
  }));

  const stackedChartConfig = stackeddata?.config ?? {};
  const lineKey: string = "in_progress";

  

  const donutChartData = donutdata?.data?.map((item: any) => {
    // Parse percentage (remove % if present)
    const percentageStr = item.percentage || "0";
    const percentage = parseFloat(
      typeof percentageStr === "string" 
        ? percentageStr.replace("%", "") 
        : percentageStr
    ) || 0;
    
    return {
      label: item.file_type,
      percentage: percentage,
      value: item.total_count || 0, // Use 'value' for the count
      visit: item.total_count || 0, // Keep 'visit' for compatibility
      fill: item.fill
    };
  }) ?? [];
  const donutChartConfig = donutdata?.config ?? {};

  const progressBarData = progressdata?.data?.map((item: any) => ({
    label: item.Platform,
    visit: item.count,
    percentage: parseFloat(item.percentage),
     icon: item.icon,
    fill: item.fill,
    // raw: item,
  })) ?? [];


  




  const horizontalBarChartData = useMemo(() => {
    return (hvbardata?.data ?? []).map((item: any, idx: number) => ({
      label: item.label || item.Platform || `Item ${idx + 1}`,
      value: Number(item.visit ?? item.count ?? 0),
      fill: item.fill ?? item.color ?? "#888",
      percentage: item.percentage,
      raw: item,
    }));
  }, [hvbardata]);

  const areaChart = ppsdata?.data?.map((item: any) => ({
    label: item.label,
    preflight: item.preflight,
    postflight: item.postflight,
    social_media_audits: item.social_media_audits
  }))

  const ppsChartConfig = ppsdata?.config ?? {};


  const creativeChartData = creativedata?.data?.map((item: any) => ({

    label: item.label,
    month: item.month_year,
    best_practices_score: item.best_practices_score,
    average_complaince_percentage: item.average_complaince_percentage,
  }))
  const creativeChartConfig = creativedata?.config ?? {};


  const brandChartData = branddata?.data?.map((item: any) => ({

    label: item.label,
    best_practices_score: item.best_practices_score,
    average_complaince_percentage: item.average_complaince_percentage,
  }))

  const brandChartConfig = branddata?.config ?? {};



  const qualityChartData = (qualitydata ?? []).map((item: any) => ({
    label: item.label,
    value: Number(item.visit ?? 0),
    fill: item.fill ?? "#8884d8",
    percentage: Number(item.percentage?.replace("%", "") ?? 0),
    raw: item,
  }));


  const qualityChartConfig = {
    value: {
      label: "Visits",
      color: "#6A0DAD"
    }
  };

  const fileTypeOptions = (filedata ?? []).map((item: any) => ({
    label: String(item.label),
    value: String(item.value),
  }));


  const lineChartData = monthwisedata?.data?.map((item: any) => ({
    label: item.month_year,
    value: item.total_creatives
  })) ?? [];

  const lineChartConfig = {
    value: {
      label: "Total Creatives",
      color: "#4F46E5"
    },
  };

  const handleProgressClick = (item: any) => {
    const raw = item?.raw ?? item;
    // Prioritize 'value' field from API response, then fallback to Platform/label
    const platformRaw = raw?.value ?? raw?.Value ?? raw?.Platform ?? raw?.platform ?? item?.label ?? "";
    const platform = String(platformRaw).trim();
    if (!platform) return;
    const normalized = platform.toLowerCase();
    console.log("Clicked platform:", { platform, normalized, raw });
    setSelectedPlatform(normalized);
  };

  const handleResetPlacements = () => {
    setSelectedPlatform(null);
    setSelectedBrand(null);
  };

  const handleResetPlatforms = () => {
    setSelectedPlatform(null);
  };

  const handleFileTypeChange = useCallback((label: string) => {
    const option = fileTypeOptions.find((o: any) => o.label === label);
    if (option) {
      setSelectedFileType(option.value);
    } else {
      setSelectedFileType(label.toLowerCase().replace(/\s+/g, "_"));
    }
  }, [fileTypeOptions]);

  const titleIcons = {
  Total: BarChart3,
  "ASCI %": Percent,
  "Avg Score": Star,
};

  return (
    <div className=" grid bg-grey-700 p-2 gap-2">
      <div className="w-full max-w-full gap-2 rounded-xl bg-white shadow p-2 flex dark:bg-gray-900">
        <FilterPill
          id="brand"
          title="Brands"
          filters={brandFilters}
          loading={brandFloading}
          isSearchable={true}
          onSubmit={(id, data) => {
            const originalFilters = brandFdata?.data ?? brandFdata ?? [];
            const brand = getFilterValue(data, originalFilters);
            console.log("🎯 Brand selected:", brand, "from data:", data);
            setSelectedBrand(brand);
          }}
        />
        <FilterPill
          id="analysis"
          title="Analysis"
          filters={analysisFilters}
          loading={analysisloading}
          isSearchable={true}
          onSubmit={(id, data) => {
            const originalFilters = analysisdata?.data ?? analysisdata ?? [];
            const analysis = getFilterValue(data, originalFilters);
            console.log("🎯 Analysis selected:", analysis, "from data:", data);
            setSelectedAnalysis(analysis);
          }}
        />
        <FilterPill
          id="platform"
          title="Platform"
          filters={platformFilters}
          loading={platformFilterLoading}
          isSearchable={true}
          onSubmit={(id, data) => {
            const originalFilters = platformOptions;
            const platform = getFilterValue(data, originalFilters);
            console.log("🎯 Platform selected:", platform, "from data:", data);
            setSelectedPlatform(platform);
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-2 min-h-0">

        {/* <div className="flex flex-col gap-3 p-3 min-w-0 w-full lg:col-span-1 bg-white shadow rounded dark:bg-gray-900"> */}
        <div className="transition-all duration-300 ease-in-out">
  <AttractiveCard
    data={countdata?.data || {}}
    icons={titleIcons}
    isLoading={coundloading}
    gridCols={{ mobile: 1, tablet: 1, desktop: 1 }}
    cardHeight={90}
  />
</div>

        <div className="lg:col-span-3">
          <div
            className="transition-all duration-300 hover:shadow-xl shadow-md rounded-lg"
            ref={(el) => (cardRefs.current["ApprovalsTrend"] = el!)}
          >

            <StackedBarChart
              chartData={stackedChartData}
              chartConfig={stackedChartConfig}
              // keys=""
              titleIcon={
              <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <BarChart3 className="h-5 w-5 text-white" />
              </span>}
              isLoading={stackedloading}
              title="Approvals Trend"
              isSelect
              placeholder="Daily"
              isLegend={true}
              lineKey={lineKey}
              isHorizontal={true}
              truncateLengthx={20}
              heightstack="h-[270px]"
              barheight={230}
              handleExpand={() => handleExpand("ApprovalsTrend")}
              yAxis={{ dataKey: "label" }}
              showMenu={true}
              barHeight="13rem"
              cardHeight="18rem"
              isInformCard={false}
              isCartesian={true}
              chartMargins={{ top: 0, right: -10, left: -10, bottom: 0 }}
            />
          </div>
        </div>
      </div>



      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
        <div className="transition-all duration-300 hover:shadow-xl shadow-md rounded-lg"
          ref={(el) => (cardRefs.current["FileTypes"] = el!)}>
          <DonutChart
            chartData={donutChartData}            
            chartConfig={donutChartConfig}    
            titleIcon={
              <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <File className="h-5 w-5 text-white" />
              </span>}      
            handleExpand={() => handleExpand("FileTypes")}
            handleExportPng={() => onExport("png", "FileTypes", "FileTypes")}
            handleExportCsv={handleDonutCsvExport}
            isLoading={donutloading}
            dataKey="percentage"
            nameKey="label"
            title="File Types"
            
            isdonut
            istotalvistors={false}
            isPercentage={true}
            displayMode="both"
            isexportcsv={true}
            exportKey="FileTypes"
          />
        </div>

        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
          ref={(el) => (cardRefs.current["PlatformShare"] = el!)}>
          <ProgressBarChart
            chartData={progressBarData}
            handleExpand={() => handleExpand("PlatformShare")}
            titleIcon ={
              <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <BadgeInfo className="h-5 w-5 text-white" />
              </span>}  
            handleExportPng={() => onExport("png", "PlatformShare", "PlatformShare")}
            handleExportCsv={handleProgressCsvExport}
            isLoading={progressloading}
            dataKey="visit"
            title="Platform Share"
            isLabelist
            istotalvistors
            onItemClick={handleProgressClick}
            // height={280}
            refreshPage={true}
            onRefresh={handleResetPlatforms}
            cardHeight="17.550rem"
            contentHeight="13.375rem"
          />
        </div>

        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
          ref={(el) => (cardRefs.current["Placements"] = el!)}>
          <HorizontalVerticalBarChartV2
            onExpand={() => handleExpand("Placements")}
            onExport={() => onExport("png", "Placements", "Placements")}
            handleExport={handleHvbarCsvExport}
            titleIcon= { <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <ReplaceAll className="h-5 w-5 text-white" />
              </span>}  
            chartData={horizontalBarChartData}
            chartConfig={horizontalBarChartConfig}
            isLoading={hvbarloading}
            dataKey="value"
            title={`Placements — ${platformDisplay}`}
            isLegend={false}
            labelLine={true}
            barsize={30}
            cardHeight="17.550rem"
              containerHeight="9rem"
              barHeight="13rem"
            truncateLengthx={5}
            chartMargins={{ top: 0, right: -10, left: -10, bottom: 0 }}
            
            
          />
        </div>
      </div>



      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
          ref={(el) => (cardRefs.current["TotalCreatives"] = el!)}>
          <ChartAreaGradient
            handleExpand={() => handleExpand("TotalCreatives")}
            handleExportPng={() => onExport("png", "TotalCreatives", "TotalCreatives")}
            handleExportCsv={handlePpsCsvExport}
            title="Total Creatives Validated"
            chartData={areaChart}
            chartConfig={ppsChartConfig}
            isLoading={ppsloading}
            titleIcon= { <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <TicketCheck className="h-5 w-5 text-white" />
              </span>}  
            isLegend={true}
            truncateLength={20}
            XaxisLine={true}
            Xdatakey="label"
            CartesianGridVertical={true}
            cardHeight="17.550rem"
            height="12rem"
            contentHeight="9rem"
            chartMargins={{ top: 0, right: -10, left: -10, bottom: 0 }}
           
          />
        </div>

        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
          ref={(el) => (cardRefs.current["QualityMetrics"] = el!)}>
          <HorizontalVerticalBarChartV2
            chartData={qualityChartData}
            chartConfig={qualityChartConfig}
            onExpand={() => handleExpand("QualityMetrics")}
            onExport={() => onExport("png", "QualityMetrics", "QualityMetrics")}
            handleExport={handleQualityCsvExport}
            dataKey="value"
            title="Quality Metrics"
            titleIcon= { <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <ShieldCheck className="h-5 w-5 text-white" />
              </span>}  
            isLegend={true}
            isLoading={qualityloading}
            isSelect={true}
            selectoptions={fileTypeOptions.map((o: any) => o.label)}
            placeholder="Image"
            handleFrequencyChange={handleFileTypeChange}
            barsize={40}
            // isCustomLegend={true}
            // verticalHeight={268}
            cardHeight="17.550rem"
              containerHeight="9rem"
            barHeight="11rem"
            // truncateLength={5}
            chartMargins={{ top: 0, right: -10, left: -10, bottom: 0 }}
            
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
          ref={(el) => (cardRefs.current["CreativeScorecard"] = el!)}>
          <DynamicBarChartV2
            handleExpand={() => handleExpand("CreativeScorecard")}
            handleExportPng={() => onExport("png", "CreativeScorecard", "CreativeScorecard")}
            handleExportCsv={handleCreativeBarCsvExport}
            data={creativeChartData}
            config={creativeChartConfig}
            title="Best Practices Score"
            titleIcon= { <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <BookCheck className="h-5 w-5 text-white" />
              </span>}  
            //dataKey="best_practices_score"
            isLegend={true}
            // isCustomLegendContent={true}
            isLoading={creativeloading}
            barsize={25}
            isexportcsv={true}
          //truncateLength={20}
           cardHeight="17.550rem"
              containerHeight="10rem"
            barHeight="13rem"
            // truncateLength={5}
            chartMargins={{ top: 0, right: -10, left: -10, bottom: 0 }}
          />
        </div>

        <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
          ref={(el) => (cardRefs.current["MonthOnMonthTrend"] = el!)}>
          <DoubleLineChart
            handleExpand={() => handleExpand("MonthOnMonthTrend")}
            handleExportPng={() => onExport("png", "MonthOnMonthTrend", "MonthOnMonthTrend")}
            handleExportCsv={handleMonthwiseCsvExport}
            chartData={lineChartData ?? []}
            chartConfig={lineChartConfig}
            title="Month On Month Trend"
            titleIcon= { <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <Calendar className="h-5 w-5 text-white" />
              </span>}  
            isLoading={monthwiseloading}
            axisLineX={true}
            axisliney={true}
            isexportcsv={true}
            cardHeight="17.550rem"
              height="11rem"
              // containerHeight="10rem"
              chartMargins={{ top: 0, right: -10, left: -10, bottom: 0 }}
          />
        </div>
      </div>

      <div className="transition-all duration-300 hover:shadow-xl shadow-md border rounded-lg"
        ref={(el) => (cardRefs.current["BrandWiseScore"] = el!)}>

        <DynamicBarChartV2
          data={brandChartData}
          handleExpand={() => handleExpand("BrandWiseScore")}
          handleExportPng={() => onExport("png", "BrandWiseScore", "BrandWiseScore")}
          handleExportCsv={handleBrandWiseCsvExport}
          config={brandChartConfig}
          title="Brand Wise Score"
          titleIcon= { <span
                  className="inline-flex items-center justify-center w-7 h-7 rounded-md bg-gradient-to-br from-indigo-600 to-green-500">
              <Trello className="h-5 w-5 text-white" />
              </span>}  
          //dataKey="best_practices_score"
          isLegend={true}
          isCustomLegendContent={true}
          isLoading={brandloading}
          barsize={25}
          isexportcsv={true}
          cardHeight="17.550rem"
              containerHeight="10rem"
            barHeight="13rem"
            // truncateLength={5}
            chartMargins={{ top: 12, right: 24, left: 24, bottom: 12 }}
        />

      </div>

    </div>
  );
}

export default Page;