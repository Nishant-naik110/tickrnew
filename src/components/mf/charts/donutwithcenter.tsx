"use client";

import * as React from "react";
import { Pie, PieChart, Label } from "recharts";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import type { ChartTooltipProps } from "@/components/ui/chart";

/**
 * Simple prop shape for the component.
 */
export interface DonutWithCenterProps<T = any> {
  title?: string;
  subtitle?: string;
  data: T[]; // array of objects
  dataKey?: string; // numeric key for slices (default: "value")
  nameKey?: string; // label key for slices (default: "name")
  chartConfig?: ChartConfig;
  innerRadius?: number;
  outerRadius?: number;
  strokeWidth?: number;
  className?: string;
  footerText?: string;
  footerSubText?: string;
  hideLabel?: boolean;
  // a small renderer for the center label, receives the computed total
  centerLabel?: (total: number) => React.ReactNode;
  // optional custom tooltip content component (falls back to ChartTooltipContent)
  tooltipContent?: React.ReactNode;
}

/**
 * Reusable donut-with-center component.
 */
export default function DonutWithCenter<T = any>({
  title,
  subtitle,
  data,
  dataKey = "value",
  nameKey = "name",
  chartConfig = {},
  innerRadius = 60,
  outerRadius = 100,
  strokeWidth = 4,
  className = "",
  footerText,
  footerSubText,
  hideLabel = false,
  centerLabel,
  tooltipContent,
}: DonutWithCenterProps<T>) {
  const total = React.useMemo(() => {
    if (!Array.isArray(data)) return 0;
    return data.reduce((acc, curr) => {
      const v = (curr as any)[dataKey];
      const n = typeof v === "number" ? v : parseFloat(String(v || "0").replace(/[^\d.-]+/g, ""));
      return acc + (Number.isFinite(n) ? n : 0);
    }, 0);
  }, [data, dataKey]);

  return (
    <Card className={`flex flex-col ${className}`}>
      <CardHeader className="items-center pb-0">
        {title && <CardTitle>{title}</CardTitle>}
        {subtitle && <CardDescription>{subtitle}</CardDescription>}
      </CardHeader>

      <CardContent className="flex-1 pb-0">
        <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-[250px]">
          <PieChart>
            <ChartTooltip cursor={false} content={tooltipContent ?? <ChartTooltipContent hideLabel />} />
            <Pie
              data={data as any}
              dataKey={dataKey}
              nameKey={nameKey}
              innerRadius={innerRadius}
              outerRadius={outerRadius}
              strokeWidth={strokeWidth}
            >
              {!hideLabel && (
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                      const cx = viewBox.cx;
                      const cy = viewBox.cy;
                      return (
                        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                          {centerLabel ? (
                            centerLabel(total)
                          ) : (
                            <>
                              <tspan x={cx} y={cy} className="fill-foreground text-3xl font-bold">
                                {total.toLocaleString()}
                              </tspan>
                              <tspan x={cx} y={(cy || 0) + 22} className="fill-muted-foreground">
                                Total
                              </tspan>
                            </>
                          )}
                        </text>
                      );
                    }
                    return null;
                  }}
                />
              )}
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className="flex-col gap-2 text-sm">
        {footerText && <div className="font-medium">{footerText}</div>}
        {footerSubText && <div className="text-muted-foreground">{footerSubText}</div>}
      </CardFooter>
    </Card>
  );
}
