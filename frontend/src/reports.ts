/** The five reports and their filters, the same as in the reports' scripts for Desk. reports.test.ts compares them.
 * Rows, columns and totals come from the server. */
import type { ReportName } from "./api/reports";
import type { DocType } from "./api/types";
import { PAYMENT_MODES, PAYMENT_STATUSES, PRIORITIES, PROJECT_STATUSES, TASK_STATUSES } from "./status";
import { __ } from "./translate";

export type LinkedType = Extract<DocType, "WF Client" | "WF Project" | "WF Task">;

export interface ReportFilter {
	key: string;
	label: string;
	/** A filter without this or `options` is a date. */
	doctype?: LinkedType;
	/** The filter that narrows what this one offers. */
	within?: string;
	options?: readonly string[];
}

export interface Report {
	name: ReportName;
	/** In the address. */
	slug: string;
	label: string;
	filters: ReportFilter[];
}

const CLIENT: ReportFilter = { key: "client", label: __("Client"), doctype: "WF Client" };
const PROJECT: ReportFilter = {
	key: "project",
	label: __("Project"),
	doctype: "WF Project",
	within: "client",
};
const TASK: ReportFilter = {
	key: "task",
	label: __("Task"),
	doctype: "WF Task",
	within: "project",
};

const choice = (key: string, label: string, options: readonly string[]) => ({ key, label, options });
const dates = (from: string, to: string): ReportFilter[] => [
	{ key: "from_date", label: from },
	{ key: "to_date", label: to },
];

export const REPORTS: Report[] = [
	{
		name: "WF Project Summary",
		slug: "project-summary",
		label: __("Project Summary"),
		filters: [
			CLIENT,
			choice("status", __("Project Status"), PROJECT_STATUSES),
			...dates(__("Started From"), __("Started To")),
		],
	},
	{
		name: "WF Task Report",
		slug: "tasks",
		label: __("Task Report"),
		filters: [
			CLIENT,
			PROJECT,
			choice("status", __("Status"), TASK_STATUSES),
			choice("priority", __("Priority"), PRIORITIES),
			...dates(__("Due From"), __("Due To")),
		],
	},
	{
		name: "WF Task Work Report",
		slug: "task-work",
		label: __("Task Work Report"),
		filters: [CLIENT, PROJECT, TASK, ...dates(__("From Date"), __("To Date"))],
	},
	{
		name: "WF Project Payment Summary",
		slug: "project-payments",
		label: __("Project Payment Summary"),
		filters: [CLIENT, PROJECT, choice("status", __("Project Status"), PROJECT_STATUSES)],
	},
	{
		name: "WF Payment History",
		slug: "payment-history",
		label: __("Payment History"),
		filters: [
			CLIENT,
			PROJECT,
			...dates(__("From Date"), __("To Date")),
			choice("payment_mode", __("Payment Mode"), PAYMENT_MODES),
			choice("status", __("Status"), PAYMENT_STATUSES),
		],
	},
];
