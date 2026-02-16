"use client";

import React, { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MultiSelect } from "@/components/ui/multi-select";
import { MFSingleSelect } from "@/components/mf/MFSingleSelect";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { Info, Layers2, Loader2, RotateCcw, Send } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { UploadCloud, Trash2, X } from "lucide-react";




export interface FormFieldOption {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export type FieldType = "input" | "select" | "multiselect" | "textarea" | "file";

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: FormFieldOption[];
  required?: boolean;
  defaultValue?: string | string[];
  disabled?: boolean;
  className?: string;
  multiVisibleCount?: number;
  tooltip?: string;
}

export interface DynamicFormProps {
  title?: string;
  fields: FormField[];
  width?: string;
  height?: string;
  onSubmit?: (values: Record<string, any>) => void;
  onReset?: () => void;
  onBulkUpload?: (files?: File[]) => void;
  buttonLabels?: { reset?: string; submit?: string; bulkUpload?: string };
  columns?: number;
  className?: string;
  onFieldChange?: (fieldId: string, value: any) => void;
  onInvalidFile?: (msg: string) => void;
  submitDisabled?: boolean;
  submitLoadingText?: string;
  isFileUploading?: boolean;
  uploadProgress?: number;
}

const defaultRequiredIds = new Set([
  "fileName",
  "fileType",
  "creativeType",
  "platform",
  "placement",
  "scanType",
]);

