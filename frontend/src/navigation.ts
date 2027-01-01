/** The screens agreed in slice 6.1, in the order of the sidebar. */
import type { DocType } from "./api/types";
import { can } from "./session";
import { __ } from "./translate";

export interface Screen {
	label: string;
	icon: string;
	route: string;
	/** Shown to users who may read these records. */
	doctype: DocType;
	/** Where Desk has the same thing. */
	desk: string;
}

export const SCREENS: Screen[] = [
	{
		label: __("Dashboard"),
		icon: "lucide-layout-dashboard",
		route: "/dashboard",
		doctype: "WF Project",
		desk: "/desk/workfolio",
	},
	{
		label: __("Projects"),
		icon: "lucide-folder-kanban",
		route: "/projects",
		doctype: "WF Project",
		desk: "/desk/wf-project",
	},
	{
		label: __("Tasks"),
		icon: "lucide-list-checks",
		route: "/tasks",
		doctype: "WF Task",
		desk: "/desk/wf-task",
	},
	{
		label: __("Clients"),
		icon: "lucide-users",
		route: "/clients",
		doctype: "WF Client",
		desk: "/desk/wf-client",
	},
	{
		label: __("Payments"),
		icon: "lucide-wallet",
		route: "/payments",
		doctype: "WF Payment",
		desk: "/desk/wf-payment",
	},
	{
		label: __("Reports"),
		icon: "lucide-chart-column",
		route: "/reports",
		doctype: "WF Project",
		desk: "/desk/workfolio",
	},
];

export function getScreens(): Screen[] {
	return SCREENS.filter((screen) => can("read", screen.doctype));
}
