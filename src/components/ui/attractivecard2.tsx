"use client";
import React from "react";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface AttractiveCardProps {
  title?: string;
  icon?: any;
  value?: string | number;
  changeValue?: string;
  width?: string;
  height?: string;
  borderColor?: string;
  titleColor?: string;
  titleFontSize?: string;
  valueColor?: string;
  valueFontSize?: string;
  iconcolor?: string;
  className?: string;
  isLoading?: boolean;
}

const AttractiveCard: React.FC<AttractiveCardProps> = ({
  title,
  icon,
  value,
  changeValue,
  width = "w-full",
  height = "h-[110px]",
  borderColor = "0 0 4px #E5E7EB",
  titleColor = "text-gray-800",
  titleFontSize = "text-base",
  valueColor = "text-black",
  valueFontSize = "text-xl",
  iconcolor = "text-black",
  className = "",
  isLoading = false,
}) => {
  return (
    <Card
      className={`relative ${width} ${height} rounded-xl flex justify-between items-center px-4 py-3 ${className}`}
      style={{ boxShadow: borderColor }}
    >
      {/* LEFT SIDE — icon + title + subtext */}
      <div className="flex items-start gap-3">
        {icon && (
          <span className="pt-[2px]">
            {React.cloneElement(icon, {
              className: "w-5 h-5",
              style: { color: iconcolor },
            })}
          </span>
        )}
        <div>
          <p className={`${titleFontSize} font-semibold ${titleColor}`}>
            {title}
          </p>
          {changeValue && (
            <p className="text-sm text-gray-500 mt-0.5">{changeValue}</p>
          )}
        </div>
      </div>

      {/* RIGHT SIDE — value */}
      <div>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        ) : (
          <p
            className={`${valueFontSize} font-semibold`}
            style={{ color: valueColor }}
          >
            {value}
          </p>
        )}
      </div>
    </Card>
  );
};

export default AttractiveCard;
