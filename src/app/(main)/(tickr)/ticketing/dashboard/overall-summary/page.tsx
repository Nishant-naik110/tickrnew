
"use client";
import React, { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search,
  Filter,
  MoreHorizontal,
  Clock,
  Users,
  File,
  CircleX,
  CheckCircleIcon,
  FileText,
  Paperclip,
  TrendingUp,
  Edit,
  Trash2,
  Eye,
  MessageCircle,
  Send,
  Clock4,
  Minus,
  Zap,
  TriangleAlert,
  Triangle,
  CheckCircle,
  AlertCircle,
  XCircle,
  RefreshCw,
  Calendar,
  Tag,
  Archive,
  User,
  Loader2,
  Folder,
} from "lucide-react";
import TicketingTable from "@/components/mf/TicketingTable";
import type { Ticket, Column } from "@/components/mf/TicketingTable";
import CircularProgress from "@/components/mf/CircularProgress";
import {
  useCreateTicket,
  type CreateTicketRequest,
  useFetchUsers,
  type User as ApiUser,
  useGetTickets,
  type TicketData,
  type TicketsResponse,
  useFetchProjects,
  useUpdateTicket,
  useGetTicketLog,
  type TicketLogData,
  type TicketLogResponse,
  useTicketOverview,
  useFetchStatusOptions,
  type StatusOption,
  type StatusListingResponse,
  useGetPresignedUpload,
} from "../../queries/ticket-api";

// API base URL
const TICKET_API_BASE =
  `${process.env.NEXT_PUBLIC_TICKET_SYSTEM}v1/support_system/support_system`;
import ToastContent, { ToastType } from "@/components/mf/ToastContent";
import EllipsisTooltip from "@/components/mf/EllipsisTooltip";
import { usePackage } from "@/components/mf/PackageContext";
interface ActivityHistory {
  id: string;
  type:
    | "status_change"
    | "priority_change"
    | "assignee_change"
    | "comment_added"
    | "ticket_created"
    | "ticket_updated"
    | "attachment_added";
  description: string;
  author: string;
  timestamp: string;
  oldValue?: string;
  newValue?: string;
  metadata?: {
    project?: string;
    tracker?: string;
    category?: string;
    commentId?: string;
    commentContent?: string;
    changes?: Record<string, { old: string; new: string }>;
  };
}

interface CreateTicketForm {
  project: string;
  tracker: string;
  subject: string;
  description: string;
  status:
    | "new"
    | "open"
    | "in_progress"
    | "resolved"
    | "closed"
    | "cancelled"
    | "draft";
  priority: "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate";
  assignee: string;
  category: string;
  start_date: string;
  due_date: string;
  estimate_time: number;
  percent_done: string;
  file_path: string;
  file_url: string;
}

// Add validation state interfaces
interface CreateTicketFormErrors {
  project?: string;
  tracker?: string;
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  due_date?: string;
  estimate_time?: string;
  percent_done?: string;
  file_path?: string;
}

interface EditTicketFormErrors {
  project?: string;
  tracker?: string;
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  due_date?: string;
  estimate_time?: string;
  percent_done?: string;
  file_path?: string;
}

// Extract modal components outside to prevent re-creation on every render
interface CreateTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  createForm: CreateTicketForm;
  setCreateForm: React.Dispatch<React.SetStateAction<CreateTicketForm>>;
  onCreateTicket: () => void;
  isLoading?: boolean;
  projects: string[];
  isLoadingProjects: boolean;
  users: ApiUser[];
  isLoadingUsers: boolean;
  statusOptions: StatusOption[];
  isLoadingStatus: boolean;
  errors: CreateTicketFormErrors;
  clearErrors: () => void;
}

