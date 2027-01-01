/** Addresses in Desk, for records whose screen is not built yet. Phase 9 replaces the last. */
import type { DocType } from "./api/types";

export function openInDesk(doctype: DocType, name: string): void {
	openTab(`${getListUrl(doctype)}/${encodeURIComponent(name)}`);
}

/** Desk fills the new record's fields with `values`. */
export function createInDesk(doctype: DocType, values: Record<string, string>): void {
	openTab(`${getListUrl(doctype)}/new?${new URLSearchParams(values)}`);
}

/** The PDF a client gets, made by Desk's print format. */
export function getTaskReportUrl(task: string): string {
	const query = { doctype: "WF Task", name: task, format: "WF Task Completion" };
	return `/api/method/frappe.utils.print_format.download_pdf?${new URLSearchParams(query)}`;
}

function getListUrl(doctype: DocType): string {
	return `/desk/${doctype.toLowerCase().replaceAll(" ", "-")}`;
}

function openTab(url: string): void {
	window.open(url, "_blank", "noopener");
}
