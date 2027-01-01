/** What the server sends. The fields are in specs/domain-model.md and specs/api-contract.md. */

export type Action =
  | "read"
  | "create"
  | "write"
  | "delete"
  | "submit"
  | "cancel"
  | "amend";
export type DocType = keyof Records;

export interface Boot {
  user: { name: string; full_name: string; image: string | null };
  permissions: Record<DocType, Record<Action, boolean>>;
  currency: string | null;
  number_format: string;
  date_format: string;
  csrf_token: string;
}

export interface Records {
  "WF Client": Client;
  "WF Project": Project;
  "WF Task": Task;
  "WF Task Update": TaskUpdate;
  "WF Payment": Payment;
}

interface BaseRecord {
  name: string;
  creation: string;
  /** Sent back with an update, so the server notices when somebody else saved first. */
  modified: string;
}

export type ClientStatus = "Active" | "Inactive";
export type ProjectStatus =
  | "Not Started"
  | "In Progress"
  | "On Hold"
  | "Completed"
  | "Cancelled";
export type TaskStatus =
  | "To Do"
  | "In Progress"
  | "On Hold"
  | "Completed"
  | "Cancelled";
export type Priority = "Low" | "Medium" | "High" | "Urgent";
export type PaymentMode = "Bank Transfer" | "UPI" | "Cash" | "Other";

export interface Client extends BaseRecord {
  client_name: string;
  company_name: string | null;
  status: ClientStatus;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
}

export interface Project extends BaseRecord {
  project_name: string;
  client: string;
  status: ProjectStatus;
  start_date: string | null;
  expected_end_date: string | null;
  project_cost: number;
  description: string | null;
  notes: string | null;
}

export interface Task extends BaseRecord {
  task_title: string;
  project: string;
  priority: Priority;
  status: TaskStatus;
  start_date: string | null;
  due_date: string | null;
  completed_date: string | null;
  description: string | null;
  remarks: string | null;
}

export interface Step {
  /** A new step has none yet. */
  name?: string;
  description: string;
  remarks: string | null;
}

export interface TaskUpdate extends BaseRecord {
  task: string;
  project: string;
  update_date: string;
  update_title: string;
  client_visible: 0 | 1;
  work_summary: string;
  steps: Step[];
  technical_notes: string | null;
}

export interface Payment extends BaseRecord {
  project: string;
  client: string;
  payment_date: string;
  amount: number;
  payment_mode: PaymentMode;
  transaction_reference: string | null;
  notes: string | null;
  amended_from: string | null;
  /** 0 Draft, 1 Submitted, 2 Cancelled. */
  docstatus: 0 | 1 | 2;
}

export interface ProjectFigures {
  total_tasks: number;
  completed_tasks: number;
  open_tasks: number;
  progress: number;
  received: number;
  outstanding: number;
  credit: number;
}

export interface UpdateRow {
  name: string;
  update_date: string;
  update_title: string;
  client_visible: 0 | 1;
  task: string;
  task_title: string;
  project: string;
  project_name: string;
}

type TaskRow = Pick<
  Task,
  "name" | "task_title" | "status" | "priority" | "due_date"
>;

export interface DashboardSummary {
  figures: {
    total_projects: number;
    active_projects: number;
    completed_projects: number;
    pending_tasks: number;
    completed_tasks: number;
    total_value: number;
    received: number;
    outstanding: number;
    credit: number;
  };
  due_soon: {
    total: number;
    tasks: (TaskRow & {
      project: string;
      project_name: string;
      overdue: boolean;
    })[];
  };
  recent_updates: UpdateRow[];
}

export interface DashboardCharts {
  /** 12 months, oldest first, each as `YYYY-MM`. */
  received_by_month: { month: string; amount: number }[];
  completed_by_month: { month: string; tasks: number }[];
  projects_by_status: { status: ProjectStatus; projects: number }[];
  most_outstanding: (Pick<Project, "name" | "project_name" | "project_cost"> &
    Pick<ProjectFigures, "received" | "outstanding"> & {
      client_name: string;
    })[];
}

export interface ProjectOverview {
  project: Omit<Project, "creation" | "modified" | "notes"> & {
    client_name: string;
  };
  summary: ProjectFigures;
  recent_tasks: TaskRow[];
  recent_updates: UpdateRow[];
  recent_payments: Pick<
    Payment,
    "name" | "payment_date" | "amount" | "payment_mode" | "docstatus"
  >[];
}

export interface Attachment {
  name: string;
  file_name: string;
  file_url: string;
  file_size: number;
  /** The record it belongs to. */
  attached_to_name: string;
}

export interface LinkOption {
  value: string;
  label?: string;
  description?: string;
}

export interface ReportColumn {
  fieldname: string;
  label: string;
  fieldtype: string;
  /** The cell opens this kind of record, whose number is in the row's `record_field`. */
  record_doctype?: DocType;
  record_field?: string;
}

export type ReportRow = Record<string, unknown>;

export interface ReportResult {
  columns: ReportColumn[];
  /** With `add_total_row`, the last one is a list of cells in the order of the columns. */
  result: (ReportRow | unknown[])[];
  add_total_row: boolean | 0 | 1;
}
