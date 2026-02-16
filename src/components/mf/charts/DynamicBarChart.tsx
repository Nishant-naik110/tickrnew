"use client";

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Legend, ResponsiveContainer, LabelList } from "recharts";
import {
  formatValue,
  CustomLegendContent,
  ClickableXAxisTick,
  ClickableYAxisTick,
  formatNumber,
  getRightAxisTickFormatter
} from "@/lib/utils";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { DynamicBarChartSkeleton } from "@/components/v2/chartskeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import ChartHeader from "@/components/v2/chartheader";

interface data {
  label: string;
  [key: string]: string | number;
}

interface config {
  [key: string]: {
    label: string;
    color: string;
  };
}

interface CustomTickProps {
  x: number;
  y: number;
  payload: {
    value: string;
  };
  chartConfig?: {
    [key: string]: {
      label: string;
      color: string;
    };
  };
  isFullscreen: boolean;
  axisType: string;
}
interface yaxis1 {
  yAxisId?: "left" | "right";
  orientation?: "left" | "right";
  stroke?: string,
  tickFormatter?: (value: string) => string;
  title?: string;

}
interface DynamicBarChartProps {
  data: data[];
  config: config;
  isLegendCustom?: boolean;
   handleExportCsv?: () => void; 
  handleExportPng?: (title: string, key: string) => void; 
  handleExpand?: () => void; 
   exportKey ?: string;
 showHeader?: boolean;
  showExport?: boolean; 
  frequencyShow?: boolean;
  frequencyOptions?: string[];
  selectedFrequency?: string;
  handleFrequencyChange?: (value: string) => void;
  frequencyPlaceholder?: string;
  // Filter options - supports radio, single-select, and multi-select
  filterType?: "radio" | "single-select" | "multi-select";
  filterOptions?: { value: string; label: string }[];
  selectedFilterValue?: string | string[]; // string for radio/single-select, string[] for multi-select
  handleFilterChange?: (value: string | string[]) => void;
  filterPlaceholder?: string;
  filterClassName?: string;
  xAxisTitle?: string;
  yAxisTitle?: string;
  isHorizontal?: boolean;
  multiple?:string;
  title?: string;
  handleExport?: () => void;
  onExpand?: (key: string) => void;
  onExport?: (format: string, title: string, key: string) => void;
  isRadioButton?: boolean;
  isSelect?: boolean;
  dynamicTitle?: string;
  formatterType?: "number" | "percentage"
  position?: string
  isLoading?: boolean
  AxisLabel?:string;
  selectoptions?:string[] ;
   placeholder?: string;
   width?:string;
  isPercentage?:boolean;
   isMultiSelect?: boolean;
  multiSelectOptions?: { label: string; value: string }[];
  selectedMultiValues?: string[];
  handleMultiSelectChange?: (values: string[]) => void;
  multiSelectPlaceholder?: string;
  yAxisXOffset?: number;
  yAxisXOffsetFullscreen?: number;
   marginTop?:number;
  marginRight?:number;
  marginLeft?:number;
  marginBottom?:number;
  barsize?:number;
  height?:string;
  yaxis1?:yaxis1;
  yAxisPercentage?:boolean;
   rightAxisKeys?: string[];
   isexportcsv?:boolean;
   yaxisright?:boolean;
   isCustomLegendContent?:boolean;
   isLegend?:boolean;
   truncateLength?:number;
   truncateLengthy?:number;
   truncateLengthx?:number;
   subTitle?:string;

   // New props following HorizontalVerticalBarChart pattern
   barHeight?: number | string; // Height of the chart/bar area
   cardHeight?: number | string; // Height of the entire card
   containerHeight?: number | string; // Height of the content container
   legendPosition?: "top" | "bottom"; // Legend position
   titleIcon?: React.ReactNode; // Icon for title
   // CartesianGrid props
   cartesianGridColor?: string;
   cartesianGridHorizontal?: boolean;
   cartesianGridVertical?: boolean;
   cartesianGridStrokeDasharray?: string;
   chartMargins?: {
    top?: number;
    right?: number;
    bottom?: number;
    left?: number;
  };
   // Click handler
   onBarClick?: (data: any, index: number) => void;

   // Tick props (following StackedBarWithLine pattern)
   showAxisLine?: boolean;
   showTickLine?: boolean;
   xAxisAngle?: number; // Angle for X-axis labels (default: 0, use negative for slant left e.g. -45)
   onDataClick?: (data: any, index: number, type: string) => void; // Click handler for axis labels
   rightAxisType?: "price" | "percentage" | "number"; // Type for right axis formatting
}