const CreateTicketModal = React.memo(
  ({
    isOpen,
    onClose,
    createForm,
    setCreateForm,
    onCreateTicket,
    isLoading = false,
    projects,
    isLoadingProjects,
    users,
    isLoadingUsers,
    statusOptions,
    isLoadingStatus,
    errors,
    clearErrors,
  }: CreateTicketModalProps) => {
    const [isUploading, setIsUploading] = useState(false);
    const handleFormChange = useCallback(
      (field: keyof CreateTicketForm, value: any) => {
       
        setCreateForm((prev) => ({ ...prev, [field]: value }));
        // Clear error for this field when user starts typing
        if (errors?.[field as keyof CreateTicketFormErrors]) {
          clearErrors();
        }
      },
      [setCreateForm, errors, clearErrors]
    );
    const { selectedPackage, isPackageLoading } = usePackage();

    const presignMutation = useGetPresignedUpload();
    const handleFileSelected = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      // Reset file fields optimistically while uploading
      setCreateForm((prev) => ({ ...prev, file_path: "", file_url: "" }));
      setIsUploading(true);

      try {
        if (presignMutation.type === "mutation" && presignMutation.trigger) {
          const data = await presignMutation.trigger({
            filename: file.name,
            content_type: file.type || "application/octet-stream",
          });
          const result = (data as any)?.result || data;
          const uploadUrl = result?.upload_url as string | undefined;
          const filePath = result?.file_path || result?.key || file.name;
          const publicUrl = result?.file_url || result?.url || "";
          if (uploadUrl) {
            const putRes = await fetch(uploadUrl, {
              method: "PUT",
              headers: { "Content-Type": result?.content_type || "application/octet-stream" },
              body: file,
            });
            if (!putRes.ok) {
              setCreateForm((prev) => ({ ...prev, file_path: "", file_url: "" }));
              return;
            }
          }

          setCreateForm((prev) => ({ ...prev, file_path: filePath, file_url: publicUrl }));
        }
      } catch (err) {
      }
      finally {
        setIsUploading(false);
      }
    }, [setCreateForm, presignMutation]);

    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent
          className="max-w-4xl max-h-[90vh] overflow-y-auto"
          aria-describedby="create-ticket-description"
        >
          <DialogHeader>
            <DialogTitle>Create New Ticket</DialogTitle>
          </DialogHeader>
          <div id="create-ticket-description" className="sr-only">
            Form to create a new ticket with project, subject, description, and
            other details
          </div>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto p-2">
            {/* Project and Tracker Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="project">Package *</Label>
                <Select
                  value={
                    typeof createForm?.project === "string"
                      ? createForm.project
                      : ""
                  }
                  onValueChange={(value: any) =>
                    handleFormChange("project", value)
                  }
                  disabled={isLoadingProjects}
                >
                  <SelectTrigger className={errors?.project ? "border-red-500" : ""}>
                    <SelectValue
                      placeholder={
                        isLoadingProjects
                          ? "Loading projects..."
                          : "Select package"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingProjects ? (
                      <SelectItem value="loading" disabled>
                        Loading projects...
                      </SelectItem>
                    ) : projects?.length > 0 ? (
                      projects.map((project) => (
                        <SelectItem key={project} value={project}>
                          {project}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-projects" disabled>
                        No projects available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {errors?.project && (
                  <p className="text-sm text-red-500 mt-1">{errors.project}</p>
                )}
              </div>
              <div>
                <Label htmlFor="tracker">Tracker *</Label>
                <Select
                  value={createForm?.tracker}
                  onValueChange={(value: any) =>
                    handleFormChange("tracker", value)
                  }
                >
                  <SelectTrigger className={errors?.tracker ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select tracker" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bug">Bug</SelectItem>
                    <SelectItem value="Feature">Feature</SelectItem>
                    <SelectItem value="Support">Support</SelectItem>
                  </SelectContent>
                </Select>
                {errors?.tracker && (
                  <p className="text-sm text-red-500 mt-1">{errors.tracker}</p>
                )}
              </div>
            </div>

            {/* Subject */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="subject">Subject *</Label>
                <Input
                  id="subject"
                  placeholder="Enter ticket subject"
                  value={createForm?.subject}
                  onChange={(e) => handleFormChange("subject", e.target.value)}
                  className={errors?.subject ? "border-red-500" : ""}
                />
                {errors?.subject && (
                  <p className="text-sm text-red-500 mt-1">{errors.subject}</p>
                )}
              </div>
              <div>
                <Label htmlFor="status">Status *</Label>
                <Select
                  value={createForm?.status}
                  onValueChange={(value: any) =>
                    handleFormChange("status", value)
                  }
                  disabled={isLoadingStatus}
                >
                  <SelectTrigger className={errors?.status ? "border-red-500" : ""}>
                    <SelectValue placeholder={isLoadingStatus ? "Loading status options..." : "Select status"} />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingStatus ? (
                      <SelectItem value="loading" disabled>
                        Loading status options...
                      </SelectItem>
                    ) : statusOptions?.length > 0 ? (
                      statusOptions.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-status" disabled>
                        No status options available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {errors?.status && (
                  <p className="text-sm text-red-500 mt-1">{errors.status}</p>
                )}
              </div>
            </div>

            {/* Status and Priority Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="priority">Priority *</Label>
                <Select
                  value={createForm?.priority}
                  onValueChange={(value: any) =>
                    handleFormChange("priority", value)
                  }
                >
                  <SelectTrigger className={errors?.priority ? "border-red-500" : ""}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Urgent">Urgent</SelectItem>
                    <SelectItem value="Immediate">Immediate</SelectItem>
                  </SelectContent>
                </Select>
                {errors?.priority && (
                  <p className="text-sm text-red-500 mt-1">{errors.priority}</p>
                )}
              </div>
              <div>
                <Label htmlFor="due_date">Due Date *</Label>
                <Input
                  id="due_date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={createForm?.due_date}
                  onChange={(e) => handleFormChange("due_date", e.target.value)}
                  className={errors?.due_date ? "border-red-500" : ""}
                />
                {errors?.due_date && (
                  <p className="text-sm text-red-500 mt-1">{errors.due_date}</p>
                )}
              </div>
            </div>

            {/* Date Range Row */}
            <div className="grid grid-cols-2 gap-4">
             
              <div>
                <Label htmlFor="percent_done">Percent Done *</Label>
                <Select
                  value={createForm?.percent_done}
                  onValueChange={(value) =>
                    handleFormChange("percent_done", value)
                  }
                >
                  <SelectTrigger className={errors?.percent_done ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select progress" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0%">0%</SelectItem>
                    <SelectItem value="25%">25%</SelectItem>
                    <SelectItem value="50%">50%</SelectItem>
                    <SelectItem value="75%">75%</SelectItem>
                    <SelectItem value="100%">100%</SelectItem>
                  </SelectContent>
                </Select>
                {errors?.percent_done && (
                  <p className="text-sm text-red-500 mt-1">{errors.percent_done}</p>
                )}
              </div>
              <div>
                <Label htmlFor="estimate_time">Estimate Time (hours) *</Label>
                <Input
                  id="estimate_time"
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="8"
                  value={createForm?.estimate_time}
                  onChange={(e) =>
                    handleFormChange(
                      "estimate_time",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  className={errors?.estimate_time ? "border-red-500" : ""}
                />
                {errors?.estimate_time && (
                  <p className="text-sm text-red-500 mt-1">{errors.estimate_time}</p>
                )}
              </div>
            </div>

            {/* Estimate Time and Percent Done Row */}
            <div className="grid grid-cols-2 gap-4">
             
           
            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Describe the issue in detail"
                rows={4}
                value={createForm?.description}
                onChange={(e) =>
                  handleFormChange("description", e.target.value)
                }
                className={errors?.description ? "border-red-500" : ""}
              />
              {errors?.description && (
                <p className="text-sm text-red-500 mt-1">{errors.description}</p>
              )}
            </div>
            <div>
              <Label htmlFor="description">File Upload*</Label>

              <Input
                id="file_upload"
                type="file"
                onChange={handleFileSelected}
                disabled={isUploading}
              />
              {errors?.file_path && (
                <p className="text-sm text-red-500 mt-1">{errors.file_path}</p>
              )}
              {
              isUploading && (
                <div className="text-sm text-gray-500 mt-1">Uploading file...</div>
              )
              }
            </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button onClick={onClose} disabled={isLoading || isUploading}>
                Cancel
              </Button>
              <Button onClick={onCreateTicket} disabled={isLoading || isUploading}>
                Create Ticket
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
);

CreateTicketModal.displayName = "CreateTicketModal";

// Edit Ticket Modal Component
interface EditTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  editForm: CreateTicketForm;
  setEditForm: React.Dispatch<React.SetStateAction<CreateTicketForm>>;
  onUpdateTicket: () => void;
  editingTicket: Ticket | null;
  projects: string[];
  isLoadingProjects: boolean;
  users: ApiUser[];
  isLoadingUsers: boolean;
  statusOptions: StatusOption[];
  isLoadingStatus: boolean;
  isLoadingTicketData?: boolean;
  getAssigneeColor: (assignee: string | undefined) => string;
  getStatusColor: (status: string) => string;
  normalizeStatus: (status: string) => string;
  selectedTicketLogs: TicketLogData[];
  statusColors: Record<string, string>;
  getStatusIcon: (status: string) => React.ReactNode;
  statusMap: Record<string, "raised" | "new" | "closed" | "resolved">;
  assigneeColors: Record<string, string>;
  ticketLogApi: any;
  currentTicketId: string | null;
  errors: EditTicketFormErrors;
  clearErrors: () => void;
}

const EditTicketModal = React.memo(
  ({
    isOpen,
    onClose,
    editForm,
    setEditForm,
    onUpdateTicket,
    editingTicket,
    projects,
    isLoadingProjects,
    users,
    isLoadingUsers,
    statusOptions,
    isLoadingStatus,
    isLoadingTicketData = false,
    getAssigneeColor,
    getStatusColor,
    normalizeStatus,
    selectedTicketLogs,
    statusColors,
    getStatusIcon,
    statusMap,
    assigneeColors,
    ticketLogApi,
    currentTicketId,
    errors,
    clearErrors,
  }: EditTicketModalProps) => {
    const [isUploading, setIsUploading] = useState(false);
    const presignMutation = useGetPresignedUpload();

    const handleFormChange = useCallback(
      (field: keyof CreateTicketForm, value: any) => {
       
        // Ensure value is a string for string fields
        if (typeof value === "object" && value !== null) {
          
          return; // Don't update if it's an object
        }
        setEditForm((prev) => ({ ...prev, [field]: value }));
        // Clear error for this field when user starts typing
        if (errors?.[field as keyof EditTicketFormErrors]) {
          clearErrors();
        }
      },
      [setEditForm, errors, clearErrors]
    );

    const handleFileSelected = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      setEditForm((prev) => ({ ...prev, file_path: "", file_url: "" }));
      setIsUploading(true);

      try {
        if (presignMutation.type === "mutation" && presignMutation.trigger) {
          const data = await presignMutation.trigger({
            filename: file.name,
            content_type: file.type || "application/octet-stream",
          });
          const result = (data as any)?.result || data;
          const uploadUrl = result?.upload_url as string | undefined;
          const filePath = result?.file_path ;
          const publicUrl = result?.file_url || result?.url || "";

          if (uploadUrl) {
            const putRes = await fetch(uploadUrl, {
              method: "PUT",
              headers: { "Content-Type": result?.content_type || "application/octet-stream" },
              body: file,
            });
            if (!putRes.ok) {
              setEditForm((prev) => ({ ...prev, file_path: "", file_url: "" }));
              return;
            }
          }

          setEditForm((prev) => ({ ...prev, file_path: filePath, file_url: publicUrl }));
        }
      } catch (err) {
      } finally {
        setIsUploading(false);
      }
    }, [setEditForm, presignMutation]);

    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent
          className="max-w-4xl max-h-[90vh] overflow-y-auto"
          aria-describedby="edit-ticket-description"
        >
          <DialogHeader>
            <DialogTitle>
              {isLoadingTicketData
                ? "Loading ticket data..."
                : `Edit Ticket ${editingTicket?.id}`}
            </DialogTitle>
          </DialogHeader>
          <div id="edit-ticket-description" className="sr-only">
            Form to edit ticket details including project, subject, description,
            and other fields
          </div>
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2 relative">
            {isLoadingTicketData && (
              <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 flex items-center justify-center z-10">
                <div className="flex items-center space-x-2">
                  <Loader2 className="animate-spin text-primary" />
                </div>
              </div>
            )}
            {/* Project and Tracker Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-project">Package *</Label>
                <Select
                  value={
                    typeof editForm?.project === "string" ? editForm.project : ""
                  }
                  onValueChange={(value: any) =>
                    handleFormChange("project", value)
                  }
                  disabled={true}
                >
                  <SelectTrigger className={errors?.project ? "border-red-500" : ""}>
                    <SelectValue
                      placeholder={
                        isLoadingProjects
                          ? "Loading projects..."
                          : "Select package"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingProjects ? (
                      <SelectItem value="loading" disabled>
                        Loading projects...
                      </SelectItem>
                    ) : projects?.length > 0 ? (
                      projects.map((project) => (
                        <SelectItem key={project} value={project}>
                          {project}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-projects" disabled>
                        No projects available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {errors?.project && (
                  <p className="text-sm text-red-500 mt-1">{errors.project}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-tracker">Tracker *</Label>
                <Select
                  value={editForm.tracker}
                  onValueChange={(value: any) =>
                    handleFormChange("tracker", value)
                  }
                  disabled={isLoadingTicketData}
                >
                  <SelectTrigger className={errors.tracker ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select tracker" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Bug">Bug</SelectItem>
                    <SelectItem value="Feature">Feature</SelectItem>
                    <SelectItem value="Support">Support</SelectItem>
                  </SelectContent>
                </Select>
                {errors.tracker && (
                  <p className="text-sm text-red-500 mt-1">{errors.tracker}</p>
                )}
              </div>
            </div>

            {/* Subject */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-subject">Subject *</Label>
                <Input
                  id="edit-subject"
                  placeholder="Enter ticket subject"
                  value={editForm.subject}
                  onChange={(e) => handleFormChange("subject", e.target.value)}
                  disabled={true}
                  className={errors.subject ? "border-red-500" : ""}
                />
                {errors.subject && (
                  <p className="text-sm text-red-500 mt-1">{errors.subject}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-status">Status *</Label>
                <Select
                  value={editForm.status}
                  onValueChange={(value: any) =>
                    handleFormChange("status", value)
                  }
                  disabled={isLoadingStatus || isLoadingTicketData}
                >
                  <SelectTrigger className={errors.status ? "border-red-500" : ""}>
                    <SelectValue placeholder={isLoadingStatus ? "Loading status options..." : "Select status"} />
                  </SelectTrigger>
                  <SelectContent>
                    {isLoadingStatus ? (
                      <SelectItem value="loading" disabled>
                        Loading status options...
                      </SelectItem>
                    ) : statusOptions?.length > 0 ? (
                      statusOptions.map((status) => (
                        <SelectItem key={status.value} value={status.value}>
                          {status.label}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-status" disabled>
                        No status options available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {errors.status && (
                  <p className="text-sm text-red-500 mt-1">{errors.status}</p>
                )}
              </div>
            </div>

            {/* Status and Priority Row */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-priority">Priority *</Label>
                <Select
                  value={editForm.priority}
                  onValueChange={(value: any) =>
                    handleFormChange("priority", value)
                  }
                >
                  <SelectTrigger className={errors.priority ? "border-red-500" : ""}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Normal">Normal</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                    <SelectItem value="Urgent">Urgent</SelectItem>
                    <SelectItem value="Immediate">Immediate</SelectItem>
                  </SelectContent>
                </Select>
                {errors.priority && (
                  <p className="text-sm text-red-500 mt-1">{errors.priority}</p>
                )}
              </div>
            

<div>
                <Label htmlFor="edit-due_date">Due Date *</Label>
                <Input
                  id="edit-due_date"
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={editForm.due_date}
                  onChange={(e) => handleFormChange("due_date", e.target.value)}
                  className={errors.due_date ? "border-red-500" : ""}
                />
                {errors.due_date && (
                  <p className="text-sm text-red-500 mt-1">{errors.due_date}</p>
                )}
              </div>
            </div>

            {/* Date Range Row */}
            <div className="grid grid-cols-2 gap-4">
             
              <div>
                <Label htmlFor="edit-percent_done">Percent Done *</Label>
                <Select
                  value={editForm.percent_done}
                  onValueChange={(value) =>
                    handleFormChange("percent_done", value)
                  }
                >
                  <SelectTrigger className={errors.percent_done ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select progress" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0%">0%</SelectItem>
                    <SelectItem value="25%">25%</SelectItem>
                    <SelectItem value="50%">50%</SelectItem>
                    <SelectItem value="75%">75%</SelectItem>
                    <SelectItem value="100%">100%</SelectItem>
                  </SelectContent>
                </Select>
                {errors.percent_done && (
                  <p className="text-sm text-red-500 mt-1">{errors.percent_done}</p>
                )}
              </div>
              <div>
                <Label htmlFor="edit-estimate_time">
                  Estimate Time (hours) *
                </Label>
                <Input
                  id="edit-estimate_time"
                  type="number"
                  min="0"
                  step="0.5"
                  placeholder="8"
                  value={editForm.estimate_time}
                  onChange={(e) =>
                    handleFormChange(
                      "estimate_time",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  className={errors.estimate_time ? "border-red-500" : ""}
                />
                {errors.estimate_time && (
                  <p className="text-sm text-red-500 mt-1">{errors.estimate_time}</p>
                )}
              </div>
            </div>

            {/* Estimate Time and Percent Done Row */}
            <div className="grid grid-cols-2 gap-4"></div>

            {/* Description and File Upload Row (match Create UI) */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-description">Description *</Label>
                <Textarea
                  id="edit-description"
                  placeholder="Describe the issue in detail"
                  rows={4}
                  value={editForm.description}
                  onChange={(e) =>
                    handleFormChange("description", e.target.value)
                  }
                  className={errors.description ? "border-red-500" : ""}
                />
                {errors.description && (
                  <p className="text-sm text-red-500 mt-1">{errors.description}</p>
                )}
              </div>
              <div>
                <Label htmlFor="file_upload">File Upload*</Label>
                <div className="space-y-2">
                  {/* Current file preview/link if present */}
                  {(editForm.file_url || editForm.file_path) && (
                    <div className="flex items-center gap-3 text-sm">
                      <a
                        href={editForm.file_url || "#"}
                        target={editForm.file_url ? "_blank" : undefined}
                        rel={editForm.file_url ? "noreferrer" : undefined}
                        className="text-blue-600 hover:underline break-all"
                      >
                        {(() => {
                          const fromPath = (editForm.file_path || "").split("/").pop() || "";
                          const fromUrl = (editForm.file_url || "").split("/").pop() || "";
                          return fromPath || fromUrl || "Current attachment";
                        })()}
                      </a>
                      <Button
                        type="button"
                        variant="default"
                        className="h-7 px-2 py-1 text-xs"
                        onClick={() => setEditForm((prev) => ({ ...prev, file_path: "", file_url: "" }))}
                      >
                        Remove
                      </Button>
                    </div>
                  )}

                  <Input
                    id="file_upload"
                    type="file"
                    onChange={handleFileSelected}
                    disabled={isUploading}
                  />
                  {errors.file_path && (
                    <p className="text-sm text-red-500 mt-1">{errors.file_path}</p>
                  )}
                  {
                    isUploading && (
                      <div className="text-sm text-gray-500 mt-1">Uploading file...</div>
                    )
                  }
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2">
              <Button onClick={onClose} disabled={isLoadingTicketData}>
                Cancel
              </Button>
              <Button onClick={onUpdateTicket} disabled={isLoadingTicketData || isUploading}>
                Update Ticket
              </Button>
            </div>

            {/* Divider */}
            <div className="border-t border-gray-200 dark:border-gray-700 my-6"></div>

            {/* Ticket Overview Section */}
            {editingTicket && (
              <div className="space-y-6">
                {/* Ticket Overview Card */}
                <div className="bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-800 dark:to-gray-900/50 rounded-2xl border border-gray-200/60 dark:border-gray-600/60 shadow-lg overflow-hidden">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                          <FileText className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            {(() => {
                              // Get the title from the first object in selectedTicketLogs
                              if (
                                selectedTicketLogs &&
                                selectedTicketLogs.length > 0
                              ) {
                                const firstLog = selectedTicketLogs[0];
                                if (
                                  firstLog.details &&
                                  firstLog.details.title
                                ) {
                                  return firstLog.details.title;
                                }
                              }
                              return "Ticket Overview";
                            })()}
                          </h3>
                        </div>
                      </div>
                      <Badge className="bg-white/20 text-white border-white/30 text-xs px-3 py-1">
                        #{editingTicket.id}
                      </Badge>
                    </div>
                  </div>

                  {/* Content - Single Unified Layout */}
                  <div className="p-6">
                    <div className="space-y-4">
                      {/* First Row - Three Columns */}
                      <div className="flex justify-between items-center">
                        {/* Column 1 - Created By */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Created By:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                const creator =
                                  firstLog.action_by ||
                                  editingTicket?.author_name ||
                                  "Unknown";
                                return creator;
                              }
                              return editingTicket?.author_name || "Unknown";
                            })()}
                          </div>
                        </div>

                        {/* Column 2 - Current Assignee */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Assignee:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                const assignee =
                                  firstLog.new_state?.assignee ||
                                  firstLog.details?.assignee ||
                                  editingTicket?.assignee ||
                                  "Unassigned";
                                return assignee;
                              }
                              return editingTicket?.assignee || "Unassigned";
                            })()}
                          </div>
                        </div>

                        {/* Column 3 - Status */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Status:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                return (
                                  firstLog.new_state?.status ||
                                  editingTicket?.status ||
                                  "new"
                                );
                              }
                              return typeof editingTicket?.status === "string"
                                ? normalizeStatus(
                                    editingTicket.status
                                  ).replace("_", " ")
                                : "new";
                            })()}
                          </div>
                        </div>
                      </div>

                      {/* second Row - Additional Fields */}
                      <div className="flex justify-between items-center">
                        {/* Column 1 - Percent Done */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Percent Done:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              // Get the most recent percent done from ticket logs
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(b.timestamp).getTime() -
                                  new Date(a.timestamp).getTime()
                              );
                              
                              // Look for the most recent log with percent_done
                              for (const log of sortedLogs) {
                                if (log.new_state?.percent_done !== undefined) {
                                  return log.new_state.percent_done;
                                }
                              }
                              
                              // Fallback to editingTicket data
                              return editingTicket?.percent_done || "0%";
                            })()}
                          </div>
                        </div>

                        {/* Column 2 - Start Date */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Start Date:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              if (!editingTicket?.start_date) return "Not set";
                              try {
                                const date = new Date(
                                  editingTicket.start_date
                                );
                                return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD format
                              } catch {
                                return editingTicket.start_date;
                              }
                            })()}
                          </div>
                        </div>

                        {/* Column 3 - Due Date */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Due Date:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              if (!editingTicket?.due_date) return "Not set";
                              try {
                                const date = new Date(editingTicket.due_date);
                                return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD format
                              } catch {
                                return editingTicket.due_date;
                              }
                            })()}
                          </div>
                        </div>
                      </div>

                      {/* Third Row - Additional Fields */}
                      <div className="flex justify-between items-center">
                        {/* Column 1 - Priority */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Priority:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {editingTicket?.priority || "Medium"}
                          </div>
                        </div>

                        {/* Column 2 - Tracker */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Tracker:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                return (
                                  firstLog.new_state?.tracker ||
                                  firstLog.details?.tracker ||
                                  "Not set"
                                );
                              }
                              return "Not set";
                            })()}
                          </div>
                        </div>

                        {/* Column 3 - Estimate Time */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Estimate Time:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              // Get the most recent estimate time from ticket logs
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(b.timestamp).getTime() -
                                  new Date(a.timestamp).getTime()
                              );
                              
                              // Look for the most recent log with estimate_time
                              for (const log of sortedLogs) {
                                if (log.new_state?.estimate_time !== undefined) {
                                  return `${log.new_state.estimate_time} hours`;
                                }
                              }
                              
                              // Fallback to editingTicket data
                              return editingTicket?.eta || "Not set";
                            })()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Description:
                        </div>
                        <div className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 flex-1">
                          {(() => {
                            // Get the most recent description from ticket logs
                            const sortedLogs = [...selectedTicketLogs].sort(
                              (a, b) =>
                                new Date(b.timestamp).getTime() -
                                new Date(a.timestamp).getTime()
                            );
                            
                            // Look for the most recent log with description
                            for (const log of sortedLogs) {
                              if (log.new_state?.description) {
                                return log.new_state.description;
                              }
                              if (log.details?.description) {
                                // Handle both string and object types
                                if (typeof log.details.description === 'string') {
                                  return log.details.description;
                                } else if (typeof log.details.description === 'object' && log.details.description && 'new' in log.details.description) {
                                  return (log.details.description as any).new;
                                }
                              }
                            }
                            
                            // Fallback to editingTicket description
                            return editingTicket?.description || "No description available";
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* History Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                        Activity History
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Track all changes and updates to this ticket
                      </p>
                    </div>
                  </div>
                </div>

                {ticketLogApi.type === "query" &&
                ticketLogApi.loading &&
                currentTicketId ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg animate-pulse">
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <div className="w-3 h-3 bg-white rounded-full"></div>
                      </div>
                    </div>
                    <p className="mt-4 text-gray-600 dark:text-gray-400 font-medium">
                      Loading activity history...
                    </p>
                  </div>
                ) : selectedTicketLogs.length > 0 ? (
                  <div className="relative">
                    {/* Timeline container */}
                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-200 via-indigo-200 to-purple-200 dark:from-blue-700 dark:via-indigo-700 dark:to-purple-700"></div>

                    <div className="space-y-8">
                      {selectedTicketLogs
                        .sort(
                          (a, b) =>
                            new Date(b.timestamp).getTime() -
                            new Date(a.timestamp).getTime()
                        )
                        .map((log, index) => (
                          <div key={log._id} className="relative">
                            {/* Timeline dot */}
                            <div className="absolute left-6 top-4 w-4 h-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full border-4 border-white dark:border-gray-800 shadow-lg z-10"></div>

                            {/* Activity card */}
                            <div className="ml-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
                              {/* Card header */}
                              <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 px-6 py-4 border-b border-gray-200 dark:border-gray-600">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                                      {log.action_type === "Ticket Created" && (
                                        <FileText className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type === "Status Changed" && (
                                        <RefreshCw className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type ===
                                        "Priority Changed" && (
                                        <AlertCircle className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type ===
                                        "Assignee Changed" && (
                                        <User className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type === "Ticket Updated" && (
                                        <Edit className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type === "Comment Added" && (
                                        <MessageCircle className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type ===
                                        "Attachment Added" && (
                                        <Paperclip className="w-5 h-5 text-white" />
                                      )}
                                      {![
                                        "Ticket Created",
                                        "Status Changed",
                                        "Priority Changed",
                                        "Assignee Changed",
                                        "Ticket Updated",
                                        "Comment Added",
                                        "Attachment Added",
                                      ].includes(log.action_type) && (
                                        <FileText className="w-5 h-5 text-white" />
                                      )}
                                    </div>
                                    <div>
                                      <div className="flex items-center space-x-2">
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                          {log.action_by}
                                        </span>

                                        <Badge
                                          variant="outline"
                                          className="text-xs font-medium bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700"
                                        >
                                          {log.action_type}
                                        </Badge>
                                      </div>
                                      {log.details.assignee && (
                                        <div>
                                          <span className="text-gray-500 dark:text-gray-400 font-medium">
                                            Assignee:
                                          </span>
                                          <span className="ml-2 text-gray-900 dark:text-white">
                                            {log.details.assignee}
                                          </span>
                                        </div>
                                      )}
                                      <p className="text-sm text-gray-600 dark:text-gray-400">
                                        {new Date(log.timestamp).toLocaleString(
                                          "en-US",
                                          {
                                            year: "numeric",
                                            month: "long",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          }
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      Active
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Card content */}
                              <div className="p-6">
                                {/* Conditional rendering based on action type */}
                                {log.action_type === "Ticket Created" &&
                                  log.details && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                                      <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-3 flex items-center">
                                        <FileText className="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" />
                                        Ticket Details
                                      </h4>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                        {log.details.status && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Status:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.details.status}
                                            </span>
                                          </div>
                                        )}
                                        {log.details.priority && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Priority:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.details.priority}
                                            </span>
                                          </div>
                                        )}

                                        {log.details.tracker && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Tracker:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.details.tracker}
                                            </span>
                                          </div>
                                        )}
                                        {log.new_state &&
                                          log.new_state.description && (
                                            <div className="md:col-span-2">
                                              <span className="text-blue-600 dark:text-blue-400 font-medium">
                                                Description:
                                              </span>
                                              <div className="mt-1 text-blue-900 dark:text-blue-100 whitespace-pre-wrap leading-relaxed">
                                                {log.new_state.description}
                                              </div>
                                            </div>
                                          )}
                                      </div>
                                    </div>
                                  )}

                                {log.action_type === "Ticket Updated" &&
                                  log.new_state && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                                      <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-3 flex items-center">
                                        <FileText className="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" />
                                        Current Ticket Information
                                      </h4>
                                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-sm">
                                        {/* Status */}
                                        {log.new_state.status && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Status:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.new_state.status}
                                            </span>
                                          </div>
                                        )}

                                        {/* Priority */}
                                        {log.new_state.priority && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Priority:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.new_state.priority}
                                            </span>
                                          </div>
                                        )}

                                        {/* Progress */}
                                        {log.new_state.percent_done && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Progress:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.new_state.percent_done}
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                      {/* Description - Spans all 3 columns */}
                                      {log.new_state.description && (
                                        <div className="flex items-center space-x-2 mt-2">
                                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                                            Description:
                                          </span>
                                          <div className="mt-1 text-blue-900 dark:text-blue-100 whitespace-pre-wrap leading-relaxed">
                                            {log.new_state.description}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                {/* For other action types, show generic details */}
                                {log.action_type !== "Ticket Created" &&
                                  log.action_type !== "Ticket Updated" &&
                                  log.details && (
                                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                                        <FileText className="w-4 h-4 mr-2 text-gray-600 dark:text-gray-400" />
                                        Action Details
                                      </h4>
                                      <div className="space-y-2">
                                        {Object.entries(log.details).map(
                                          ([key, value]) => (
                                            <div
                                              key={key}
                                              className="flex justify-between items-center"
                                            >
                                              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 capitalize">
                                                {key.replace(/_/g, " ")}:
                                              </span>
                                              <span className="text-sm text-gray-900 dark:text-white">
                                                {typeof value === "string"
                                                  ? value
                                                  : typeof value === "object"
                                                    ? JSON.stringify(value)
                                                    : String(value)}
                                              </span>
                                            </div>
                                          )
                                        )}
                                      </div>
                                    </div>
                                  )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 flex items-center justify-center shadow-lg">
                        <Clock className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                        <div className="w-4 h-4 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                      </div>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-white">
                      No Activity Found
                    </h3>

                    
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }
);

EditTicketModal.displayName = "EditTicketModal";

const TicketingDashboard = () => {
  const { selectedPackage, isPackageLoading } = usePackage();
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Ticket overview state
  const [ticketOverview, setTicketOverview] = useState<any>(null);
  const [isLoadingOverview, setIsLoadingOverview] = useState(false);

  // Fetch projects from API
  const projectsApi = useFetchProjects();
  const [projects, setProjects] = useState<string[]>([]);
  const isLoadingProjects =
    projectsApi.type === "mutation" ? projectsApi.loading : false;
  const projectsError =
    projectsApi.type === "mutation" ? projectsApi.result.error : null;
  const hasCalledApi = React.useRef(false);

  // Fetch tickets from API
  const ticketsApi = useGetTickets(currentPage, itemsPerPage);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const isLoadingTickets = isInitialLoading || ticketsApi.loading;
  const ticketsError =
    ticketsApi.type === "mutation" ? ticketsApi.result.error : null;

  // Fetch users from API
  const usersApi = useFetchUsers();
  const [users, setUsers] = useState<ApiUser[]>([]);
  const isLoadingUsers = usersApi.type === "query" ? usersApi.loading : false;
  const usersError = usersApi.type === "query" ? usersApi.result.error : null;

  // Fetch status options from API
  const statusApi = useFetchStatusOptions();
  const [statusOptions, setStatusOptions] = useState<StatusOption[]>([]);
  const isLoadingStatus = statusApi.type === "query" ? statusApi.loading : false;
  const statusError = statusApi.type === "query" ? statusApi.result.error : null;

  // Get ticket by ID state
  const [editingTicketId, setEditingTicketId] = useState<string | null>(null);
  const [isLoadingTicketById, setIsLoadingTicketById] = useState(false);

  // Ticket log state
  const [selectedTicketLogs, setSelectedTicketLogs] = useState<TicketLogData[]>(
    []
  );

  // Ticket overview API
  const ticketOverviewApi = useTicketOverview();


  const refetchTickets = useCallback(async () => {
    if (
      ticketsApi.type === "mutation" &&
      ticketsApi.trigger &&
      selectedPackage
    ) {
      try {
        const data = await ticketsApi.trigger({
          page_number: currentPage,
          record_limit: itemsPerPage,
          project: selectedPackage,
          sub_projects_of: "BS Investment Scam",
          ticket_tracker: "Support",
        });
        
        // Handle the response data and update state
        if (data && typeof data === "object") {
          const response = data as TicketsResponse;
          const ticketsData = response.result.data || [];
          const transformedTickets = ticketsData.map(
            (apiTicket: TicketData): Ticket => {
              return {
                id: apiTicket.ticket_id,
                title: apiTicket.subject,
                description: apiTicket.description,
                environment: `${apiTicket.project} / ${apiTicket.category}`,
                project: apiTicket.project,
                status: apiTicket.status,
                priority: apiTicket.priority,
                author_name: apiTicket.author_name,
                caller: apiTicket.author_name,
                assignee: apiTicket.assignee,
                lastUpdated: new Date(apiTicket.created_at).toLocaleString(),
                createdAt: new Date(apiTicket.created_at).toLocaleString(),
                eta:
                  !apiTicket.estimate_time ||
                  apiTicket.estimate_time === 0 ||
                  String(apiTicket.estimate_time) === "NA"
                    ? "NA"
                    : `${apiTicket.estimate_time} hours`,
                diagnosis: `${apiTicket.percent_done} complete`,
                attachments: 0, // API doesn't provide this yet
                tags: [], // API doesn't provide this yet
                percent_done: apiTicket.percent_done,
                start_date: apiTicket.start_date,
                due_date: apiTicket.due_date,
                comments: [], // API doesn't provide this yet
                activityHistory: [
                  {
                    id: Date.now().toString(),
                    type: "ticket_created" as const,
                    description: `Ticket created by ${apiTicket.author_name}`,
                    author: apiTicket.author_name,
                    timestamp: new Date(
                      apiTicket.created_at
                    ).toLocaleString(),
                    metadata: {
                      project: apiTicket.project,
                      tracker: apiTicket.tracker,
                      category: apiTicket.category,
                    },
                  },
                ],
              };
            }
          );
          setTickets(transformedTickets);
          setTotalRecords(response.result.total_records);
          setTotalPages(response.result.total_pages);
        }
      } catch (e) {
        // swallow; page effect will handle toasts
      }
    }
  }, [ticketsApi, currentPage, itemsPerPage, selectedPackage]);

  // Helper to refetch ticket overview with current filters
  const refetchTicketOverview = useCallback(async () => {
    if (
      ticketOverviewApi.type === "mutation" &&
      ticketOverviewApi.trigger &&
      selectedPackage
    ) {
      try {
        
        const data = await ticketOverviewApi.trigger({ 
          project: selectedPackage, 
          ticket_tracker: "Support", 
          project_id: "BS_Investment_Scam" + "_" + selectedPackage 
        });
        
        // Handle the response data and update state
        if (data && data.result) {
          setTicketOverview(data.result);
        }
      } catch (e) {
        // swallow; page effect will handle toasts
      }
    }
  }, [ticketOverviewApi, selectedPackage]);

  // Fetch ticket overview data
  useEffect(() => {
    if (ticketOverviewApi.type === "mutation" && ticketOverviewApi.trigger && selectedPackage) {
      setIsLoadingOverview(true);
      const trigger = ticketOverviewApi.trigger;
      trigger({ project: selectedPackage, ticket_tracker:"Support",project_id:"BS_Investment_Scam"+"_"+selectedPackage })
        .then((data: any) => {
          if (data && data.result) {
            setTicketOverview(data.result);
          }
        })
        .catch((error: unknown) => {
          setToastData({
            type: "error",
            title: "Failed to load ticket overview",
            description:
              "Unable to fetch ticket overview data. Please try again later.",
            variant: "destructive",
          });
        })
        .finally(() => {
          setIsLoadingOverview(false);
        });
    }
  }, [selectedPackage]);

  // Trigger the POST request when component mounts (only once)
  // Using empty dependency array and ref to prevent continuous API calls
  useEffect(() => {
    if (
      !hasCalledApi.current &&
      projectsApi.type === "mutation" &&
      projectsApi.trigger
    ) {
      hasCalledApi.current = true;
      const trigger = projectsApi.trigger;
      trigger({ product_name: "Tickr" })
        .then((data: unknown) => {
          // Handle both string and object responses
          let projectNames: string[] = [];
          if (Array.isArray(data)) {
            projectNames = data
              .map((item: any) => {
                if (typeof item === "string") {
                  return item;
                } else if (
                  item &&
                  typeof item === "object" &&
                  item.PackageName
                ) {
                  return item.PackageName;
                }
                return null;
              })
              .filter(Boolean);
          }
          setProjects(projectNames);
        })
        .catch((error: unknown) => {
          setToastData({
            type: "error",
            title: "Failed to load projects",
            description:
              "Unable to fetch project options. Please try again later.",
            variant: "default",
          });
        });
    }
  }, []);

  // Trigger tickets API call when component mounts or pagination changes
  useEffect(() => {
    if (selectedPackage) {
      // When selectedPackage becomes available, set initial loading to false
      setIsInitialLoading(false);
      
      if (ticketsApi.type === "mutation" && ticketsApi.trigger) {
        const trigger = ticketsApi.trigger;
        trigger({
          page_number: currentPage,
          record_limit: itemsPerPage,
          project: selectedPackage,
          sub_projects_of:"BS Investment Scam",
          ticket_tracker:"Support"
          
        })
          .then((data: unknown) => {
            // Handle the response data
            if (data && typeof data === "object") {
              const response = data as TicketsResponse;
              const ticketsData = response.result.data || [];
              const transformedTickets = ticketsData.map(
                (apiTicket: TicketData): Ticket => {
                  return {
                    id: apiTicket.ticket_id,
                    title: apiTicket.subject,
                    description: apiTicket.description,
                    environment: `${apiTicket.project} / ${apiTicket.category}`,
                    project: apiTicket.project,
                    status: apiTicket.status,
                    priority: apiTicket.priority,
                    author_name: apiTicket.author_name,
                    caller: apiTicket.author_name,
                    assignee: apiTicket.assignee,
                    lastUpdated: new Date(apiTicket.created_at).toLocaleString(),
                    createdAt: new Date(apiTicket.created_at).toLocaleString(),
                    eta:
                      !apiTicket.estimate_time ||
                      apiTicket.estimate_time === 0 ||
                      String(apiTicket.estimate_time) === "NA"
                        ? "NA"
                        : `${apiTicket.estimate_time} hours`,
                    diagnosis: `${apiTicket.percent_done} complete`,
                    attachments: 0, // API doesn't provide this yet
                    tags: [], // API doesn't provide this yet
                    percent_done: apiTicket.percent_done,
                    start_date: apiTicket.start_date,
                    due_date: apiTicket.due_date,
                    comments: [], // API doesn't provide this yet
                    activityHistory: [
                      {
                        id: Date.now().toString(),
                        type: "ticket_created" as const,
                        description: `Ticket created by ${apiTicket.author_name}`,
                        author: apiTicket.author_name,
                        timestamp: new Date(
                          apiTicket.created_at
                        ).toLocaleString(),
                        metadata: {
                          project: apiTicket.project,
                          tracker: apiTicket.tracker,
                          category: apiTicket.category,
                        },
                      },
                    ],
                  };
                }
              );
              setTickets(transformedTickets);
              setTotalRecords(response.result.total_records);
              setTotalPages(response.result.total_pages);
            }
          })
          .catch((error: unknown) => {
            setToastData({
              type: "error",
              title: "Failed to load tickets",
              description: "Unable to fetch tickets. Please try again later.",
              variant: "default",
            });
          });
      }
    } else {
      // If no selectedPackage is available, keep showing loading until it's available
      setIsInitialLoading(true);
    }
  }, [currentPage, itemsPerPage, selectedPackage]);

  // Show error toast if projects fail to load
  useEffect(() => {
    if (projectsError) {
      setToastData({
        type: "error",
        title: "Failed to load projects",
        description: "Unable to fetch project options. Please try again later.",
        variant: "default",
      });
    }
  }, [projectsError]);

  // Show error toast if users fail to load
  useEffect(() => {
    if (usersError) {
      setToastData({
        type: "error",
        title: "Failed to load users",
        description: "Unable to fetch user options. Please try again later.",
        variant: "default",
      });
    }
  }, [usersError]);

  const [toastData, setToastData] = useState<{
    type: ToastType;
    title: string;
    description?: string;
    variant?: "default" | "destructive" | null;
  } | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);

  // Create ticket form state
  const [createForm, setCreateForm] = useState<CreateTicketForm>({
    project: "",
    tracker: "Bug",
    subject: "",
    description: "",
    status: "new",
    priority: "Normal",
    assignee: "",
    category: "",
    start_date: new Date().toISOString().slice(0, 16), // Set to today's date and time
    due_date: new Date().toISOString().split('T')[0], // Set to today's date
    estimate_time: 0,
    percent_done: "0%",
    file_path: "",
    file_url: "",
  });

  // Add validation state
  const [createFormErrors, setCreateFormErrors] = useState<CreateTicketFormErrors>({});
  const [editFormErrors, setEditFormErrors] = useState<EditTicketFormErrors>({});

  // Validation functions
  const validateCreateForm = (): boolean => {
    const errors: CreateTicketFormErrors = {};
    
    if (!createForm.project?.trim()) {
      errors.project = "Package is required";
    }
    if (!createForm.tracker?.trim()) {
      errors.tracker = "Tracker is required";
    }
    if (!createForm.subject?.trim()) {
      errors.subject = "Subject is required";
    }
    if (!createForm.description?.trim()) {
      errors.description = "Description is required";
    }
    if (!createForm.status?.trim()) {
      errors.status = "Status is required";
    }
    if (!createForm.priority?.trim()) {
      errors.priority = "Priority is required";
    }
    if (!createForm.assignee?.trim()) {
      errors.assignee = "Assignee is required";
    }
    
    // Enhanced due date validation
    if (!createForm.due_date?.trim()) {
      errors.due_date = "Due date is required";
    } else {
      const dueDate = new Date(createForm.due_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Reset time to start of day for comparison
      
      if (isNaN(dueDate.getTime())) {
        errors.due_date = "Please enter a valid date";
      } else if (dueDate < today) {
        errors.due_date = "Due date cannot be in the past";
      }
    }
    
    if (createForm.estimate_time === undefined || createForm.estimate_time <= 0) {
      errors.estimate_time = "Estimate time must be greater than 0";
    }
    if (!createForm.percent_done?.trim()) {
      errors.percent_done = "Percent done is required";
    }
    // if (!createForm.file_path?.trim()) {
    //   errors.file_path = "File upload is required";
    // }
    
    setCreateFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateEditForm = (): boolean => {
    const errors: EditTicketFormErrors = {};
    
    if (!editForm.project?.trim()) {
      errors.project = "Package is required";
    }
    if (!editForm.tracker?.trim()) {
      errors.tracker = "Tracker is required";
    }
    if (!editForm.subject?.trim()) {
      errors.subject = "Subject is required";
    }
    if (!editForm.description?.trim()) {
      errors.description = "Description is required";
    }
    if (!editForm.status?.trim()) {
      errors.status = "Status is required";
    }
    if (!editForm.priority?.trim()) {
      errors.priority = "Priority is required";
    }
    // Assignee is optional for updates since the field is not shown in edit modal
    // if (!editForm.assignee?.trim()) {
    //   errors.assignee = "Assignee is required";
    // }
    
    // Enhanced due date validation for editing
    if (!editForm.due_date?.trim()) {
      errors.due_date = "Due date is required";
    } else {
      const dueDate = new Date(editForm.due_date);
      
      if (isNaN(dueDate.getTime())) {
        errors.due_date = "Please enter a valid date";
      }
      // Remove the past date validation for editing - allow existing past dates to be preserved
    }
    
    if (editForm.estimate_time === undefined || editForm.estimate_time <= 0) {
      errors.estimate_time = "Estimate time must be greater than 0";
    }
    if (!editForm.percent_done?.trim()) {
      errors.percent_done = "Percent done is required";
    }
    if (!editForm.file_path?.trim()) {
      errors.file_path = "File upload is required";
    }
    
    setEditFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Clear validation errors when form changes
  const clearCreateFormErrors = () => {
    setCreateFormErrors({});
  };

  const clearEditFormErrors = () => {
    setEditFormErrors({});
  };

  // Users API will be called automatically since it's a query
  useEffect(() => {
    if (usersApi.type === "query" && usersApi.result.data) {
      const response = usersApi.result.data as { data: ApiUser[] };
      const usersData = response.data || [];
      setUsers(usersData);

      // Set the first user as default assignee if users are loaded
      if (usersData?.length > 0) {
        const firstUser = usersData[0];
        const assigneeEmail =
          typeof firstUser === "string" ? firstUser : firstUser?.email;
        setCreateForm((prev) => ({ ...prev, assignee: assigneeEmail }));
      }
    }
  }, [usersApi.result.data]);

  // Status API will be called automatically since it's a query
  useEffect(() => {
    if (statusApi.type === "query" && statusApi.result.data) {
      const response = statusApi.result.data as StatusListingResponse;
      const statusList = response.result?.status_list || [];
      
      // Transform the status list into the expected format
      const transformedStatusOptions: StatusOption[] = statusList.map(status => ({
        value: status, // Keep original format from API (e.g., "in progress")
        label: status.charAt(0).toUpperCase() + status.slice(1) // Capitalize first letter for display
      }));
      
      setStatusOptions(transformedStatusOptions);
    } else if (statusApi.type === "query" && statusApi.result.error) {
      // Fallback status options in case API fails
      const fallbackStatusOptions: StatusOption[] = [
        { value: "new", label: "New" },
        { value: "open", label: "Open" },
        { value: "in progress", label: "In progress" },
        { value: "resolved", label: "Resolved" },
        { value: "closed", label: "Closed" },
        { value: "cancelled", label: "Cancelled" },
      ];
      setStatusOptions(fallbackStatusOptions);
    }
  }, [statusApi.result.data, statusApi.result.error]);

  // Handle users API errors
  useEffect(() => {
    if (usersApi.type === "query" && usersApi.result.error) {
      setToastData({
        type: "error",
        title: "Failed to load users",
        description: "Unable to fetch user options. Please try again later.",
        variant: "default",
      });
    }
  }, [usersApi.type === "query" ? usersApi.result.error : null]);

  // Handle status API errors
  useEffect(() => {
    if (statusApi.type === "query" && statusApi.result.error) {
      setToastData({
        type: "error",
        title: "Failed to load status options",
        description: "Unable to fetch status options. Please try again later.",
        variant: "default",
      });
    }
  }, [statusApi.type === "query" ? statusApi.result.error : null]);

  // Handle projects API errors
  useEffect(() => {
    if (projectsApi.type === "mutation" && projectsApi.result.error) {
      setToastData({
        type: "error",
        title: "Failed to load projects",
        description: "Unable to fetch project options. Please try again later.",
        variant: "default",
      });
    }
  }, [projectsApi.type === "mutation" ? projectsApi.result.error : null]);

  // Update project when projects are loaded
  useEffect(() => {
    if (projects?.length > 0 && !createForm?.project) {
      const firstProject = projects[0];
     
      // Ensure firstProject is a string
      if (typeof firstProject === "string") {
        setCreateForm((prev) => ({ ...prev, project: firstProject }));
      } 
    }
  }, [projects, createForm?.project]);

  // Edit ticket form state
  const [editForm, setEditForm] = useState<CreateTicketForm>({
    project: "",
    tracker: "Bug",
    subject: "",
    description: "",
    status: "new",
    priority: "Normal",
    assignee: "",
    category: "",
    start_date: new Date().toISOString().slice(0, 16), // Set to today's date and time
    due_date: "",
    estimate_time: 0,
    percent_done: "0%",
    file_path: "",
    file_url: "",
  });

  // New comment state
  const [newComment, setNewComment] = useState("");
  const [activeTab, setActiveTab] = useState("details");

  // Clear toast data after it's shown
  useEffect(() => {
    if (toastData) {
      const timer = setTimeout(() => {
        setToastData(null);
      }, 5000); // Clear after 5 seconds
      return () => clearTimeout(timer);
    }
  }, [toastData]);

  // Show error toast if tickets fail to load
  useEffect(() => {
    if (ticketsError) {
      setToastData({
        type: "error",
        title: "Failed to load tickets",
        description: "Unable to fetch tickets. Please try again later.",
        variant: "default",
      });
    }
  }, [ticketsError]);

  // Summary statistics
  const stats = useMemo(() => {
    // Use ticket overview data if available, otherwise fallback to tickets data
    if (ticketOverview) {
      return {
        total: ticketOverview.total_records || 0,
        active: ticketOverview.active || 0,
        closed: ticketOverview.closed || 0,
        completionRate: ticketOverview.percentage?.closed || 0,
        new: 0, // Not provided in overview
        open: 0, // Not provided in overview
        inProgress: ticketOverview.active_breakdown?.in_progress || 0,
        unassigned: 0, // Not provided in overview
        // Additional data from overview
        activeBreakdown: ticketOverview.active_breakdown || {},
        closedBreakdown: ticketOverview.closed_breakdown || {},
        percentage: ticketOverview.percentage || {},
      };
    }

    // Fallback to tickets data
    const total = tickets.length;
    const active = tickets.filter(
      (t) => !["closed", "cancelled", "resolved"].includes(t.status)
    ).length;
    const closed = tickets.filter((t) => t.status === "closed").length;
    const resolved = tickets.filter((t) => t.status === "resolved").length;
    const completionRate =
      total > 0 ? Math.round(((closed + resolved) / total) * 100) : 0;

    return {
      total: tickets.length,
      active,
      closed: closed + resolved,
      completionRate,
      new: tickets.filter((t) => t.status === "new").length,
      open: tickets.filter((t) => t.status === "open").length,
      inProgress: tickets.filter((t) => t.status === "in_progress").length,
      unassigned: tickets.filter((t) => !t.assignee).length,
    };
  }, [tickets, ticketOverview]);
  //ststus mapping
  const statusMap: Record<string, "raised" | "new" | "closed" | "resolved"> = {
    raised: "raised",
    new: "new",
    close: "closed",
    closed: "closed",
    resolved: "resolved",
  };

  const statusColors = {
    raised:
      "bg-orange-500 text-white hover:bg-orange-600 transition-colors duration-200",
    new: "bg-blue-500 text-white hover:bg-blue-600 transition-colors duration-200",
    closed:
      "bg-red-500 text-white hover:bg-red-600 transition-colors duration-200",
    resolved:
      "bg-green-500 text-white hover:bg-green-600 transition-colors duration-200",
  };

  const assigneeColors = {
    assigned:
      "bg-purple-500 text-white hover:bg-purple-600 transition-colors duration-200",
    unassigned:
      "bg-gray-500 text-white hover:bg-gray-600 transition-colors duration-200",
  };

  const normalizeStatus = (status: string): keyof typeof statusColors => {
    const key = status.trim()?.toLowerCase();
    return statusMap[key] || "new"; // default fallback to 'new'
  };

  const getAssigneeColor = (assignee: string | undefined) => {
    return assignee && assignee !== "Unassigned"
      ? assigneeColors.assigned
      : assigneeColors.unassigned;
  };

  const getStatusColor = (status: string) =>
    statusColors[normalizeStatus(status)];
 

  const getStatusIcon = (status: string) => {
    const normalizedStatus = normalizeStatus(status);
    switch (normalizedStatus) {
      case 'raised':
        return <TrendingUp className="w-3 h-3" />;
      case 'new':
        return <File className="w-3 h-3" />;
      case 'closed':
        return <CircleX className="w-3 h-3" />;
      case 'resolved':
        return <CheckCircleIcon size={14} />;
      default:
        return <File className="w-3 h-3" />;
    }
  };

  // Filter tickets
  const filteredTickets = useMemo(() => {
    return tickets?.filter((ticket) => {
      const matchesSearch =
        ticket?.title?.toLowerCase().includes(searchTerm?.toLowerCase() || "") ||
        ticket?.id?.toLowerCase().includes(searchTerm?.toLowerCase() || "") ||
        ticket?.caller?.toLowerCase().includes(searchTerm?.toLowerCase() || "") ||
        ticket?.author_name?.toLowerCase().includes(searchTerm?.toLowerCase() || "") ||
        ticket?.description?.toLowerCase().includes(searchTerm?.toLowerCase() || "");

      const matchesStatus =
        filterStatus === "all" || ticket?.status === filterStatus;
      const matchesPriority =
        filterPriority === "all" || ticket?.priority === filterPriority;

      return matchesSearch && matchesStatus && matchesPriority;
    }) || [];
  }, [tickets, searchTerm, filterStatus, filterPriority]);

  // Use API data directly since pagination is handled by the backend
  const paginatedTickets = useMemo(() => {
    return filteredTickets;
  }, [filteredTickets]);

  // Handle page change
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Handle items per page change
  const handleLimitChange = (limit: number) => {
    setItemsPerPage(limit);
    setCurrentPage(1); // Reset to first page when changing limit
  };

  // Create ticket API hook
  const createTicketMutation = useCreateTicket();

  // Update ticket API hook - will be recreated when editingTicketId changes
  const updateTicketMutation = useUpdateTicket(editingTicketId || "");

  // Type guard to check if it's a mutation
  const isMutation = createTicketMutation.type === "mutation";
  const isUpdateMutation = updateTicketMutation.type === "mutation";

  // Handle create ticket
  const handleCreateTicket = useCallback(async () => {
    // Use the new validation function
    if (!validateCreateForm()) {
      return; // Validation failed, errors are already set
    }

    // Create the payload structure exactly as required
    const ticketPayload: CreateTicketRequest = {
      project: createForm.project,
      tracker: createForm.tracker,
      subject: createForm.subject,
      description: createForm.description,
      status: createForm.status,
      priority: createForm.priority,
      // assignee: createForm.assignee,
      category: createForm.category || "BS_Investment_Scam_Support",
      start_date: createForm.start_date,
      due_date: createForm.due_date,
      estimate_time: createForm.estimate_time,
      percent_done: createForm.percent_done,
      sub_projects_of: "BS Investment Scam",
      ticket_tracker:"Support",
      file_path: createForm.file_path,
      file_url: createForm.file_url,
    };

    try {
      // Check if it's a mutation and has trigger
      if (isMutation && createTicketMutation.trigger) {
        const response = await createTicketMutation.trigger(ticketPayload);

        // Find assignee display name
        const findUserDisplayName = (email: string) => {
          if (!email) return undefined;
          const user = users.find((u) => u.email === email);
          return user ? user.name || user.email : email;
        };

        // Create a local ticket for display using the API response
        const newTicket: Ticket = {
          id: response.ticket_id,
          title: createForm.subject,
          description: createForm.description,
          environment: `${createForm.project} / ${createForm.category}`,
          project: createForm.project,
          status: createForm.status,
          priority: createForm.priority,
          author_name: "Current User",
          caller: "Current User",
          assignee: findUserDisplayName(createForm.assignee),
          lastUpdated: new Date().toLocaleString(),
          createdAt: new Date().toLocaleString(),
          eta: `${createForm.estimate_time} hours`,
          diagnosis: `${createForm.percent_done} complete`,
          attachments: 0,
          tags: [],
          comments: [],
          activityHistory: [
            {
              id: Date.now().toString(),
              type: "ticket_created",
              description: "Ticket created",
              author: "Current User",
              timestamp: new Date().toLocaleString(),
              metadata: {
                project: createForm.project,
                tracker: createForm.tracker,
                category: createForm.category,
              },
            },
          ],
        };

        setTickets((prev) => [newTicket, ...prev]);
        setCreateForm({
          project: "Identity Scan",
          tracker: "Bug",
          subject: "",
          description: "",
          status: "new",
          priority: "Normal",
          assignee: users?.length > 0 ? users[0]?.email : "",
          category: "BS_Investment_Scam_Support",
          start_date: new Date().toISOString().slice(0, 16), // Set to today's date and time
          due_date: "",
          estimate_time: 0,
          percent_done: "0%",
          file_path: "",
          file_url: "",
        });
        setIsCreateModalOpen(false);

        // Show dynamic success message based on API response
        setToastData({
          type: "success",
          title: "Success",
          description: response.message || "Ticket created successfully!",
          variant: "default",
        });
        
        refetchTickets();
        refetchTicketOverview();
      } else {
        throw new Error("Mutation not available");
      }
    } catch (error: any) {
      setToastData({
        type: "error",
        title: error?.response?.data?.title || "Error",
        description:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to create ticket. Please try again.",
        variant: "default",
      });
    }
  }, [createForm, createTicketMutation, isMutation]);

  // Helper function to add activity to ticket
  const addActivityToTicket = (
    ticketId: string,
    activity: {
      type:
        | "status_change"
        | "priority_change"
        | "assignee_change"
        | "comment_added"
        | "ticket_created"
        | "ticket_updated"
        | "attachment_added";
      description: string;
      author: string;
      oldValue?: string;
      newValue?: string;
      metadata?: Record<string, any>;
    }
  ) => {
    const newActivity = {
      id: Date.now().toString(),
      timestamp: new Date().toLocaleString(),
      ...activity,
    };

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              activityHistory: [...(ticket.activityHistory || []), newActivity],
              lastUpdated: new Date().toLocaleString(),
            }
          : ticket
      )
    );
  };

  // Handle status change
  const handleStatusChange = (
    ticketId: string,
    newStatus: Ticket["status"]
  ) => {
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) return;

    const oldStatus = ticket.status;

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              status: newStatus,
              lastUpdated: new Date().toLocaleString(),
            }
          : ticket
      )
    );

    // Add activity history
    addActivityToTicket(ticketId, {
      type: "status_change",
      description: `Status changed from ${oldStatus} to ${newStatus}`,
      author: "Current User",
      oldValue: oldStatus,
      newValue: newStatus,
    });
  };

  // Handle assignee change
  const handleAssigneeChange = (ticketId: string, newAssignee: string) => {
    const ticket = tickets.find((t) => t.id === ticketId);
    if (!ticket) return;

    const oldAssignee = ticket.assignee || "Unassigned";

    // Find user name from email for display
    const findUserDisplayName = (email: string) => {
      if (!email) return "Unassigned";
      const user = users.find((u) => u.email === email);
      return user ? user.name || user.email : email;
    };

    const oldAssigneeDisplay = findUserDisplayName(oldAssignee);
    const newAssigneeDisplay = findUserDisplayName(newAssignee);

    setTickets((prev) =>
      prev.map((ticket) =>
        ticket.id === ticketId
          ? {
              ...ticket,
              assignee: newAssignee || undefined,
              lastUpdated: new Date().toLocaleString(),
            }
          : ticket
      )
    );

    // Add activity history for reassignment
    addActivityToTicket(ticketId, {
      type: "assignee_change",
      description: `Ticket reassigned from ${oldAssigneeDisplay} to ${newAssigneeDisplay}`,
      author: "Current User",
      oldValue: oldAssigneeDisplay,
      newValue: newAssigneeDisplay,
    });
  };

  // Handle ticket deletion
  const handleDeleteTicket = (ticketId: string) => {
    const ticketToDelete = tickets.find((ticket) => ticket.id === ticketId);
    if (confirm("Are you sure you want to delete this ticket?")) {
      setTickets((prev) => prev.filter((ticket) => ticket.id !== ticketId));
      setToastData({
        type: "success",
        title: "Success",
        description: `Ticket "${ticketToDelete?.title || ticketId}" deleted successfully!`,
        variant: "default",
      });
    }
  };


  // Get ticket log API hook - will automatically fetch when currentTicketId changes
  const [currentTicketId, setCurrentTicketId] = useState<string | null>(null);
  const ticketLogApi = useGetTicketLog(currentTicketId || undefined);


  // Note: Removed automatic refetch to prevent double modal opening
  // The refetch is now handled manually in handleViewTicket

  // Effect to handle ticket log data when it changes
  useEffect(() => {
    if (ticketLogApi.type === "query" && ticketLogApi.result.data && currentTicketId) {
      setSelectedTicketLogs(ticketLogApi.result.data.result || []);
    } else if (ticketLogApi.type === "query" && ticketLogApi.result.error && currentTicketId) {
      setToastData({
        type: "error",
        title: "Error",
        description: "Failed to fetch ticket activity. Please try again.",
        variant: "default",
      });
      setSelectedTicketLogs([]);
    }
  }, [
    ticketLogApi.type === "query" ? ticketLogApi.result.data : null,
    ticketLogApi.type === "query" ? ticketLogApi.result.error : null,
    currentTicketId,
  ]);

    // View ticket details
  const openingViewRef = useRef(false);
  const [isOpeningView, setIsOpeningView] = useState(false);
  const handleViewTicket = useCallback(async (ticket: Ticket) => {
    if (openingViewRef.current || isOpeningView || isViewModalOpen) return; // prevent rapid double open and if modal is already open
    openingViewRef.current = true;
    setIsOpeningView(true);

    // Find the most up-to-date ticket from the local state
    const latestTicket = tickets.find(t => t.id === ticket.id) || ticket;
    setSelectedTicket(latestTicket);
    setActiveTab("activity");

    try {
      // Reset current ticket ID first to ensure fresh API call
      setCurrentTicketId(null);
      
      // Small delay to ensure state is reset
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Set current ticket ID for the API
      setCurrentTicketId(ticket.id);
      
      // Wait a bit for the query to initialize
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // If using query API, manually trigger refetch
      if (ticketLogApi.type === "query" && ticketLogApi.refetch) {
        await ticketLogApi.refetch();
      }
      // If using mutation API, trigger it manually
      else if (ticketLogApi.type === "mutation" && ticketLogApi.trigger) {
        const data: any = await ticketLogApi.trigger({ ticket_id: ticket.id });
        if (data && data.result) {
          setSelectedTicketLogs(data.result || []);
        }
      }
      
      setIsViewModalOpen(true); // open only once, after data is ready
    } catch (error: any) {
      setToastData({
        type: "error",
        title: "Error",
        description: "Failed to fetch ticket activity. Please try again.",
        variant: "default",
      });
      setSelectedTicketLogs([]);
      setIsViewModalOpen(true); // still open to show base info
    } finally {
      setIsOpeningView(false);
      setTimeout(() => { openingViewRef.current = false; }, 300);
    }
  }, [ticketLogApi, tickets]);

  // Close modal handler
  const handleCloseModal = useCallback(() => {
    setIsViewModalOpen(false);
    setSelectedTicket(null);
    setActiveTab("details");
    setNewComment(""); // Clear comment form when closing
    setSelectedTicketLogs([]); // Clear ticket logs when closing
    setCurrentTicketId(null); // Reset current ticket ID when closing modal
    // Reset the opening state to prevent double opening
    openingViewRef.current = false;
    setIsOpeningView(false);
  }, []);

  // Helper function to map API priority values to form values
  const mapPriorityToFormValue = useCallback(
    (priority: string): "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate" => {
      const normalizedPriority = priority.toLowerCase();
      if (normalizedPriority === "high") return "High";
      if (normalizedPriority === "medium") return "Medium";
      if (normalizedPriority === "low") return "Low";
      if (normalizedPriority === "normal") return "Normal";
      if (normalizedPriority === "urgent") return "Urgent";
      if (normalizedPriority === "immediate") return "Immediate";
      return "Normal"; // default fallback
    },
    []
  );

  // Handle edit ticket
  const handleEditTicket = useCallback(
    (ticket: Ticket) => {
      setEditingTicket(ticket);
      setEditingTicketId(ticket.id);
      setCurrentTicketId(ticket.id); // Add this line to fetch ticket logs

      // Immediately populate form with existing ticket data as fallback
      const findUserEmail = (displayName: string | undefined) => {
        if (!displayName) return "unassigned";
        const user = users.find(
          (u) => u.name === displayName || u.email === displayName
        );
        return user ? user.email : "unassigned";
      };

      const initialFormData: CreateTicketForm = {
        project: "Identity Scan", // Default value
        tracker: "Bug", // Default value
        subject: ticket.title,
        description: "",
        status: ticket.status,
        priority: ticket.priority
          ? mapPriorityToFormValue(ticket.priority)
          : "Normal",
        assignee: findUserEmail(ticket.assignee),
        category: "BS_Investment_Scam_Support", // Default value
        start_date: new Date().toISOString().slice(0, 16), // Set to today's date and time
        due_date: "", // Default empty
        estimate_time: 0, // Default value
        percent_done: "0%", // Default value
        file_path: "",
        file_url: "",
      };

      setEditForm(initialFormData);

      setIsEditModalOpen(true);
    },
    [users, mapPriorityToFormValue]
  );

  // Effect to fetch ticket data when editingTicketId changes
  useEffect(() => {

    if (editingTicketId) {
      setIsLoadingTicketById(true);
      const fetchTicketData = async () => {
        try {
          const token = localStorage.getItem("IDToken") || "";
          const url = `${TICKET_API_BASE}/tickets/${editingTicketId}`;

          const response = await fetch(url, {
            method: "GET",
            headers: {
              Authorization: token,
              "Content-Type": "application/json",
            },
          });

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const ticketData = await response.json();


          // Extract the actual ticket data from the response
          const actualTicketData = ticketData.result || ticketData;

          // Find email from display name for editing
          const findUserEmail = (displayName: string | undefined) => {
            if (!displayName) return "unassigned";
            const user = users.find(
              (u) => u.name === displayName || u.email === displayName
            );
            return user ? user.email : "unassigned";
          };

          // Use the fetched data to populate the edit form
          setEditForm({
            project: actualTicketData.project || "Identity Scan",
            tracker: actualTicketData.tracker || "Bug",
            subject: actualTicketData.subject || "",
            description: "",
            status: actualTicketData.status || "new",
            priority: actualTicketData.priority
              ? (mapPriorityToFormValue(actualTicketData.priority) as "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate")
              : "Normal",
            assignee: actualTicketData.assignee || "",
            category: actualTicketData.category || "BS_Investment_Scam_Support",
            start_date: actualTicketData.start_date
              ? actualTicketData.start_date.substring(0, 16)
              : "", // Format for datetime-local input
            due_date: actualTicketData.due_date
              ? actualTicketData.due_date.split('T')[0]
              : "", // Format for date input (YYYY-MM-DD)
            estimate_time: actualTicketData.estimate_time || 0,
            percent_done: actualTicketData.percent_done
              ? actualTicketData.percent_done.includes("%")
                ? actualTicketData.percent_done
                : `${actualTicketData.percent_done}%`
              : "0%",
            file_path: actualTicketData.file_path || "",
            file_url: actualTicketData.file_url || "",
          });
        } catch (error) {
          setToastData({
            type: "error",
            title: "Error",
            description: "Failed to fetch ticket details. Please try again.",
            variant: "default",
          });

          // Fallback to using the ticket data we have
          if (editingTicket) {
            const findUserEmail = (displayName: string | undefined) => {
              if (!displayName) return "unassigned";
              const user = users.find(
                (u) => u.name === displayName || u.email === displayName
              );
              return user ? user.email : "unassigned";
            };

            setEditForm({
              project: editingTicket.project,
              tracker: "Bug",
              subject: editingTicket.title,
              description: "",
              status: editingTicket.status,
              priority: editingTicket.priority
                ? (mapPriorityToFormValue(editingTicket.priority) as "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate")
                : "Normal",
              assignee: findUserEmail(editingTicket.assignee),
              category: "BS_Investment_Scam_Support",
              start_date: new Date().toISOString().slice(0, 16), // Set to today's date and time
              due_date: editingTicket.due_date
                ? editingTicket.due_date.split('T')[0]
                : "", // Format for date input (YYYY-MM-DD)
              estimate_time: 0,
              percent_done: "0%",
              file_path: "",
              file_url: "",
            });
          }
        } finally {
          setIsLoadingTicketById(false);
        }
      };

      fetchTicketData();
    }
  }, [editingTicketId, users, editingTicket, mapPriorityToFormValue]);

  // Handle update ticket
  const handleUpdateTicket = useCallback(async () => {
    if (!editingTicket) {
      return;
    }

    // Use the new validation function
    if (!validateEditForm()) {
      return; // Validation failed, errors are already set
    }


    const oldTicket = tickets.find((t) => t.id === editingTicket.id);
    if (!oldTicket) return;

     // Extract project_id from ticket logs
     const getProjectIdFromLogs = () => {
      if (selectedTicketLogs && selectedTicketLogs.length > 0) {
        // Find the ticket creation log to get the project_id
        const creationLog = selectedTicketLogs.find(
          (log) => log.action_type === "Ticket Created"
        );
        if (creationLog && creationLog.new_state && creationLog.new_state.project_id) {
          return creationLog.new_state.project_id;
        }
        // Fallback to any log that has project_id in new_state
        for (const log of selectedTicketLogs) {
          if (log.new_state && log.new_state.project_id) {
            return log.new_state.project_id;
          }
        }
      }
      return "NA"; // Default fallback
    };

    // Create the payload structure exactly as required for update
    const ticketPayload: CreateTicketRequest = {
      project: editForm.project,
      tracker: editForm.tracker,
      subject: editForm.subject,
      description: editForm.description,
      status: editForm.status,
      priority: editForm.priority,
      // assignee: editForm.assignee,
      category: editForm.category || "BS_Investment_Scam_Support",
      start_date: editForm.start_date,
      due_date: editForm.due_date,
      estimate_time: editForm.estimate_time,
      percent_done: editForm.percent_done,
      sub_projects_of: "BS Investment Scam",
      project_id: getProjectIdFromLogs(), // Include project_id in update API
      file_path: editForm.file_path,
      file_url: editForm.file_url,
    };

    try {
      // Check if it's a mutation and has trigger
      if (isUpdateMutation && updateTicketMutation.trigger) {
        const response = await updateTicketMutation.trigger(ticketPayload);

        // Find assignee display name
        const findUserDisplayName = (email: string) => {
          if (!email) return undefined;
          const user = users.find((u) => u.email === email);
          return user ? user.name || user.email : email;
        };

        // Update the local ticket data
        setTickets((prev) => {
          const updatedTickets = prev.map((ticket) =>
            ticket.id === editingTicket.id
              ? {
                  ...ticket,
                  title: editForm.subject,
                  description: editForm.description,
                  status: editForm.status,
                  priority: editForm.priority,
                  author_name: "Current User",
                  caller: "Current User",
                  assignee: findUserDisplayName(editForm.assignee),
                  lastUpdated: new Date().toLocaleString(),
                  // Update other fields that might have changed
                  percent_done: editForm.percent_done,
                  due_date: editForm.due_date,
                  eta: editForm.estimate_time > 0 ? `${editForm.estimate_time} hours` : "NA",
                }
              : ticket
          );
          return updatedTickets;
        });

        // Add activity history for ticket update
        addActivityToTicket(editingTicket.id, {
          type: "ticket_updated",
          description: "Ticket details updated",
          author: "Current User",
          metadata: {
            changes: {
              title:
                oldTicket.title !== editForm.subject
                  ? { old: oldTicket.title, new: editForm.subject }
                  : undefined,
              description:
                oldTicket.description !== editForm.description
                  ? {
                      old: oldTicket.description.substring(0, 50),
                      new: editForm.description.substring(0, 50),
                    }
                  : undefined,
              status:
                oldTicket.status !== editForm.status
                  ? { old: oldTicket.status, new: editForm.status }
                  : undefined,
              priority:
                oldTicket.priority !== editForm.priority
                  ? { old: oldTicket.priority, new: editForm.priority }
                  : undefined,
              assignee:
                oldTicket.assignee !== findUserDisplayName(editForm.assignee)
                  ? {
                      old: oldTicket.assignee || "Unassigned",
                      new:
                        findUserDisplayName(editForm.assignee) || "Unassigned",
                    }
                  : undefined,
            },
          },
        });

        setEditForm({
          project: "Identity Scan",
          tracker: "Bug",
          subject: "",
          description: "",
          status: "new",
          priority: "Normal",
          assignee: users.length > 0 ? users[0].email : "",
          category: "BS_Investment_Scam_Support",
          start_date: new Date().toISOString().slice(0, 16), // Set to today's date and time
          due_date: "",
          estimate_time: 0,
          percent_done: "0%",
          file_path: "",
          file_url: "",
        });
        setEditingTicket(null);
        setIsEditModalOpen(false);
        setCurrentTicketId(null); 

        setToastData({
          type: "success",
          title: "Success",
          description:
            response.message ||
            `Ticket "${editForm.subject}" updated successfully!`,
          variant: "default",
        });
        refetchTickets();
        refetchTicketOverview();
      } else {
        throw new Error("Update mutation not available");
      }
    } catch (error: any) {
      setToastData({
        type: "error",
        title: error?.response?.data?.title || "Error",
        description:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to update ticket. Please try again.",
        variant: "destructive",
      });
    }
  }, [editingTicket, editForm, users]);

  const ViewTicketModal = React.memo(() => {
    // Don't render if no ticket is selected
    if (!selectedTicket) return null;

    return (
      <Dialog open={isViewModalOpen} onOpenChange={handleCloseModal}>
        <DialogContent
          className="max-w-4xl h-[85vh] flex flex-col overflow-hidden"
          aria-describedby="view-ticket-description"
        >
          <div id="view-ticket-description" className="sr-only">
            View ticket activity history
          </div>

          <div className="w-full flex-1 flex flex-col min-h-0">
            <div className="flex-1 overflow-y-auto p-6 min-h-0">
              <div className="space-y-8">
                {/* Ticket Overview Section - Single Unified Card */}
                <div className="bg-gradient-to-br from-white to-gray-50/50 dark:from-gray-800 dark:to-gray-900/50 rounded-2xl border border-gray-200/60 dark:border-gray-600/60 shadow-lg overflow-hidden">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                          <FileText className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            {(() => {
                              // Get the title from the first object in selectedTicketLogs
                              if (
                                selectedTicketLogs &&
                                selectedTicketLogs.length > 0
                              ) {
                                const firstLog = selectedTicketLogs[0];
                                if (
                                  firstLog.details &&
                                  firstLog.details.title
                                ) {
                                  return firstLog.details.title;
                                }
                              }
                              return "Ticket Overview";
                            })()}
                          </h3>
                        </div>
                      </div>
                      <Badge className="bg-white/20 text-white border-white/30 text-xs px-3 py-1">
                        #{selectedTicket.id}
                      </Badge>
                    </div>
                  </div>

                  {/* Content - Single Unified Layout */}
                  <div className="p-6">
                    <div className="space-y-4">
                      {/* First Row - Three Columns */}
                      <div className="flex justify-between items-center">
                        {/* Column 1 - Created By */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Created By:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                const creator =
                                  firstLog.action_by ||
                                  selectedTicket.author_name ||
                                  "Unknown";
                                return creator;
                              }
                              return selectedTicket.author_name || "Unknown";
                            })()}
                          </div>
                        </div>

                        {/* Column 2 - Current Assignee */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Assignee:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                const assignee =
                                  firstLog.new_state?.assignee ||
                                  firstLog.details?.assignee ||
                                  selectedTicket.assignee ||
                                  "Unassigned";
                                return assignee;
                              }
                              return selectedTicket.assignee || "Unassigned";
                            })()}
                          </div>
                        </div>

                        {/* Column 3 - Status */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Status:
                          </div>
                          <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                return (
                                  firstLog.new_state?.status ||
                                  selectedTicket.status ||
                                  "new"
                                );
                              }
                              return typeof selectedTicket.status === "string"
                                ? normalizeStatus(
                                    selectedTicket.status
                                  ).replace("_", " ")
                                : "new";
                            })()}
                          </div>
                        </div>
                      </div>

                      {/* second Row - Additional Fields */}
                      <div className="flex justify-between items-center">
                        {/* Column 1 - Percent Done */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Percent Done:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              // Get the most recent percent done from ticket logs
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(b.timestamp).getTime() -
                                  new Date(a.timestamp).getTime()
                              );
                              
                              // Look for the most recent log with percent_done
                              for (const log of sortedLogs) {
                                if (log.new_state?.percent_done !== undefined) {
                                  return log.new_state.percent_done;
                                }
                              }
                              
                              // Fallback to editingTicket data
                              return editingTicket?.percent_done || "0%";
                            })()}
                          </div>
                        </div>

                        {/* Column 2 - Start Date */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Start Date:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              if (!selectedTicket.start_date) return "Not set";
                              try {
                                const date = new Date(
                                  selectedTicket.start_date
                                );
                                return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD format
                              } catch {
                                return selectedTicket.start_date;
                              }
                            })()}
                          </div>
                        </div>

                        {/* Column 3 - Due Date */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Due Date:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              if (!selectedTicket.due_date) return "Not set";
                              try {
                                const date = new Date(selectedTicket.due_date);
                                return date.toISOString().split("T")[0]; // Returns YYYY-MM-DD format
                              } catch {
                                return selectedTicket.due_date;
                              }
                            })()}
                          </div>
                        </div>
                      </div>

                      {/* Third Row - Additional Fields */}
                      <div className="flex justify-between items-center">
                        {/* Column 1 - Percent Done */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Priority:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {selectedTicket.priority || "Medium"}
                          </div>
                        </div>

                        {/* Column 2 - Start Date */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Tracker:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(a.timestamp).getTime() -
                                  new Date(b.timestamp).getTime()
                              );
                              const firstLog = sortedLogs[0];
                              if (
                                firstLog &&
                                firstLog.action_type === "Ticket Created"
                              ) {
                                return (
                                  firstLog.new_state?.tracker ||
                                  firstLog.details?.tracker ||
                                  "Not set"
                                );
                              }
                              return "Not set";
                            })()}
                          </div>
                        </div>

                        {/* Column 3 - Due Date */}
                        <div className="flex items-center space-x-2">
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            Estimate Time:
                          </div>
                          <div className="text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                            {(() => {
                              // Get the most recent estimate time from ticket logs
                              const sortedLogs = [...selectedTicketLogs].sort(
                                (a, b) =>
                                  new Date(b.timestamp).getTime() -
                                  new Date(a.timestamp).getTime()
                              );
                              
                              // Look for the most recent log with estimate_time
                              for (const log of sortedLogs) {
                                if (log.new_state?.estimate_time !== undefined) {
                                  return `${log.new_state.estimate_time} hours`;
                                }
                              }
                              
                              // Fallback to editingTicket data
                              return editingTicket?.eta || "Not set";
                            })()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                          Description:
                        </div>
                        <div className="text-sm font-medium text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 flex-1">
                          {(() => {
                            // Get the most recent description from ticket logs
                            const sortedLogs = [...selectedTicketLogs].sort(
                              (a, b) =>
                                new Date(b.timestamp).getTime() -
                                new Date(a.timestamp).getTime()
                            );
                            
                            // Look for the most recent log with description
                            for (const log of sortedLogs) {
                              if (log.new_state?.description) {
                                return log.new_state.description;
                              }
                              if (log.details?.description) {
                                // Handle both string and object types
                                if (typeof log.details.description === 'string') {
                                  return log.details.description;
                                } else if (typeof log.details.description === 'object' && log.details.description.new) {
                                  return log.details.description.new;
                                }
                              }
                            }
                            
                            // Fallback to selectedTicket description
                            return selectedTicket.description || "No description available";
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* History Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
                      <Clock className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                        Activity History
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Track all changes and updates to this ticket
                      </p>
                    </div>
                  </div>
                </div>

                {ticketLogApi.type === "query" &&
                ticketLogApi.loading &&
                currentTicketId ? (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg animate-pulse">
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                        <div className="w-3 h-3 bg-white rounded-full"></div>
                      </div>
                    </div>
                    <p className="mt-4 text-gray-600 dark:text-gray-400 font-medium">
                      Loading activity history...
                    </p>
                  </div>
                ) : selectedTicketLogs.length > 0 ? (
                  <div className="relative">
                    {/* Timeline container */}
                    <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-200 via-indigo-200 to-purple-200 dark:from-blue-700 dark:via-indigo-700 dark:to-purple-700"></div>

                    <div className="space-y-8">
                      {selectedTicketLogs
                        .sort(
                          (a, b) =>
                            new Date(b.timestamp).getTime() -
                            new Date(a.timestamp).getTime()
                        )
                        .map((log, index) => (
                          <div key={log._id} className="relative">
                            {/* Timeline dot */}
                            <div className="absolute left-6 top-4 w-4 h-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full border-4 border-white dark:border-gray-800 shadow-lg z-10"></div>

                            {/* Activity card */}
                            <div className="ml-12 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden">
                              {/* Card header */}
                              <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 px-6 py-4 border-b border-gray-200 dark:border-gray-600">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
                                      {log.action_type === "Ticket Created" && (
                                        <FileText className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type === "Status Changed" && (
                                        <RefreshCw className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type ===
                                        "Priority Changed" && (
                                        <AlertCircle className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type ===
                                        "Assignee Changed" && (
                                        <User className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type === "Ticket Updated" && (
                                        <Edit className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type === "Comment Added" && (
                                        <MessageCircle className="w-5 h-5 text-white" />
                                      )}
                                      {log.action_type ===
                                        "Attachment Added" && (
                                        <Paperclip className="w-5 h-5 text-white" />
                                      )}
                                      {![
                                        "Ticket Created",
                                        "Status Changed",
                                        "Priority Changed",
                                        "Assignee Changed",
                                        "Ticket Updated",
                                        "Comment Added",
                                        "Attachment Added",
                                      ].includes(log.action_type) && (
                                        <FileText className="w-5 h-5 text-white" />
                                      )}
                                    </div>
                                    <div>
                                      <div className="flex items-center space-x-2">
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                          {log.action_by}
                                        </span>

                                        <Badge
                                          variant="outline"
                                          className="text-xs font-medium bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700"
                                        >
                                          {log.action_type}
                                        </Badge>
                                      </div>
                                      {log.details.assignee && (
                                        <div>
                                          <span className="text-gray-500 dark:text-gray-400 font-medium">
                                            Assignee:
                                          </span>
                                          <span className="ml-2 text-gray-900 dark:text-white">
                                            {log.details.assignee}
                                          </span>
                                        </div>
                                      )}
                                      <p className="text-sm text-gray-600 dark:text-gray-400">
                                        {new Date(log.timestamp).toLocaleString(
                                          "en-US",
                                          {
                                            year: "numeric",
                                            month: "long",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          }
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      Active
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Card content */}
                              <div className="p-6">
                                {/* Conditional rendering based on action type */}
                                {log.action_type === "Ticket Created" &&
                                  log.details && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                                      <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-3 flex items-center">
                                        <FileText className="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" />
                                        Ticket Details
                                      </h4>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                                        {log.details.status && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Status:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.details.status}
                                            </span>
                                          </div>
                                        )}
                                        {log.details.priority && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Priority:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.details.priority}
                                            </span>
                                          </div>
                                        )}

                                        {log.details.tracker && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Tracker:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.details.tracker}
                                            </span>
                                          </div>
                                        )}
                                        {log.new_state &&
                                          log.new_state.description && (
                                            <div className="md:col-span-2">
                                              <span className="text-blue-600 dark:text-blue-400 font-medium">
                                                Description:
                                              </span>
                                              <div className="mt-1 text-blue-900 dark:text-blue-100 whitespace-pre-wrap leading-relaxed">
                                                {log.new_state.description}
                                              </div>
                                            </div>
                                          )}
                                      </div>
                                    </div>
                                  )}

                                {log.action_type === "Ticket Updated" &&
                                  log.new_state && (
                                    <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                                      <h4 className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-3 flex items-center">
                                        <FileText className="w-4 h-4 mr-2 text-blue-600 dark:text-blue-400" />
                                        Current Ticket Information
                                      </h4>
                                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-sm">
                                        {/* Status */}
                                        {log.new_state.status && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Status:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.new_state.status}
                                            </span>
                                          </div>
                                        )}

                                        {/* Priority */}
                                        {log.new_state.priority && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Priority:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.new_state.priority}
                                            </span>
                                          </div>
                                        )}

                                        {/* Progress */}
                                        {log.new_state.percent_done && (
                                          <div>
                                            <span className="text-blue-600 dark:text-blue-400 font-medium">
                                              Progress:
                                            </span>
                                            <span className="ml-2 text-blue-900 dark:text-blue-100">
                                              {log.new_state.percent_done}
                                            </span>
                                          </div>
                                        )}
                                      </div>
                                      {/* Description - Spans all 3 columns */}
                                      {log.new_state.description && (
                                        <div className="flex items-center space-x-2 mt-2">
                                          <span className="text-blue-600 dark:text-blue-400 font-medium">
                                            Description:
                                          </span>
                                          <div className="mt-1 text-blue-900 dark:text-blue-100 whitespace-pre-wrap leading-relaxed">
                                            {log.new_state.description}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}

                                {/* For other action types, show generic details */}
                                {log.action_type !== "Ticket Created" &&
                                  log.action_type !== "Ticket Updated" &&
                                  log.details && (
                                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                                      <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                                        <FileText className="w-4 h-4 mr-2 text-gray-600 dark:text-gray-400" />
                                        Action Details
                                      </h4>
                                      <div className="space-y-2">
                                        {Object.entries(log.details).map(
                                          ([key, value]) => (
                                            <div
                                              key={key}
                                              className="flex justify-between items-center"
                                            >
                                              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 capitalize">
                                                {key.replace(/_/g, " ")}:
                                              </span>
                                              <span className="text-sm text-gray-900 dark:text-white">
                                                {typeof value === "string"
                                                  ? value
                                                  : typeof value === "object"
                                                    ? JSON.stringify(value)
                                                    : String(value)}
                                              </span>
                                            </div>
                                          )
                                        )}
                                      </div>
                                    </div>
                                  )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 flex items-center justify-center shadow-lg">
                        <Clock className="w-10 h-10 text-gray-400 dark:text-gray-500" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                        <div className="w-4 h-4 bg-gray-400 dark:bg-gray-500 rounded-full"></div>
                      </div>
                    </div>
                    <h3 className="mt-6 text-lg font-semibold text-gray-900 dark:text-white">
                      No Activity Found
                    </h3>

                   
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  });
  ViewTicketModal.displayName = "ViewTicketModal";

  // Define columns for the table
  const columns: Column<Ticket>[] = [
    {
      title: "Ticket ID",
      key: "id",
      width: 120,
      render: (ticket: Ticket) => <EllipsisTooltip content={ticket.id} />,
    },
    {
      title: "Title",
      key: "title",
      width: 250,
      render: (ticket: Ticket) => <EllipsisTooltip content={ticket.title} />,
    },
    // {
    //   title: "Package",
    //   key: "project",
    //   width: 140,
    //   render: (ticket: Ticket) => <EllipsisTooltip content={ticket.project} />,
    // },
    {
      title: "Status",
      key: "status",
      width: 140,
      render: (ticket: Ticket) => (
        <Badge className={getStatusColor(ticket.status)}>
          {getStatusIcon(ticket.status)}
          <span className="ml-1 capitalize">
            {ticket.status.replace("_", " ")}
          </span>
        </Badge>
      ),
    },
    {
      title: "Priority",
      key: "priority",
      width: 120,
      render: (ticket: Ticket) => (
        <div className="flex items-center  gap-2">
          {/* {getPriorityColor(ticket.priority)} */}
          <span className="text-sm capitalize">{ticket.priority}</span>
        </div>
      ),
    },
    {
      title: "Author",
      key: "author_name",
      width: 150,
      render: (ticket: Ticket) => (
        <EllipsisTooltip content={ticket.author_name} />
      ),
    },
    {
      title: "Assignee",
      key: "assignee",
      width: 150,
      render: (ticket: Ticket) => (
        <div className="flex items-center">
          {ticket.assignee ? (
            <>
              <EllipsisTooltip content={ticket.assignee} />
            </>
          ) : (
            <span className="text-sm text-gray-500">Unassigned</span>
          )}
        </div>
      ),
    },
    {
      title: "Created",
      key: "createdAt",
      width: 180,
      render: (ticket: Ticket) => (
        <EllipsisTooltip content={ticket.createdAt} />
      ),
    },
    {
      title: "Last Updated",
      key: "lastUpdated",
      width: 180,
      render: (ticket: Ticket) => (
        <EllipsisTooltip content={ticket.lastUpdated} />
      ),
    },
    {
      title: "ETA",
      key: "eta",
      width: 120,
      render: (ticket: Ticket) => <EllipsisTooltip content={ticket.eta} />,
    },
  ];

  return (
    <div className=" space-y-2 bg-gray-50 dark:bg-gray-900  p-2">
      {toastData && (
        <ToastContent
          type={toastData.type}
          title={toastData.title}
          description={toastData.description}
          variant={toastData.variant}
        />
      )}
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Support
        </h1>
      </div>

      {/* Summary Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Overall Stats */}
        <div className="">
          <Card className="p-4 bg-gradient-to-br from-orange-50 to-emerald-50 dark:from-orange-900/20 dark:to-emerald-900/20 border-orange-200 dark:border-orange-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex-1">
                <CircularProgress
                  segments={[
                    {
                      label: "Active",
                      value: isLoadingOverview ? 0 : stats.active || 0,
                      color: "#3b82f6", // blue-500
                      maxValue: isLoadingOverview ? 0 : stats.total || 1
                    },
                    {
                      label: "Closed",
                      value: isLoadingOverview ? 0 : stats.closed || 0,
                      color: "#22c55e", // green-500
                      maxValue: isLoadingOverview ? 0 : stats.total || 1
                    }
                  ]}
                  centerCount={isLoadingOverview ? 0 : stats.total || 0}
                  centerLabel="Total Tickets"
                  size={120}
                  strokeWidth={8}
                  className="mx-auto"
                />
              </div>
              <div className="text-right ml-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shadow-sm"></div>
                    <span className="text-blue-500 text-smallFont dark:text-gray-300">
                      {isLoadingOverview ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${stats.active} Active (${stats.percentage?.active || 0}%)`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 bg-green-500 rounded-full shadow-sm"></div>
                    <span className="text-green-700 text-smallFont dark:text-gray-300">
                      {isLoadingOverview ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${stats.closed} Closed (${stats.percentage?.closed || 0}%)`
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
        <div className="">
          <Card className="p-4 bg-gradient-to-br from-blue-50 to-emerald-50 dark:from-blue-900/20 dark:to-emerald-900/20 border-blue-200 dark:border-blue-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex-1">
                <CircularProgress
                  segments={[
                    {
                      label: "In Progress",
                      value: isLoadingOverview ? 0 : stats.activeBreakdown?.in_progress || 0,
                      color: "#3b82f6", // blue-500
                      maxValue: isLoadingOverview ? 0 : stats.active || 1
                    },
                    {
                      label: "Pending",
                      value: isLoadingOverview ? 0 : stats.activeBreakdown?.pending || 0,
                      color: "#ef4444", // red-500
                      maxValue: isLoadingOverview ? 0 : stats.active || 1
                    }
                  ]}
                  centerCount={isLoadingOverview ? 0 : stats.active || 0}
                  centerLabel="Active Tickets"
                  size={120}
                  strokeWidth={8}
                  className="mx-auto"
                />
              </div>
              <div className="text-right ml-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shadow-sm"></div>
                    <span className="text-blue-500 text-smallFont dark:text-gray-300">
                      {isLoadingOverview ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${stats.activeBreakdown?.in_progress || 0} In Progress (${stats.activeBreakdown?.percentage?.in_progress || 0}%)`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 bg-red-500 rounded-full shadow-sm"></div>
                    <span className="text-red-700 text-smallFont dark:text-gray-300">
                      {isLoadingOverview ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${stats.activeBreakdown?.pending || 0} Pending (${stats.activeBreakdown?.percentage?.pending || 0}%)`
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
        <div className="">
          <Card className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-green-200 dark:border-green-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex-1">
                <CircularProgress
                  segments={[
                    {
                      label: "Completed On Time",
                      value: isLoadingOverview ? 0 : stats.closedBreakdown?.completed_on_time || 0,
                      color: "#22c55e", // green-500
                      maxValue: isLoadingOverview ? 0 : stats.closed || 1
                    },
                    {
                      label: "Completed Late",
                      value: isLoadingOverview ? 0 : stats.closedBreakdown?.completed_late || 0,
                      color: "#f97316", // orange-500
                      maxValue: isLoadingOverview ? 0 : stats.closed || 1
                    }
                  ]}
                  centerCount={isLoadingOverview ? 0 : stats.closed || 0}
                  centerLabel="Closed Tickets"
                  size={120}
                  strokeWidth={8}
                  className="mx-auto"
                />
              </div>
              <div className="text-right ml-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 bg-green-500 rounded-full shadow-sm"></div>
                    <span className="text-green-700 text-smallFont dark:text-gray-300">
                      {isLoadingOverview ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${stats.closedBreakdown?.completed_on_time || 0} Completed In time (${stats.closedBreakdown?.percentage?.completed_on_time || 0}%)`
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <div className="w-2.5 h-2.5 bg-orange-500 rounded-full shadow-sm"></div>
                    <span className="text-orange-700 text-smallFont dark:text-gray-300">
                      {isLoadingOverview ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        `${stats.closedBreakdown?.completed_late || 0} Completed Late (${stats.closedBreakdown?.percentage?.completed_late || 0}%)`
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Professional Ticketing Table */}
      <TicketingTable
        data={paginatedTickets}
        isLoading={isLoadingTickets}
        onView={handleViewTicket}
        onEdit={handleEditTicket}
        //onDelete={handleDeleteTicket}
        onSearch={setSearchTerm}
        onStatusFilter={setFilterStatus}
        onPriorityFilter={setFilterPriority}
        onCreate={() => setIsCreateModalOpen(true)}
        showCreateButton={true}
        searchTerm={searchTerm}
        statusFilter={filterStatus}
        priorityFilter={filterPriority}
        emptyStateMessage="No tickets found!"
        // Pagination props
        isPaginated={true}
        onPageChange={handlePageChange}
        onLimitChange={handleLimitChange}
        currentPage={currentPage}
        itemsPerPage={itemsPerPage}
        totalPages={totalPages}
        totalRecords={totalRecords}
        columns={columns}
        //isCheckbox={true}
      />

      <CreateTicketModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        createForm={createForm}
        setCreateForm={setCreateForm}
        onCreateTicket={handleCreateTicket}
        isLoading={isMutation ? createTicketMutation.loading : false}
        projects={projects}
        isLoadingProjects={isLoadingProjects}
        users={users}
        isLoadingUsers={isLoadingUsers}
        statusOptions={statusOptions}
        isLoadingStatus={isLoadingStatus}
        errors={createFormErrors}
        clearErrors={clearCreateFormErrors}
      />
      <EditTicketModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setCurrentTicketId(null);
          setEditingTicket(null);
          setEditingTicketId(null);
          // Clear ticket logs when closing edit modal
          setSelectedTicketLogs([]);
        }}
        editForm={editForm}
        setEditForm={setEditForm}
        onUpdateTicket={handleUpdateTicket}
        editingTicket={editingTicket}
        projects={projects}
        isLoadingProjects={isLoadingProjects}
        users={users}
        isLoadingUsers={isLoadingUsers}
        statusOptions={statusOptions}
        isLoadingStatus={isLoadingStatus}
        isLoadingTicketData={isLoadingTicketById}
        getAssigneeColor={getAssigneeColor}
        getStatusColor={getStatusColor}
        normalizeStatus={normalizeStatus}
        selectedTicketLogs={selectedTicketLogs}
        statusColors={statusColors}
        getStatusIcon={getStatusIcon}
        statusMap={statusMap}
        assigneeColors={assigneeColors}
        ticketLogApi={ticketLogApi}
        currentTicketId={currentTicketId}
        errors={editFormErrors}
        clearErrors={clearEditFormErrors}
      />
      <ViewTicketModal />
    </div>
  );
};

export default TicketingDashboard;