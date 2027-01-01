import { expect, it } from "vitest";
import { REPORTS, type ReportFilter } from "./reports";

const SCRIPTS = import.meta.glob<string>("../../workfolio/workfolio/report/*/*.js", {
	query: "?raw",
	import: "default",
	eager: true,
});

/** What Desk makes of the reports' scripts. */
function readDeskReports(): Record<string, { filters: any[] }> {
	const frappe = { query_reports: {} };
	for (const script of Object.values(SCRIPTS)) {
		new Function("frappe", "__", script)(frappe, (text: string) => text);
	}
	return frappe.query_reports;
}

function toDesk({ key, label, doctype, options }: ReportFilter) {
	if (doctype) return { fieldname: key, label, fieldtype: "Link", options: doctype };
	if (options) return { fieldname: key, label, fieldtype: "Select", options: ["", ...options] };
	return { fieldname: key, label, fieldtype: "Date" };
}

it("has the reports and filters of Desk", () => {
	const desk = readDeskReports();
	expect(REPORTS.map(({ name }) => name).sort()).toEqual(Object.keys(desk).sort());
	for (const { name, filters } of REPORTS) {
		const expected = desk[name].filters.map(({ get_query, ...filter }) => filter);
		expect(filters.map(toDesk)).toEqual(expected);
	}
});
