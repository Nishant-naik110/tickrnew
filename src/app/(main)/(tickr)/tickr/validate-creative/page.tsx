"use client";

import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import DynamicForm from "@/components/mf/charts/dynamicForm";
import StatCard from "@/components/ui/statCard";
import BulkUploadModal from "@/components/ui/bulkUpload";
import { toast } from "@/hooks/use-toast";
import Link from "next/link";
import { createPortal } from "react-dom";
import {
  useAnalysissApi,
  useBrandsApi,
  useFileUploadApi,
  usePlacementApi,
  usePlatformsApi,
  useRecentCreativesApi,
  useTabNamesApi,
  useFileTypeApi,
  useReValidateApi,
  useCreativeTypeApi,
  usePermissionApi,
} from "../../hooks/usetickr";
import { usePackage } from "@/components/mf/PackageContext";
import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/v2/skeleton";


interface FormValues {
  fileName: string;
  selectBrands: string;
  selectAnalysis: string;
  fileType: string;
  creativeType: string;
  platform: string[];
  placement: string[];
  scanType: string[];
  caption?: string;
  files?: File[];
}

interface UploadedItem {
  fileName: string;
  accessUrl?: string;
  jobId?: string;
  raw?: any;
  rowIndex?: number;
}

interface RevalidateData {
  brand: string[];
  platform: string[];
  placement: string[];
  file_type: string;
  analysis: string;
  creative_type: string;
  tab_name: string[];
  package_name: string;
  name: string;
  parent_job_id: string;
  text: string;
  disable_flag: {
    brand: boolean;
    platform: boolean;
    placement: boolean;
    file_type: boolean;
    analysis: boolean;
    creative_type: boolean;
    tab_name: boolean;
    name: boolean;
    text: boolean;
  };
}

const CONSTANTS = {
  DEFAULT_CARD_COUNT: 10,
  ALLOWED_FILE_EXTENSIONS: ["jpg", "jpeg", "png", "mp4", "mkv", "avi", "mpeg", "mov", "gif", "jfif"],
  SAMPLE_FILE_URL: "https://creativecompliance-content.mfilterit.net/sample_csv/bulk_creative_sample.csv",
  API_BASE_URL: process.env.NEXT_PUBLIC_TICKR,
} as const;

