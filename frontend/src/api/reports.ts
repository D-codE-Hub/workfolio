/** Frappe's own report and print functions. The last two are addresses the browser opens, not calls. */
import { post, toQuery } from "./request";
import type { ReportResult } from "./types";

export type ReportName =
	| "WF Project Summary"
	| "WF Task Report"
	| "WF Task Work Report"
	| "WF Project Payment Summary"
	| "WF Payment History";

type Filters = Record<string, unknown>;

const PRINT_FORMATS = {
	"WF Task": "WF Task Completion",
	"WF Project": "WF Project Progress",
} as const;

export function runReport(report: ReportName, filters: Filters = {}): Promise<ReportResult> {
	return post("frappe.desk.query_report.run", { report_name: report, filters });
}

export function getExportUrl(
	report: ReportName,
	filters: Filters = {},
	type: "Excel" | "CSV" = "Excel"
): string {
	return methodUrl("frappe.desk.query_report.export_query", {
		report_name: report,
		file_format_type: type,
		filters,
		// Every row. Frappe v15 fails without it.
		visible_idx: [],
	});
}

export function getClientPdfUrl(doctype: keyof typeof PRINT_FORMATS, name: string): string {
	const format = PRINT_FORMATS[doctype];
	return methodUrl("frappe.utils.print_format.download_pdf", { doctype, name, format });
}

function methodUrl(method: string, params: Record<string, unknown>): string {
	return `/api/method/${method}?${new URLSearchParams(toQuery(params))}`;
}
