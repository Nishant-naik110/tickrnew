"use client";

import React from "react";
import { Maximize, Download } from "lucide-react";

export interface StatCardProps {
  fileName: string;
  imageUrl?: string; 
  score?: number | string;
  observations?: number | string;
  width?: string; 
  height?: string; 
  className?: string;
  poster?: string;
  brand?: string;
  platform?: string;
  placement?: string;
  creativeId?: string;
  version?: string;
  onPreviewClick?: () => void;
  onDownloadClick?: () => void;
  highlightColor?: "red" | "green" | null;
}

const videoExtRe = /\.(mp4|mkv|avi|mpeg|mov|webm|ogg)(\?.*)?$/i;
const imageExtRe = /\.(jpe?g|png|gif|webp|bmp|svg)(\?.*)?$/i;

export default function StatCard2({
  fileName,
  imageUrl,
  score,
  observations,
  width = "w-[260px]",
  height = "h-[260px]",
  className = "",
  poster,
  brand,
  platform,
  placement,
  creativeId,
  version,
  onPreviewClick,
  onDownloadClick,
  highlightColor,
  
}: StatCardProps) {
  const name = fileName ?? "";
  const url = imageUrl ?? "";

  const getHighlightRing = (color?: string | null) => {
  if (color === "red") return "ring-2 ring-red-500";
  if (color === "green") return "ring-2 ring-green-500";
  return "";
};

  const isVideoByName = videoExtRe.test(name);
  const isImageByName = imageExtRe.test(name);

  const isVideoByUrl =
    !!url &&
    (url.startsWith("blob:") || url.startsWith("data:video") || videoExtRe.test(url));

  const isImageByUrl =
    !!url &&
    (url.startsWith("data:image") || url.startsWith("blob:") || imageExtRe.test(url));

  const isVideo = isVideoByName || isVideoByUrl;
  const isImage = !isVideo && (isImageByName || isImageByUrl);



  return (
    <div
      className={`rounded-md overflow-hidden flex flex-col ${width} ${height} bg-white
  ${getHighlightRing(highlightColor)}
  ${highlightColor ? "border border-transparent" : "border"}
  ${className}
`}
      role="group"
    >
      <div className="flex-1 min-h-0 overflow-hidden bg-gray-50 flex items-center justify-center relative group">
        {isVideo ? (
          <video
            controls
            src={url}
            poster={poster}
            className="w-full h-full object-contain"
            preload="metadata"
          />
        ) : isImage ? (
          <>
            <img
              src={url}
              alt={name}
              className="w-full h-full object-cover transition-all duration-300"
              loading="lazy"
            />
            {(onPreviewClick || onDownloadClick) && url && (
              <div
                className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 flex items-center gap-2"
              >
                {onDownloadClick && (
                  <Download
                    className="w-8 h-8 cursor-pointer hover:scale-110 transition-transform text-primary bg-white rounded-full p-1.5 shadow-md"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadClick();
                    }}
                  />
                )}
                {onPreviewClick && (
                  <Maximize
                    className="w-8 h-8 cursor-pointer hover:scale-110 transition-transform text-primary bg-white rounded-full p-1.5 shadow-md"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreviewClick();
                    }}
                  />
                )}
              </div>
            )}
          </>
        ) : url ? (
          <>
            <img
              src={url}
              alt={name}
              className="w-full h-full object-contain transition-all duration-300"
              onError={(e) => {
                const el = e.currentTarget;
                el.style.display = "none";
                const parent = el.parentElement;
                if (parent) {
                  const t = document.createElement("div");
                  t.className = "px-3 py-4 text-sm text-gray-600";
                  t.textContent = name || "Untitled";
                  parent.appendChild(t);
                }
              }}
              loading="lazy"
            />
            {(onPreviewClick || onDownloadClick) && url && (
              <div
                className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10 flex items-center gap-2"
              >
                {onDownloadClick && (
                  <Download
                    className="w-8 h-8 cursor-pointer hover:scale-110 transition-transform text-primary bg-white rounded-full p-1.5 shadow-md"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDownloadClick();
                    }}
                  />
                )}
                {onPreviewClick && (
                  <Maximize
                    className="w-8 h-8 cursor-pointer hover:scale-110 transition-transform text-primary bg-white rounded-full p-1.5 shadow-md"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreviewClick();
                    }}
                  />
                )}
              </div>
            )}
          </>
        ) : (
          <div className="px-3 py-4 text-sm text-gray-600 text-center">{name || "Untitled"}</div>
        )}
      </div>

      <div className="flex-none p-3 border-t bg-white">
        <div className="flex justify-between items-center gap-3">
          <div className="font-large text-sm truncate" title={name}>
            {name}
          </div>
          <div className="text-xs text-gray-600">
            {/* <span className="font-bold">Score:</span> <span className="text-gray-600">{String(score ?? "-")}</span> */}
          </div>
        </div>

        {/* {typeof observations !== "undefined" && (
          <div className="text-xs text-gray-600 mt-1 truncate">
            <span className="font-bold">Observations:</span> {String(observations)}
            <span className="font-bold">Score:</span> <span className="text-gray-600">{String(score ?? "-")}</span>
          </div>
        )} */}

        {(observations || score || brand || platform || placement || creativeId || version) && (
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                       {observations && (
              <p className="truncate text-gray-600">
                <span className="font-bold text-gray-600">Observations:</span>{" "}
                <span className="text-gray-600">{String(observations)}</span>
              </p>
            )}
            {score !== undefined && score !== null && (
  <p className="truncate text-gray-600">
    <span className="font-bold text-gray-600">Score:</span>{" "}
    <span className="text-gray-600">{String(score)}</span>
  </p>
)}

            {brand && (
              <p className="truncate text-gray-600">
                <span className="font-bold text-gray-600">Brand:</span>{" "}
                <span className="text-gray-600">{brand}</span>
              </p>
            )}
            {platform && (
              <p className="truncate text-gray-600">
                <span className="font-bold text-gray-600">Platform:</span>{" "}
                <span className="text-gray-600">{platform}</span>
              </p>
            )}
            {placement && (
              <p className="truncate text-gray-600">
                <span className="font-bold text-gray-600">Placement:</span>{" "}
                <span className="text-gray-600">{placement}</span>
              </p>
            )}
            {creativeId && (
  <p className="text-gray-600 flex gap-1 max-w-full">
    <span className="font-bold text-gray-600 whitespace-nowrap">
      Creative ID:
    </span>
    <span
      className="truncate text-gray-600  max-w-full"
      title={creativeId}
    >
      {creativeId}
    </span>
  </p>
)}
            {version && (
              <p className="truncate text-gray-600">
                <span className="font-bold text-gray-600">Version:</span>{" "}
                <span className="text-gray-600">{version}</span>
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
 