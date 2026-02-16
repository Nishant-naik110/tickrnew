"use client";
import { useApiCall } from "./api_base";

// Types for API responses
export interface CreateTicketResponse {
  ticket_id: string;
  message: string;
  status: string;
}

// Ticket data structure from API
export interface TicketData {
  _id: string;
  author_name: string;
  email: string[];
  email_flag: boolean;
  project: string;
  tracker: string;
  subject: string;
  description: string;
  status: "new" | "open" | "in_progress" | "resolved" | "closed" | "cancelled" | "draft";
  priority: "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate";
  assignee: string;
  category: string;
  start_date: string;
  due_date: string;
  estimate_time: number;
  percent_done: string;
  meta: Record<string, any>;
  batch_id?: string;
  ticket_id: string;
  created_at: string;
}

// Tickets API response
export interface TicketsResponse {
  message: string;
  result: {
    data: TicketData[];
    total_records: number;
    total_pages: number;
    current_page: number;
  };
  status: string;
}

export interface CreateTicketRequest {
  project_id?: string;
  project: string;
  tracker: string;
  subject: string;
  email?: string[];
  author_name?: string;
  description: string;
  status: "new" | "open" | "in_progress" | "resolved" | "closed" | "cancelled" | "draft";
  priority: "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate";
  // assignee: string;
  category: string;
  start_date: string;
  due_date: string;
  estimate_time: number;
  percent_done: string;
  sub_projects_of?: string;
  ticket_tracker?: string;
  file_path?: string;
  file_url?: string;
}


// Users API types
export interface User {
    email: string;
    name: string;
  }
  
  export interface UsersResponse {
    message: string;
    status: string;
    data: User[];
  }

// Ticket log types
export interface TicketLogDetails {
  title?: string;
  priority?: string;
  category?: string;
  assignee?: string;
  tracker?: string;
  status?: string;
  // New fields for detailed change tracking
  assignee_change?: {
    old: string;
    new: string;
  };
  status_change?: {
    old: string;
    new: string;
  };
  email?: {
    old: string[];
    new: string[];
  } | string[];
  author_name?: {
    old: string;
    new: string;
  } | string;
  subject?: {
    old: string;
    new: string;
  } | string;
  description?: {
    old: string;
    new: string;
  } | string;
  percent_done?: {
    old: string;
    new: string;
  } | string;
  assignee_update_message?: {
    old: string | null;
    new: string | null;
  } | string | null;
}

export interface TicketLogState {
  project_id?: string;
  author_name?: string;
  email?: string[];
  project?: string;
  tracker?: string;
  subject?: string;
  description?: string;
  status?: string;
  priority?: string;
  assignee?: string;
  category?: string;
  start_date?: string;
  due_date?: string;
  estimate_time?: number;
  percent_done?: string;
  ticket_id?: string;
  created_at?: string;
  _id?: string;
  // Additional fields from new API response
  email_flag?: boolean;
  meta?: Record<string, any>;
  assignee_update_message?: string;
  updated_at?: string;
  updated_by?: string;
}

export interface TicketLogData {
  project_id?: string;
  _id: string;
  ticket_id: string;
  action_by: string;
  action_type: string;
  action_description?: string;
  timestamp: string;
  details: TicketLogDetails;
  previous_state: TicketLogState | null;
  new_state: TicketLogState;
}

export interface TicketLogResponse {
  message: string;
  result: TicketLogData[];
  status: string;
}

// API endpoints
const TICKET_API_BASE = `${process.env.NEXT_PUBLIC_TICKET_SYSTEM}v1/support_system/support_system`;

// Create ticket API hook
export const useCreateTicket = () => {
  return useApiCall<CreateTicketResponse>({
    url: `${TICKET_API_BASE}/create_tickets`,
    method: "POST",
    manual: true, // This makes it a mutation that needs to be triggered manually
  });
};

// Get tickets API hook with pagination
export const useGetTickets = (pageNumber: number = 1, recordLimit: number = 10) => {
  return useApiCall<TicketsResponse>({
    url: `${TICKET_API_BASE}/tickets`,
    method: "POST",
    manual: true, // Make it a mutation so we can control when it runs
  });
};

// Update ticket API hook
export const useUpdateTicket = (ticketId?: string) => {
  return useApiCall<CreateTicketResponse>({
    url: ticketId ? `${TICKET_API_BASE}/tickets/${ticketId}` : `${TICKET_API_BASE}/tickets/`,
    method: "PUT",
    manual: true,
  });
};

// Delete ticket API hook (for future use)
export const useDeleteTicket = () => {
  return useApiCall<{ message: string; status: string }>({
    url: `${TICKET_API_BASE}/delete_ticket`,
    method: "DELETE",
    manual: true,
  });
};


// Get ticket log API hook
export const useGetTicketLog = (ticketId?: string) => {
  console.log("🎯 useGetTicketLog called with ticketId:", ticketId);
  
  const url = ticketId ? `${TICKET_API_BASE}/ticket_log/${ticketId}` : "";
  console.log("🔗 Constructed URL:", url);
  
  return useApiCall<TicketLogResponse>({
    url,
    method: "GET",
    queryKey: ["ticket-log", ticketId || ""], // Add query key to ensure refetch when ticketId changes
    // The query will be enabled automatically when ticketId is provided and token is available
  });
};


// package api
export const useFetchProjects = () => {
  return useApiCall<string[]>({
     url: `${process.env.NEXT_PUBLIC_PRODUCT}v1/access_control/user_packages`,
    manual: true,
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
  });
};


// Fetch users API hook
export const useFetchUsers = () => {
  return useApiCall<UsersResponse>({
    url: `${process.env.NEXT_PUBLIC_TICKET_SYSTEM}v1/support_system/support_system/users`,
    method: "GET",
  });
};

// Ticket overview API hook
export const useTicketOverview = () => {
  return useApiCall({
    url: `${process.env.NEXT_PUBLIC_TICKET_SYSTEM}v1/support_system/support_system/tickets/ticket_overview`,
    method: "POST",
    manual: true,
  });
};

// Status listing API types
export interface StatusOption {
  value: string;
  label: string;
}

export interface StatusListingResponse {
  message: string;
  status: string;
  result: {
    _id: string;
    priority_list: string[];
    category_list: string[];
    tracker_list: string[];
    assignee_list: string[];
    status_list: string[];
    project_list: string[];
    users_list: string[];
  };
}

// Fetch status options API hook
export const useFetchStatusOptions = () => {
  return useApiCall<StatusListingResponse>({
    url: `${process.env.NEXT_PUBLIC_TICKET_SYSTEM}v1/support_system/support_system/listing`,
    method: "GET",
  });
};

// Presigned upload (file) API hook
export interface PresignedUploadResponse {
  upload_url?: string;
  url?: string;
  key?: string;
  message?: string;
  status?: string;
  [key: string]: any;
}
 
export const useGetPresignedUpload = () => {
  return useApiCall<PresignedUploadResponse>({
    url: `${TICKET_API_BASE}/presigned_upload`,
    method: "POST",
    manual: true,
  });
};



 