export type TicketStatus = "open" | "in_progress" | "resolved" | "closed" | "cancelled";

export type Priority = "Low" | "Normal" | "Medium" | "High" | "Urgent" | "Immediate";

export type TicketCategory = "bug" | "enhancement" | "task" | "question" | "incident" | "change_request";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  department?: string;
}

export interface Comment {
  id: string;
  ticket_id: string;
  author: User;
  content: string;
  created_at: string;
  updated_at?: string;
  is_internal: boolean;
  attachments?: Attachment[];
}

export interface Attachment {
  id: string;
  filename: string;
  size: number;
  mime_type: string;
  url: string;
  uploaded_at: string;
  uploaded_by: User;
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: TicketStatus;
  priority: Priority;
  category: TicketCategory;
  assignee?: string;
  assignee_details?: User;
  reporter: string;
  reporter_details?: User;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  closed_at?: string;
  due_date?: string;
  estimated_hours?: number;
  actual_hours?: number;
  labels: string[];
  tags?: string[];
  watchers?: User[];
  comments_count: number;
  attachments_count?: number;
  resolution_note?: string;
  custom_fields?: Record<string, any>;
  sla_breach?: boolean;
  escalated?: boolean;
  parent_ticket_id?: string;
  child_tickets?: string[];
}

export interface TicketStats {
  total_tickets: number;
  open_tickets: number;
  in_progress_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  cancelled_tickets?: number;
  overdue_tickets: number;
  tickets_created_today: number;
  tickets_resolved_today?: number;
  avg_resolution_time: string;
  avg_response_time?: string;
  sla_breaches?: number;
  customer_satisfaction?: number;
}

export interface TicketTrends {
  date: string;
  created: number;
  resolved: number;
  closed: number;
  avg_resolution_hours?: number;
}

export interface TicketFilter {
  status?: TicketStatus[];
  priority?: Priority[];
  category?: TicketCategory[];
  assignee?: string[];
  reporter?: string[];
  created_date_from?: string;
  created_date_to?: string;
  due_date_from?: string;
  due_date_to?: string;
  labels?: string[];
  tags?: string[];
  search_term?: string;
  sla_breach?: boolean;
  escalated?: boolean;
}

export interface TicketListResponse {
  tickets: Ticket[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
  filters_applied: TicketFilter;
}

export interface CreateTicketRequest {
  title: string;
  description: string;
  priority: Priority;
  category: TicketCategory;
  assignee?: string;
  due_date?: string;
  labels?: string[];
  tags?: string[];
  custom_fields?: Record<string, any>;
  attachments?: File[];
}

export interface UpdateTicketRequest {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: Priority;
  category?: TicketCategory;
  assignee?: string;
  due_date?: string;
  labels?: string[];
  tags?: string[];
  resolution_note?: string;
  custom_fields?: Record<string, any>;
}

export interface TicketActivity {
  id: string;
  ticket_id: string;
  user: User;
  action: "created" | "updated" | "assigned" | "status_changed" | "commented" | "resolved" | "closed";
  description: string;
  old_value?: any;
  new_value?: any;
  created_at: string;
}

export interface SLA {
  id: string;
  name: string;
  priority: Priority;
  response_time_hours: number;
  resolution_time_hours: number;
  is_active: boolean;
}

export interface NotificationSettings {
  email_on_assignment: boolean;
  email_on_status_change: boolean;
  email_on_comment: boolean;
  email_on_due_date: boolean;
  in_app_notifications: boolean;
} 