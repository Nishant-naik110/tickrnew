"use client"
import React, { useState, useEffect } from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer, Label, PolarRadiusAxis } from "recharts";
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import {
    CardDescription,
    CardFooter,
    CardHeader,
} from "@/components/ui/card"
import {
    ChartConfig,
    ChartContainer,
    ChartTooltip,
    ChartTooltipContent,
} from "@/components/ui/chart";
import { Loader2 } from "lucide-react";
import HeaderRow from "../HeaderRow";
import { useFullscreen } from "@/hooks/use-fullscreen";

interface RadialChartProps {
    chartData?: { label?: string;[key: string]: string | number | undefined }[];
    chartConfig?: {
        [key: string]: {
            label: string;
            color: string;
        };
    };
    Device?: string;
    backgroundcolors?: string;
    textcolors?: string;
    isLoading?: boolean;
    isPercentage?: boolean;
    selectedFrequency?: string;
    placeholder?: string;
    handleExport?: () => void;
    onExpand: (key: string) => void;
    onExport?: (format: string, title: string, key: string) => void;
    title?: string;
    isSelect?: boolean;
    isRadioButton?: boolean;
    handleFrequencyChange?: (value: string) => void;
    selectoptions?: string[];
    visitEventOptions?: { value: string; label: string }[];
    handleTypeChange?: (value: string) => void;
    selectedType?: string;
    heading?: string;
    isHeader?: boolean;
    isCardTitle?: boolean;
    centerValue?: number | string;
    centerLabel?: string;
};

