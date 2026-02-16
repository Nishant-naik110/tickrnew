import { TrendingUp, AlertTriangle, Activity, LucideIcon } from "lucide-react";


  

  //for 1st double line chart
//   export const doubleLineChartData = [
//     { label: "January", rejected: 186, aprooved: 80 },
//     { label:"February", rejected: 305, aprooved: 200 },
//     { label: "March", rejected: 237, aprooved: 120 },
//     { label: "April", rejected: 73, aprooved: 190 },
//     { label: "May", rejected: 209, aprooved: 130 },
//     { label: "June", rejected: 214, aprooved: 140 },
//   ];
  
// export const doubleLineChartConfig = {
//   rejected: { label: "Rejected", color: "rgb(226, 22, 22)" },
//   aprooved: { label: "Approved", color: "#10B981" },

// };


  //donut chart
export const donutChartData = [
    { label: "Facebook", value: 40, fill: "#1877F2" },
    { label: "Instagram", value: 30, fill: "rgb(185, 47, 187)" },
    { label: "Youtube", value: 20, fill: "rgb(215, 26, 16)" },
    { label: "SnapChat", value: 10, fill: "rgb(221, 218, 76)" },
  ];
  
  export const donutChartConfig = {
    Facebook: {
      label: "Facebook",
      color: "#1877F2",
    },
    Instagram: {
      label: "Instagram",
      color: "rgb(185, 47, 187)",
    },
    Youtube: {
      label: "Youtube",
      color: "rgb(215, 26, 16)",
    },
    SnapChat: {
      label: "SnapChat",
      color: "rgb(221, 218, 76)",
    },
  };


//horizontal vertical graph
  export const horizontalBarChartData = [
    { label: "Facebook", value: 40, fill: " #1877F2" },
    { label: "Instagram", value: 30, fill: "rgb(185, 47, 187)" },
    { label: "Youtube", value: 20, fill: "rgb(215, 26, 16)" },
    { label: "SnapChat", value: 10, fill: "rgb(221, 218, 76)" },
  ];
  
  export const horizontalBarChartConfig = {
    value: {
      label: "Count",
      color: " #2563EB", 
    },
  };



  //double line chart 2
  export const doubleLineChartData2 = [
    { label: "January", image: 86, video: 80 },
    { label: "February", image: 305, video: 200 },
    { label: "March", image: 237, video: 120 },
    { label: "April", image: 73, video: 90 },
    { label: "May", image: 109, video: 90 },
    { label: "June", image: 214, video: 140 },
  ];
  
  export const doubleLineChartConfig2 = {
    image: { label: "Image", color: " #2563EB" }, 
    video: { label: "Video", color: " #FACC15" },
  };

//double line chart 3
  export const doubleLineChartData3 = [
    { label: "January", rejected: 346, aprooved: 180 },
    { label: "February", rejected: 205, aprooved: 200 },
    { label: "March", rejected: 137, aprooved: 120 },
    { label: "April", rejected: 73, aprooved: 190 },
    { label: "May", rejected: 209, aprooved: 130 },
    { label: "June", rejected: 214, aprooved: 140 },
  ];
  
  export const doubleLineChartConfig3 = {
    rejected: { label: "Rejected", color: "rgb(218, 15, 15)" }, 
    aprooved: { label: "Aprooved", color: " #10B981" },
  };

  export type AttractiveCardData = {
    title: string;
    value: number | string;
    icon: LucideIcon;
    iconcolor?: string;
    borderColor?: string;
  };
  
  // export const attractiveCardData: AttractiveCardData[] = [
  //   {
  //     title: "Total Creatives Validated",
  //     value: "12430",
  //     icon: AlertTriangle ,
  //     iconcolor: "#DC2626", // red
  //     borderColor: "5px 5px #DC2626",
  //   },
  //   {
  //     title: "ASCI Compliance Percentage",
  //     value: "8.54",
  //     icon: Activity,
  //     iconcolor: "#2563EB", // blue
  //     borderColor: "5px 5px #2563EB",
  //   },
  //   {
  //     title: "Average Quality Score",
  //     value: "10945",
  //     icon: TrendingUp ,
  //     iconcolor: "#FACC15", // yellow
  //     borderColor: "5px 5px #FACC15",
  //   },
  // ];

