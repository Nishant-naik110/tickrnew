// "use client";

// import React, { useMemo, useState } from "react";
// import * as Icons from "lucide-react";
// import type { LucideIcon } from "lucide-react";
// import { performanceSummaryData, resizableRows as HARD_ROWS } from "./callapipage";
// import AttractiveCard from "@/components/ui/attractive-card";
// import { Card } from "@/components/ui/card";
// import ResizableTable from "@/components/mf/TableComponent1";
// import type { Column } from "@/components/mf/TableComponent1";
// import { ArrowUp, ArrowDown, Eye, Edit2, Search } from "lucide-react";
// import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
// import {
//     Dialog,
//     DialogContent,
//     DialogHeader,
//     DialogTitle,
//     DialogDescription,
//     DialogFooter,
// } from "@/components/ui/dialog";
// import { Button } from "@/components/ui/button";
// import {
//     Select,
//     SelectTrigger,
//     SelectValue,
//     SelectContent,
//     SelectItem,
// } from "@/components/ui/select";

// type ActionType = "increase" | "decrease" | "optimize" | null;

// export default function Page() {
//     const [searchTerm, setSearchTerm] = useState("");
//     const [selectedPlatform, setSelectedPlatform] = useState<string>("All Platforms");
//     const [selectedType, setSelectedType] = useState<string>("All Types");

//     const [modalOpen, setModalOpen] = useState(false);
//     const [modalAction, setModalAction] = useState<ActionType>(null);
//     const [modalRows, setModalRows] = useState<Record<string, any>[]>([]);

//     const [percent, setPercent] = useState<number>(20);
//     const [scoreFilter, setScoreFilter] = useState<"top" | "par" | "attention" | null>(null);
//     const [rows, setRows] = useState<Record<string, any>[]>(HARD_ROWS);

//     const handlePause = (row: Record<string, any>) => {
//         setRows((prev) =>
//             prev.map((r) =>
//                 r.id === row.id ? { ...r, status: r.status === "paused" ? "enabled" : "paused" } : r
//             )
//         );
//         setModalOpen(false);
//     };

//     const toggleScoreFilter = (f: "top" | "par" | "attention") => {
//         setScoreFilter((cur) => (cur === f ? null : f));
//     };

//     const PLATFORMS = useMemo(() => {
//         const uniq = Array.from(new Set(HARD_ROWS.map((r) => r.platform)));
//         return ["All Platforms", ...uniq];
//     }, []);

//     const TYPES = useMemo(() => {
//         const uniq = Array.from(new Set(HARD_ROWS.map((r) => r.campaignType)));
//         return ["All Types", ...uniq];
//     }, []);

//     const filteredRows = useMemo(() => {
//         const q = (searchTerm || "").trim().toLowerCase();
//         return rows.filter((r) => {
//             if (selectedPlatform !== "All Platforms" && r.platform !== selectedPlatform) return false;
//             if (selectedType !== "All Types" && r.campaignType !== selectedType) return false;

//             const score = typeof r.score === "number" ? r.score : Number(r.score || 0);
//             if (scoreFilter === "top") {
//                 if (score < 80) return false;
//             } else if (scoreFilter === "par") {
//                 if (score < 50 || score >= 80) return false;
//             } else if (scoreFilter === "attention") {
//                 if (score >= 50) return false;
//             }

//             if (!q) return true;
//             const hay = `${r.platform} ${r.campaignType} ${r.campaignName || ""} ${r.primaryMetric?.label ?? ""}`.toLowerCase();
//             const values = `${r.primaryMetric?.value ?? ""} ${r.budget ?? ""}`.toLowerCase();
//             return hay.includes(q) || values.includes(q);
//         });
//     }, [searchTerm, selectedPlatform, selectedType, scoreFilter, rows]);


//     const openActionModal = (action: ActionType, rows: Record<string, any>[]) => {
//         setModalAction(action);
//         setModalRows(rows);
//         setPercent(20);
//         setModalOpen(true);
//     };

//     const handleApplyAction = () => {
//         console.log("Applying", modalAction, "to", modalRows, "percent:", percent);
//         setModalOpen(false);
//     };

