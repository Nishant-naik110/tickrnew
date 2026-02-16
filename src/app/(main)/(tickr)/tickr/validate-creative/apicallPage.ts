// src/app/whatever/apicallPage.ts
import type { FormField } from "@/components/mf/charts/dynamicForm";



export const baseFields: FormField[] = [
  {
    id: "fileName",
    label: "File Name",
    type: "input",
    placeholder: "Enter file name",
  },

  // {
  //   id: "fileType",
  //   label: "File Type",
  //   type: "select",
  //   options: [
  //     { label: "Text", value: "text" },
  //     { label: "Image", value: "image" },
  //     { label: "Video", value: "video" },
  //   ],
  // },

  // {
  //   id: "creativeType",
  //   label: "Creative Type",
  //   type: "select",
  //   options: [
  //     { label: "Organic Creative", value: "organic" },
  //     { label: "Paid Creative", value: "paid" },
  //   ],
  // },
  // {
  //   id: "platform",
  //   label: "Platform",
  //   type: "multiselect",
  //   options: [
  //     { label: "Facebook", value: "facebook" },
  //     { label: "Instagram", value: "instagram" },
  //     { label: "Snapchat", value: "snapchat" },
  //     { label: "Twitter", value: "twitter" },
  //     { label: "Pinterest", value: "pinterest" },
  //     { label: "LinkedIn", value: "linkedin" },
  //     { label: "YouTube", value: "youtube" },
  //     { label: "Google Ads", value: "google-ads" },
  //     { label: "DV 360", value: "dv360" },
  //   ],
  //   placeholder: "Select one or more platforms",
  // },
  // {
  //   id: "placement",
  //   label: "Placement",
  //   type: "multiselect",
  //   options: [],
  //   placeholder: "Select platform(s) first",
  // },
  // {
  //   id: "scanType",
  //   label: "Scan Type",
  //   type: "multiselect",
  //   options: [
  //     { label: "ASCI Guidelines", value: "ASCI Guidelines" },
  //     { label: "Platform Best Practices", value: "Platform Best Practices" },
  //     { label: "Greenwashing", value: "Greenwashing" },
  //     { label: "Brand Guidelines", value: "Brand Guidelines" },
  //     { label: "Emailer Guidelines", value: "Emailer Guidelines" },
  //     { label: "Model Guidelines", value: "Model Guidelines" },
  //     { label: "Legal", value: "Legal" },
  //   ],
  // },
  // {
  //   id: "caption",
  //   label: "Text / Caption (Optional)",
  //   type: "textarea",
  //   placeholder: "Write your caption here...",
  // },
  // {
  //   id: "files",
  //   label: "Upload Files",
  //   type: "file",
  // },
];


export const placementMap: Record<string, { label: string; value: string }[]> = {
  instagram: [
    { label: "Instagram Feed", value: "instagram-feed" },
    { label: "Instagram Story", value: "instagram-story" },
    { label: "Instagram Explore", value: "instagram-explore" },
  ],
  facebook: [
    { label: "Facebook Feed", value: "facebook-feed" },
    { label: "Facebook Story", value: "facebook-story" },
    { label: "Facebook Reels", value: "facebook-reels" },
  ],
  youtube: [
    { label: "YouTube In-Stream", value: "youtube-instream" },
    { label: "YouTube Shorts", value: "youtube-shorts" },
  ],
  snapchat: [
    { label: "Snapchat Story", value: "snapchat-story" },
    { label: "Snapchat Discover", value: "snapchat-discover" },
  ],
  twitter: [
    { label: "Twitter Feed", value: "twitter-feed" },
    { label: "Twitter Explore", value: "twitter-explore" },
  ],
  pinterest: [
    { label: "Pinterest Pin", value: "pinterest-pin" },
    { label: "Pinterest Explore", value: "pinterest-explore" },
  ],
  linkedin: [{ label: "LinkedIn Feed", value: "linkedin-feed" }],
  "google-ads": [
    { label: "Google Search", value: "google-search" },
    { label: "Google Display", value: "google-display" },
  ],
  dv360: [{ label: "DV360 Display", value: "dv360-display" }],
  default: [{ label: "General Placement", value: "general" }],
};


function unionPlacementOptions(selectedPlatforms: string[]) {
  const seen = new Map<string, { label: string; value: string }>();
  if (!Array.isArray(selectedPlatforms) || selectedPlatforms.length === 0) {
    return [];
  }
  for (const p of selectedPlatforms) {
    const list = placementMap[p] ?? [];
    for (const item of list) {
      if (!seen.has(item.value)) seen.set(item.value, item);
    }
  }
  return Array.from(seen.values());
}

export const getDynamicFields = (selectedPlatforms: string[] = []): FormField[] => {
  const placementOptions = unionPlacementOptions(selectedPlatforms);

  return baseFields.map((f) => {
    if (f.id === "placement") {
  return {
    ...f,
    type: "multiselect",
    options: placementOptions.length > 0 ? placementOptions : [],
    placeholder: placementOptions.length > 0
      ? "Select placement(s)"
      : "Select platform(s) first",
    multiVisibleCount: 5,
  };
}

if (f.id === "platform") {
  return {
    ...f,
    type: "multiselect",
    multiVisibleCount: 6,
  };
}

    return f;
  }
);
};


//stat card
export const statCardDefaults = [
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 11 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 8 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 5 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 12 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 3 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 7 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 2 },
  { fileName: "No file", imageUrl: "", score: 0.0, observations: 9 },
];
