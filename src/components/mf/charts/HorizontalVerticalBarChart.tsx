"use client"
import { Bar, BarChart, XAxis, YAxis, LabelList, ResponsiveContainer, CartesianGrid } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { CustomLegendContent, ClickableXAxisTick, ClickableYAxisTick, formatNumber } from "@/lib/utils";
import { InformationCard } from "@/components/mf/InformationCard";
import { useTheme } from "@/components/mf/theme-context";
import { useFullscreen } from "@/hooks/use-fullscreen";
import { DynamicBarChartSkeleton, InformationCardSkeleton } from "@/components/v2/chartskeleton";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import ChartHeader from "@/components/v2/chartheader";
import { useMemo, useState } from "react";
 
interface chartData {
  label: string;
  [key: string]: string | number;
}
 
interface chartconfig {
  [key: string]: {
    label: string;
    color: string;
  };
}
 
interface HorizontalBarChartProps {
  chartData: chartData[];
  chartConfig: chartconfig;
  xAxisTitle?: string;
  yAxisTitle?: string;
  axisLinex?: boolean;
  axisLiney?: boolean;
  isHorizontal?: boolean;
  InformCard?: { title: string; desc: string }[];
  title?: string;
  titleIcon?: React.ReactNode;
  position?: "top" | "bottom" | "left" | "right" | "center" | "inside" | "insideTop" | "insideBottom" | "insideLeft" | "insideRight" | "insideTopLeft" | "insideBottomLeft" | "insideTopRight" | "insideBottomRight";
 
  // ChartHeader props (replacing HeaderRow)
  showHeader?: boolean;
  showExport?: boolean;
  handleExportCsv?: () => void;
  handleExportPng?: (title: string, key: string) => void;
  handleExpand?: () => void;
  exportKey?: string;
 
  // Frequency/Filter props
  frequencyShow?: boolean;
  frequencyOptions?: string[];
  selectedFrequency?: string;
  handleFrequencyChange?: (value: string) => void;
  frequencyPlaceholder?: string;
  filterType?: "radio" | "single-select" | "multi-select";
  filterOptions?: { value: string; label: string }[];
  selectedFilterValue?: string | string[];
  handleFilterChange?: (value: string | string[]) => void;
  filterPlaceholder?: string;
  filterClassName?: string;
  bargapfullscreen?: number;
  bargapnormal?: number;
 
  // Legacy props (for backward compatibility)
  handleExport?: () => void;
  onExpand?: (key: string) => void;
  onExport?: (format: string, title: string, key: string) => void;
  isRadioButton?: boolean;
  isSelect?: boolean;
  selectoptions?: string[];
  placeholder?: string;
  info_layout?: string;
  BarchartTitle?: string;
  formatterType?: "number" | "percentage";
  dataKey?: string;
  namekeys?: string;
  isLoading?: boolean;
  barsize?: number;
  isPercentage?: boolean;
  truncateLengthx?: number;
  truncateLengthy?: number;
  yAxisXOffset?: number;
  yAxisXOffsetFullscreen?: number;
  yAxisDx?: number; // Horizontal offset for Y-axis labels
  layoutDirection?: string;
 
  // Legend props (following StackedBarWithLine pattern)
  isLegend?: boolean;
  legendPosition?: "top" | "bottom";
 
  // CartesianGrid props (following StackedBarWithLine pattern)
  cartesianGridColor?: string;
  cartesianGridHorizontal?: boolean;
  cartesianGridVertical?: boolean;
  cartesianGridStrokeDasharray?: string;
  isLabelist?: boolean;
  cardLayout?: 'vertical' | 'horizontal'; // Layout direction for InformationCard and chart (vertical = stacked, horizontal = side by side)
 
  // Responsive InformationCard width props
  informCardWidth?: string; // Base width (e.g., "w-[120px]")
  informCardWidthSm?: string; // Small breakpoint (e.g., "sm:w-[150px]")
  informCardWidthMd?: string; // Medium breakpoint (e.g., "md:w-[180px]")
  informCardWidthLg?: string; // Large breakpoint (e.g., "lg:w-[200px]")
  informCardWidthXl?: string; // Extra large breakpoint (e.g., "xl:w-[220px]")
 