//     const resizableColumns: Column<Record<string, any>>[] = [
//         {
//             title: "Platform",
//             key: "platform",
//             render: (row) => (
//                 <div className="text-sm font-medium  gap-2">
//                     <span>{row.platform}</span>
//                 </div>
//             ),
//         },
//         {
//             title: "Campaign Type",
//             key: "campaignType",
//             render: (row) => <div className="text-sm text-gray-600">{row.campaignType}</div>,
//         },
//         {
//             title: "Campaign Name",
//             key: "campaignName",
//             render: (row) => <div className="text-sm font-medium text-gray-800">{row.campaignName}</div>,
//         },
//         {
//             title: "Score",
//             key: "score",
//             render: (row) => {
//                 const score = typeof row.score === "number" ? row.score : Number(row.score);

//                 let colorClass = "text-gray-800";
//                 if (score >= 80) colorClass = "text-green-600";
//                 else if (score >= 50) colorClass = "text-blue-600";
//                 else colorClass = "text-orange-500";

//                 return (
//                     <div className={`text-sm font-semibold ${colorClass}`}>
//                         {score.toFixed(0)}
//                     </div>
//                 );
//             },
//         },

//         {
//             title: "Primary Metric",
//             key: "primaryMetric",
//             render: (row) => (
//                 <div className="text-sm">
//                     <div className="font-medium">{row.primaryMetric?.label}</div>
//                     <div className="text-xs text-gray-500">{row.primaryMetric?.value}</div>
//                 </div>
//             ),
//         },
//         {
//             title: "Budget Usage",
//             key: "budgetUsage",
//             render: (row) => {
//                 const pct = Math.min(100, Math.max(0, Number(row.budgetUsage || 0)));
//                 return (
//                     <div className="w-full min-w-[140px]">
//                         <div className="text-sm font-medium">{row.budget}</div>
//                         <div className="mt-1 h-2 bg-gray-100 rounded overflow-hidden">
//                             <div className={`h-full rounded ${pct < 70 ? "bg-purple-700" : pct < 95 ? "bg-purple-700" : "bg-purple-700"}`} style={{ width: `${pct}%` }} />
//                         </div>
//                         <div className="text-xs text-gray-500 mt-1"> Used</div>
//                     </div>
//                 );
//             },
//         },
//         {
//             title: "Status",
//             key: "status",
//             render: (row) => {
//                 const map: Record<string, { label: string; className: string }> = {
//                     active: { label: "Active", className: "bg-green-50 text-green-700" },
//                     enabled: { label: "enabled", className: "bg-purple-50 text-purple-700" },
//                     paused: { label: "Paused", className: "bg-yellow-50 text-yellow-700" },
//                     draft: { label: "Draft", className: "bg-gray-50 text-gray-700" },
//                     attention: { label: "Need Attention", className: "bg-rose-50 text-rose-700" },
//                 };
//                 const info = map[row.status] ?? { label: String(row.status ?? "-"), className: "bg-gray-50 text-gray-700" };
//                 return <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${info.className}`}>{info.label}</span>;
//             },
//         },
//         {
//             title: "Trend",
//             key: "trend",
//             render: (row) => {
//                 if (row.trendType === "flat") return <div className="text-sm text-gray-500">-</div>;
//                 const val = Number(row.trendPercent ?? 0);
//                 const isUp = val > 0;
//                 const color = isUp ? "text-emerald-600" : "text-rose-600";
//                 return (
//                     <div className={` gap-2 ${color}`}>
//                         {isUp ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
//                         <div className="text-sm font-medium">{Math.abs(val)}%</div>
//                     </div>
//                 );
//             },
//         },

//         {
//             title: "Action",
//             key: "action",
//             render: (row) => (
//                 <div className="overflow-visible items-center">
//                     <Popover>
//                         <PopoverTrigger asChild>
//                             <button type="button" title="Preview" className=" gap-1 text-sm text-gray-600 hover:text-gray-900">
//                                 <Eye className="w-4 h-4" />
//                             </button>
//                         </PopoverTrigger>

