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
}

export const SCREENS: Screen[] = [
	{
		label: __("Dashboard"),
		icon: "lucide-layout-dashboard",
		route: "/dashboard",
		doctype: "WF Project",
	},
	{
		label: __("Projects"),
		icon: "lucide-folder-kanban",
		route: "/projects",
		doctype: "WF Project",
	},
	{
		label: __("Tasks"),
		icon: "lucide-list-checks",
		route: "/tasks",
		doctype: "WF Task",
	},
	{
		label: __("Clients"),
		icon: "lucide-users",
		route: "/clients",
		doctype: "WF Client",
	},
	{
		label: __("Payments"),
		icon: "lucide-wallet",
		route: "/payments",
		doctype: "WF Payment",
	},
	{
		label: __("Reports"),
		icon: "lucide-chart-column",
		route: "/reports",
		doctype: "WF Project",
	},
];

export function getScreens(): Screen[] {
	return SCREENS.filter((screen) => can("read", screen.doctype));
}