  // Responsive InformationCard height props
  informCardHeight?: string; // Base height (e.g., "h-16")
  informCardHeightSm?: string; // Small breakpoint (e.g., "sm:h-18")
  informCardHeightMd?: string; // Medium breakpoint (e.g., "md:h-20")
  informCardHeightLg?: string; // Large breakpoint (e.g., "lg:h-22")
  informCardHeightXl?: string; // Extra large breakpoint (e.g., "xl:h-24")
 
  // InformationCard margin props
  marginBottom?: string; // Margin bottom (e.g., "mb-2", "mb-4")
  marginRight?: string; // Margin right (e.g., "mr-1", "mr-2")
 
  // InformationCard icon and styling props
  informCardIcon?: React.ReactNode; // Icon to display in InformationCard
  informCardIconBgColor?: string; // Icon background color (e.g., "bg-blue-500")
  informCardHeaderBgColor?: string; // Header background color (e.g., "bg-yellow-300")
 
  informCardClassName?: string; // Additional custom classes for InformationCard
 
  // Click handler (following DonutChartV2 pattern)
  onBarClick?: (data: any, index: number) => void;
 
  // New props following StackedBarWithLine pattern
  barHeight?: number | string; // Height of the chart/bar area
  cardHeight?: number | string; // Height of the entire card
  containerHeight?: number | string; // Height of the content container
  chartMargins?: { top?: number; right?: number; left?: number; bottom?: number };
 
  // Axis configuration with percentage support
  xAxisIsPercentage?: boolean; // Control percentage display on X-axis
  yAxisIsPercentage?: boolean; // Control percentage display on Y-axis
  isPercentagechartTooltip?: boolean; // Control percentage display in tooltip
}
 
