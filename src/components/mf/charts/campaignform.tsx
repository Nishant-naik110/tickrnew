"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  SelectSeparator,
} from "@/components/ui/select";
import { DatePickerWithRange } from "../dateexp";
import { Plus, Minus, Upload, Download} from "lucide-react";

export type Option = { label: string; value: string };

export interface CampaignFormProps {
  platformOptions?: Option[];
  brandOptions?: Option[];
  onSubmit?: (values: Record<string, any>) => void;
  className?: string;
}

export default function CampaignForm({
  platformOptions = [],
  brandOptions = [],
  onSubmit,
  className,
}: CampaignFormProps) {
  const [platform, setPlatform] = useState<string>("");
  const [brand, setBrand] = useState<string>("");
  const [subBrand, setSubBrand] = useState<string>("");
  const [postLink, setPostLink] = useState<string>("");
  const [hashtag, setHashtag] = useState<string>("");
  const [campaignName, setCampaignName] = useState<string>("");
  const [dateRange, setDateRange] = useState<any>(undefined);

  const [influencers, setInfluencers] = useState<{ profile: string; type: string }[]>([
    { profile: "", type: "" },
  ]);


  const [bulkFiles, setBulkFiles] = useState<File[]>([]);

  const handleChange = (id: string, value: any) => {
    console.debug("handleChange", id, value);
  };

  const addInfluencer = () => setInfluencers((s) => [...s, { profile: "", type: "" }]);
  const removeInfluencer = (idx: number) => setInfluencers((s) => s.filter((_, i) => i !== idx));
  const updateInfluencer = (idx: number, patch: Partial<{ profile: string; type: string }>) =>
    setInfluencers((s) => s.map((it, i) => (i === idx ? { ...it, ...patch } : it)));

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const payload = {
      platform,
      brand,
      subBrand,
      postLink,
      campaignUniqueHashtag: hashtag,
      campaignName,
      dateRange,
      influencers: influencers.filter((inf) => inf.profile || inf.type),
      bulkFiles, 
    };
    onSubmit?.(payload);
  };

  const handleBulkFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    setBulkFiles(files);
  };

  return (
    <form onSubmit={handleSubmit} className={cn("dark:bg-gray-900 bg-white border rounded-lg p-6 w-full", className)}>
<div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full flex-wrap">
  <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
    <h4 className="text-subBody font-semibold dark:text-white">Bulk Upload</h4>
    <Button className="dark:text-white text-subBody text-white sm:text-base">Download Sample</Button>
  </div>

  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
    <div className="border rounded flex flex-col sm:flex-row items-start sm:items-center gap-2 p-2 w-full sm:w-auto">
      <input
        type="file"
        multiple
        onChange={handleBulkFileChange}
        className="w-full sm:w-auto text-sm file:rounded file:rounded-full file:mr-2 file:py-1 file:px-3 file:border-0 file:text-sm file:bg-fuchsia-700 file:text-white dark:bg-gray-700 dark:text-white"
      />
      <Button className="dark:text-white text-sm sm:text-base w-full sm:w-auto">Upload</Button>
    </div>
  </div>
</div>

      <br />
      <hr />
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-5">
        <div>
          <label className="text-sm font-medium mb-1 block dark:text-white">Platform</label>
          <Select value={platform} onValueChange={(v) => setPlatform(v)}>
            <SelectTrigger className="w-full dark:text-white">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {platformOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
              <SelectSeparator />
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block dark:text-white">Brand Name</label>
          <Select value={brand} onValueChange={(v) => setBrand(v)}>
            <SelectTrigger className="w-full dark:text-white">
              <SelectValue placeholder="Select..." />
            </SelectTrigger>
            <SelectContent>
              {brandOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
              <SelectSeparator />
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block dark:text-white">Sub Brand Name</label>
          <Input placeholder="Enter the Sub Brand Name" value={subBrand} onChange={(e) => setSubBrand(e.target.value)} className="text-subBody"/>
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block dark:text-white">Post Link</label>
          <Input placeholder="Enter Post Link" value={postLink} onChange={(e) => setPostLink(e.target.value)} className="text-subBody"/>
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block dark:text-white">Campaign Unique Hashtag</label>
          <Input placeholder="Enter the Campaign Unique Hashtag" value={hashtag} onChange={(e) => setHashtag(e.target.value)} className="text-subBody"/>
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block dark:text-white">Campaign Name</label>
          <Input placeholder="Enter the Campaign Name" value={campaignName} onChange={(e) => setCampaignName(e.target.value)} className="text-subBody"/>
        </div>

        <div className="md:col-span-2">
          <label className="text-sm font-medium mb-1 block dark:text-white"> Start / End Date</label>
          <DatePickerWithRange className="w-full" date={dateRange} onDateChange={(d) => setDateRange(d)} />
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-center gap-2 mb-2">
          <h4 className="text-subBody font-semibold dark:text-white">Influencer Details</h4>
          <Button className="h-7 w-7 p-0 dark:text-white">
            <Upload  className="w-4 h-4"/>
          </Button>
          <Button className="h-7 w-7 p-0 dark:text-white">
            <Download className="w-4 h-4"/>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {influencers.map((inf, idx) => (
            <div key={idx} className="flex gap-2 items-center">
              <Input
                placeholder={`Influencer Profile URL `}
                value={inf.profile}
                onChange={(e) => updateInfluencer(idx, { profile: e.target.value })}
                className="text-subBody"
              />
              <Input
                placeholder={`Influencer Type `}
                value={inf.type}
                onChange={(e) => updateInfluencer(idx, { type: e.target.value })}
                className="text-subBody"
              />
              <div className="flex gap-2">
                <Button type="button" onClick={() => removeInfluencer(idx)} className="h-7 w-7 p-0 dark:text-white">
                  <Minus className="w-4 h-4"/>
                </Button>
                <Button type="button" onClick={addInfluencer} className="h-7 w-7 p-0 dark:text-white">
                  <Plus className="w-4 h-4"/>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center mt-6">
        <Button type="submit" className="px-8 dark:text-white">
          Submit
        </Button>
      </div>
    </form>
  );
}
