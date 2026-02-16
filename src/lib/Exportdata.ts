// hooks/useExportCsv.ts
import { useEffect } from "react";
import { apiCall } from "../app/(main)/(tickr)/queries/useAppQuery";
import { downloadFileFromUrl } from "@/lib/utils";

type ExportType = "csv" | "pdf" | null;

type UseExportCsvProps = {
  payload?: Record<string, any>;      
  exportType?: ExportType; 
  exportCategory?: string;            // 👈 you defined this but didn’t use
  setExportType?: (type: ExportType | null) => void;
  isExporting?: boolean;              
  setIsExporting?: (val: boolean) => void; 
  endpoint?: string | Record<string, string>; 
  baseUrl?: string;                   
};

export const useExportCsv = ({
  payload,
  exportType,
  exportCategory,   // 👈 added this
  setExportType,
  isExporting,
  setIsExporting,
  endpoint,
  baseUrl,
}: UseExportCsvProps) => {

  // 👇 Handle endpoint resolution based on category
  const selectedEndpoint = 
    typeof endpoint === "string" 
      ? endpoint 
      : exportCategory 
        ? endpoint?.[exportCategory] 
        : undefined;

  useEffect(() => {
    if (!isExporting || !exportType) return;
    if (!selectedEndpoint || !baseUrl) {
      console.error("Missing endpoint/baseUrl for export");
      setIsExporting?.(false);
      return;
    }

    const exportPayload = { ...payload, export_type: exportType };

    const fetchExport = async () => {
      try {
        const res = await apiCall({
          url: `${baseUrl}${selectedEndpoint}`, // 👈 fixed to use selectedEndpoint
          method: "POST",
          data: exportPayload,
        });

        if (res?.url) {
          const filename =
            res.url.split("?")[0].split("/").pop() || `export.${exportType}`;
          downloadFileFromUrl(res.url, filename);
        } else {
          console.error("No URL returned for export.");
        }
      } catch (err) {
        console.error("Export failed:", err);
      } finally {
        setIsExporting?.(false);
        setExportType?.(null);
      }
    };

    fetchExport();
  }, [isExporting, exportType, exportCategory]); // 👈 added dependency
};