//                         <PopoverContent
//                             // side="bottom"
//                             align="end"
//                             sideOffset={8}
//                             className="z-50 rounded-md bg-white shadow-lg border border-gray-200 p-3 flex gap-2 w-[560px] h-[70px] overflow-auto"
//                         >
//                             <button
//                                 type="button"
//                                 className="flex items-center gap-2 bg-purple-700 hover:bg-purple-800 text-white px-4 py-2 rounded-md text-sm font-medium"
//                                 onClick={() => openActionModal("increase", [row])}
//                             >
//                                 <ArrowUp className="w-4 h-4" /> Increase Budget
//                             </button>

//                             <button
//                                 type="button"
//                                 className="flex items-center gap-2 border border-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-50"
//                                 onClick={() => openActionModal("optimize", [row])}
//                             >
//                                 <Icons.Target className="w-4 h-4" /> Optimize Targeting
//                             </button>

//                             <button
//                                 type="button"
//                                 className="flex items-center gap-2 border border-gray-300 text-gray-800 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-50"
//                                 onClick={() => openActionModal("decrease", [row])}
//                             >
//                                 <ArrowDown className="w-4 h-4" /> Decrease Budget
//                             </button>

//                             <button
//                                 type="button"
//                                 className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium"
//                                 onClick={() => handlePause(row)}
//                             >
//                                 <Icons.Pause className="w-4 h-4" /> {row.status === "paused" ? "Unpause" : "Pause"}
//                             </button>
//                         </PopoverContent>
//                     </Popover>
//                 </div>
//             ),
//         },
//     ];

//     return (
//         <div className="bg-grey-700 p-4">
//             <div className="w-full max-w-full gap-2 mt-2">
//                 <Card className="p-2">
//                     <div className="grid md:grid-cols-3 grid-cols-1 gap-2 p-4">
//                         {performanceSummaryData.map((item, idx) => {
//                             const IconComponent: LucideIcon = (Icons as Record<string, LucideIcon | undefined>)[item.icon] ?? (Icons as any).Activity;

//                             const mapTitleToFilter: Record<string, "top" | "par" | "attention"> = {
//                                 "Top Performers": "top",
//                                 "On Par": "par",
//                                 "Need Attention": "attention",
//                             };
//                             const filterKey = mapTitleToFilter[item.title];

//                             const isActive = filterKey ? scoreFilter === filterKey : false;

//                             return (
//                                 <button
//                                     key={idx}
//                                     type="button"
//                                     onClick={() => filterKey && toggleScoreFilter(filterKey)}
//                                     className={`w-full text-left rounded-md focus:outline-none ${isActive ? "ring-2 ring-offset-2 ring-purple-300" : ""}`}
//                                 >
//                                     <AttractiveCard
//                                         title={item.title}
//                                         icon={<IconComponent />}
//                                         value={item.value}
//                                         changeValue={item.changeValue}
//                                         width="w-full"
//                                         height="h-[120px]"
//                                         borderColor={item.borderColor}
//                                         titleColor="text-gray-800"
//                                         valueColor={item.valueColor}
//                                         iconcolor={item.iconcolor}
//                                         className={`${item.bgColor} ${isActive ? "opacity-100" : "opacity-95 hover:opacity-100"}`}
//                                     />
//                                 </button>
//                             );
//                         })}
//                     </div>
//                 </Card>
//             </div>

//             <div className="w-full max-w-full gap-2 mt-2 overflow-visible">
//                 <Card className="p-2">
//                     <div className="flex items-center bg-white max-w-full">
//                         <div className="flex items-center w-1/2 bg-white border rounded-lg px-3 py-2 shadow-sm">
//                             <Search className="w-5 h-5 text-gray-400 mr-2" />
//                             <input value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search campaigns..." className="w-full outline-none text-sm" />
//                         </div>
//                         <div className="relative min-w-[180px] px-3 py-2">
//                             <Select value={selectedPlatform} onValueChange={(val) => setSelectedPlatform(val)}>
//                                 <SelectTrigger className="w-full">
//                                     <SelectValue placeholder="All Platforms" />
//                                 </SelectTrigger>

//                                 <SelectContent>
//                                     {PLATFORMS.map((p) => (
//                                         <SelectItem key={p} value={p}>
//                                             {p}
//                                         </SelectItem>
//                                     ))}
//                                 </SelectContent>
//                             </Select>
//                         </div>