export function DynamicBarChartV2({
  data,
  config,
  isLegendCustom=false,
  showHeader=true,
  handleExportCsv,
  truncateLengthy=10,
  handleExportPng,
  handleExpand,
  exportKey = "",
  title = "",
  subTitle = "",
  showExport = true,
  frequencyShow = true,
  frequencyOptions = [],
  selectedFrequency = "",
  handleFrequencyChange,
  frequencyPlaceholder = "",
  filterType,
  filterOptions = [],
  selectedFilterValue,
  handleFilterChange,
  filterPlaceholder = "Select...",
  filterClassName = "w-[120px] h-[30px]",
  xAxisTitle,
  isLoading,
  yAxisTitle,
  isHorizontal = false,
  AxisLabel,
  isPercentage,
  dynamicTitle,
  formatterType = "number",
  position = "right",
  yAxisXOffset,
   marginTop=10,
  marginRight=40,
  marginBottom=20,
  barsize=20,
    yAxisXOffsetFullscreen,
    yAxisPercentage=false,
    rightAxisKeys = [],
    yaxisright=false,
    isLegend=true,
    truncateLengthx=10,

    // New props
    barHeight = "19rem",
    cardHeight="19rem",
    containerHeight = "20rem",
    legendPosition = "bottom",
    titleIcon="",
        chartMargins = { top: 12, right: 50, left: 12, bottom: 4 },


    // CartesianGrid props
    cartesianGridColor = "grey",
    cartesianGridHorizontal = true,
    cartesianGridVertical = false,
    cartesianGridStrokeDasharray = "2 2",

    // Click handler
    onBarClick,

    // Tick props
    showAxisLine = true,
    showTickLine = true,
    xAxisAngle = 0,
    onDataClick,
    rightAxisType = "percentage",
}: DynamicBarChartProps) {

  const isFullscreen = useFullscreen();

  // State for active bar index (following HorizontalVerticalBarChart pattern)
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Convert barHeight to number for ResponsiveContainer (same as HorizontalVerticalBarChart)
  const chartHeight = useMemo(() => {
    if (isFullscreen && typeof window !== "undefined") {
      // In fullscreen, use viewport height minus header
      return window.innerHeight - 150; // Subtract header and legend space
    }
    if (typeof barHeight === "number") {
      return barHeight;
    }
    // Handle string values like "11rem", "180px", etc.
    const numericValue = parseFloat(barHeight);
    if (!isNaN(numericValue)) {
      if (barHeight.includes("rem")) {
        return numericValue * 16;
      }
      return numericValue;
    }
    return 310; // Default fallback
  }, [barHeight, isFullscreen]);

  const labels = Object.values(config || {}).map(item => item.label);
  const colors = Object.values(config || {}).map(item => item.color);



  const dataKeys = Object.keys(config || {});

  
  const formatLabel = (value: number) => {
    if (formatterType === "percentage") {
      return `${value}%`;
    }else{
    return `${value}`;
    }
  };
  return (

    <Card
      className={`w-full shadow-md rounded-lg dark:bg-card ${isFullscreen ? 'h-screen' : ''}`}
      style={{
        height: isFullscreen
          ? '100vh'
          : typeof cardHeight === "number"
            ? `${cardHeight}px`
            : cardHeight,
      }}
    >
         {showHeader && (
  <ChartHeader
    title={title}
    titleIcon={titleIcon}
    showExport={showExport}
    handleExportCsv={handleExportCsv}
    handleExportPng={handleExportPng}
    handleExpand={handleExpand}
    exportKey={exportKey}
    frequencyShow={frequencyShow}
    frequencyOptions={frequencyOptions}
    selectedFrequency={selectedFrequency}
    handleFrequencyChange={handleFrequencyChange}
    frequencyPlaceholder={frequencyPlaceholder}
    filterType={filterType}
    filterOptions={filterOptions}
    selectedFilterValue={selectedFilterValue}
    handleFilterChange={handleFilterChange}
    filterPlaceholder={filterPlaceholder}
    filterClassName={filterClassName}
  />
)}
      <CardContent
        className={`w-full chart-card-content p-4 pb-0 ${isFullscreen ? 'h-[calc(100vh-80px)]' : ''}`}
        style={{
          height: isFullscreen
            ? 'calc(100vh - 80px)'
            : typeof containerHeight === "number"
              ? `${containerHeight}px`
              : containerHeight,
        }}
      >
        {isLoading ? (
          <div className="w-full">
            <DynamicBarChartSkeleton
              height={`${chartHeight}px`}
              isHorizontal={isHorizontal}
              barCount={data?.length || 7}
            />
          </div>
        ) : (
          <>
            {/* Legend at top if specified */}
            {data?.length > 0 &&
              isLegend &&
              legendPosition === "top" && (
                <div className="w-full mb-4 flex-shrink-0">
                  <CustomLegendContent labels={labels} colors={colors} isFullscreen={isFullscreen} />
                </div>
              )}

            <ScrollArea className={`w-full ${isHorizontal ? 'h-full' : 'whitespace-nowrap'}`}>
              <ChartContainer config={config} style={{ height: isFullscreen ? "100%" : chartHeight, width: "100%", minWidth: 0 }}>
                <ResponsiveContainer width={"100%"} height={chartHeight}>
                  {data?.length > 0 ? (
                    <BarChart
                      data={data}
                      layout={isHorizontal ? "vertical" : "horizontal"}
                 // width={chartWidth}
                  margin={chartMargins}
                  barSize={isFullscreen ? 30 : barsize}
                  barGap={isFullscreen ? 40 : 10}
                  barCategoryGap={isFullscreen ? "20%" : "10%"}
                  height={chartHeight}
                >
                  <ChartTooltip content={<ChartTooltipContent isPercentage={isPercentage}/>} />
                  <CartesianGrid
                    vertical={cartesianGridVertical}
                    horizontal={cartesianGridHorizontal}
                    stroke={cartesianGridColor}
                    strokeDasharray={cartesianGridStrokeDasharray}
                  />
                  {isHorizontal ? (
                    <XAxis
                      type="number"
                      label={{ value: xAxisTitle || "", position: "insideBottom", offset: -5 }}
                      tickFormatter={(value) => formatValue(value as number, AxisLabel || "")}
                      interval={0}
                      tickLine={showTickLine}
                      axisLine={showAxisLine}
                      stroke="grey"
                      tick={<ClickableXAxisTick angle={xAxisAngle} chartData={data} onDataClick={onDataClick} isFullscreen={isFullscreen} truncateLength={truncateLengthx} />}
                    />
                  ) : (
                    <XAxis
                      dataKey="label"
                      label={{ value: xAxisTitle || "", position: "insideBottom", offset: -5 }}
                      interval={0}
                      tickLine={showTickLine}
                      axisLine={showAxisLine}
                      textAnchor="middle"
                      stroke="grey"
                      tick={<ClickableXAxisTick angle={xAxisAngle} chartData={data} onDataClick={onDataClick} isFullscreen={isFullscreen} truncateLength={truncateLengthx} />}
                    />
                  )}
                  {isHorizontal ? (
                    <YAxis
                      yAxisId="left"
                      type="category"
                      dataKey="label"
                      label={{
                        value: yAxisTitle || "",
                        angle: -90,
                        position: "insideLeft",
                        offset: 0
                      }}
                      interval={0}
                      axisLine={showAxisLine}
                      tickLine={showTickLine}
                      stroke="grey"
                      tickFormatter={(value: number) => formatNumber(value)}
                      tick={<ClickableYAxisTick yAxisId="left" rightAxisType={rightAxisType} onDataClick={onDataClick} isFullscreen={isFullscreen} truncateLength={truncateLengthy} />}
                    />
                  ) : (
                    <YAxis
                      yAxisId="left"
                      label={{
                        value: yAxisTitle || "",
                        angle: -90,
                        position: "insideLeft",
                      }}
                      interval={0}
                      axisLine={showAxisLine}
                      tickLine={showTickLine}
                      stroke="grey"
                      tickFormatter={(value: number) => formatNumber(value)}
                      tick={<ClickableYAxisTick yAxisId="left" rightAxisType={rightAxisType} onDataClick={onDataClick} isFullscreen={isFullscreen} truncateLength={truncateLengthy} />}
                    />
                  )}
                  {yaxisright && (
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      domain={[0, 100]}
                      axisLine={showAxisLine}
                      tickLine={showTickLine}
                      stroke="grey"
                      tickFormatter={(value: number) => getRightAxisTickFormatter(value, rightAxisType)}
                      tick={<ClickableYAxisTick yAxisId="right" rightAxisType={rightAxisType} onDataClick={onDataClick} isFullscreen={isFullscreen} />}
                    />
                  )}
                  <ChartTooltip content={<ChartTooltipContent isPercentage={isPercentage}/>} />
               {isLegend && (
                    <ChartLegend
                      content={<ChartLegendContent isFullscreen={isFullscreen} />}
                    />
                  )}
                  {/* <Legend content={(props) => <CustomSquareLegend {...props} />}/> */}
                  {dataKeys.map((key, index) => (
                    <Bar
                      key={key}
                      dataKey={key}
                      fill={config[key].color}
                      radius={0}
                      yAxisId={rightAxisKeys?.includes(key) ? "right" : "left"}
                      onClick={(data: any, barIndex: number) => {
                        if (onBarClick) {
                          setActiveIndex(activeIndex === barIndex ? null : barIndex);
                          onBarClick(data, barIndex);
                        }
                      }}
                      cursor={onBarClick ? "pointer" : "default"}
                    >
                      {/* Add LabelList here to show labels on the bars */}
                      <div className="dark:text-white">
                        <LabelList
                          dataKey={key}
                          position={position as any}
                          style={{ fontSize: isFullscreen ? "12px" : "8px", fill: "#000" }}
                          formatter={formatLabel}
                        />
                      </div>
                    </Bar>
                  ))}
                  </BarChart>
                ) : (
                  <div className="flex items-center justify-center w-full h-full">
                    <span className="text-small-font">No Data Found.!</span>
                  </div>
                )}
              </ResponsiveContainer>
            </ChartContainer>
            <ScrollBar orientation={isHorizontal ? "vertical" : "horizontal"} />
          </ScrollArea>

          {/* Legend at bottom if specified */}
          {data?.length > 0 &&
            isLegendCustom &&
            legendPosition === "bottom" && (
              <ScrollArea className="w-full whitespace-nowrap">
                <div className="w-full mb-2 sm:mb-0">
                  <div className="flex gap-4 justify-center items-center min-w-max">
                    <CustomLegendContent labels={labels} colors={colors} isFullscreen={isFullscreen} />
                  </div>
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
export default DynamicBarChartV2;