const RadialBars: React.FC<RadialChartProps> = ({
    heading = "heading",
    //sub_heading,
    handleTypeChange,
    visitEventOptions,
    selectedType,
    handleExport,
    onExport,
    selectoptions = [],
    onExpand,
    handleFrequencyChange,
    title,
    isSelect = false,
    isRadioButton = false,
    isHeader = true,
    isCardTitle = false,
    chartConfig = {},
    chartData,
    Device,
    backgroundcolors,
    textcolors,
    isLoading,
    isPercentage,
    selectedFrequency,
    placeholder,
    centerValue,
    centerLabel,
}) => {
    const [data, setData] = useState<{ label?: string;[key: string]: string | number | undefined }[]>([]);
    const isFullscreen = useFullscreen();

    // Calculate responsive chart dimensions based on fullscreen state
    const getChartDimensions = () => {
        if (isFullscreen) {
            return {
                maxWidth: "400px",
                innerRadius: 120,
                outerRadius: 180
            };
        }
        return {
            maxWidth: "280px",
            innerRadius: 110,
            outerRadius: 160
        };
    };

    const chartDimensions = getChartDimensions();

    useEffect(() => {
        if (chartData) {
            setData(chartData);
        } else {
            setData([]);
        }
    }, [chartData]);

    // Get dynamic data keys from chartConfig or data
    const dataKeys = React.useMemo(() => {
        // Extract keys from chartConfig
        if (chartConfig && Object.keys(chartConfig).length > 0) {
            return Object.keys(chartConfig).filter(key => key !== 'label');
        }

        // Fallback: extract keys from first data item
        if (data && data.length > 0) {
            return Object.keys(data[0]).filter(key => key !== 'label');
        }

        return [];
    }, [chartConfig, data]);

    // Check if there's meaningful data (non-zero values)
    const hasMeaningfulData = React.useMemo(() => {
        if (!data || data.length === 0 || dataKeys.length === 0) return false;

        return data.some(item => {
            return dataKeys.some(key => {
                const value = parseFloat(String(item[key] || "0").replace('%', ''));
                return value > 0;
            });
        });
    }, [data, dataKeys]);

    return (
        <Card className={`flex flex-col rounded-lg border-none h-[318px] ${isFullscreen ? 'max-h-[600px]' : 'max-h-full'}`}>

            {isHeader && (
                <div className="p-2">
                    <HeaderRow
                        visitEventOptions={visitEventOptions}
                        handleTypeChange={handleTypeChange}
                        selectoptions={selectoptions}
                        selectedType={selectedType}
                        title={title}
                        handleFrequencyChange={handleFrequencyChange}
                        selectedFrequency={selectedFrequency}
                        onExpand={onExpand}
                        handleExport={handleExport}
                        isRadioButton={isRadioButton}
                        isSelect={isSelect}
                        onExport={onExport}
                        textcolors={textcolors}
                        heading={heading}
                        placeholder={placeholder}


                    />
                </div>
            )}

            {isCardTitle && (
                <CardHeader className="items-center p- pb-0">
                    <CardTitle className={`font-semibold p-2 ${isFullscreen ? 'text-xl' : 'text-body'}`} style={{ color: textcolors }}>
                        {Device}
                    </CardTitle>
                </CardHeader>
            )}
            <CardContent className={`relative flex-1 ${isFullscreen ? 'min-h-[400px]' : 'min-h-[200px] sm:min-h-[250px]'}`}>
                {isLoading ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <ChartContainer
                        config={chartConfig}
                        className="w-full h-full flex items-center justify-center rounded-lg"
                    >
                        <>
                            <div
                                className={`w-full ${
                                    isFullscreen ? 'h-[320px] sm:h-[400px]' : 'h-[220px] sm:h-[260px]'
                                }`}
                            >
                                {hasMeaningfulData ? (
                                    <ResponsiveContainer width="100%" height="100%" className="rounded-lg">
                                        <RadialBarChart
                                            data={data}
                                            endAngle={180}
                                            innerRadius={chartDimensions.innerRadius}
                                            outerRadius={chartDimensions.outerRadius}
                                        >
                                            <ChartTooltip
                                                cursor={false}
                                                content={<ChartTooltipContent hideLabel isPercentage={isPercentage} />}
                                            />
                                            <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                                                <Label
                                                    content={({ viewBox }) => {
                                                        // Return null for now - this can be customized later
                                                        return null;
                                                    }}
                                                />
                                            </PolarRadiusAxis>
                                            {dataKeys.map((key, index) => (
                                                <RadialBar
                                                    key={key}
                                                    dataKey={key}
                                                    stackId="a"
                                                    cornerRadius={isFullscreen ? 8 : 5}
                                                    fill={chartConfig[key]?.color || `hsl(${(index * 360) / dataKeys.length}, 70%, 50%)`}
                                                    className="stroke-transparent stroke-2"
                                                    stroke="white"         
                                                    strokeWidth={3} 
                                                />
                                            ))}
                                        </RadialBarChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="flex items-center justify-center w-full h-full">
                                        <span
                                            className={`${
                                                isFullscreen ? 'text-lg' : 'text-lg'
                                            } font-semibold text-gray-700 dark:text-white`}
                                        >
                                            No Scores Found!
                                        </span>
                                    </div>
                                )}
                            </div>

                            {hasMeaningfulData && (
                                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                    <div className="text-3xl font-bold text-gray-800 dark:text-white">
                                        {typeof centerValue !== "undefined" ? centerValue : ""}
                                    </div>
                                    {centerLabel && (
                                        <div className="text-xs text-gray-500 mt-1">{centerLabel}</div>
                                    )}
                                </div>
                            )}
                        </>
                    </ChartContainer>
                )}
            </CardContent>
            {hasMeaningfulData && dataKeys.length > 0 && (
            <CardFooter
             className={`${isFullscreen ? 'pb-8' : 'pb-5'}`}>
                <div className={`${backgroundcolors} w-full `} style={{ color: textcolors }}>
                    <div 
                        className={`flex items-center grid justify-center gap-3 font-semibold ${
                            isFullscreen ? 'text-subBody gap-8' : 'text-subBody'
                        } ${
                            dataKeys.length <= 2 ? 'grid-cols-2' : 
                            dataKeys.length <= 4 ? 'grid-cols-2' : 
                            'grid-cols-3'
                        }`}
                    >
                        {dataKeys.map((key) => {
                            const config = chartConfig[key];
                            const displayName = config?.label || key;
                            const displayValue = data && data.length > 0 ? data[0][key] : 0;
                            const color = config?.color || "#000";

                            return (
                                <div key={key} className="flex items-center gap-2">
                                    <div
                                        className={`rounded-full ${isFullscreen ? 'w-4 h-4' : 'w-3 h-3'}`}
                                        style={{ backgroundColor: color }}
                                    />
                                    <span>
                                        {displayName}: {isLoading ? "0" : (displayValue ?? 0)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </CardFooter>
            )}
        </Card>
    );
};
export default RadialBars;