const DynamicForm: React.FC<DynamicFormProps> = ({
  title = "Form",
  fields,
  width = "w-full",
  height = "auto",
  onSubmit,
  onReset,
  onBulkUpload,
  buttonLabels,
  columns = 2,
  className,
  onFieldChange,
  onInvalidFile,
  submitDisabled = false,
  submitLoadingText,
  isFileUploading = false,
  uploadProgress = 0,
}) => {
  const [formValues, setFormValues] = useState<Record<string, any>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitFailed, setSubmitFailed] = useState(false);
  const [expandedPills, setExpandedPills] = useState<Record<string, boolean>>({});

  const fieldRefs = useRef<Record<string, HTMLDivElement | null>>({});
  // Track prefilled values to prevent them from being overwritten
  const prefilledValuesRef = useRef<Record<string, any>>({});
  // Track last seen options for scanType to react to file-type based changes
  const lastScanOptionsRef = useRef<string[] | null>(null);
  // Track if user has explicitly deselected scanType (to prevent auto-selection from overriding)
  const scanTypeExplicitlyDeselectedRef = useRef<boolean>(false);

  const isEmptyValue = (key: string, value: any) => {
    if (key === "scanType") {
      // empty array is VALID, but undefined/null is NOT
      if (Array.isArray(value)) return false;
      return value === null || value === undefined;
    }

    if (value === "" || value === null || value === undefined) return true;
    if (Array.isArray(value) && value.length === 0) return true;
    return false;
  };
  const scanTypeInitializedRef = useRef(false);
  const scanTypeUserInteractedRef = useRef(false);





  useEffect(() => {
    const defaults: Record<string, any> = {};
    fields.forEach((f) => {
      if (f.type === "multiselect") {
        defaults[f.id] = (f.defaultValue as string[]) ?? [];
      } else if (f.type === "file") {
        defaults[f.id] = (f.defaultValue as any) ?? [];
      } else {
        defaults[f.id] = (f.defaultValue as any) ?? "";
      }
    });

    setFormValues((prev) => {
      // AGGRESSIVE PRESERVATION: If prev has ANY meaningful values, preserve them completely
      // Check if prev has non-empty values
      const nonEmptyKeys = Object.keys(prev).filter((key) => {
        const prevValue = prev[key];
        return !(
          isEmptyValue(key, prevValue)
        );
      });

      // CRITICAL: If we have prefilled values in ref, ALWAYS preserve them, even if prev is empty
      // This handles the case where prev was cleared but we still have prefilled values
      const hasPrefilledValues = Object.keys(prefilledValuesRef.current).length > 0;

      // If we have non-empty values OR prefilled values, preserve them aggressively
      if (nonEmptyKeys.length > 0 || hasPrefilledValues) {
        // Start with prev (preserve everything that exists)
        const preserved = { ...prev };

        // Mark all non-empty prev values as prefilled
        nonEmptyKeys.forEach((key) => {
          prefilledValuesRef.current[key] = prev[key];
        });

        // ALWAYS override with prefilled values from ref (highest priority)
        // This restores prefilled values even if prev was cleared
        Object.keys(prefilledValuesRef.current).forEach((key) => {
          const prefilledValue = prefilledValuesRef.current[key];

          const isPrefilledValueEmpty = isEmptyValue(key, prefilledValue);


          if (!isPrefilledValueEmpty) {
            preserved[key] = prefilledValue;
          }
        });

        // Only add defaults for fields that:
        // 1. Don't exist in prev OR are empty in prev
        // 2. AND are not in prefilled ref
        Object.keys(defaults).forEach((key) => {
          if (!(key in preserved) ||
            preserved[key] === "" ||
            preserved[key] === null ||
            preserved[key] === undefined ||
            (Array.isArray(preserved[key]) && preserved[key].length === 0)) {
            if (!(key in prefilledValuesRef.current)) {
              preserved[key] = defaults[key];
            }
          }
        });

        return preserved;
      }

      const prevKeys = Object.keys(prev).sort().join(",");
      const newKeys = Object.keys(defaults).sort().join(",");
      const prevDefaultsFingerprint = JSON.stringify(
        Object.fromEntries(Object.keys(defaults).map((k) => [k, prev[k]]))
      );
      const newDefaultsFingerprint = JSON.stringify(defaults);

      if (prevKeys === newKeys && prevDefaultsFingerprint === newDefaultsFingerprint) {
        return prev;
      }

      // If prev has meaningful values that aren't in defaults, preserve them (they're prefilled)
      const hasMeaningfulPrevValues = Object.keys(prev).some((key) => {
        const prevValue = prev[key];
        const defaultValue = defaults[key];
        const isPrevValueEmpty =
          isEmptyValue(key, prevValue)
        const isDefaultValueEmpty =
          isEmptyValue(key, prevValue)

        // If prev has value but default is empty, this is a prefilled value
        if (!isPrevValueEmpty && isDefaultValueEmpty) {
          return true;
        }
        // If both have values but they're different, prev might be prefilled
        if (!isPrevValueEmpty && !isDefaultValueEmpty && JSON.stringify(prevValue) !== JSON.stringify(defaultValue)) {
          return true;
        }
        return false;
      });

      // Merge defaults with existing formValues to preserve prefilled values
      // Priority: prefilled values > existing formValues > new defaults
      const merged: Record<string, any> = {};

      // Start with defaults, and mark meaningful defaults as prefilled
      Object.keys(defaults).forEach((key) => {
        const defaultValue = defaults[key];
        const isDefaultValueEmpty =
          defaultValue === "" ||
          defaultValue === null ||
          defaultValue === undefined ||
          (Array.isArray(defaultValue) && defaultValue.length === 0);

        merged[key] = defaultValue;

        // If default has a meaningful value and we don't have it marked as prefilled, mark it
        if (!isDefaultValueEmpty && !prefilledValuesRef.current[key]) {
          prefilledValuesRef.current[key] = defaultValue;
        }
      });

      // Override with existing formValues - always preserve non-empty values
      Object.keys(prev).forEach((key) => {
        const prevValue = prev[key];
        const isPrevValueEmpty =
          isEmptyValue(key, prevValue)

        // Always preserve non-empty values from prev (these are prefilled or user-set)
        if (!isPrevValueEmpty) {
          merged[key] = prevValue;
          // ALWAYS mark non-empty prev values as prefilled (they're user-set or prefilled)
          prefilledValuesRef.current[key] = prevValue;
        }
      });

      // ALWAYS preserve prefilled values, even if they're not in prev anymore
      Object.keys(prefilledValuesRef.current).forEach((key) => {
        const prefilledValue = prefilledValuesRef.current[key];
        const isPrefilledValueEmpty = isEmptyValue(key, prefilledValue);


        if (!isPrefilledValueEmpty) {
          merged[key] = prefilledValue;
        }
      });

      // Also preserve any keys from prev that aren't in defaults
      Object.keys(prev).forEach((key) => {
        if (!(key in merged)) {
          merged[key] = prev[key];
        }
      });

      // Final safeguard: if merged would clear meaningful values from prev, preserve prev instead
      const wouldClearMeaningfulValuesFinal = Object.keys(prev).some((key) => {
        const prevValue = prev[key];
        const mergedValue = merged[key];
        const isPrevValueEmpty =
          isEmptyValue(key, prevValue)
        const isMergedValueEmpty = isEmptyValue(key, mergedValue);


        // If prev had a value but merged doesn't, we're clearing it
        if (!isPrevValueEmpty && isMergedValueEmpty) {
          return true;
        }
        return false;
      });

      if (wouldClearMeaningfulValuesFinal) {
        // Merge prefilled values into prev instead
        const safeMerged = { ...prev };
        Object.keys(prefilledValuesRef.current).forEach((key) => {
          const prefilledValue = prefilledValuesRef.current[key];

          const isPrefilledValueEmpty = isEmptyValue(key, prefilledValue);


          if (!isPrefilledValueEmpty) {
            safeMerged[key] = prefilledValue;
          }
        });
        // Also add any new defaults that don't conflict
        Object.keys(defaults).forEach((key) => {
          if (!safeMerged[key] || safeMerged[key] === "" || (Array.isArray(safeMerged[key]) && safeMerged[key].length === 0)) {
            safeMerged[key] = defaults[key];
          }
        });
        return safeMerged;
      }

      return merged;
    });
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields.map((f) => f.id).join(","), JSON.stringify(fields.map((f) => ({ id: f.id, defaultValue: f.defaultValue })))]);

  // Ensure Scan Type selects all options available for the current file type by default.
  // When scanType options (fields) change (e.g. due to fileType change), we:
  // - Prefer an explicit defaultValue (used for revalidate prefill), otherwise
  // - Select ALL options from that dropdown (normal validate, based on file type).
  const prevFileTypeRef = useRef<string | null>(null);

  useEffect(() => {
    setFormValues(prev => {
      const next = { ...prev };

      // ---------- PLATFORM ----------
      const platformField = fields.find(f => f.id === "platform");
      if (platformField?.options?.length && !prev.platform) {
        next.platform = platformField.options[0].value; // STRING
      }

      // ---------- PLACEMENT ----------
      const placementField = fields.find(f => f.id === "placement");
      if (placementField?.options?.length && !prev.placement) {
        next.placement = placementField.options[0].value; // STRING
      }

      return next;
    });
  }, [fields]);
  useEffect(() => {
    const scanField = fields.find(f => f.id === "scanType");
    if (!scanField?.options?.length) return;

    setFormValues(prev => {
      // only react to fileType change
      if (prevFileTypeRef.current === prev.fileType) {
        return prev;
      }

      prevFileTypeRef.current = prev.fileType;

      return {
        ...prev,
        scanType: scanField.options.map(o => o.value), // select all
      };
    });

    scanTypeExplicitlyDeselectedRef.current = false;
    scanTypeUserInteractedRef.current = false;
  }, [formValues.fileType, fields]);





  useEffect(() => {
    scanTypeExplicitlyDeselectedRef.current = false;
  }, [formValues.fileType]);




  const prerequisitesFilled =
    Boolean(String(formValues["fileName"] ?? "").trim()) &&
    Boolean(String(formValues["fileType"] ?? "").trim()) &&
    Boolean(String(formValues["creativeType"] ?? "").trim());

  const isFieldRequired = (field: FormField) => {
    if (typeof field.required === "boolean") return field.required;
    if (field.type === "textarea") return false;
    return defaultRequiredIds.has(field.id);
  };

  const validateField = (field: FormField, value: any): string | null => {
    if (field.type === "textarea") return null;
    if (!isFieldRequired(field)) return null;

    const isDependent = ["platform", "placement", "scanType"].includes(field.id);
    if (isDependent && !prerequisitesFilled) {
      return null;
    }

    if (field.type === "file" || field.type === "multiselect") {
      if (!value || (Array.isArray(value) && value.length === 0 && field.id !== "scanType")) {

        return "Required";
      }
      return null;
    }

    if (value === undefined || value === null || String(value).trim() === "") {
      return "Required";
    }
    return null;
  };


  const MAX_FILE_NAME_LENGTH = 30;
  const handleChange = (id: string, value: any) => {

    if (id === "fileName" && typeof value === "string") {
      if (value.length > MAX_FILE_NAME_LENGTH) {
        onInvalidFile?.(
          `File name cannot exceed ${MAX_FILE_NAME_LENGTH} characters`
        );
        return;
      }
    }

    setFormValues((prev) => ({
      ...prev,
      [id]: value,
    }));

    setErrors((prev) => {
      if (!prev[id]) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

    onFieldChange?.(id, value);
  };


  const runValidation = (): boolean => {
    const newErrors: Record<string, string> = {};

    const prereqIds = ["fileName", "fileType", "creativeType"];
    for (const id of prereqIds) {
      const f = fields.find((x) => x.id === id);
      if (!f) continue;
      const err = validateField(f, formValues[id]);
      if (err) newErrors[id] = err;
    }

    for (const f of fields) {
      if (prereqIds.includes(f.id)) continue;
      const err = validateField(f, formValues[f.id]);
      if (err) newErrors[f.id] = err;
    }

    setErrors(newErrors);

    const ok = Object.keys(newErrors).length === 0;
    if (!ok) {
      setSubmitFailed(true);

      const firstErrorId = Object.keys(newErrors)[0];
      const el = fieldRefs.current[firstErrorId];
      if (el && typeof (el as any).scrollIntoView === "function") {
        setTimeout(() => {
          try {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
          } catch (e) {
          }
        }, 50);
      }
    } else {
      setSubmitFailed(false);
    }

    return ok;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = runValidation();
    if (!ok) return;
    onSubmit?.(formValues);
  };

  const handleReset = () => {
    const defaults: Record<string, any> = {};
    fields.forEach((f) => {
      if (f.type === "multiselect") defaults[f.id] = f.defaultValue ?? [];
      else if (f.type === "file") defaults[f.id] = f.defaultValue ?? [];
      else defaults[f.id] = f.defaultValue ?? "";
    });
    setFormValues(defaults);
    setErrors({});
    setSubmitFailed(false);
    setExpandedPills({}); // Reset expanded pills state
    onReset?.();
  };

  // responsive grid classes: small -> 1, md -> 2, lg -> columns value
  const gridColsClass =
    columns === 1
      ? "grid-cols-1"
      : columns === 2
        ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-2"
        : `grid-cols-1 md:grid-cols-2 lg:grid-cols-${columns}`;

  // ---------- Helper renderer (keeps your existing logic) ----------
  const renderField = (field: FormField) => {
    // Remove prerequisite check for platform, placement, and scanType - they should always be enabled
    const isDisabled = field.disabled;
    const required = isFieldRequired(field);


    return (
      <div
        key={field.id}
        ref={(el) => { fieldRefs.current[field.id] = el; }}
        className={cn(
          "flex flex-col relative bg-transparent rounded p-0 w-full",
          field.className
        )}
      >
        <label
          htmlFor={field.id}
          className="text-body font-medium mb-2 flex items-center gap-1 dark:text-white"
        >
          {/* Label text */}
          <span>{field.label}</span>
          {/* Tooltip icon */}
          {field.tooltip && (
            <InfoTooltip
              text={field.tooltip}
              className="rounded-none ring-0 outline-none focus:outline-none focus:ring-0"
            />
          )}
          {/* Required star */}
          {required && <span className="text-red-500">*</span>}





        </label>


        {/* INPUT */}
        {field.type === "input" && (
          <Input
            id={field.id}
            placeholder={field.placeholder}
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleChange(field.id, e.target.value)}
            disabled={isDisabled}
            className={cn(
              "shadow-sm rounded-xl border border-gray-500 dark:border-gray-700  transition-all duration-300 shadow-md hover:scale-105",
              isDisabled && "opacity-60 cursor-not-allowed"
            )}
          />
        )}

        {/* TEXTAREA */}
        {field.type === "textarea" && (
          <textarea
            id={field.id}
            placeholder={field.placeholder}
            className={cn(
              "dark:bg-gray-800 w-full rounded-xl border border-gray-500 dark:border-gray-700 pl-2 pt-4 text-sm focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900 transition-all duration-300 shadow-md hover:scale-105",
              isDisabled && "opacity-60 cursor-not-allowed"
            )}
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleChange(field.id, e.target.value)}
            rows={3}
            disabled={isDisabled}
          />
        )}

        {/* SINGLE SELECT FOR fileType / creativeType / selectBrands / selectAnalysis */}
        {field.type === "select" && field.options && (field.id === "fileType" || field.id === "creativeType" || field.id === "selectBrands" || field.id === "selectAnalysis") && (
          <div className="relative">
            {(() => {
              const currentValue = formValues[field.id] ?? "";
              const items = field.options.map(opt => ({ title: opt.label, value: opt.value }));

              return (
                <MFSingleSelect
                  items={items}
                  value={currentValue}
                  onValueChange={(val) => handleChange(field.id, val)}
                  placeholder={field.placeholder ?? "Select..."}
                  className={cn(
                    "w-full rounded-xl shadow-sm px-3 py-2 text-sm flex items-center justify-between border border-gray-500 dark:border-gray-700 transition-all duration-300 shadow-md hover:scale-105",
                    isDisabled && "opacity-60 cursor-not-allowed"
                  )}
                />
              );
            })()}
            {isDisabled && (
              <div
                className="absolute inset-0 z-10 cursor-not-allowed"
                style={{ background: "transparent", pointerEvents: "auto" }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
              />
            )}
          </div>
        )}

        {/* STANDARD SELECT */}
        {field.type === "select" && field.options && field.id !== "fileType" && field.id !== "creativeType" && field.id !== "selectBrands" && field.id !== "selectAnalysis" && (
          <select
            id={field.id}
            value={formValues[field.id] ?? ""}
            onChange={(e) => handleChange(field.id, e.target.value)}
            className={cn(
              "w-full rounded-xl border border-gray-300 dark:border-gray-700 px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900 ",
              isDisabled && "opacity-60 cursor-not-allowed"
            )}
            disabled={isDisabled}
          >
            <option value="">{field.placeholder ?? "Select..."}</option>
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {/* MULTISELECT */}
        {field.type === "multiselect" && field.options && (
          <>
            <div className="relative">
              {(() => {
                const rawValue = formValues[field.id];
                const currentValues: string[] = Array.isArray(rawValue) ? (rawValue as string[]) : [];
                const optionValues = field.options?.map((opt) => opt.value) ?? [];
                const filteredValues = currentValues.filter((v) => optionValues.includes(v));

                // Use current form value if it exists (even if empty), otherwise fall back to defaultValue
                // This ensures that explicitly setting to [] (deselect all) is respected
                const valueToUse: string[] = Array.isArray(formValues[field.id])
                  ? formValues[field.id]
                  : [];


                // Handler for MultiSelect value changes
                const handleMultiSelectChange = (vals: string[]) => {
                  if (field.id === "scanType") {
                    scanTypeUserInteractedRef.current = true; // 🔑 ADD THIS

                    if (vals.length === 0) {
                      scanTypeExplicitlyDeselectedRef.current = true;
                    } else if (vals.length === optionValues.length) {
                      scanTypeExplicitlyDeselectedRef.current = false;
                    }
                  }

                  handleChange(field.id, vals);
                };


                // Checkbox for scanType - toggle select all/deselect all (like FilterPill)
                const headerContent = field.id === "scanType" ? (() => {
                  const allSelected = optionValues.length > 0 &&
                    optionValues.every(opt => valueToUse.includes(opt));

                  return (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={`${field.id}-select-all`}
                        checked={allSelected}
                        onClick={() => {
                          // Toggle: if all selected, deselect all; otherwise select all
                          if (allSelected) {
                            handleMultiSelectChange([]);
                          } else {
                            handleMultiSelectChange([...optionValues]);
                          }
                        }}
                      />
                      <label
                        htmlFor={`${field.id}-select-all`}
                        className="text-sm font-medium cursor-pointer"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          // Toggle: if all selected, deselect all; otherwise select all
                          if (allSelected) {
                            handleMultiSelectChange([]);
                          } else {
                            handleMultiSelectChange([...optionValues]);
                          }
                        }}
                      >
                        {allSelected ? "Deselect All" : "Select All"}
                      </label>
                    </div>
                  );
                })() : undefined;

                return (
                  <MultiSelect
                    key={`scanType-${(field.options ?? []).map(o => o.value).join("|")}`}

                    className="rounded-xl transition-all duration-300 shadow-md hover:scale-105 border border-gray-500"
                    options={field.options}
                    value={field.defaultValue}
                    // defaultValue={
                    //   field.id === "scanType"
                    //     ? undefined
                    //     : (field.defaultValue as string[]) ?? []
                    // }
                    onValueChange={(vals) => handleMultiSelectChange(vals)}
                    placeholder={field.placeholder}
                    maxCount={field.multiVisibleCount ?? 3}
                    headerContent={headerContent}
                    disabled={isDisabled}
                  />

                );
              })()}

              {isDisabled && (
                <div
                  className="absolute inset-0 z-10 flex items-center justify-center cursor-not-allowed"
                  style={{ background: "transparent", pointerEvents: "auto" }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                />
              )}
            </div>

            {/* Selected items display below the field - ONLY for scanType */}
            {field.id === "scanType" && (() => {
              const selectedValues = Array.isArray(formValues[field.id]) ? formValues[field.id] : [];
              if (selectedValues.length === 0) return null;

              const selectedItems = selectedValues
                .map((val: string) => {
                  const option = field.options?.find((opt) => opt.value === val);
                  return option ? { value: val, label: option.label } : null;
                })
                .filter(Boolean) as Array<{ value: string; label: string }>;

              // ONLY for scanType: show comma-separated text
              const labels = selectedItems.map((item) => item.label).join(", ");
              return (
                <div className="mt-2 text-sm text-gray-600">
                  {labels}
                </div>
              );
            })()}
          </>
        )}

        {/* FILE INPUT (styled) */}
        {/* FILE INPUT (styled) */}
        {field.type === "file" && (
          <div className="mt-1">
            {(() => {
              const fileTypeSelected = String(formValues["fileType"] ?? "").toLowerCase();

              // map fileType to accept attribute and allowed extensions
              const MAX_FILE_SIZE_MB = 2;
              const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
              const fileTypeMap: Record<string, { accept: string; exts: string[]; mimeStarts?: string[] }> = {
                image: { accept: "image/*", exts: ["jpg", "jpeg", "png", "gif", "webp", "bmp"], mimeStarts: ["image/"] },
                video: { accept: "video/*", exts: ["mp4", "mkv", "mov", "avi", "mpeg", "webm"], mimeStarts: ["video/"] },
              };

              const map = fileTypeMap[fileTypeSelected] ?? { accept: "*/*", exts: [], mimeStarts: [] as string[] };
              const acceptAttr = map.accept;

              const validateFiles = (files: File[]) => {
                if (!files || files.length === 0) return { ok: true, message: "" };
                if (!map.exts || map.exts.length === 0) return { ok: true, message: "" };

                const invalid = files.filter((f) => {
                  const name = f.name || "";
                  const ext = (name.split(".").pop() || "").toLowerCase();
                  if (map.exts.includes(ext)) return false;
                  if (f.type && map.mimeStarts && map.mimeStarts.some(ms => f.type.startsWith(ms))) return false;
                  return true;
                });

                if (invalid.length > 0) {
                  const names = invalid.map((f) => f.name || "<unknown>").join(", ");
                  const msg = `Invalid file type: ${names}. Please select ${fileTypeSelected || "the correct"} files only.`;
                  return { ok: false, message: msg };
                }
                return { ok: true, message: "" };
              };


              const handleDragOver = (e: React.DragEvent) => {
                e.preventDefault();
                e.stopPropagation();
              };

              const handleDrop = (e: React.DragEvent) => {
                e.preventDefault();
                e.stopPropagation();

                if (isDisabled) return;

                const droppedFiles = Array.from(e.dataTransfer.files || []);

                if (!fileTypeSelected) {
                  onInvalidFile?.("Please select a File Type first (Image or Video).");
                  return;
                }

                const check = validateFiles(droppedFiles);
                if (!check.ok) {
                  onInvalidFile?.(check.message);
                  return;
                }

                const existing = Array.isArray(formValues[field.id]) ? formValues[field.id] : [];
                handleChange(field.id, [...existing, ...droppedFiles]);
              };

              return (
                <>
                  <div className="relative">
                    <div className="relative">
                      <label
                        htmlFor={field.id}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        className={cn(
                          "flex flex-col items-center justify-center gap-2",
                          "w-full rounded-xl border-2 border-dashed",
                          "border-indigo-300 bg-indigo-50/40",
                          "py-2 text-center cursor-pointer transition-all",
                          "hover:border-indigo-400 hover:bg-indigo-50",
                          "dark:border-gray-700 dark:bg-gray-900 dark:hover:border-indigo-600",
                          isDisabled && "opacity-60 cursor-not-allowed"
                        )}
                      >
                        {/* Icon */}
                        <div className="flex items-center gap-4">
                          <div className="flex items-center justify-center h-10 w-10 rounded-full bg-indigo-100 dark:bg-gray-800">
                            <UploadCloud className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                          </div>

                          {/* Main text */}
                          <div className="text-sm font-medium text-gray-800 dark:text-gray-100">
                            Drop files here or{" "}
                            <span className="text-indigo-600 underline underline-offset-2">
                              browse
                            </span>
                          </div>
                        </div>

                        {/* Sub text */}
                        <div className="text-xs text-muted-foreground max-w-xs">
                          JPG, PNG, GIF, MP4, MOV, MKV — max 2MB
                        </div>

                        {/* Hidden input */}
                        <input
                          id={field.id}
                          type="file"
                          multiple
                          accept={acceptAttr}
                          disabled={isDisabled}
                          className="hidden"
                          onChange={(e) => {
                            const chosen = Array.from(e.target.files || []);

                            if (!fileTypeSelected) {
                              onInvalidFile?.("Please select a File Type first (Image or Video).");
                              e.currentTarget.value = "";
                              return;
                            }

                            handleChange(field.id, chosen);
                            onFieldChange?.("files", chosen);
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                    </div>


                    {isFileUploading && (
                      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40">
                        <div className="bg-white dark:bg-gray-900 px-6 py-4 rounded-xl shadow-lg flex items-center gap-3">
                          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                          <span className="text-sm font-medium dark:text-white">
                            Uploading file… please wait
                          </span>
                        </div>
                      </div>
                    )}




                    {/* Below the upload field: file count and progress bar */}
                    <div className="flex flex-col gap-2 w-full">
                      {/* show file count with X icon */}
                      {Array.isArray(formValues[field.id]) && formValues[field.id].length > 0 && (
                        <div className="flex items-center justify-between gap-2 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-md text-sm">
                          <div className="truncate">
                            {formValues[field.id].length} file{formValues[field.id].length > 1 ? 's' : ''} selected
                          </div>
                          <X
                            className="w-4 h-4 cursor-pointer hover:text-red-500 transition-colors flex-shrink-0"
                            onClick={() => {
                              // clear all files
                              handleChange(field.id, []);
                            }}
                          />
                        </div>
                      )}

                      {/* Progress bar when uploading */}
                      {isFileUploading && (
                        <div className="flex flex-col gap-1 w-full">
                          <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden relative">
                            <div
                              className="h-full bg-indigo-600 rounded-full transition-all duration-300 ease-out"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-600 dark:text-gray-400 font-medium">
                            {uploadProgress}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}


        {/* field-level error */}
        {errors[field.id] && (
          <div className="mt-2">
            <div className="inline-block bg-red-50 border border-red-100 text-red-700 px-2 py-1 rounded text-xs">
              {errors[field.id]}
            </div>
          </div>
        )}
      </div>
    );
  };


  // Separate fields: files and caption (textarea) go to left column, rest go to right column
  const filesField = fields.find((f) => f.id === "files");
  const captionField = fields.find((f) => f.id === "caption" || f.type === "textarea");

  // All other fields go to right column
  const rightColumnFields = fields.filter((f) => f.id !== "files" && f.id !== "caption" && f.type !== "textarea");

  // Right column: Row 1 = fileName, selectBrands, selectAnalysis (3 fields)
  const row1FieldIds = ["fileName", "selectBrands", "selectAnalysis"];
  const row1Fields = rightColumnFields.filter((f) => row1FieldIds.includes(f.id));

  // Right column: Row 2 = Next 3 fields
  const remainingAfterRow1 = rightColumnFields.filter((f) => !row1FieldIds.includes(f.id));
  const row2Fields = remainingAfterRow1.slice(0, 3);

  // Right column: Row 3 = Remaining 2 fields
  const row3Fields = remainingAfterRow1.slice(3, 5);

  return (
    <>
      <TooltipProvider delayDuration={200}>
        <form
          onSubmit={handleSubmit}
          className={cn(
            "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-md p-6 flex flex-col gap-6 w-full max-w-full hover:shadow-xl transition-transform duration-300",
            height,
            className
          )}
        >

          {/* Header */}

          <div className="flex items-center justify-center gap-2">
            <div className="h-8 w-1 bg-gradient-to-b from-primary to-secondary rounded-full dark:from-primary dark:to-white" />
            <h2 className="text-header font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent dark:text-white dark:bg-none">
              {title}
            </h2>
            <div className="h-8 w-1 bg-gradient-to-b from-secondary to-primary rounded-full dark:from-white dark:to-primary" />
          </div>




          {/* Main content: 2-column layout */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_3fr] gap-6 items-stretch">
            {/* Left column: Files and Caption (2 rows) */}
            <div className="flex flex-col gap-4 min-w-0 h-full">
              {filesField && renderField(filesField)}
              {captionField && renderField(captionField)}
            </div>

            {/* Right column: Other fields in 3 rows */}
            <div className="flex flex-col gap-4 min-w-0 h-full">
              {/* Row 1: fileName, selectBrands, selectAnalysis (3 columns) */}
              {row1Fields.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr] gap-4">
                  {row1Fields.map((f) => (
                    <div key={f.id} className="min-w-0 w-full">
                      {renderField(f)}
                    </div>
                  ))}
                </div>
              )}

              {/* Row 2: Next 3 fields (3 columns) */}
              {row2Fields.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr] gap-4">
                  {row2Fields.map((f) => (
                    <div key={f.id} className="min-w-0 w-full">
                      {renderField(f)}
                    </div>
                  ))}
                </div>
              )}

              {/* Row 3: Remaining 2 fields (3 columns - fields take 1/3 each) */}
              {row3Fields.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr] gap-4">
                  {row3Fields.map((f) => (
                    <div key={f.id} className="min-w-0 w-full">
                      {renderField(f)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* footer actions */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-3 mt-2">
            {/* <div className="flex-1 text-sm text-muted-foreground">
          {submitFailed ? <span className="text-red-600">Please resolve errors to proceed</span> : <span className="text-gray-500">All changes autosave locally (preview only).</span>}
        </div> */}

            <div className="flex gap-3">
              <Button type="button" icon={<RotateCcw className="w-4 h-4" />} iconPosition="left" onClick={handleReset} className=" hidden sm:inline-flex text-white bg-gradient-to-b from-primary to-secondary  dark:from-primary dark:to-purple-500">
                Reset
              </Button>

              {onBulkUpload && (
                <Button
                  type="button"
                  onClick={() => onBulkUpload()}
                  disabled={isFileUploading}
                  icon={<Layers2 className="w-4 h-4" />}
                  iconPosition="left"
                  className="text-white bg-gradient-to-b from-primary to-secondary  dark:from-primary dark:to-purple-500"
                >
                  {buttonLabels?.bulkUpload || "Bulk Upload"}
                </Button>
              )}

              <Button type="submit" className=" text-white bg-gradient-to-b from-primary to-secondary  dark:from-primary dark:to-purple-500" disabled={submitDisabled}
               icon={<Send className="w-4 h-4 text-white" />}
                iconPosition="left">
                {submitDisabled && submitLoadingText ? submitLoadingText : (buttonLabels?.submit || "Submit")}
              </Button>
            </div>
          </div>
        </form>
      </TooltipProvider>
    </>
  );
};
const InfoTooltip = ({
  text,
  className,
}: {
  text: string;
  className?: string;
}) => {
  if (!text) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span

          className={cn(
            "inline-flex items-center cursor-pointer text-muted-foreground hover:text-foreground",
            className
          )}
        >
          <Info className="w-4 h-4" />
        </span>
      </TooltipTrigger>

      <TooltipContent side="top" sideOffset={6} className="max-w-[320px] whitespace-normal break-words leading-relaxed">
        {text}
      </TooltipContent>
    </Tooltip>
  );
};




export default DynamicForm;