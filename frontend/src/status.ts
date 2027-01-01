/** The statuses, and the one map from each to its colour, the same as Desk's. A new status shows in gray. */
import type { BadgeProps } from "frappe-ui";
import type { PaymentMode, Priority, ProjectStatus, Task, TaskStatus } from "./api/types";

export type Theme = NonNullable<BadgeProps["theme"]>;

/** In the order of Desk's select. A new project gets the first. */
export const PROJECT_STATUSES: ProjectStatus[] = [
	"Not Started",
	"In Progress",
	"On Hold",
	"Completed",
	"Cancelled",
];

/** Work still to be done. Only these can be overdue (PD-27). */
export const OPEN_TASK_STATUSES: TaskStatus[] = ["To Do", "In Progress", "On Hold"];

/** In the order of Desk's select. A new task gets the first. */
export const TASK_STATUSES: TaskStatus[] = [...OPEN_TASK_STATUSES, "Completed", "Cancelled"];

export const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Urgent"];

export const PAYMENT_MODES: PaymentMode[] = ["Bank Transfer", "UPI", "Cash", "Other"];

/** By `docstatus`, which is the only status a payment has. */
export const PAYMENT_STATUSES = ["Draft", "Submitted", "Cancelled"] as const;

const THEMES: Record<string, Theme> = {
	Active: "green",
	"Not Started": "gray",
	"To Do": "gray",
	"In Progress": "blue",
	"On Hold": "amber",
	Completed: "green",
	Submitted: "green",
	Cancelled: "red",
};

export function getStatusTheme(status: string): Theme {
	return THEMES[status] ?? "gray";
}

export function isOverdue({ status, due_date }: Pick<Task, "status" | "due_date">): boolean {
	return Boolean(due_date) && OPEN_TASK_STATUSES.includes(status) && due_date! < getToday();
}

/** The user's own date. `toISOString` would give the one in Greenwich. */
export function getToday(): string {
	const now = new Date();
	const parts = [now.getFullYear(), now.getMonth() + 1, now.getDate()];
	return parts.map((part) => String(part).padStart(2, "0")).join("-");
}