//                         <div className="relative min-w-[220px] ">
//                             <Select value={selectedType} onValueChange={(val) => setSelectedType(val)}>
//                                 <SelectTrigger className="w-full">
//                                     <SelectValue placeholder="All Types" />
//                                 </SelectTrigger>

//                                 <SelectContent>
//                                     {TYPES.map((t) => (
//                                         <SelectItem key={t} value={t}>
//                                             {t}
//                                         </SelectItem>
//                                     ))}
//                                 </SelectContent>
//                             </Select>
//                         </div>

//                     </div>

//                     <div className="mt-2 gap-2 ">
//                         <ResizableTable
//                             columns={resizableColumns}
//                             data={filteredRows}
//                             showToolbar={false}
//                         />
//                     </div>
//                 </Card>
//             </div>

//             <Dialog open={modalOpen} onOpenChange={(v) => setModalOpen(v)}>
//                 <DialogContent className="max-w-3xl">
//                     <DialogHeader>
//                         <DialogTitle className="text-xl font-semibold">
//                             {modalAction === "increase" ? "Increase Budget" : modalAction === "decrease" ? "Decrease Budget" : modalAction === "optimize" ? "Optimize Targeting" : ""}
//                         </DialogTitle>
//                         <DialogDescription>
//                             {modalAction === "increase" && "Scale winning campaigns by increasing their budget"}
//                             {modalAction === "decrease" && "Reduce spend for underperforming campaigns by decreasing budget"}
//                             {modalAction === "optimize" && "Apply targeting optimizations to the selected campaigns"}
//                         </DialogDescription>
//                     </DialogHeader>

//                     <div className="mt-4 p-3 border rounded-md bg-white">
//                         {modalRows.length === 0 ? (
//                             <div className="text-sm text-gray-500">No campaigns selected</div>
//                         ) : (
//                             modalRows.map((r) => (
//                                 <div key={r.id} className="p-3 border rounded mb-3 bg-gray-50">
//                                     <div className="flex justify-between items-start">
//                                         <div>
//                                             <div className="font-medium">{r.campaignName}</div>
//                                             <div className="text-xs text-gray-500">{r.campaignType} • {r.platform}</div>
//                                         </div>
//                                         <div className="text-sm font-semibold">Score: {r.score}</div>
//                                     </div>
//                                 </div>
//                             ))
//                         )}
//                     </div>

//                     {(modalAction === "increase" || modalAction === "decrease") && (
//                         <>
//                             <div className="mt-4">
//                                 <div className="text-sm font-medium mb-2">{modalAction === "increase" ? `Increase by: ${percent}%` : `Decrease by: ${percent}%`}</div>
//                                 <input
//                                     type="range"
//                                     min={5}
//                                     max={50}
//                                     value={percent}
//                                     onChange={(e) => setPercent(Number(e.target.value))}
//                                     className="w-full"
//                                 />
//                                 <div className="flex justify-between text-xs text-gray-400 mt-1">
//                                     <span>5%</span>
//                                     <span>25%</span>
//                                     <span>50%</span>
//                                 </div>
//                             </div>

//                             <div className="mt-4 p-3 bg-gray-50 rounded">
//                                 <div className="font-medium">Expected Impact</div>
//                                 <div className="text-sm text-gray-600 mt-1">
//                                     {modalAction === "increase" ? `Increasing budget by ${percent}% could increase conversions by ~${Math.max(5, Math.round(percent * 0.7))}-${Math.round(percent * 1.2)}%` : `Decreasing budget by ${percent}% may reduce conversions and lower reach.`}
//                                 </div>
//                             </div>
//                         </>
//                     )}

//                     {modalAction === "optimize" && (
//                         <div className="mt-4">
//                             <div className="text-sm text-gray-600">Optimization suggestions will be applied to selected campaigns.</div>
//                         </div>
//                     )}

//                     <DialogFooter className="mt-6 flex justify-end gap-3">
//                         <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
//                         <Button onClick={handleApplyAction}>{modalAction === "decrease" ? "Apply Decrease" : modalAction === "optimize" ? "Apply Changes" : "Apply Changes"}</Button>
//                     </DialogFooter>
//                 </DialogContent>
//             </Dialog>
//         </div>
//     );
// }
"use client"
import React from 'react'

function dashboard() {
  return (
    <div>
       
    </div>
  )
}

export default dashboard
