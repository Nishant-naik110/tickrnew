"use client";
import React, { useEffect } from "react";

interface FlyingDownloadIconProps {
  rowIds: string[]; // row IDs currently downloading
}

const FlyingDownloadIcon: React.FC<FlyingDownloadIconProps> = ({ rowIds }) => {
  useEffect(() => {
    rowIds.forEach((id) => {
      const rowEl = document.getElementById(`row-${id}`);
      if (!rowEl) return;

      const icon = document.createElement("div");
      icon.innerHTML = "⬇"; // Replace with SVG if needed
      icon.style.position = "absolute";
      icon.style.color = "#007bff";
      icon.style.fontSize = "20px";
      icon.style.left = rowEl.getBoundingClientRect().left + "px";
      icon.style.top = rowEl.getBoundingClientRect().top + "px";
      icon.style.transition = "all 0.8s ease-in-out";
      icon.style.zIndex = "9999";
      document.body.appendChild(icon);

      setTimeout(() => {
        icon.style.left = window.innerWidth - 40 + "px"; // destination (browser download area)
        icon.style.top = window.innerHeight - 40 + "px";
        icon.style.opacity = "0";
        icon.style.transform = "scale(0.5)";
      }, 10);

      setTimeout(() => document.body.removeChild(icon), 900);
    });
  }, [rowIds]);

  return null;
};

export default FlyingDownloadIcon;