export default function ValidateCreativePage() {
  const { selectedPackage } = usePackage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const parentJobId = searchParams.get("parent_job_id");
  const packageFromQuery = searchParams.get("package");



  const getValidateCreativePath = useCallback(() => {
    if (typeof window === "undefined") return "/tickr/validate-creative";

    const currentPath = window.location.pathname;

    const validateCreativeIndex = currentPath.indexOf("validate-creative");
    if (validateCreativeIndex !== -1) {
      const basePath = currentPath.substring(0, validateCreativeIndex);
      return `${basePath}validate-creative`;
    }

    return "/tickr/validate-creative";
  }, []);


  const initialFormValues: Partial<FormValues> = {
    fileName: "",
    selectBrands: "",
    selectAnalysis: "",
    fileType: "",
    creativeType: "",
    platform: [],
    placement: [],
    scanType: [],
    caption: "",
  };

  const [formValues, setFormValues] = useState<Partial<FormValues>>(initialFormValues);
  const [formKey, setFormKey] = useState<number>(0);
  const [disabledFields, setDisabledFields] = useState<Record<string, boolean>>({});

  const [isUploading, setIsUploading] = useState<boolean>(false);

  const [isFileUploading, setIsFileUploading] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);

  const [showBulkModal, setShowBulkModal] = useState(false);

  const [uploadedItems, setUploadedItems] = useState<UploadedItem[]>([]);
  const [buildPayloadState, setBuildPayloadState] = useState<any>({ package_name: selectedPackage, file_data: [] });

  const [recentList, setRecentList] = useState<any[]>([]);

  const pendingUploadResolver = useRef<((data: any) => void) | null>(null);
  const uploadingRef = useRef(false);
  const hasPrefilledRef = useRef(false);
  const lastNormalUploadedFileRef = useRef<string | null>(null);
  const selectedPackageRef = useRef<string>(selectedPackage);
  const selectBrandsRef = useRef<string>("");
  const fileTypeRef = useRef<string>("");


  // Helper function - simple direct matching since API values match dropdown values
  const findMatch = useCallback((apiValue: string, options: any[]) => {
    if (!apiValue || !options?.length) return "";
    const apiLower = String(apiValue).toLowerCase().trim();
    const match = options.find(opt => {
      const optValue = String(opt.value || "").toLowerCase().trim();
      const optLabel = String(opt.label || "").toLowerCase().trim();
      return optValue === apiLower || optLabel === apiLower;
    });
    return match?.value || "";
  }, []);

  const normalizeArray = useCallback((value: any): any[] => {
    if (!value) return [];
    return Array.isArray(value) ? value : [value].filter(Boolean);
  }, []);

  const getFirstValue = useCallback((value: any): string => {
    if (!value) return "";
    return Array.isArray(value) ? value[0] : String(value);
  }, []);

  const effectivePackageName = packageFromQuery || selectedPackage || "";
  const [priorId, setPriorId] = useState<string>("");

  // Keep refs in sync to avoid closure issues
  useEffect(() => {
    selectedPackageRef.current = selectedPackage;
  }, [selectedPackage]);

  useEffect(() => {
    selectBrandsRef.current = formValues.selectBrands || "";
  }, [formValues.selectBrands]);

  useEffect(() => {
    fileTypeRef.current = formValues.fileType || "";
  }, [formValues.fileType]);

  // Simple API payloads
  const fileTypePayload = { package_name: effectivePackageName };
  const brandPayload = { package_name: effectivePackageName };
  const recentCreativesPayload = { package_name: effectivePackageName };
  const revalidatePayload = { job_id: parentJobId, package_name: effectivePackageName };

  // Simple API calls
  const { data: fileTypeData } = useFileTypeApi(fileTypePayload, !!effectivePackageName);
  const { data: branddata } = useBrandsApi(brandPayload, !!effectivePackageName);
  const { data: revalidateData } = useReValidateApi(revalidatePayload, !!parentJobId && !!effectivePackageName);
  const { data: recentCreativedata, refetch: refetchRecent } = useRecentCreativesApi(recentCreativesPayload);
  const { data: filedata } = useFileUploadApi(buildPayloadState, !!(buildPayloadState?.file_data && Array.isArray(buildPayloadState.file_data) && buildPayloadState.file_data.length > 0));

  // Get values from revalidate data
  const fileTypeFromRevalidate = revalidateData?.data?.file_type || "";
  const fileTypeValue = formValues.fileType || fileTypeFromRevalidate || "";
  const brandValue = formValues.selectBrands || (revalidateData?.data ? getFirstValue(revalidateData.data.brand) : "");
  const platformValue = formValues.platform?.length ? formValues.platform : (revalidateData?.data?.platform ? normalizeArray(revalidateData.data.platform) : []);

  // Dependent API payloads
  const tabNamePayload = { package_name: effectivePackageName, file_type: fileTypeValue };
  const analysisPayload = { package_name: effectivePackageName, brand: brandValue };
  const platformPayload = { package_name: effectivePackageName, file_type: fileTypeValue };
  const creativePayload = { package_name: effectivePackageName, file_type: fileTypeValue };
  const placementPayload = { package_name: effectivePackageName, file_type: fileTypeValue, platform: platformValue };
  const permissionPayload = { package_name: effectivePackageName, file_type: fileTypeValue };

  // Dependent API calls
  const { data: tabdata } = useTabNamesApi(tabNamePayload, !!effectivePackageName && !!fileTypeValue);
  const { data: analysisdata } = useAnalysissApi(analysisPayload, !!brandValue);
  const { data: platformdata } = usePlatformsApi(platformPayload, !!fileTypeValue);
  const { data: creativedata } = useCreativeTypeApi(creativePayload, !!fileTypeValue);
  const { data: placementdata } = usePlacementApi(placementPayload, !!fileTypeValue && platformValue.length > 0);
  const { data: permissionData, isLoading: permissionLoading } = usePermissionApi(permissionPayload, !!fileTypeValue && !!effectivePackageName);

  // Show form only after every field's API has data: brand, analysis, file type, creative type, platform, placement, scan type
  const placementNeeded = !!(fileTypeValue && platformValue.length > 0);
  const formDataReady =
    !!effectivePackageName &&
    !!(fileTypeData?.length && branddata?.data?.length && analysisdata?.data?.length &&
      creativedata?.data?.length && platformdata?.data?.length && tabdata?.data?.length) &&
    (!placementNeeded || placementdata != null);
  const hasFormBeenReadyRef = useRef(false);
  const prevPackageRef = useRef(effectivePackageName);
  if (formDataReady) hasFormBeenReadyRef.current = true;
  // Once form has been ready, never show skeleton again to avoid flip-flop and max update depth
  const showFormSkeleton = !!effectivePackageName && !formDataReady && !hasFormBeenReadyRef.current;

  const scanTypeInitializedRef = useRef(false);
  const platformInitializedRef = useRef(false);
  const placementInitializedRef = useRef(false);

  useEffect(() => {
    if (prevPackageRef.current !== effectivePackageName) {
      prevPackageRef.current = effectivePackageName;
      hasFormBeenReadyRef.current = false;
    }
  }, [effectivePackageName]);

  useEffect(() => {
    if (parentJobId) return;

    // 🔁 platform changed → placement must reset
    placementInitializedRef.current = false;

    setFormValues(prev => ({
      ...prev,
      placement: [],
    }));
  }, [formValues.platform, parentJobId]);


  useEffect(() => {
    if (!formValues.fileType) return;

    // 🔁 Reset initialization flags
    platformInitializedRef.current = false;
    placementInitializedRef.current = false;
    scanTypeInitializedRef.current = false;

    // 🔁 Reset dependent fields
    setFormValues(prev => ({
      ...prev,
      platform: [],
      placement: [],
      scanType: [],
    }));
  }, [formValues.fileType]);
  useEffect(() => {
    if (!formValues.fileType) return;

    queryClient.invalidateQueries({ queryKey: ["platformsApi"] });
    queryClient.invalidateQueries({ queryKey: ["placementApi"] });
  }, [formValues.fileType, queryClient]);

  useEffect(() => {
    if (parentJobId) return;

    if (!tabdata?.data?.length) return;

    setFormValues(prev => {
      // ✅ if user already has selection, do nothing
      if (prev.scanType && prev.scanType.length > 0) {
        return prev;
      }

      // ✅ select ALL scan types
      return {
        ...prev,
        scanType: tabdata.data.map((t: any) => t.value),
      };
    });
  }, [tabdata, parentJobId]);



  useEffect(() => {
    if (parentJobId) return;
    if (!formValues.fileType) return;
    if (!platformdata?.data?.length) return;
    if (platformInitializedRef.current) return;

    setFormValues(prev => ({
      ...prev,
      platform: prev.platform?.length ? prev.platform : [platformdata.data[0].value],
    }));

    platformInitializedRef.current = true;
  }, [formValues.fileType, platformdata, parentJobId]);



  useEffect(() => {
    if (parentJobId) return;

    // need both platform + placement data
    if (!formValues.platform?.length) return;
    if (!placementdata?.placements?.length) return;

    setFormValues(prev => {
      // ✅ if already selected, do nothing
      if (prev.placement && prev.placement.length > 0) {
        return prev;
      }

      // ✅ auto-select first placement
      return {
        ...prev,
        placement: [placementdata.placements[0].value],
      };
    });
  }, [formValues.platform, placementdata, parentJobId]);






  useEffect(() => {
    const newPriorId = revalidateData?.data?.prior_job_id || "";
    if (newPriorId && newPriorId !== priorId) {
      setPriorId(newPriorId);
    }
  }, [revalidateData?.data?.prior_job_id, priorId]);

  const permissions = !permissionData?.data
    ? { platform: undefined, placement: undefined, creative_type: undefined, scan_type: undefined }
    : Object.keys(permissionData.data).length === 0
      ? { platform: false, placement: false, creative_type: false, scan_type: false }
      : {
        platform: permissionData.data.platform === true,
        placement: permissionData.data.placement === true,
        creative_type: permissionData.data.creative_type === true,
        scan_type: permissionData.data.scan_type === true,
      };

  const clearFormData = useCallback(() => {
    setUploadedItems((currentItems) => {
      const hasUploadedItems = currentItems.length > 0;
      const shouldRedirect = parentJobId && hasUploadedItems;

      if (shouldRedirect) {
        setTimeout(() => {
          window.location.href = getValidateCreativePath();
        }, 300);
      }

      return [];
    });

    setFormValues(initialFormValues);
    setDisabledFields({});
    setFormKey((k) => k + 1);
    platformInitializedRef.current = false;
    placementInitializedRef.current = false;
    hasPrefilledRef.current = false;
  }, [parentJobId, getValidateCreativePath]);

  const readFileAsDataUrl = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read file"));
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(file);
    });
  }, []);

  const validateFileExtension = useCallback((file: File): boolean => {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    return CONSTANTS.ALLOWED_FILE_EXTENSIONS.includes(ext as any);
  }, []);

  const isBulkUploadRef = useRef(false);
  const uploadOneFileViaHook = useCallback(async (file: File, rowContext?: any): Promise<UploadedItem> => {
    if (uploadingRef.current) {
      // 🔥 Only block bulk uploads
      if (isBulkUploadRef.current) {
        toast({
          title: "Upload in progress",
          description: "Please wait for the current file to finish uploading.",
          variant: "destructive",
        });
        throw new Error("Upload already in progress");
      }

      // ✅ Normal upload → silently ignore
      return Promise.resolve({
        fileName: file.name,
      } as UploadedItem);
    }


    uploadingRef.current = true;
    setIsFileUploading(true);
    setUploadProgress(0);

    const uniqueId = Date.now() + Math.random();

    // Always use the latest values from refs to avoid closure issues
    const currentPackage = selectedPackageRef.current || selectedPackage;
    // Read brand from multiple sources to ensure we get the latest value
    const currentBrand = rowContext?.brand || selectBrandsRef.current || formValues.selectBrands || (parentJobId ? getFirstValue(revalidateData?.data?.brand) : "") || "";
    // Read fileType from multiple sources to ensure we get the latest value
    const currentFileType = rowContext?.file_type || fileTypeRef.current || formValues.fileType || fileTypeFromRevalidate || "";

    const brandForUpload = currentBrand;
    const fileTypeForUpload = currentFileType;

    try {
      setUploadProgress(5);

      // Step 1: Call get_s3_url API with JSON payload (metadata only, not the actual file)
      // Ensure brand is not empty - use "all" only as last resort
      const finalBrand = brandForUpload && brandForUpload.trim() !== "" ? brandForUpload : "all";

      const payload = {
        package_name: currentPackage,
        file_data: [
          {
            file_name: file.name,
            content_type: file.type || "application/octet-stream",
            package: currentPackage,
            brand: finalBrand,
            file_type: fileTypeForUpload,
          },
        ],
      };

      const idToken = typeof window !== "undefined" ? window.localStorage.getItem("IDToken") : null;
      if (!idToken) {
        throw new Error("No authentication token available");
      }

      setUploadProgress(10);

      const s3UrlData = await fetch(`${CONSTANTS.API_BASE_URL}/validate_creative/get_s3_url`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json, text/plain, */*",
          Authorization: `${idToken}`,
        },
        body: JSON.stringify(payload),
      }).then(async (response) => {
        if (!response.ok) {
          const errorText = await response.text().catch(() => "");
          throw new Error(`get_s3_url API failed: ${response.status} ${errorText}`);
        }
        return response.json();
      });

      const upload_url = s3UrlData?.data?.url ?? s3UrlData?.url ?? s3UrlData?.data?.upload_url ?? s3UrlData?.data?.presigned_url;
      const access_url = s3UrlData?.data?.access_url ?? s3UrlData?.data?.url ?? s3UrlData?.url;
      const job_id = s3UrlData?.data?.job_id ?? s3UrlData?.job_id;

      const fileMeta = s3UrlData?.data?.files?.[0] ?? s3UrlData?.files?.[0];
      const upload_url_from_files = fileMeta?.upload_url ?? fileMeta?.presigned_url ?? fileMeta?.uploadUrl;
      const access_url_from_files = fileMeta?.access_url ?? fileMeta?.accessUrl ?? fileMeta?.upload_url;
      const job_id_from_files = fileMeta?.job_id ?? fileMeta?.jobId ?? fileMeta?.id;

      const final_upload_url = upload_url || upload_url_from_files;
      const final_access_url = access_url || access_url_from_files;
      const final_job_id = job_id || job_id_from_files;

      if (!final_upload_url) {
        throw new Error("No upload_url returned by server");
      }

      setUploadProgress(20);

      const uploadResponse = await fetch(final_upload_url, {
        method: 'PUT',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
          "Content-Disposition": `attachment; filename="${file.name}"`
        },
        body: file,
      });

      if (!uploadResponse.ok) {
        throw new Error(`S3 upload failed: ${uploadResponse.status} ${uploadResponse.statusText}`);
      }

      setUploadProgress(90);

      const uploadedItem: UploadedItem = {
        fileName: file.name,
        accessUrl: final_access_url,
        jobId: final_job_id,
        raw: s3UrlData,
        rowIndex: rowContext?._rowIndex,
      };

      setUploadedItems((prev) => [uploadedItem, ...prev]);

      setUploadProgress(100);

      return uploadedItem;
    } finally {
      const currentPackage = selectedPackageRef.current || selectedPackage;
      setBuildPayloadState({ package_name: currentPackage, file_data: [] });
      pendingUploadResolver.current = null;
      uploadingRef.current = false;
      setIsFileUploading(false);
      setUploadProgress(0);
    }
  }, [selectedPackage, formValues.selectBrands, formValues.fileType, parentJobId, revalidateData, fileTypeFromRevalidate, getFirstValue]);

  // Simple prefill: set top 3 fields immediately, rest when APIs ready
  useEffect(() => {
    if (!parentJobId || !revalidateData?.data) return;
    const data = revalidateData.data as RevalidateData;

    // Prefill top 3 fields immediately
    if (data.name) {
      setFormValues((prev) => prev.fileName ? prev : { ...prev, fileName: data.name });
    }
    if (branddata?.data?.length && data.brand) {
      const matchedBrand = findMatch(getFirstValue(data.brand), branddata.data);
      if (matchedBrand) {
        setFormValues((prev) => prev.selectBrands ? prev : { ...prev, selectBrands: matchedBrand });
      }
    }
    if (analysisdata?.data?.length && data.analysis) {
      const matchedAnalysis = findMatch(data.analysis, analysisdata.data);
      if (matchedAnalysis) {
        setFormValues((prev) => prev.selectAnalysis ? prev : { ...prev, selectAnalysis: matchedAnalysis });
      }
    }

    // Prefill rest when all APIs ready
    if (hasPrefilledRef.current || !fileTypeData?.length) return;
    if (data.file_type && !tabdata?.data?.length) return;
    if (data.file_type && !platformdata?.data?.length) return;
    if (data.platform && data.file_type && !placementdata?.placements?.length) return;
    if (data.creative_type && data.file_type && !creativedata?.data?.length) return;

    let matchedFileType = findMatch(data.file_type, fileTypeData);
    if (!matchedFileType && data.file_type) {
      const directMatch = fileTypeData.find((opt: any) =>
        String(opt.value || "").toLowerCase().trim() === String(data.file_type || "").toLowerCase().trim() ||
        String(opt.label || "").toLowerCase().trim() === String(data.file_type || "").toLowerCase().trim()
      );
      matchedFileType = directMatch?.value || "";
    }
    let matchedCreativeType = findMatch(data.creative_type, creativedata?.data || []);
    if (!matchedCreativeType && data.creative_type && creativedata?.data?.length) {
      const directMatch = creativedata.data.find((opt: any) =>
        String(opt.value || "").toLowerCase().trim() === String(data.creative_type || "").toLowerCase().trim() ||
        String(opt.label || "").toLowerCase().trim() === String(data.creative_type || "").toLowerCase().trim()
      );
      matchedCreativeType = directMatch?.value || "";
    }

    const platformValues = normalizeArray(data.platform);
    const matchedPlatforms = platformdata?.data?.length
      ? platformValues.map((val: string) => findMatch(val, platformdata.data)).filter(Boolean) as string[]
      : [];
    const placementValues = normalizeArray(data.placement);
    const matchedPlacements = placementdata?.placements?.length
      ? placementValues.map((val: string) => findMatch(val, placementdata.placements || [])).filter(Boolean) as string[]
      : [];
    const tabNameValues = normalizeArray(data.tab_name);
    const matchedScanTypes = tabdata?.data
      ? tabNameValues.map((val: string) => tabdata.data?.find((opt: any) =>
        String(opt.value || "").toLowerCase().trim() === String(val || "").toLowerCase().trim()
      )?.value).filter(Boolean) as string[]
      : [];

    setFormValues((prev) => ({
      ...prev,
      fileType: matchedFileType || prev.fileType,
      creativeType: matchedCreativeType || prev.creativeType,
      platform: matchedPlatforms.length > 0 ? matchedPlatforms : platformValues,
      placement: matchedPlacements.length > 0 ? matchedPlacements : placementValues,
      scanType: matchedScanTypes,
      caption: data.text || prev.caption,
    }));

    if (data.disable_flag) {
      setDisabledFields({
        fileName: data.disable_flag.name || false,
        selectBrands: data.disable_flag.brand || false,
        selectAnalysis: data.disable_flag.analysis || false,
        fileType: data.disable_flag.file_type || false,
        creativeType: data.disable_flag.creative_type || false,
        caption: data.disable_flag.text || false,
      });
    }

    setFormKey((k) => k + 1);
    hasPrefilledRef.current = true;
  }, [parentJobId, revalidateData, branddata, fileTypeData, analysisdata, tabdata, platformdata, placementdata, creativedata, findMatch, getFirstValue, normalizeArray]);

  const prevParentJobIdRef = useRef<string | null>(null);

  useEffect(() => {
    const prevParentJobId = prevParentJobIdRef.current;
    const currentParentJobId = parentJobId;

    if (prevParentJobId !== currentParentJobId) {
      hasPrefilledRef.current = false;
    }

    if (prevParentJobId && !currentParentJobId) {
      queryClient.invalidateQueries({ queryKey: ["recentcreativesApi"] });
      queryClient.invalidateQueries({ queryKey: ["brandsApi"] });
      queryClient.invalidateQueries({ queryKey: ["fileApi"] });
      queryClient.invalidateQueries({ queryKey: ["analysisApi"] });
      queryClient.invalidateQueries({ queryKey: ["platformsApi"] });
      queryClient.invalidateQueries({ queryKey: ["placementApi"] });
      queryClient.invalidateQueries({ queryKey: ["tabnamesApi"] });
      queryClient.invalidateQueries({ queryKey: ["creativeApi"] });
      setFormValues(initialFormValues);
      setUploadedItems([]);
      setRecentList([]);
      setFormKey((k) => k + 1);
      setTimeout(() => {
        refetchRecent();
      }, 100);
    }

    prevParentJobIdRef.current = currentParentJobId;
  }, [parentJobId, refetchRecent, queryClient]);

  useEffect(() => {
    if (!selectedPackage) return;
    if (parentJobId) return;

    clearFormData();
    setRecentList([]);
  }, [selectedPackage, parentJobId]);

  useEffect(() => {
    if (parentJobId) return;

    setFormValues((prev) => {
      const updates: Partial<FormValues> = {};

      if (branddata?.data && branddata.data.length > 0 && !prev.selectBrands) {
        updates.selectBrands = branddata.data[0].value;
      }

      if (fileTypeData && fileTypeData.length > 0 && !prev.fileType) {
        updates.fileType = fileTypeData[0].value;
      }

      if (analysisdata?.data && analysisdata.data.length > 0 && (prev.selectBrands || updates.selectBrands) && !prev.selectAnalysis) {
        updates.selectAnalysis = analysisdata.data[0].value;
      }

      if (creativedata?.data && creativedata.data.length > 0 && (prev.fileType || updates.fileType) && !prev.creativeType) {
        updates.creativeType = creativedata.data[0].value;
      }



      if (tabdata?.data && tabdata.data.length > 0 && (!prev.scanType || prev.scanType.length === 0)) {
        updates.scanType = tabdata.data.map((item: any) => item.value);
      }

      if (Object.keys(updates).length > 0) {
        const newValues = { ...prev, ...updates };

        return newValues;
      }

      return prev;
    });
  }, [tabdata, branddata, fileTypeData, analysisdata, creativedata, parentJobId]);

  // In normal validate mode: automatically select first platform value when fileType changes
  // This ensures platform gets selected when platformdata loads after fileType change
  // useEffect(() => {
  //   if (parentJobId) return; // Skip in revalidate mode
  //   if (!formValues.fileType) return;
  //   if (!platformdata?.data || platformdata.data.length === 0) return;

  //   const currentPlatform = Array.isArray(formValues.platform) ? formValues.platform : [];
  //   const optionValues = platformdata.data.map((p: any) => p.value);

  //   // Select first value if platform is empty (happens when fileType changes)
  //   if (currentPlatform.length === 0) {
  //     setFormValues((prev) => {
  //       // Double-check to avoid unnecessary updates
  //       const prevPlatform = Array.isArray(prev.platform) ? prev.platform : [];
  //       if (prevPlatform.length === 0) {
  //         return {
  //           ...prev,
  //           platform: [optionValues[0]],
  //         };
  //       }
  //       return prev;
  //     });
  //   }
  // }, [formValues.fileType, formValues.platform, platformdata, parentJobId]);

  // Helper: Parse numeric value from string or number
  const parseNumeric = useCallback((value: string | number | undefined, defaultValue = 0): number => {
    if (typeof value === "number") return value;
    if (typeof value === "string") {
      const parsed = parseFloat(value.replace(/[^0-9.-]+/g, ""));
      return Number.isFinite(parsed) ? parsed : defaultValue;
    }
    return defaultValue;
  }, []);

  useEffect(() => {
    const raw: any[] = Array.isArray(recentCreativedata?.data) ? recentCreativedata.data : Array.isArray(recentCreativedata) ? recentCreativedata : [];

    if (raw.length === 0 && recentList.length > 0) return;

    const mapped = raw.slice(0, CONSTANTS.DEFAULT_CARD_COUNT).map((it: any) => ({
      id: it.id ?? it.job_id ?? it.creative_id ?? `${Math.random().toString(36).slice(2, 9)}`,
      fileName: it.name ?? it.title ?? it.creative_id ?? "Untitled",
      imageUrl: it.image_url ?? it.imageUrl ?? it.thumbnailUrl ?? "",
      score: parseNumeric(it.score),
      observations: parseNumeric(it.number_of_observations),
      data: it,
    }));
    setRecentList(mapped);
  }, [recentCreativedata, recentList.length, parseNumeric]);


  useEffect(() => {
    if (!filedata) return;
    if (pendingUploadResolver.current) {
      try {
        pendingUploadResolver.current(filedata);
      } catch (e) {
        console.warn("resolver failed", e);
      }
      pendingUploadResolver.current = null;
    }
  }, [filedata]);


  const handleFormSubmit = useCallback(async (values: Record<string, any>) => {
    const fileNameLocal = values.fileName ?? "";
    const inputFiles: File[] = values.files ? (Array.isArray(values.files) ? values.files : Array.from(values.files as FileList)) : [];

    if (inputFiles.length > 0) {
      const invalidFiles = inputFiles.filter((f) => !validateFileExtension(f));
      if (invalidFiles.length > 0) {
        toast({
          title: "Invalid file type",
          description: `Invalid files: ${invalidFiles.map((f) => f.name).join(", ")}`,
          variant: "destructive",
        });
        return;
      }
    }

  }, [validateFileExtension, readFileAsDataUrl]);

  const onSubmitAndReset = useCallback(async (values: Record<string, any>) => {
    setIsUploading(true);
    try {
      const inputFiles: File[] = values.files ? (Array.isArray(values.files) ? values.files : Array.from(values.files as FileList)) : [];

      if (inputFiles.length === 0) {
        toast({ title: "No file selected", description: "Please upload a file before submitting", variant: "destructive" });
        return;
      }

      const missingFiles = inputFiles.filter(file => !uploadedItems.find((u) => u.fileName === file.name));
      if (missingFiles.length > 0) {
        toast({ title: "Not uploaded yet", description: `Please wait for ${missingFiles.map(f => f.name).join(", ")} to finish uploading`, variant: "destructive" });
        return;
      }


      const currentFileType = formValues.fileType || fileTypeFromRevalidate;

      if (parentJobId && currentFileType && !permissionData?.data && permissionLoading) {
        toast({
          title: "Loading permissions",
          description: "Please wait while we check field requirements...",
        });
        return;
      }

      const hasPermissions = !!permissionData?.data;
      const requirePlatform = hasPermissions && permissions.platform === true;
      const requirePlacement = hasPermissions && permissions.placement === true;
      const requireScanType = hasPermissions && permissions.scan_type === true;
      const requireCreativeType = hasPermissions && permissions.creative_type === true;

      if (parentJobId && currentFileType && !permissionData?.data && !permissionLoading) {
        console.warn("⚠️ Permission API not loaded in revalidate mode but file type exists. This might cause validation issues.", {
          fileType: currentFileType,
          fileTypeFromRevalidate,
          formValuesFileType: formValues.fileType,
          permissionPayload
        });
      }

      const brandValue = formValues.selectBrands || (parentJobId ? getFirstValue(revalidateData?.data?.brand) : "");
      const analysisValue = formValues.selectAnalysis || (parentJobId ? revalidateData?.data?.analysis || "" : "");
      const fileTypeValue = formValues.fileType || fileTypeFromRevalidate || "";
      const creativeTypeValue = formValues.creativeType || (parentJobId ? revalidateData?.data?.creative_type || "" : "");
      const platformValue = formValues.platform?.length ? formValues.platform : (parentJobId ? normalizeArray(revalidateData?.data?.platform || []) : []);
      const placementValue = formValues.placement?.length ? formValues.placement : (parentJobId ? normalizeArray(revalidateData?.data?.placement || []) : []);
      const scanTypeValue = formValues.scanType?.length ? formValues.scanType : (parentJobId ? normalizeArray(revalidateData?.data?.tab_name || []) : []);

      // Validation helper
      const validateField = (value: any, fieldName: string, isArray = false) => {
        if (isArray) {
          if (!Array.isArray(value) || value.length === 0) {
            toast({ title: "Incomplete form", description: `${fieldName} is required. Please select at least one ${fieldName.toLowerCase()} before submitting.`, variant: "destructive" });
            return false;
          }
        } else {
          if (!value || value === "") {
            toast({ title: "Incomplete form", description: `${fieldName} is required. Please select a ${fieldName.toLowerCase()} before submitting.`, variant: "destructive" });
            return false;
          }
        }
        return true;
      };

      if (!validateField(brandValue, "Brand")) return;
      if (!validateField(analysisValue, "Analysis")) return;
      if (!validateField(fileTypeValue, "File type")) return;
      if (requireCreativeType && !validateField(creativeTypeValue, "Creative type")) return;
      if (requirePlatform && !validateField(platformValue, "Platform", true)) return;
      if (requirePlacement && !validateField(placementValue, "Placement", true)) return;
      if (requireScanType && !validateField(scanTypeValue, "Scan type", true)) return;

      // Always use the latest selectedPackage from ref to avoid closure issues
      const currentPackage = selectedPackageRef.current || selectedPackage;

      const keys = inputFiles.map((file) => {
        const uploaded = uploadedItems.find((u) => u.fileName === file.name);
        const payload: any = {
          brand: brandValue,
          name: formValues.fileName || "",
          url: uploaded?.accessUrl ?? "",
          analysis: analysisValue,
          type: fileTypeValue,
          package_name: currentPackage,
          text: formValues.caption || "",
          job_id: uploaded?.jobId ?? null,
        };

        // if (formValues.fileName && formValues.fileName.trim() !== "") {
        //   payload.name = formValues.fileName.trim();
        // }

        if (revalidateData?.data?.parent_job_id || parentJobId) {
          payload.parent_job_id = revalidateData?.data?.parent_job_id || parentJobId;
        }

        // Add prior_job_id in revalidate mode
        if (parentJobId && priorId) {
          payload.prior_job_id = priorId;
        }

        if (requirePlatform && platformValue?.length) payload.platform = platformValue.join(",");
        if (requirePlacement && placementValue?.length) payload.placement = placementValue.join(",");
        if (requireScanType && scanTypeValue?.length) payload.tab_name = scanTypeValue.join(",");
        if (requireCreativeType && creativeTypeValue) payload.creative_type = creativeTypeValue;

        return payload;
      });

      const payload = {
        key: keys,
        package_name: currentPackage,
        batch_id: `MULTI_${Date.now()}`,
      };

      const optimisticItems = await Promise.all(inputFiles.map(async (file, index) => {
        const uploaded = uploadedItems.find((u) => u.fileName === file.name);
        const previewImage = await readFileAsDataUrl(file).catch(() => uploaded?.accessUrl ?? "");
        return {
          id: uploaded?.jobId ?? `local_submit_${Date.now()}_${index}`,
          fileName: keys[index].name || uploaded?.fileName || file.name,
          imageUrl: previewImage || uploaded?.accessUrl || "",
          score: 0,
          observations: 0,
          data: { ...keys[index], _optimistic: true },
        };
      }));

      setRecentList((prev) => [...optimisticItems, ...prev].slice(0, CONSTANTS.DEFAULT_CARD_COUNT));
      toast({
        title: "Submitting...",
        description: `${inputFiles.length} file${inputFiles.length > 1 ? "s" : ""} added to recent creatives`,
      });

      const idToken = typeof window !== "undefined" ? window.localStorage.getItem("IDToken") : null;
      const resp = await fetch(`${CONSTANTS.API_BASE_URL}/validate_creative/validate_creative`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(idToken && { Authorization: idToken }),
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const errorText = await resp.text().catch(() => "");
        console.error("Submit failed:", resp.status, errorText);
        throw new Error(`Submit failed: ${resp.status} ${errorText}`);
      }

      const result = await resp.json().catch(() => null);

      refetchRecent();

      toast({
        title: "Submitted Successfully",
        description: `${inputFiles.length} file${inputFiles.length > 1 ? "s have" : " has"} been validated and submitted`,
      });

      const updatedItems = optimisticItems.map((optimisticItem, index) => {
        const serverResult = Array.isArray(result?.data) ? result.data[index] : result;
        const serverJobId = serverResult?.job_id || serverResult?.id || serverResult?.data?.job_id || serverResult?.data?.id || optimisticItem.id;
        return {
          id: serverJobId,
          fileName: optimisticItem.fileName,
          imageUrl: optimisticItem.imageUrl,
          score: serverResult?.score ?? 0,
          observations: serverResult?.number_of_observations ?? 0,
          data: { ...optimisticItem.data, ...(serverResult ?? {}) },
        };
      });

      setRecentList((prev) => {
        const updated = prev.map((it) => {
          const optimisticItem = optimisticItems.find(opt => String(opt.id) === String(it.id));
          return optimisticItem ? updatedItems[optimisticItems.indexOf(optimisticItem)] : it;
        });
        return updated.slice(0, CONSTANTS.DEFAULT_CARD_COUNT);
      });

      await handleFormSubmit(values);

      if (parentJobId) {
        setTimeout(() => {
          window.location.href = getValidateCreativePath();
        }, 500);
        return;
      }

      setTimeout(() => clearFormData(), 100);
    } catch (err: any) {
      console.error("Submit error:", err);
      toast({
        title: "Submit failed",
        description: err?.message ?? "Failed to submit creative",
        variant: "destructive",
      });

      setRecentList((prev) => prev.filter((it) => !(String(it.id).startsWith("local_submit_"))));
    } finally {
      setIsUploading(false);
    }
  }, [selectedPackage, handleFormSubmit, formValues, uploadedItems, clearFormData, refetchRecent, readFileAsDataUrl, permissionData, permissions, fileTypeFromRevalidate, permissionLoading, getValidateCreativePath, parentJobId, revalidateData, getFirstValue, normalizeArray, priorId]);

  const handleBulkConfirm = useCallback(async (rows: any[]) => {
    const idToken =
      typeof window !== "undefined" ? window.localStorage.getItem("IDToken") : null;
    setIsUploading(true);
    try {
      if (!rows || rows.length === 0) {
        toast({
          title: "No rows",
          description: "No rows to upload",
          variant: "destructive",
        });
        return;
      }

      // Always use the latest selectedPackage from ref to avoid closure issues
      const currentPackage = selectedPackageRef.current || selectedPackage;

      const uploadedRows = rows.map((r) => {
        const rowUploaded = uploadedItems.find((u) => u.rowIndex === r._rowIndex) ?? uploadedItems.find((u) => u.fileName === r.selectedFile?.name);
        if (!rowUploaded) {
          toast({ title: "Missing upload", description: `Row ${r._rowIndex + 2} does not have an uploaded file`, variant: "destructive" });
          throw new Error(`Row ${r._rowIndex + 2} missing upload`);
        }
        return { row: r, access_url: rowUploaded.accessUrl, job_id: rowUploaded.jobId, selectedFileName: rowUploaded.fileName };
      });

      const keys = uploadedRows.map((u) => ({
        brand: u.row.brand ?? formValues.selectBrands ?? "",
        url: u.access_url,
        platform: u.row.platform ?? "",
        placement: u.row.placement ?? "",
        analysis: u.row.analysis ?? formValues.selectAnalysis ?? "",
        type: u.row.file_type ?? formValues.fileType ?? "",
        package_name: currentPackage,
        name: u.selectedFileName ?? "bulk_item",
        text: u.row.adv_title ?? u.row.description ?? "bulk upload",
        tab_name: u.row.tab_name ?? "asci,platform_best,greenwash,brand_checks,email_checks,legal_checks,model_checks",
        job_id: u.job_id ?? null,
        creative_type: u.row.creative_type ?? formValues.creativeType ?? "paid",
      }));

      const payload = { key: keys, package_name: currentPackage, batch_id: `BULK_${Date.now()}` };

      const resp = await fetch(`${CONSTANTS.API_BASE_URL}/validate_creative/validate_creative`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(idToken && { Authorization: idToken }),
        },
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const errorText = await resp.text().catch(() => "");
        console.error("Bulk submit failed:", resp.status, errorText);
        throw new Error(`Submit failed: ${resp.status} ${errorText}`);
      }

      const result = await resp.json().catch(() => null);

      toast({
        title: "Bulk upload complete",
        description: `Uploaded ${uploadedRows.length} items and submitted`,
      });

      const newItems = keys.map((k, idx) => ({
        id: k.job_id ?? `local_bulk_${Date.now()}_${idx}`,
        fileName: k.name ?? `bulk_item_${idx}`,
        imageUrl: "",
        score: "",
        observations: 0,
        data: { ...k, ...(result ?? {}) },
      }));
      setRecentList((prev) => [...newItems, ...prev].slice(0, CONSTANTS.DEFAULT_CARD_COUNT));
      refetchRecent?.();

      setShowBulkModal(false);
    } catch (err: any) {
      console.error("Bulk submit error:", err);
      toast({
        title: "Submit failed",
        description: err?.message ?? "Failed to submit bulk upload",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  }, [selectedPackage, uploadedItems, formValues, refetchRecent]);


  const dynamicFields = useMemo(() => {
    const isRevalidateMode = !!parentJobId;

    const FILE_TYPE_OPTIONS = fileTypeData?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];
    const TAB_NAME_OPTIONS = tabdata?.data?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];
    const BRAND_OPTIONS = branddata?.data?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];
    const ANALYSIS_OPTIONS = analysisdata?.data?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];
    const PLATFORM_OPTIONS = platformdata?.data?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];
    const PLACEMENT_OPTIONS = placementdata?.placements?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];
    const CREATIVE_TYPE_OPTIONS = creativedata?.data?.map((i: any) => ({ label: i.label, value: i.value })) ?? [];

    const getDefaultValue = (fieldId: string, options: Array<{ label: string; value: string }>, isMultiSelect: boolean = false) => {
      const formValue = formValues[fieldId as keyof FormValues];

      if (isMultiSelect) {
        if (formValue && Array.isArray(formValue) && formValue.length > 0) {
          return formValue;
        }

        const revalidateDataToUse = revalidateData?.data || revalidateData;

        if (parentJobId && revalidateDataToUse && (!formValue || (Array.isArray(formValue) && formValue.length === 0))) {
          const data = revalidateDataToUse as RevalidateData;
          let revalidateValues: string[] = [];

          if (fieldId === "platform" && data.platform) {
            revalidateValues = normalizeArray(data.platform);
          } else if (fieldId === "placement" && data.placement) {
            revalidateValues = normalizeArray(data.placement);
          } else if (fieldId === "scanType" && data.tab_name) {
            revalidateValues = normalizeArray(data.tab_name);
          }

          if (revalidateValues.length > 0 && options.length > 0) {
            const matchedValues = revalidateValues
              .map((val: string) => findMatch(val, options))
              .filter(Boolean) as string[];

            if (matchedValues.length > 0) {
              return matchedValues;
            }
          }
        }

        if (
          !parentJobId &&
          options.length > 0 &&
          formValue === undefined
        ) {

          return [options[0].value];
        }
        if (
          fieldId === "scanType" &&
          !parentJobId &&
          options.length > 0 &&
          !scanTypeInitializedRef.current
        ) {
          scanTypeInitializedRef.current = true;
          return options.map(opt => opt.value); // ✅ SELECT ALL
        }



        return [];

        return [];
      } else {
        if (formValue && formValue !== "") {
          return formValue;
        }

        const revalidateDataToUse = revalidateData?.data || revalidateData;
        if (parentJobId && revalidateDataToUse && (!formValue || formValue === "")) {
          const data = revalidateDataToUse as RevalidateData;
          let revalidateValue: string = "";

          if (fieldId === "fileType" && data.file_type) {
            revalidateValue = data.file_type;
          } else if (fieldId === "creativeType" && data.creative_type) {
            revalidateValue = data.creative_type;
          }

          if (revalidateValue && options.length > 0) {
            const matchedValue = findMatch(revalidateValue, options);

            if (matchedValue) {
              return matchedValue;
            }
          }
        }


        return "";
      }
    };

    const mapValuesToOptions = (values: string[], options: any[]) => {
      return options.filter(opt => values.includes(opt.value));
    };

    const allFields = [
      { id: "fileName", label: "File Name", type: "input" as const, placeholder: "Enter file name", defaultValue: formValues.fileName || "", disabled: isRevalidateMode ? true : disabledFields.fileName, required: false, tooltip: "Give your creative a clear, recognizable name for easy tracking." },
      { id: "selectBrands", label: "Brands / Groups", type: "select" as const, options: BRAND_OPTIONS, placeholder: "Select Brand", defaultValue: getDefaultValue("selectBrands", BRAND_OPTIONS) as string, disabled: isRevalidateMode ? true : disabledFields.selectBrands, required: true, tooltip: "Choose which brand the creative belongs to." },
      { id: "selectAnalysis", label: "Select Analysis", type: "select" as const, options: ANALYSIS_OPTIONS, placeholder: "Select Analysis", defaultValue: getDefaultValue("selectAnalysis", ANALYSIS_OPTIONS) as string, disabled: isRevalidateMode ? true : (disabledFields.selectAnalysis || !formValues.selectBrands), required: true, tooltip: "Pick the stage of the creative it is being validated in (PreFlight / PostFlight / Social Media Audits)" },
      { id: "fileType", label: "Creative File Type", type: "select" as const, options: FILE_TYPE_OPTIONS, placeholder: "Select file type", defaultValue: getDefaultValue("fileType", FILE_TYPE_OPTIONS) as string, disabled: isRevalidateMode ? true : disabledFields.fileType, required: true, tooltip: "Select your file format category (Image / Video / Emailer / Text)" },
      { id: "creativeType", label: "Creative Media Type", type: "select" as const, placeholder: "Select Creative Type", options: CREATIVE_TYPE_OPTIONS, defaultValue: getDefaultValue("creativeType", CREATIVE_TYPE_OPTIONS) as string, disabled: isRevalidateMode ? true : (disabledFields.creativeType || !formValues.fileType), required: true, tooltip: "Define what kind of creative this is (Organic or Paid)" },
      { id: "platform", label: "Platform", type: "multiselect" as const, options: PLATFORM_OPTIONS, placeholder: "Select platform(s)", defaultValue: getDefaultValue("platform", PLATFORM_OPTIONS, true) as string[], disabled: isRevalidateMode ? true : false, required: true, tooltip: "Choose the platform the creative will be published on (Facebook, Instagram, Google Ads, Email etc.)" },



      { id: "placement", label: "Placement", type: "multiselect" as const, options: PLACEMENT_OPTIONS, placeholder: "Select placement(s)", defaultValue: getDefaultValue("placement", PLACEMENT_OPTIONS, true) as string[], disabled: isRevalidateMode ? true : false, required: true, tooltip: "Specify the exact location on the platform (feed, story, sidebar, Print Media etc.)" },
      { id: "scanType", label: "Scan Type", type: "multiselect" as const, options: TAB_NAME_OPTIONS, placeholder: "Select scan type", defaultValue: getDefaultValue("scanType", TAB_NAME_OPTIONS, true) as string[], disabled: isRevalidateMode ? true : false, required: true, tooltip: "Select the validation level (ASCI compliance, Platform Compliance etc.)" },
      { id: "caption", label: "Text / Caption (Optional)", type: "textarea" as const, placeholder: "Write your caption here...", defaultValue: formValues.caption || "", disabled: isRevalidateMode ? true : disabledFields.caption, required: false, tooltip: "Add any text or description that goes with your creative as caption." },
      { id: "files", label: "Upload Files", type: "file" as const, required: false, disabled: isFileUploading || isUploading },
    ];

    const hasFileType = !!(formValues.fileType || (parentJobId && fileTypeFromRevalidate));

    return allFields.filter((field) => {
      if (["fileName", "selectBrands", "selectAnalysis", "fileType", "caption"].includes(field.id)) {
        return true;
      }

      if (field.id === "files") {
        const currentFileType = formValues.fileType || fileTypeFromRevalidate || "";
        if (typeof currentFileType === "string" && currentFileType.toLowerCase() === "text") {
          return false;
        }
        return true;
      }

      if (!hasFileType) {
        return true;
      }

      if (!permissionData?.data) {
        return true;
      }

      if (field.id === "creativeType") {
        return permissions.creative_type === true;
      }
      if (field.id === "platform") {
        return permissions.platform === true;
      }
      if (field.id === "placement") {
        return permissions.placement === true;
      }
      if (field.id === "scanType") {
        return permissions.scan_type === true;
      }

      return true;
    });
  }, [formValues, disabledFields, fileTypeData, tabdata, branddata, analysisdata, platformdata, placementdata, creativedata, parentJobId, permissions, permissionData, revalidateData, fileTypeFromRevalidate, findMatch, normalizeArray]);


  const handleFieldChange = useCallback(async (id: string, value: any) => {
    if (id === "files") {
      for (const file of value) {
        await uploadOneFileViaHook(file);
      }
      return;
    }

    setFormValues((prev) => ({ ...prev, [id]: value }));
  }, []);





  const handleReset = useCallback(() => {
    if (parentJobId) {
      setTimeout(() => {
        window.location.href = getValidateCreativePath();
      }, 300);
    } else {

      clearFormData();
    }
  }, [parentJobId, getValidateCreativePath, clearFormData]);

  const handleOpenDetails = useCallback((row: any) => {
    const data = row.data ?? row;
    const jobId = data.creative_id ?? data.job_id ?? data.Creative_ID ?? data.creative_ID ?? data.id;
    if (!jobId) {
      toast({
        title: "Missing ID",
        description: "This creative has no job id",
        variant: "destructive",
      });
      return;
    }
    // const pkg = encodeURIComponent(data.package_name);
    const brand = encodeURIComponent(getFirstValue(data.brand ?? data.Brand ?? "") || "");
    const platformRaw = getFirstValue(data.platform ?? data.Platform ?? "");
    const platform = encodeURIComponent(typeof platformRaw === "string" && platformRaw.includes(",") ? platformRaw.split(",")[0].trim() : platformRaw || "");
    const placementRaw = getFirstValue(data.placement ?? data.Placement ?? "");
    const placement = encodeURIComponent(typeof placementRaw === "string" && placementRaw.includes(",") ? placementRaw.split(",")[0].trim() : placementRaw || "");
    const job = encodeURIComponent(String(jobId));
    router.push(`/case-details?job_id=${job}&brand=${brand}&platform=${platform}&placement=${placement}`);
  }, [router, getFirstValue]);





  return (
    <div className="bg-grey-700 p-2 relative">


      <BulkUploadModal
        open={showBulkModal}
        sampleFileUrl={CONSTANTS.SAMPLE_FILE_URL}
        onClose={() => setShowBulkModal(false)}
        onConfirm={handleBulkConfirm}
        onRowFileSelected={async (rowIndex: number, file: File, row: any) => {
          if (uploadingRef.current || isFileUploading) {
            toast({
              title: "Upload in progress",
              description: "Please wait until the current file finishes uploading.",
              variant: "destructive",
            });
            return;
          }

          toast({
            title: "Uploading",
            description: `Uploading ${file.name}...`,
          });

          try {
            const meta = await uploadOneFileViaHook(file, row);
            setUploadedItems((prev) => [
              { fileName: file.name, accessUrl: meta.accessUrl, jobId: meta.jobId, rowIndex },
              ...prev,
            ]);
            toast({
              title: "Uploaded",
              description: `${file.name} uploaded`,
            });
          } catch (err: any) {
            toast({
              title: "Upload failed",
              description: err?.message ?? "error",
              variant: "destructive",
            });
          }
        }}

      />

      <div className="w-full max-w-full gap-2 relative">
        <div className="rounded min-h-0 min-w-0 w-full relative">
          {showFormSkeleton ? (
            <div className="w-[1182px] max-w-full border p-6 rounded-lg bg-white shadow-md animate-pulse">
              <Skeleton className="h-8 w-48 mb-4 rounded" />
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => (
                  <div key={i} className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-24 rounded" style={{ animationDelay: `${i * 40}ms` }} />
                    <Skeleton className="h-10 w-full rounded-md" style={{ animationDelay: `${i * 40 + 20}ms` }} />
                  </div>
                ))}
              </div>
              <div className="flex gap-2 mt-4">
                <Skeleton className="h-10 w-28 rounded-md" />
                <Skeleton className="h-10 w-20 rounded-md" />
                <Skeleton className="h-10 w-32 rounded-md" />
              </div>
            </div>
          ) : (
            <DynamicForm
              key={formKey}
              title="Validate Creative"
              fields={dynamicFields}
              width="w-[1182px]"
              columns={3}
              onFieldChange={handleFieldChange}
              onSubmit={onSubmitAndReset}
              onReset={handleReset}
              submitDisabled={isFileUploading || isUploading}
              submitLoadingText={isUploading ? "Submitting..." : undefined}
              isFileUploading={isFileUploading}
              uploadProgress={uploadProgress}
              onInvalidFile={(msg) => {
                toast({
                  variant: "destructive",
                  title: "Invalid input",
                  description: msg,
                });
              }}
              onBulkUpload={(files?: File[]) => {
                if (uploadingRef.current || isFileUploading) {
                  toast({
                    title: "Upload in progress",
                    description: "Please wait until the current upload finishes.",
                    variant: "destructive",
                  });
                  return;
                }

                if (files && files.length > 0) {
                  (async () => {
                    for (const f of files) {
                      try {
                        await uploadOneFileViaHook(f);
                      } catch (e) {
                        toast({
                          title: "Upload failed",
                          description: (e as any)?.message ?? "error",
                          variant: "destructive",
                        });
                        return;
                      }
                    }
                    await handleFormSubmit({ files });
                  })();
                  return;
                }

                isBulkUploadRef.current = true;
                setShowBulkModal(true);
              }}
            />
          )}

          {isUploading && (
            <div
              className="absolute left-0 right-0 bottom-6 flex justify-center items-center pointer-events-auto"
              style={{ zIndex: 40 }}
              aria-hidden={!isUploading}
            >

            </div>
          )}

          {isUploading && (
            <div className="absolute inset-0 bg-black/10 z-30" style={{ pointerEvents: "auto" }} />
          )}
        </div>
      </div>

      <div className="w-full max-w-full gap-2 ">
        
        <div className="flex justify-between items-center">
          <div className=" flex gap-2 p-2">
          <div className="h-6 w-1 bg-gradient-to-b from-primary to-secondary rounded-full dark:from-primary dark:to-white" />
        <h2 className="text-subHeader font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent dark:text-white dark:bg-none">
            Recent Creatives
          </h2>
          <div className="h-6 w-1 bg-gradient-to-b from-secondary to-primary rounded-full dark:from-white dark:to-primary" />
          </div>
          <Link href="/tickr/summary">
            <h3 className="text-sm text-primary cursor-pointer hover:underline dark:text-white">
              View All Creatives {">>"}
            </h3>
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {showFormSkeleton ? (
            [1, 2, 3, 4].map((i) => (
              <div key={i} className="transition-all duration-300 p-2 border rounded-xl bg-white shadow-md dark:bg-gray-900">
                <Skeleton className="w-full aspect-square max-w-[260px] rounded-md animate-pulse" style={{ animationDelay: `${i * 80}ms` }} />
                <div className="mt-2 space-y-2">
                  <Skeleton className="h-4 w-3/4 rounded" style={{ animationDelay: `${i * 80 + 30}ms` }} />
                  <Skeleton className="h-3 w-1/2 rounded" style={{ animationDelay: `${i * 80 + 50}ms` }} />
                </div>
              </div>
            ))
          ) : recentList.length === 0 ? (
            <div className="col-span-4 text-sm text-gray-500">No recent creatives found.</div>
          ) : (
            recentList.map((creative, idx) => {
              const status = creative.data?.status ?? creative.data?.Status ?? creative.data?.validation_status ?? creative.data?.validationStatus;
              const isValidationInProcess = typeof status === "string" && status.toLowerCase() === "validation in progress";
              const showScore = creative.data?.score_flag === true;

              return (
                <div
                  key={creative.id ?? idx}
                  className={`inline-flex ${isValidationInProcess ? "cursor-default" : "cursor-pointer"
                    }`}
                  onClick={isValidationInProcess ? undefined : () => handleOpenDetails(creative.data)}
                >

                    <StatCard
                      fileName={creative.fileName}
                      imageUrl={creative.imageUrl}
                      score={showScore ? creative.score : undefined}
                      observations={creative.observations}
                      width="w-[280px]"
                      height="h-[280px]"
                      highlightColor={creative.data?.highlight_color}
                      className="transition-all duration-300 shadow-md hover:scale-105"
                    />
               
                </div>

              );
            })
          )}
        </div>
      </div>
      {typeof document !== "undefined" &&
        isBulkUploadRef.current &&
        (isFileUploading || isUploading) &&
        createPortal(
          <div
            className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm"
            style={{ pointerEvents: "all" }}
          >
            <div className="flex items-center gap-3 bg-white dark:bg-gray-900 px-6 py-4 rounded-xl shadow-xl">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span className="text-sm font-medium text-gray-800 dark:text-white">
                Uploading file… please wait
              </span>
            </div>
          </div>,
          document.body
        )}




    </div>
  );
}