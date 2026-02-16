"use client";
import React, { useEffect, useState } from "react";
import { Eye, Camera, Pencil, Trash, Download } from "lucide-react";

export type MediaRow = Record<string, any>;

function isVideoUrl(url?: string) {
  if (!url) return false;
  const ext = url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
  return ["mp4", "mov", "mkv", "webm", "avi", "mpeg"].includes(ext);
}

type MediaViewerProps = {
  open: boolean;
  url?: string;
  onClose: () => void;
};

function MediaViewer({ open, url, onClose }: MediaViewerProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !url) return null;

  const isVideo = isVideoUrl(url);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative z-10 max-w-[95%] max-h-[95%] w-full rounded bg-white p-3">
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-20 rounded bg-gray-200 p-1 hover:bg-gray-300"
          aria-label="Close"
        >
          ✕
        </button>

        <div className="flex items-center justify-center w-full h-full">
          {isVideo ? (
            <video
              src={url}
              controls
              className="max-w-full max-h-[80vh] rounded"
              autoPlay
            />
          ) : (
            <img
              src={url}
              alt="preview"
              className="max-w-full max-h-[80vh] object-contain rounded"
            />
          )}
        </div>
      </div>
    </div>
  );
}

type Props = {
  data: MediaRow[]; // rows (each row should have fields like Name, File_link/file_url etc)
  onOpenDetails?: (row: MediaRow, meta?: { fileName?: string; imageUrl?: string }) => Promise<void> | void;
};

export default function MediaTable({ data, onOpenDetails }: Props) {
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

  // Helper to get preview url from row (attempt common keys)
  const extractMediaUrl = (row: MediaRow) => {
    return row.File_link ?? row.file_url ?? row.File_link_url ?? row.image_url ?? row.url ?? "";
  };

  return (
    <div className="w-full">
      <div className="overflow-x-auto rounded border bg-white">
        <table className="min-w-full divide-y">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Name</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Created Date</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">File Type</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Preview</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Brand</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Platform</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Placement</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Status</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Text/Caption</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Reviewer</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Approver</th>
              <th className="px-3 py-2 text-left text-sm font-medium text-gray-700">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {data.map((row, idx) => {
              const name = row.Name ?? row.fileName ?? "—";
              const previewUrl = extractMediaUrl(row);
              const fileType = row.Type ?? row.type ?? "";
              const caption = row.Text ?? "";
              return (
                <tr key={row.id ?? row.job_id ?? idx} className="hover:bg-gray-50">
                  <td className="px-3 py-2 text-sm">{name}</td>
                  <td className="px-3 py-2 text-sm">{row.Created_Date ?? row.created_at ?? "—"}</td>
                  <td className="px-3 py-2 text-sm">{fileType}</td>

                  {/* Preview column with camera icon */}
                  <td className="px-3 py-2 text-sm">
                    {previewUrl ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openMedia(previewUrl);
                        }}
                        className="inline-flex items-center gap-2 rounded px-2 py-1 hover:bg-gray-100"
                        title="Preview media"
                      >
                        <Camera className="w-4 h-4 text-gray-700" />
                      </button>
                    ) : (
                      <div className="text-sm text-gray-400">—</div>
                    )}
                  </td>

                  <td className="px-3 py-2 text-sm">{row.Brand ?? "—"}</td>
                  <td className="px-3 py-2 text-sm">{row.Platform ?? "—"}</td>
                  <td className="px-3 py-2 text-sm">{row.Placement ?? "—"}</td>
                  <td className="px-3 py-2 text-sm">{row.Status ?? "—"}</td>
                  <td className="px-3 py-2 text-sm truncate max-w-xs">{caption}</td>
                  <td className="px-3 py-2 text-sm">{row.reviewer_name ?? "—"}</td>
                  <td className="px-3 py-2 text-sm">{row.approver_name ?? "—"}</td>

                  {/* Actions */}
                  <td className="px-3 py-2 text-sm">
                    <div className="flex items-center gap-3">
                      <button
                        className="p-1 rounded hover:bg-gray-100"
                        title="Open details"
                        onClick={async (e) => {
                          e.stopPropagation();
                          try {
                            await onOpenDetails?.(row, { fileName: name, imageUrl: previewUrl });
                          } catch (err) {
                            console.error("onOpenDetails failed", err);
                          }
                        }}
                      >
                        <Eye className="w-4 h-4 text-gray-700" />
                      </button>

                      <button className="p-1 rounded hover:bg-gray-100" title="Edit" onClick={(e) => e.stopPropagation()}>
                        <Pencil className="w-4 h-4 text-gray-700" />
                      </button>

                      <button className="p-1 rounded hover:bg-gray-100" title="Delete" onClick={(e) => e.stopPropagation()}>
                        <Trash className="w-4 h-4 text-gray-700" />
                      </button>

                      <a
                        className="p-1 rounded hover:bg-gray-100"
                        href={previewUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => {
                          // allow direct download only if url available
                          if (!previewUrl) e.preventDefault();
                        }}
                        title="Download"
                      >
                        <Download className="w-4 h-4 text-gray-700" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <MediaViewer open={mediaOpen} url={mediaUrl} onClose={closeMedia} />
    </div>
  );
}
