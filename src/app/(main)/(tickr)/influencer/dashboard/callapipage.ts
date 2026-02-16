export const performanceSummaryData = [
  {
    title: "Top Performers",
    value: 1,
    changeValue: "1 campaign",
    icon: "Trophy",
    iconcolor: "#16a34a",
    valueColor: "#16a34a",
    borderColor: "0 0 4px #bbf7d0",
    bgColor: "bg-green-50",
  },
  {
    title: "On Par",
    value: 1,
    changeValue: "1 campaign",
    icon: "CheckCircle",
    iconcolor: "#2563eb",
    valueColor: "#2563eb",
    borderColor: "0 0 4px #bfdbfe",
    bgColor: "bg-blue-50",
  },
  {
    title: "Need Attention",
    value: 3,
    changeValue: "3 campaigns",
    icon: "AlertTriangle",
    iconcolor: "#ea580c",
    valueColor: "#ea580c",
    borderColor: "0 0 4px #fed7aa",
    bgColor: "bg-orange-50",
  },
];


export const resizableRows = [
{
  id: "ga-display-1",
  platform: "Google Ads",
  campaignType: "Display",
  campaignName: "Winter Sale Display",
  score: 53,
  scoreUsage:100,
  primaryMetric: {
    label: "ROAS: 4.10",
    value: "CPA: ₹304",
  },
  budget: "5,200%",
  budgetUsage: 5200,
  status: "paused",
  trendType: "flat", 
  trendPercent: 0,
  actions: ["preview"], 
},

 {
  id: "ga-display-2",
  platform: "Google Ads",
  campaignType: "Display",
  campaignName: "Summer Collection Display",
  score: 36,
  primaryMetric: {
    label: "ROAS: 3.80",
    value: "CPA: ₹862",
  },
  budget: "2,500%",
  budgetUsage: 2500,
  status: "enabled",
  trendType: "up", 
  trendPercent: 12, 
  actions: ["preview"],
},


 {
  id: "ga-video-1",
  platform: "Google Ads",
  campaignType: "Video",
  campaignName: "Brand Awareness Video",
  score: 36,
  primaryMetric: {
    label: "ROAS: 4.20",
    value: "CPA: ₹762",
  },
  budget: "2,000%",
  budgetUsage: 2000,
  status: "enabled",
  trendType: "down", 
  trendPercent: -8, 
  actions: ["preview"],
},

{
  id: "meta-display-1",
  platform: "Meta",
  campaignType: "Display",
  campaignName: "Product Launch - Meta",
  score: 83,
  primaryMetric: {
    label: "ROAS: 5.60",
    value: "CPA: ₹304",
  },
  budget: "792%",
  budgetUsage: 792,
  status: "enabled",
  trendType: "up", 
  trendPercent: 14, 
  actions: ["preview"],
},
{
  id: "meta-video-1",
  platform: "Meta",
  campaignType: "Video",
  campaignName: "Engagement Video Campaign",
  score: 36,
  primaryMetric: {
    label: "ROAS: 3.50",
    value: "CPA: ₹516",
  },
  budget: "700%",
  budgetUsage: 700,
  status: "enabled",
  trendType: "flat", 
  trendPercent: 0, 
  actions: ["preview"],
}


];