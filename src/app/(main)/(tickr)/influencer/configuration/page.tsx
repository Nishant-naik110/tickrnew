"use client";
import React, { useState } from "react";
import CampaignForm from "@/components/mf/charts/campaignform";
import { platformOptions } from "./apicallpage";
import { brandOptions } from "./apicallpage";
import ResizableTable, { Column } from "@/components/mf/TableComponent1";

function Page() {
  const [rows, setRows] = useState<Record<string, any>[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const columns: Column<Record<string, any>>[] = [
    { title: "Brand", key: "brand" },
    { title: "Campaign Name", key: "campaignName" },
    { title: "Unique Hashtag", key: "uniqueHashtag" },
    { title: "Platform", key: "platform" },
    { title: "Sub Brand", key: "subBrand" },

  ];

  const handleSubmit = (values: Record<string, any>) => {

    const { platform, brand, subBrand, campaignUniqueHashtag, campaignName} = values;

    const lookupLabel = (opts: { label: string; value: string }[] | undefined, value: string) =>
      opts?.find((o) => o.value === value)?.label ?? value ?? "";

    const newRow = {
      brand: lookupLabel(brandOptions, brand),
      campaignName: campaignName ?? "",
      uniqueHashtag: campaignUniqueHashtag ?? "",
      platform: lookupLabel(platformOptions, platform),
      subBrand: subBrand ?? "",
      _raw: values,
    };

    setRows((prev) => [newRow, ...prev]); 
  };

  const filteredRows = rows.filter((r) => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return (
      String(r.brand).toLowerCase().includes(q) ||
      String(r.campaignName).toLowerCase().includes(q) ||
      String(r.uniqueHashtag).toLowerCase().includes(q) ||
      String(r.platform).toLowerCase().includes(q)
    );
  });


  return (
    <div className="bg-grey-700 p-2">
      <div className="w-full max-w-full gap-2 ">
        <div className="rounded p-2 min-h-0 min-w-0 w-full">
          <CampaignForm 
          platformOptions={platformOptions} 
          brandOptions={brandOptions} 
          onSubmit={handleSubmit} />
        </div>
      </div>


      <div className="w-full max-w-full gap-2 ">
        <div className="rounded p-2 min-h-0 min-w-0 w-full">
        <ResizableTable 
        columns={columns} 
        data={filteredRows} 
        isSearchable={true}
        height={320}
        />
        </div>
      </div>
    </div>
  );
}

export default Page;
