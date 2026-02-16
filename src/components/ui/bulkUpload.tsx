"use client";
import React, { useRef, useState } from "react";
import Papa from "papaparse";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type CsvRow = Record<string, string>;
type RowWithFile = CsvRow & {
  _rowIndex: number;
  selectedFile?: File | null;
  previewUrl?: string | null;
  fileError?: string | null;
};

type BulkUploadModalProps = {
  open: boolean;
  onClose: () => void;
  onConfirm: (rows: RowWithFile[]) => void;
  sampleFileUrl?: string;
  onRowFileSelected?: (rowIndex: number, file: File, row: RowWithFile) => void;
};

const FILE_SIZE_LIMIT = 15 * 1024 * 1024;

const SAMPLE_HEADERS = [
  "brand",
  "platform",
  "placement",
  "p_s_name",
  "adv_title",
  "publication_type",
  "description",
  "analysis",
  "file_type",
  "tab_name",
];

export default function BulkUploadModal({ open, onClose, onConfirm, sampleFileUrl, onRowFileSelected }: BulkUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileNameDisplay, setFileNameDisplay] = useState<string>("No file chosen");
  const [parsedRows, setParsedRows] = useState<RowWithFile[] | null>(null);

  if (!open) return null;

  const detectDelimiter = async (file: File): Promise<"," | "\t"> => {
    const slice = file.slice(0, 2048);
    const text = await slice.text();
    const firstLine = text.split(/\r?\n/)[0] ?? "";
    if (firstLine.includes("\t")) return "\t";
    if (firstLine.includes(",")) return ",";
    return ",";
  };

  const onFileChosen = (f?: File | null) => {
    setError(null);
    setSelectedFile(f ?? null);
    setFileNameDisplay(f ? f.name : "No file chosen");
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (!f) {
      onFileChosen(null);
      return;
    }
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (ext !== "csv") {
      setError("Only .csv files are accepted for bulk upload. Please use the sample CSV.");
      onFileChosen(null);
      return;
    }
    if (f.size > FILE_SIZE_LIMIT) {
      setError(`File too large. Max allowed size is ${Math.round(FILE_SIZE_LIMIT / (1024 * 1024))} MB.`);
      onFileChosen(null);
      return;
    }
    onFileChosen(f);
    setError(null);

    setParsing(true);
    try {
      const delimiter = await detectDelimiter(f);

      const headerParse = await new Promise<{ data: string[] }>((resolve, reject) => {
        Papa.parse(f, {
          preview: 1,
          skipEmptyLines: true,
          delimiter,
          complete: (res) => {
            if (!res || !res.data || res.data.length === 0) reject(new Error("Could not read header row"));
            else {
              const row = res.data[0] as string[];
              resolve({ data: row.map((c) => String(c).trim()) });
            }
          },
          error: (err) => reject(err),
        });
      });

      const rawHeader = headerParse.data.map((h) => h.trim());
      const headerMatchesExactly = JSON.stringify(rawHeader) === JSON.stringify(SAMPLE_HEADERS);
      if (!headerMatchesExactly) {
        setParsing(false);
        setParsedRows(null);
        setError(`CSV header mismatch. Expected header (exact order):\n${SAMPLE_HEADERS.join("\t")}\n\nFound:\n${rawHeader.join("\t")}\n\nPlease use the exact sample CSV.`);
        return;
      }

      const parsed = await new Promise<Papa.ParseResult<Record<string, any>>>((resolve, reject) => {
        Papa.parse(f, {
          header: true,
          skipEmptyLines: true,
          delimiter,
          transformHeader: (h) => String(h).trim(),
          complete: (res) => resolve(res),
          error: (err) => reject(err),
        });
      });

      if (parsed.errors && parsed.errors.length > 0) {
        setParsing(false);
        setParsedRows(null);
        const first = parsed.errors[0];
        setError(`CSV parse error: ${first.message} (row ${first.row})`);
        return;
      }

      const rowsRaw = Array.isArray(parsed.data) ? parsed.data.slice(0, 10) : [];
      const normalized: RowWithFile[] = rowsRaw.map((r: Record<string, any>, idx: number) => {
        const obj: RowWithFile = { _rowIndex: idx } as any;
        for (const k of SAMPLE_HEADERS) obj[k] = String(r[k] ?? "").trim();
        obj.selectedFile = null;
        obj.previewUrl = null;
        obj.fileError = null;
        return obj;
      });

      setParsedRows(normalized);
      setParsing(false);
    } catch (err: any) {
      console.error("bulk parse failed", err);
      setParsing(false);
      setParsedRows(null);
      setError(String(err?.message ?? err ?? "Unknown error while parsing CSV"));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    const fake = { target: { files: [f] } } as any;
    handleFileInputChange(fake);
  };
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const acceptForFileType = (ft?: string) => (ft === "video" ? "video/*" : "image/*");
  const isFileMatchType = (file: File, ft?: string) => {
    if (!file) return false;
    const mime = file.type || "";
    if (ft === "video") return mime.startsWith("video/");
    return mime.startsWith("image/");
  };

  const onRowFileChange = (rowIdx: number, file?: File | null) => {
    if (!parsedRows) return;
    const rows = parsedRows.slice();
    const row = rows[rowIdx];
    row.fileError = null;

    if (!file) {
      row.selectedFile = null;
      row.previewUrl = null;
      setParsedRows(rows);
      return;
    }

    if (file.size > FILE_SIZE_LIMIT) {
      row.fileError = `File too large (max ${Math.round(FILE_SIZE_LIMIT / (1024 * 1024))} MB)`;
      setParsedRows(rows);
      return;
    }

    const expected = (row.file_type || "").toLowerCase();
    if (!isFileMatchType(file, expected)) {
      row.fileError = `File type mismatch. Expected ${expected === "video" ? "a video" : "an image"}.`;
      setParsedRows(rows);
      return;
    }

    try {
      const url = URL.createObjectURL(file);
      if (row.previewUrl) {
        try {
          URL.revokeObjectURL(row.previewUrl);
        } catch { }
      }
      row.selectedFile = file;
      row.previewUrl = url;
      row.fileError = null;
      setParsedRows(rows);

      if (typeof onRowFileSelected === "function") {
        try {
          onRowFileSelected(rowIdx, file, row);
        } catch (e) {
          console.warn("onRowFileSelected callback threw", e);
        }
      }
    } catch (err) {
      row.fileError = "Could not create preview for file.";
      setParsedRows(rows);
    }
  };

  const removeRowFile = (rowIdx: number) => {
    if (!parsedRows) return;
    const rows = parsedRows.slice();
    const row = rows[rowIdx];
    if (row.previewUrl) {
      try {
        URL.revokeObjectURL(row.previewUrl);
      } catch { }
    }
    row.selectedFile = null;
    row.previewUrl = null;
    row.fileError = null;
    setParsedRows(rows);
  };

  const handleSaveChanges = () => {
    setError(null);
    if (!parsedRows || parsedRows.length === 0) {
      setError("No parsed rows to save. Upload a CSV first.");
      return;
    }

    const requiredColumns = ["brand", "platform", "placement", "file_type"];
    const badRows: number[] = [];
    parsedRows.forEach((r, idx) => {
      for (const c of requiredColumns) {
        if (!r[c] || String(r[c]).trim() === "") {
          badRows.push(idx + 2);
          break;
        }
      }
    });
    if (badRows.length > 0) {
      setError(`Some rows missing required columns. Check CSV rows: ${badRows.join(", ")}`);
      return;
    }

    onConfirm(parsedRows);
    onClose();
  };

 const renderPreviewForRow = (r: RowWithFile) => {
  if (!r.previewUrl) return null;

  const isVideo = (r.selectedFile?.type ?? "").startsWith("video/");

  if (isVideo) {
    return (
      <video
        src={r.previewUrl}
        controls
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <img
      src={r.previewUrl}
      alt="preview"
      className="h-full w-full object-cover"
    />
  );
};

  return (
    <div className="fixed inset-0 z-[9999] flex items-start justify-center p-6">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 w-full max-w-5xl rounded-xl bg-white shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center justify-center p-2 gap-2">
            <div className="h-8 w-1 bg-gradient-to-b from-primary to-secondary rounded-full dark:from-primary dark:to-white" />
            <h2 className="text-subHeader font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent dark:text-white dark:bg-none">
              Bulk Upload
            </h2>
            <div className="h-8 w-1 bg-gradient-to-b from-secondary to-primary rounded-full dark:from-white dark:to-primary" />
          </div>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-900 p-2">
            <X />
          </button>
        </div>


        <div className="px-6 py-6">
          <div
            className="w-full rounded-2xl border-2 border-dashed border-gray-300 bg-white p-4 text-center transition-all hover:border-blue-400 hover:bg-blue-50/30 "
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            role="button"
            tabIndex={0}
          >
            {/* Upload Icon */}
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
              <svg
                className="h-7 w-7 text-blue-600"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                />
              </svg>
            </div>

            {/* Title */}
            <h2 className="text-lg font-semibold text-gray-900">
              Drop your CSV file here
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              or click to browse from your computer
            </p>

            {/* File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileInputChange}
              className="hidden"
              id="bulk-upload-input"
            />

            {/* Choose File */}
            <label
              htmlFor="bulk-upload-input"
              className="  mt-2 inline-flex items-center gap-2  cursor-pointer rounded-lg border  border-gray-300 bg-white  px-5 py-2 text-sm font-medium  text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition "
            >
              Choose file
            </label>

            {/* File Name */}
            {fileNameDisplay && (
              <div className="mt-2 text-sm text-gray-600">
                Selected: <span className="font-medium">{fileNameDisplay}</span>
              </div>
            )}

            {/* Sample CSV */}
            <div className="mt-2">
              <a
                href={sampleFileUrl}
                className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
              >
                Download sample CSV
              </a>
            </div>

            {/* Note */}
            <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-sm text-orange-600">
              <span className="flex h-4 w-4 items-center justify-center rounded-full border border-orange-400 text-xs">
                !
              </span>
              Only the first 10 rows will be processed
            </div>
          </div>



          {parsing && <div className="mt-4 text-sm text-gray-700">Parsing CSV, please wait…</div>}
          {error && <div className="mt-4 rounded bg-red-50 border border-red-100 text-red-700 px-3 py-2 text-sm whitespace-pre-wrap">{error}</div>}

          {parsedRows && parsedRows.length > 0 && (
            <div className="mt-6 space-y-4">
              <h3 className="text-lg font-medium">Rows (choose file for each)</h3>
              <div className="grid gap-4">
                {parsedRows.map((r, idx) => (
                  <div
                    className=" rounded-2xl border border-blue-200 bg-white p-4 shadow-sm "
                  >
                    <div className="grid grid-cols-[1fr_320px] gap-4 items-start">

                      {/* ================= LEFT: DETAILS ================= */}
                      <div className="grid grid-cols-3 gap-x-10 gap-y-4">

                        <div>
                          <div className="text-sm font-medium text-secondary">Name:</div>
                          <div className="mt-1 text-base text-gray-900">
                            {r.p_s_name || "—"}
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-medium text-secondary">File Link:</div>
                          <div className="mt-1 text-base text-gray-900">
                            {r.tab_name || "—"}
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-medium text-secondary">Brand:</div>
                          <div className="mt-1 text-base text-gray-900">
                            {r.brand || "—"}
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-medium text-secondary">Platform:</div>
                          <div className="mt-1 text-base text-gray-900">
                            {r.platform || "—"}
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-medium text-secondary">Placement:</div>
                          <div className="mt-1 text-base text-gray-900">
                            {r.placement || "—"}
                          </div>
                        </div>

                        <div>
                          <div className="text-sm font-medium text-secondary">File Type:</div>
                          <div className="mt-1 text-base text-gray-900">
                            {r.file_type || "—"}
                          </div>
                        </div>

                        <div className="col-span-3">
                          <div className="text-sm font-medium text-secondary">
                            Adv Title / Description:
                          </div>
                          <div className="mt-1 text-base text-gray-900">
                            {(r.adv_title || "") + " — " + (r.description || "")}
                          </div>
                        </div>
                      </div>

                      {/* ================= RIGHT: UPLOAD ================= */}
                     <div className="rounded-xl px-6 py-0 transition">
  {!r.selectedFile ? (
    /* ================= EMPTY STATE ================= */
    <label
      className="
        flex flex-col items-center justify-center
        border-2 border-dashed border-blue-300
        rounded-xl py-6
        cursor-pointer
        hover:bg-blue-50 transition
      "
    >
      <input
        type="file"
        accept={acceptForFileType(r.file_type)}
        onChange={(e) => {
          const f = e.target.files && e.target.files[0];
          onRowFileChange(idx, f || null);
        }}
        className="hidden"
      />

      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
        <svg className="h-7 w-7 text-blue-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
        </svg>
      </div>

      <div className="text-lg font-semibold text-gray-900">Choose Image</div>
      <div className="text-sm text-gray-500">Click to upload</div>
    </label>
  ) : (
    /* ================= UPLOADED STATE ================= */
    <div className="flex flex-col gap-2">
      
      {/* SUCCESS PILL */}
      <div className="flex items-center justify-between rounded-xl bg-green-100 px-4 py-2 mb-2">
        <div className="flex items-center gap-3 text-green-700">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 13l3 3L22 6M3 12l6 6" />
          </svg>
          <span className="text-sm font-medium truncate max-w-[180px]">
            {r.selectedFile.name}
          </span>
        </div>

        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-green-600 text-white">
          ✓
        </div>
      </div>

      {/* IMAGE PREVIEW */}
      <div className="overflow-hidden rounded-xl w-full h-[120px] border bg-white mb-2">
  {renderPreviewForRow(r)}
</div>

      {/* REMOVE BUTTON */}
      <button
        type="button"
        onClick={() => removeRowFile(idx)}
        className="mb-2
          inline-flex items-center justify-center gap-2
          rounded-xl border border-red-200
          px-4 py-2 text-sm font-medium text-red-600
          hover:bg-red-50 transition
        "
      >
        <X className="h-4 w-4" />
        Remove file
      </button>
    </div>
  )}

  {/* ERROR MESSAGE */}
  {r.fileError && (
    <div className="mt-2 text-sm text-red-600 text-center">
      {r.fileError}
    </div>
  )}
</div>


                    </div>

                  </div>

                ))}

              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t px-6 py-4">
          <Button onClick={() => { parsedRows?.forEach(r => r.previewUrl && URL.revokeObjectURL(r.previewUrl)); setParsedRows(null); setSelectedFile(null); setFileNameDisplay("No file chosen"); onClose(); }}>Close</Button>
          <Button variant="default" onClick={handleSaveChanges} disabled={parsing} className=" text-white">
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
