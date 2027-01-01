/** Addresses in Desk, for records whose screen is not built yet. Phases 8 and 9 replace them one by one. */
import type { DocType } from "./api/types";

export function openInDesk(doctype: DocType, name: string): void {
	openTab(`${getListUrl(doctype)}/${encodeURIComponent(name)}`);
}

/** Desk fills the new record's fields with `values`. */
export function createInDesk(doctype: DocType, values: Record<string, string>): void {
	openTab(`${getListUrl(doctype)}/new?${new URLSearchParams(values)}`);
}

function getListUrl(doctype: DocType): string {
	return `/desk/${doctype.toLowerCase().replaceAll(" ", "-")}`;
}

function openTab(url: string): void {
	window.open(url, "_blank", "noopener");
}
