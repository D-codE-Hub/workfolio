/** The one map from a status to its colour, the same as Desk's. A new status shows in gray. */
import type { BadgeProps } from "frappe-ui";

export type Theme = NonNullable<BadgeProps["theme"]>;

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
