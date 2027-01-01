/** The statuses, and the one map from each to its colour, the same as Desk's. A new status shows in gray. */
import type { BadgeProps } from "frappe-ui";
import type { ProjectStatus } from "./api/types";

export type Theme = NonNullable<BadgeProps["theme"]>;

/** In the order of Desk's select. A new project gets the first. */
export const PROJECT_STATUSES: ProjectStatus[] = [
	"Not Started",
	"In Progress",
	"On Hold",
	"Completed",
	"Cancelled",
];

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
