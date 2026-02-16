import React, { useEffect, useState, useCallback } from "react";
import { useApiCall } from "../../../app/(main)/(tickr)/queries/api_base";
import Endpoint from "../../../app/(main)/(tickr)/common/endpoint";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Loader2, Minus, Plus, X, ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MFDateRangePicker } from "@/components/mf/MFDateRangePicker";
import { DateRangeProvider, useDateRange } from "@/components/mf/DateRangeContext";
import { usePackage } from "@/components/mf/PackageContext";

interface DeliveryOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "schedule" | "download";
  onSubmit: (payload: any) => void;
  defaultData?: any;
  mode?: any;
  frequency?: string;
  onFrequencyChange?: (value: string) => void;
  category?: string;
  isLoading?: boolean;
}

interface MailingList {
  id: string;
  mailing_list_name: string;
}






const DeliveryOptionsModal = ({
  isOpen,
  onClose,
  type,
  onSubmit,
  defaultData,
  mode,
  frequency,
  isLoading,
  onFrequencyChange,
  category,
}: DeliveryOptionsModalProps) => {
  const [sendViaEmail, setSendViaEmail] = useState(false);
  const [frequencyValue, setFrequencyValue] = useState<string>("");
  const [saveToCloud, setSaveToCloud] = useState(true);
  const [selectedCloudProvider, setSelectedCloudProvider] = useState<"AWS">("AWS");
  const [emails, setEmails] = useState<string[]>([""]);
  const [selectedMailingLists, setSelectedMailingLists] = useState<string[]>([]);
  const [occurrence, setOccurrence] = useState<string | null>(null);
  const [occurrenceOptions, setOccurrenceOptions] = useState<any[]>([]);
const [scheduleOptions, setScheduleOptions] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { selectedPackage } = usePackage();
  
  const [cloudConfigs, setCloudConfigs] = useState({
    AWS: { accessKey: "", secretKey: "", bucketName: "" },
   
  });
//console.log("frequency",frequency);

  const [mailinglist, setMailinglist] = useState<MailingList[]>([]);
  const [customRange, setCustomRange] = useState<{ from: string; to: string } | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [errors, setErrors] = useState<{ accessKey?: string; secretKey?: string; bucketName?: string; general?: string; occurrence?: string; emailname?: string }>({});
console.log("frequency value",frequencyValue);
console.log("frequency",frequency);


  // Validation function
  const validateCloudConfig = () => {
    if (!saveToCloud) return true;

    const newErrors: typeof errors = {};// skip if saveToCloud is off


    if (saveToCloud) {
      const config = cloudConfigs[selectedCloudProvider];

      if (!config.accessKey?.trim()) newErrors.accessKey = "Access Key is required";
      if (!config.secretKey?.trim()) newErrors.secretKey = "Secret Key is required";
      if (!config.bucketName?.trim()) {
        newErrors.bucketName =
          selectedCloudProvider === "AWS"
            ? "Bucket Name is required"
              : "Container Name is required";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0; // valid if no errors
  };


    // ✅ Validate Email/Mailing Lists
const validateEmailConfig = () => {
  if (!sendViaEmail) return true;

  const newErrors: Record<string, string> = {};

  if (emails.every(e => e.trim() === "") && selectedMailingLists.length === 0) {
    newErrors.email = "Please enter at least one email or select a mailing list";
  }

  setErrors(prev => ({ ...prev, ...newErrors }));
  return Object.keys(newErrors).length === 0;
};



// ✅ General option validation
const validateGeneral = () => {
  if (!saveToCloud && !sendViaEmail && type === "schedule") {
    setErrors({ general: "Please select at least one option (Save to Cloud or Send via Email)" });
    return false;
  }
  return true;
};

// ✅ Occurrence validation
const validateOccurrence = () => {
  if (!frequency) {
    setErrors(prev => ({ ...prev, occurrence: "Please select an occurrence" }));
    return false;
  }
  return true;
};
 

// Clear email error when fixed
useEffect(() => {
  if (emails.some(e => e.trim() !== "") || selectedMailingLists.length > 0) {
    setErrors(prev => {
      const copy = { ...prev };
      delete copy.email;
      return copy;
    });
  }
}, [emails, selectedMailingLists]);

// Clear general error when at least one option is selected
useEffect(() => {
  if (saveToCloud || sendViaEmail) {
    setErrors(prev => {
      const copy = { ...prev };
      delete copy.general;
      return copy;
    });
  }
}, [saveToCloud, sendViaEmail]);

// Clear occurrence error when selected
useEffect(() => {
  if (frequencyValue) {
    setErrors(prev => {
      const copy = { ...prev };
      delete copy.occurrence;
      return copy;
    });
  }
}, [frequencyValue]);

// Clear cloud errors when fields are filled
useEffect(() => {
  const config = cloudConfigs[selectedCloudProvider];
  if (config?.accessKey && config?.secretKey && config?.bucketName) {
    setErrors(prev => {
      const copy = { ...prev };
      delete copy.accessKey;
      delete copy.secretKey;
      delete copy.bucketName;
      return copy;
    });
  }
}, [cloudConfigs, selectedCloudProvider]);

const { result: occurrenceDownloadMutation, loading: occurrenceDownloadLoading } = useApiCall({
  url: process.env.NEXT_PUBLIC_REPORTING_TOOL_API + Endpoint.REPORT_DOWNLOAD,
  method: "POST",
  manual: true,
  params:{},
  onSuccess: (data) => {
    // handle success, e.g., store the data in state
    if (Array.isArray(data)) setOccurrenceOptions(data);
    //console.log("occurrenceOptions", data.data);
    
  },
  onError: (error) => {
  },
});
 const fetchOccurence = useCallback(() => {if ('mutate' in occurrenceDownloadMutation) {     
      occurrenceDownloadMutation.mutate({
        package_name: selectedPackage,
      })}},[]);

// ---- 2️⃣ Occurrence Schedule ----
const { result: occurrenceScheduleMutation, loading: occurrenceScheduleLoading } = useApiCall({
  url: process.env.NEXT_PUBLIC_REPORTING_TOOL_API + Endpoint.REPORT_OCCURANCE_SCHEDULE,
  method: "POST",
  manual: true,
  params:{},
  onSuccess: (data) => {
    // handle success, e.g., store the data in state
     if (Array.isArray(data)) 
      setScheduleOptions(data);
  },
  onError: (error) => {
  },
});
const fetchSchedule = useCallback(() => {
  if ("mutate" in occurrenceScheduleMutation) {
    occurrenceScheduleMutation.mutate({
      package_name: selectedPackage,
    });
  }
}, [occurrenceScheduleMutation]);

  const { result: mailingListApi, loading: mailingListLoading } = useApiCall({
    url: process.env.NEXT_PUBLIC_REPORTING_TOOL_API + Endpoint.REPORT_MAILING_LIST,
    method: "POST",
    manual: true,
    onSuccess: (data) => {
      if (Array.isArray(data.mailing_lists)) {
        setMailinglist(data.mailing_lists);
      }
    },
    onError: (error) => {
      //console.error("Error fetching mailing list:", error);
    },
  });

  const refreshMailingList = useCallback(() => {
    mailingListApi.mutate({
      package_name: selectedPackage,
      page_number:"1",
      record_list:"10",
      occurance:"",
      // page: "1",
      // page_size: "200",
      // mailing_list_name: "",
    });
  }, [mailingListApi]);

useEffect(() => {
  if (isOpen) {
    refreshMailingList();
    if (type === "download") {
    fetchOccurence();
  } else if (type === "schedule") {
  fetchSchedule();
  }
  }
}, [isOpen,type]); // now runs when isOpen changes, which is when the modal is opened or closed



  useEffect(() => {
    if (defaultData) {
      const { email, aws} = defaultData;

      if (email?.status) {
        setSendViaEmail(true);
        const selectedLists = email.mail_id_list?.map((listName: string) =>
          mailinglist.find((ml) => ml.mailing_list_name === listName)?.id
        ).filter(Boolean) || [];
        setSelectedMailingLists(selectedLists);
        setEmails(email.to || [""]);
      }

      if (aws?.status) {
        setSelectedCloudProvider("AWS");
        setSaveToCloud(true);
        setCloudConfigs((prev) => ({
          ...prev,
          AWS: {
            accessKey: aws.aws_access_key_id || "",
            secretKey: aws.aws_secret_access_key || "",
            bucketName: aws.bucket_name || "",
          },
        }));
      } 
    }
  }, [defaultData, mailinglist]);

  useEffect(() => {
    setCloudConfigs((prev) => ({
      ...prev,
      [selectedCloudProvider]: {
        accessKey: "",
        secretKey: "",
        bucketName: "",
      },
    }));
    setErrors({});
  }, [selectedCloudProvider]);

  useEffect(() => {
    if (isOpen) {
      if (type === "download") {
        setSaveToCloud(false);
      } else {
        setSaveToCloud(true);
      }
    }
  }, [isOpen, type]);

  const handleMailingListToggle = (listId: string) => {
    if (mode === "view") return;
    setSelectedMailingLists((prev) =>
      prev.includes(listId) ? prev.filter((id) => id !== listId) : [...prev, listId]
    );
  };

  const removeMailingList = (listId: string) => {
    if (mode === "view") return;
    setSelectedMailingLists((prev) => prev.filter((id) => id !== listId));
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (isDropdownOpen && !target.closest(".relative")) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isDropdownOpen]);

  const getSelectedMailingListNames = () => {
    return selectedMailingLists
      .map((id) => mailinglist.find((ml) => ml.id === id)?.mailing_list_name)
      .filter(Boolean);
  };
  const filteredMailingList = mailinglist.filter((list) =>
    list.mailing_list_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleConfirm = (extra?: { customRange?: { from: string; to: string } }) => {
    const cloudOptions = ["AWS"].reduce((acc, provider) => {
      const key = provider.toLowerCase();
      const isSelected = selectedCloudProvider === provider && saveToCloud;
      const config = cloudConfigs[provider as "AWS"];

      acc[key] = {
        status: isSelected,
        [`${key}_access_key_id`]: isSelected ? config.accessKey : "",
        [`${key}_secret_access_key`]: isSelected ? config.secretKey : "",
        [provider === "AWS"
          ? "bucket_name"
          // : provider === "GCP"
          //   ? "storage_name"
            : "container_name"]: isSelected ? config.bucketName : "",
        key: isSelected ? "reports/monthly_sales_report.pdf" : "",
      };

      return acc;
    }, {} as Record<string, any>);

    const mailingListNames = getSelectedMailingListNames();
    const filteredEmails = emails.filter((email) => email.trim() !== "");
    const hasMailingLists = mailingListNames.length > 0;
    const hasEmails = filteredEmails.length > 0;

    const emailSection = {
      status: sendViaEmail,
      mail_type: "individual" ,
      mail_id_list: mailingListNames,
      email_group: ["individual"],
      to: filteredEmails,
      subject:"",
      name:""
    };
    const customRange = (extra as any)?.customRange;
    

    const payload = {
      ...cloudOptions,
      email: emailSection,
      customRange
      
    };
    
 
    onSubmit(payload);
    onClose();
  };

  let dateRangeContext: { startDate: string; endDate: string; setDateRange: (start: string, end: string) => void } | undefined;
  try {
    dateRangeContext = useDateRange();
  } catch { }
  return (
    <DateRangeProvider>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[600px] h-[600px] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              {type === "schedule" ? "Schedule Report" : "Download Report"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto py-4">
            {/* Occurrence Dropdown */}
            <div className="space-y-2  p-1 mb-4">
              <Label>Occurrence<span className="text-red-500">*</span></Label>
              <Select
                value={frequency}
                onValueChange={(val) => {
                  setFrequencyValue(val);
                  setErrors((prev) => ({ ...prev, occurrence: undefined }));
                  onFrequencyChange?.(val);
                  setShowDatePicker(val === "Custom Range");
                }}
                disabled={mode === "view"}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Occurrence" />
                </SelectTrigger>
                {/* <SelectContent>
                  {(type === "schedule"
                    ? scheduleOptions
                    : (category === "Visit"
                      ? occurrenceOptions.filter(option => ["last-7-days", "last-one-day", "custom-range"].includes(option.value))
                      : occurrenceOptions)
                  ).map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent> */}
              <SelectContent >
    {occurrenceScheduleLoading  || occurrenceDownloadLoading ? (
      <div className="relative h-32">
<div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
          </div>
    ) : (
      (type === "schedule" ? scheduleOptions : occurrenceOptions).map(
        (option: any) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        )
      )
    )}
  </SelectContent>
              </Select>
              {errors.occurrence && (
                <p className="text-xs text-red-500">{errors.occurrence}</p>
              )}
              {showDatePicker && (
                <div className="mt-2">
                  <MFDateRangePicker
                    onDateChange={(range) => {
                      console.log("check date range",range?.from);
                        setCustomRange({
                          from: range.from.toLocaleDateString("en-CA"),
                          to: range.to.toLocaleDateString("en-CA"),
                        });
                      
                    }}
                  />
                </div>
              )}

            </div>

            <div className="border-b">
              <div className="flex">
                <div className="flex items-center gap-2 min-w-[150px] px-4 py-2">
                  <Checkbox
                    id="save-cloud"
                    checked={saveToCloud}
                    disabled={mode === "view"}
                    onCheckedChange={(checked) =>
                      setSaveToCloud(checked as boolean)
                    }
                  />
                  <Label htmlFor="save-cloud" className="text-sm font-medium">
                    Save to Cloud
                  </Label>
                </div>
                <div className="flex items-center gap-2 min-w-[150px] px-4 py-2">
                  <Checkbox
                    id="send-email"
                    checked={sendViaEmail}
                    disabled={mode === "view"}
                    onCheckedChange={(checked) =>
                      setSendViaEmail(checked as boolean)
                    }

                  />
                  <Label htmlFor="send-email" className="text-sm font-medium">
                    Send via Email
                  </Label>
                </div>
              </div>
              {errors.general && (
                <p className="text-xs text-red-500">{errors.general}</p>
              )}
            </div>

            {sendViaEmail && (
              <div className="space-y-4 rounded-lg border p-4 mt-4">
                <div className="space-y-2">
                  <Label>Select Mailing Lists</Label>

                  {/* Selected mailing lists display */}
                  {selectedMailingLists.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedMailingLists.map(listId => {
                        const listName = mailinglist.find(ml => ml.id === listId)?.mailing_list_name;
                        return (
                          <div key={listId} className="flex items-center gap-1 bg-primary/10 text-primary px-2 py-1 rounded-md text-sm">
                            <span>{listName}</span>
                            {mode !== "view" && (
                              <X
                                className="h-3 w-3 cursor-pointer hover:text-destructive"
                                onClick={() => removeMailingList(listId)}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Custom dropdown for selecting mailing lists */}
                  <div className="relative">
                    <div
                      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 cursor-pointer ${mode === "view" ? "opacity-50 cursor-not-allowed" : ""}`}
                      onClick={() => mode !== "view" && setIsDropdownOpen(!isDropdownOpen)}
                    >
                      <span className="flex-1">
                        {selectedMailingLists.length === 0
                          ? "Choose Mailing Lists"
                          : `${selectedMailingLists.length} selected`
                        }
                      </span>
                      <ChevronDown className={`h-4 w-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />

                    </div>
                   
                    {isDropdownOpen && (
                      <div className="absolute z-50 w-full mt-1 bg-popover border rounded-md shadow-md max-h-60 overflow-auto">
                        {/* 🔍 Search Input */}

                        <div className="p-2 border-b flex items-center gap-2">
                          {/* Search Icon */}
                          <Search className="w-4 h-4 text-card-foreground" />

                          {/* Input Field */}
                          <input
                            type="text"
                            placeholder="Search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="flex-1 bg-card text-card-foreground outline-none text-sm px-2"
                          />

                          {/* Clear Button */}
                          {searchTerm && (
                            <Button
                              title="Clear"
                              variant="ghost"
                              size="icon"
                              className="w-6 h-6 p-0 rounded-full hover:bg-primary hover:text-white"
                              onClick={() => setSearchTerm("")}
                            >
                              <X size={14} />
                            </Button>
                          )}
                        </div>
                        {mailingListLoading ? (
                          <div className="flex justify-center items-center p-4">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          </div>
                        ) : filteredMailingList.length === 0 ? (
                          <div className="p-4 text-center text-muted-foreground">
                            No mailing lists available
                          </div>
                        ) : (
                          filteredMailingList.map((list) => (
                            <div
                              key={list.id}
                              className="flex items-center gap-2 p-2 hover:bg-accent cursor-pointer"
                              onClick={() => handleMailingListToggle(list.id)}
                            >
                              <Checkbox checked={selectedMailingLists.includes(list.id)} />
                              <span className="flex-1">{list.mailing_list_name}</span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  
                  </div>
                </div>

                <div className="space-y-2">
                  {emails.map((email, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        type="email"
                        placeholder="Enter Email"
                        value={email}
                        onChange={(e) =>
                          setEmails((prev) => {
                            const copy = [...prev];
                            copy[index] = e.target.value;
                            return copy;
                          })
                        }
                        className="flex-1"
                        disabled={mode === "view"}
                      />

                      {index === emails.length - 1 ? (
                        <Plus
                          onClick={() => setEmails([...emails, ""])}
                          className="mt-2 h-4 w-4 cursor-pointer text-primary"
                        />
                      ) : (
                        <Minus
                          onClick={() =>
                            setEmails(emails.filter((_, i) => i !== index))
                          }
                          className="mt-2 h-4 w-4 cursor-pointer text-primary"
                        />
                      )}
                    </div>
                  ))}
                </div>
                {errors.email && (
                       <p className="text-red-500 text-sm">{errors.email}</p>
                     )}
              </div>
            )}

            {saveToCloud && (
              <div className="space-y-8 rounded-lg border p-4 mt-4">
                <div className="border-b">
                  <div className="flex">
                    {["AWS"].map((provider) => (
                      <button
                        disabled={mode === "view"}
                        key={provider}
                        onClick={() =>
                          setSelectedCloudProvider(
                            provider as "AWS" 
                          )
                        }
                        className={`relative min-w-[100px] border-b-2 px-4 py-2 text-sm font-medium transition-colors hover:text-primary
                            ? "border-primary text-primary"
                            : "border-transparent text-muted-foreground"
                          }`}
                      >
                        AWS
                      </button>
                    ))}
                  </div>
                </div>
                {(() => {
                  const config = cloudConfigs[selectedCloudProvider];
                  return (
                    <>
                      <div className="space-y-2">
                        <Label>Secret Key</Label>
                        <Input
                          value={config.secretKey}
                          onChange={(e) => {
                            const value = e.target.value;
                            setCloudConfigs((prev) => ({
                              ...prev,
                              [selectedCloudProvider]: {
                                ...prev[selectedCloudProvider],
                                secretKey: value,
                              },
                            }))
                            // clear error for this field when user types
                            setErrors((prev) => ({
                              ...prev,
                              secretKey: value?.trim() ? "" : prev.secretKey,
                            }));
                          }}
                          placeholder={`Enter ${selectedCloudProvider} Secret Key`}
                          disabled={mode === "view"}
                        />
                        {errors.secretKey && (
                          <p className="text-xs text-red-500">{errors.secretKey}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Access Key</Label>
                        <Input
                          value={config.accessKey}
                          onChange={(e) => {
                            const value = e.target.value;

                            setCloudConfigs((prev) => ({
                              ...prev,
                              [selectedCloudProvider]: {
                                ...prev[selectedCloudProvider],
                                accessKey: value,
                              },
                            }));

                            // clear error for this field when user types
                            setErrors((prev) => ({
                              ...prev,
                              accessKey: value?.trim() ? "" : prev.accessKey,
                            }));
                          }}
                          placeholder={`Enter ${selectedCloudProvider} Access Key`}
                          disabled={mode === "view"}
                        />
                        {errors.accessKey && (
                          <p className="text-xs text-red-500">{errors.accessKey}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>
                          {selectedCloudProvider === "AWS"
                            ? "Bucket Name"
                            
                              : "Container Name"}
                        </Label>
                        <Input
                          value={config.bucketName}
                          onChange={(e) => {
                            const value = e.target.value;
                            setCloudConfigs((prev) => ({
                              ...prev,
                              [selectedCloudProvider]: {
                                ...prev[selectedCloudProvider],
                                bucketName: value,
                              },
                            }))
                            // clear error for this field when user types
                            setErrors((prev) => ({
                              ...prev,
                              bucketName: value?.trim() ? "" : prev.bucketName,
                            }));
                          }}
                          placeholder={`Enter ${selectedCloudProvider === "AWS"
                              ? "Bucket Name"
                              
                                : "Container Name"
                            }`}
                          disabled={mode === "view"}
                        />
                        {errors.bucketName && (
                          <p className="text-xs text-red-500">{errors.bucketName}</p>
                        )}
                      </div>
                    </>
                  );
                })()}
              </div>
            )}
          </div>

          <DialogFooter className="flex-shrink-0">
            <Button
              onClick={onClose}
              className="text-white bg-primary"
              disabled={mode === "view"}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
           if (sendViaEmail) {
  const newErrors: Record<string, string> = {};

  if (emails.every(e => e.trim() === "") && selectedMailingLists.length === 0) {
    newErrors.email = "Please enter at least one email or select a mailing list";
  }

  if (Object.keys(newErrors).length > 0) {
    setErrors(prev => ({ ...prev, ...newErrors }));
    return;
  }
    setErrors(prev => {
    const copy = { ...prev };
    delete copy.email;
    return copy;
  });
}
               if (!saveToCloud && !sendViaEmail && type === "schedule") {
                      setErrors({
                        general: "Please select at least one option (Save to Cloud or Send via Email)",
                      });
                      return; // stop here
                    } else {
                      // ✅ clear the error if condition is satisfied
                      setErrors(prev => {
                        const copy = { ...prev };
                        delete copy.general;
                        return copy;
                      });
                    }
                // Occurrence validation
                if (!frequency) {
                  setErrors((prev) => ({
                    ...prev,
                    occurrence: "Please select an occurrence",
                  }));
                  return;
                }
                if (!validateCloudConfig()) return;
                  if (!validateGeneral()) return;
                   if (!validateEmailConfig()) return;
                   if (!validateCloudConfig()) return;
                   if (!validateOccurrence()) return;
                if (frequencyValue === "Custom Range" && customRange) {
                  handleConfirm({ customRange });
                } else {
                  handleConfirm();
                }
              }}
              className="text-white bg-primary"
              disabled={mode === "view"}
            >
              {type === "schedule" ? "Schedule" : "Download"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DateRangeProvider>
  );
};

export default DeliveryOptionsModal;