const HorizontalVerticalBarChartV2: React.FC<HorizontalBarChartProps> = ({
  chartData,
  chartConfig,
  axisLinex = true,
  axisLiney = true,
  isHorizontal = false,
  isLoading,
  isPercentagechartTooltip=false,
  position,
  isLabelist = false, // Don't show count on bar by default; value only in tooltip on hover
  title = "",
  info_layout = "flex-col",
  cardLayout = "vertical", // Default: InformationCard above chart
  informCardWidth,
  informCardWidthSm,
  informCardWidthMd,
  informCardWidthLg,
  informCardWidthXl,
  informCardHeight,
  informCardHeightSm,
  informCardHeightMd,
  informCardHeightLg,
  informCardHeightXl,
  marginBottom,
  marginRight,
  informCardClassName,
  titleIcon="",
  BarchartTitle,
  formatterType = "number",
  dataKey,
  namekeys,
  InformCard = [],
  barsize,
  isPercentage,
  truncateLengthx = 5,
  truncateLengthy = 10,
 
  // Legend props
  isLegend = true,
  legendPosition = "bottom",
 
  // CartesianGrid props
  cartesianGridColor = "grey",
  cartesianGridHorizontal = true,
  cartesianGridVertical = false,
  cartesianGridStrokeDasharray = "2 2",
 
  // Click handler
  onBarClick,
 
  // ChartHeader props
  showHeader = true,
  showExport = true,
  handleExportCsv,
  handleExportPng,
  handleExpand,
  layoutDirection = "flex-row",
  exportKey = "",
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
  filterClassName = "w-[7.5rem] h-[1.875rem]",
  bargapfullscreen=3,
  bargapnormal=1,
 
  // Legacy props (backward compatibility)
  handleExport,
  onExport,
  onExpand,
  isRadioButton,
  isSelect,
  selectoptions,
  placeholder = "",
    chartMargins = { top: 12, right: 50, left: 12, bottom: 4 },
  yAxisDx = 0,
 
  // New props
  barHeight = "18rem",
  cardHeight,
  containerHeight = "15rem",
 
  // Axis percentage props
  xAxisIsPercentage = false,
  yAxisIsPercentage = false,
}) => {
  const { isDarkMode } = useTheme();
  const isFullscreen = useFullscreen();
 
  // State for active bar index (following DonutChartV2 pattern)
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
 
  // Extract labels and colors from chartConfig (same as StackedBarWithLine)
  const labels = Object.values(chartConfig)
    .map((item) => item.label)
    .filter((label): label is string => Boolean(label));
  const colors = Object.values(chartConfig).map((item) => item.color);
 
  // Convert barHeight to number for ResponsiveContainer (same as StackedBarWithLine)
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

  // Min dimensions only when we have enough data to need scroll (like stacked bar chart).
  // With few data points, use 100% width/height so chart doesn't look sparse and bars don't stretch.
  const SCROLL_THRESHOLD = 8;
  const CATEGORY_WIDTH = 52;
  const CATEGORY_ROW_HEIGHT = 36;
  const minChartWidth = useMemo(() => {
    if (isHorizontal || !chartData?.length || chartData.length <= SCROLL_THRESHOLD) return undefined;
    return Math.max(400, chartData.length * CATEGORY_WIDTH);
  }, [isHorizontal, chartData?.length]);
  const minChartHeight = useMemo(() => {
    if (!isHorizontal || !chartData?.length || chartData.length <= SCROLL_THRESHOLD) return undefined;
    return Math.max(300, chartData.length * CATEGORY_ROW_HEIGHT);
  }, [isHorizontal, chartData?.length]);

  // With few data points, use a fixed bar size so bars don't stretch (e.g. one bar = reasonable width)
  const effectiveBarSize = useMemo(() => {
    if (isFullscreen) return (barsize || 20) * 1.5;
    if (chartData.length <= SCROLL_THRESHOLD) return barsize ?? 32;
    return barsize;
  }, [isFullscreen, barsize, chartData.length]);

  const formatLabel = (value: number) => {
    if (formatterType === "percentage") {
      return `${(value * 1).toFixed(2)}%`;   // Format as percentage
    }
    return `${value}`;  // Format as number
  };
 
  return (
    <Card
      className={`w-full shadow-md  dark:bg-card ${isFullscreen ? 'h-screen' : ''}`}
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
          handleExportCsv={handleExportCsv || handleExport}
          handleExportPng={handleExportPng || ((title, key) => onExport?.("png", title, key))}
          handleExpand={handleExpand || (() => onExpand?.(""))}
          exportKey={exportKey}
          frequencyShow={frequencyShow}
          frequencyOptions={frequencyOptions || selectoptions}
          selectedFrequency={selectedFrequency || selectedFrequency}
          handleFrequencyChange={handleFrequencyChange}
          frequencyPlaceholder={frequencyPlaceholder || placeholder}
          filterType={filterType || (isRadioButton ? "radio" : isSelect ? "single-select" : undefined)}
          filterOptions={filterOptions}
          selectedFilterValue={selectedFilterValue}
          handleFilterChange={handleFilterChange}
          filterPlaceholder={filterPlaceholder}
          filterClassName={filterClassName}
        />
      )}
      <CardHeader className="items-center p-0 pb-0">
        <CardTitle className="text-body font-semibold">{BarchartTitle}</CardTitle>
      </CardHeader>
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
          <>
            {/* Main container for InformationCard and Chart Skeleton */}
            <div className={`flex w-full min-w-0 ${cardLayout === 'horizontal' ? 'flex-row gap-4' : 'flex-col'}`}>
              {/* Information Card Skeleton */}
              {InformCard && InformCard.length > 0 && (
                <div className={`flex-shrink-0 ${cardLayout === 'horizontal' ? '' : 'w-full'}`}>
                  <InformationCardSkeleton
                    count={InformCard.length}
                    layout={info_layout}
                    isFullscreen={isFullscreen}
                    width={informCardWidth}
                    widthSm={informCardWidthSm}
                    widthMd={informCardWidthMd}
                    widthLg={informCardWidthLg}
                    widthXl={informCardWidthXl}
                    height={informCardHeight}
                    heightSm={informCardHeightSm}
                    heightMd={informCardHeightMd}
                    heightLg={informCardHeightLg}
                    heightXl={informCardHeightXl}
                    marginBottom={marginBottom}
                    marginRight={marginRight}
                    className={informCardClassName}
                  />
                </div>
              )}
 
              {/* Chart Skeleton */}
              <div className={`${cardLayout === 'horizontal' ? 'flex-1' : 'w-full'}`}>
                <DynamicBarChartSkeleton
                  height={`${chartHeight}px`}
                  isHorizontal={isHorizontal}
                  barCount={chartData?.length || 7}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Main container for InformationCard and Chart */}
            <div className={`flex w-full min-w-0 ${cardLayout === 'horizontal' ? 'flex-row gap-4' : 'flex-col'}`}>
              {/* Information Cards - Outside chart height */}
              {InformCard && InformCard.length > 0 && (
                <div className={`flex-shrink-0 flex ${info_layout} ${cardLayout === 'horizontal' ? 'justify-start' : 'justify-center'} ${isFullscreen ? 'gap-4 pb-4' : 'pb-2'} min-w-0`}>
                  {InformCard.map((item, index) => (
                    <InformationCard
                      key={index}
                      InformTitle={item.title}
                      informDescription={item.desc}
                      isFullscreen={isFullscreen}
                      width={informCardWidth}
                      widthSm={informCardWidthSm}
                      widthMd={informCardWidthMd}
                      widthLg={informCardWidthLg}
                      widthXl={informCardWidthXl}
                      height={informCardHeight}
                      heightSm={informCardHeightSm}
                      heightMd={informCardHeightMd}
                      heightLg={informCardHeightLg}
                      heightXl={informCardHeightXl}
                      marginBottom={marginBottom}
                      marginRight={marginRight}
                      className={informCardClassName}
                      
                    />
                  ))}
                </div>
              )}
 
              {/* Chart Container — minWidth/minHeight so scroll works (like stacked bar chart) */}
              <div className={`flex ${cardLayout === 'horizontal' ? 'flex-1 min-h-0' : 'w-full'} min-w-0 ${layoutDirection}`}>
              <ScrollArea className={`w-full ${isHorizontal ? 'h-full min-h-0 flex-1' : 'whitespace-nowrap'}`}>
                <div
                  style={
                    isHorizontal
                      ? minChartHeight != null
                        ? { minHeight: `${minChartHeight}px` }
                        : { width: "100%" }
                      : minChartWidth != null
                        ? { minWidth: `${minChartWidth}px` }
                        : { width: "100%" }
                  }
                  className="inline-block"
                >
                  <ResponsiveContainer
                    width="100%"
                    height={isHorizontal && minChartHeight != null ? minChartHeight : chartHeight}
                  >
                    {chartData.length > 0 ? (
                      <ChartContainer config={chartConfig} style={{ height: isFullscreen ? "100%" : (isHorizontal && minChartHeight != null ? minChartHeight : chartHeight), width: "100%", minWidth: 0 }}>
                        <ResponsiveContainer height={isFullscreen ? "100%" : (isHorizontal && minChartHeight != null ? minChartHeight : chartHeight)} width="100%">
                          <BarChart
                            accessibilityLayer
                            data={chartData}
                            layout={isHorizontal ? "vertical" : "horizontal"}
                            margin={chartMargins}
                            barSize={effectiveBarSize}
                            barGap={isFullscreen ? bargapfullscreen : bargapnormal}
                            barCategoryGap={chartData.length <= SCROLL_THRESHOLD ? "20%" : isFullscreen ? "20%" : "40%"}
                            height={isHorizontal && minChartHeight != null ? minChartHeight : chartHeight}
                          >
                        {/* Conditionally set axis based on orientation */}
                        {isHorizontal ? (
                          <>
                            <YAxis
                              dataKey="label"
                              type="category"
                              tickLine={false}
                              axisLine={axisLiney}
                              interval={0}
                              textAnchor="middle"
                              stroke="grey"
                              tick={<ClickableYAxisTick yAxisId="left" rightAxisType="number" isFullscreen={isFullscreen} truncateLength={truncateLengthy} dx={yAxisDx} isPercentage={yAxisIsPercentage} />}
                            />
                            <XAxis
                              type="number"
                              axisLine={axisLinex}
                              interval={0}
                              textAnchor="middle"
                              stroke="grey"
                              tick={<ClickableXAxisTick angle={0} chartData={chartData} isFullscreen={isFullscreen}  truncateLength={truncateLengthx} isPercentage={xAxisIsPercentage} />}
                            />
                          </>
                        ) : (
                          <>
                            <XAxis
                              dataKey="label"
                              type="category"
                              tickLine={false}
                              axisLine={axisLinex}
                              interval={0}
                              textAnchor="middle"
                              stroke="grey"
                              tick={<ClickableXAxisTick angle={0} chartData={chartData} isFullscreen={isFullscreen} truncateLength={truncateLengthx} isPercentage={xAxisIsPercentage} />}
                            />
                            <YAxis
                              type="number"
                              tickLine={false}
                              axisLine={axisLiney}
                              textAnchor="middle"
                              stroke="grey"
                              tick={<ClickableYAxisTick yAxisId="left" rightAxisType="number" isFullscreen={isFullscreen} truncateLength={truncateLengthy} dx={yAxisDx} isPercentage={yAxisIsPercentage} />}
                            />
                          </>
                        )}
 
                        <ChartTooltip
                          cursor={false}
                          content={<ChartTooltipContent nameKey={namekeys} hideLabel isPercentage={isPercentagechartTooltip} />}
                        />
                        <CartesianGrid
                          vertical={cartesianGridVertical}
                          horizontal={cartesianGridHorizontal}
                          stroke={cartesianGridColor}
                          strokeDasharray={cartesianGridStrokeDasharray}
                        />
                        <Bar
                          dataKey={dataKey || "value"}
                          fill={dataKey && chartConfig[dataKey]?.color ? chartConfig[dataKey].color : "hsl(var(--chart-1))"}
                          layout={isHorizontal ? "vertical" : "horizontal"} // Bar layout based on the orientation
                          radius={4}
                          onClick={(data: any, index: number) => {
                            if (onBarClick) {
                              setActiveIndex(activeIndex === index ? null : index);
                              onBarClick(data, index);
                            }
                          }}
                          cursor={onBarClick ? "pointer" : "default"}
                        >
                         {isLabelist &&
                          <LabelList
                            dataKey={dataKey || "value"}
                            position={position || "top"}
                            style={{
                              fontSize: isFullscreen ? "text-subHeader" : "text-smallFont",
                              fill: isDarkMode ? "#fff" : "#000",
                              backgroundColor: "#fff"
                            }}
                            formatter={(formatLabel)}
                          />
                          }
 
                        </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </ChartContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full w-full">
                        <span className="text-subBody">No Data Found!</span>
                      </div>
                    )}
                  </ResponsiveContainer>
                </div>
                <ScrollBar orientation={isHorizontal ? "vertical" : "horizontal"} />
              </ScrollArea>
            </div>
 
            {/* Legend at bottom if specified */}
            {chartData?.length > 0 &&
              isLegend &&
              legendPosition === "bottom" && (
                <ScrollArea className="w-full whitespace-nowrap mt-2">
                <div className="w-full mb-2 ">
                  <div className="flex gap-4 justify-center items-center min-w-max">
                    <CustomLegendContent labels={labels} colors={colors} isFullscreen={isFullscreen} />
                  </div>
                </div>
                <ScrollBar orientation="horizontal" />
                </ScrollArea>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
export default HorizontalVerticalBarChartV2;
 
 