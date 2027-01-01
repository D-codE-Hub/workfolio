import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ReportFilters from "../components/ReportFilters.vue";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { answer, findButton, openPage, press, readQuery, refusal } from "../test/page";
import { serve, setCookieUser } from "../test/server";
import Reports from "./Reports.vue";

/** Totals that do not follow from the rows, so one calculated here would show. */
const PAYMENTS = {
	columns: [
		{
			fieldname: "project_name",
			label: "Project",
			fieldtype: "Data",
			record_doctype: "WF Project",
			record_field: "project",
		},
		{ fieldname: "received", label: "Total Received", fieldtype: "Currency" },
		{ fieldname: "outstanding", label: "Outstanding", fieldtype: "Currency" },
	],
	result: [
		{ project: "WF-PRJ-0001", project_name: "<b>Website</b>", received: 20, outstanding: 0 },
		["Total", 77, ""],
	],
	add_total_row: true,
};

beforeEach(() => {
	setCookieUser("ann@example.com");
	setBoot(makeBoot());
	vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
	document.body.innerHTML = "";
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});
enableAutoUnmount(afterEach);

const open = (slug?: string, query = "") =>
	openPage(Reports, `/reports${slug ? `/${slug}` : ""}${query}`, { slug });

it("shows the server's rows and totals, and links to the records (TM-F6)", async () => {
	const sent = serve(answer(PAYMENTS));
	const { page } = await open("project-payments");
	expect(sent[0].body).toEqual({ report_name: "WF Project Payment Summary", filters: {} });
	const [row, total] = page.findAll("tbody tr");
	expect(row.get('a[href="/projects/WF-PRJ-0001"]').text()).toBe("<b>Website</b>");
	expect(row.text()).toContain("₹20.00");
	expect(total.findAll("td").map((cell) => cell.text())).toEqual(["Total", "₹77.00", "₹0.00"]);
});

it("runs, exports and describes the report with the filters in the address", async () => {
	const sent = serve(answer(PAYMENTS), answer([{ client_name: "Acme" }]));
	const { page } = await open("project-payments", "?client=WF-CLI-0001&status=Completed");
	const filters = { client: "WF-CLI-0001", status: "Completed" };
	expect(sent[0].body.filters).toEqual(filters);
	expect(page.get("h1").element.parentElement!.textContent).toContain(
		"Client: Acme · Project Status: Completed"
	);
	const link = document.querySelector<HTMLAnchorElement>('a[aria-label="Export as Excel"]')!;
	const query = readQuery(link.href);
	expect(query.get("report_name")).toBe("WF Project Payment Summary");
	expect(query.get("file_format_type")).toBe("Excel");
	expect(JSON.parse(query.get("filters")!)).toEqual(filters);
});

it("reads the names of the chosen records once, whatever else is filtered", async () => {
	const sent = serve(answer(PAYMENTS), answer([{ client_name: "Acme" }]), answer(PAYMENTS));
	const { page } = await open("project-payments", "?client=WF-CLI-0001");
	page.getComponent(ReportFilters).vm.$emit("update:modelValue", {
		client: "WF-CLI-0001",
		status: "Completed",
	});
	await flushPromises();
	expect(sent).toHaveLength(3);
	expect(sent[2].body.filters).toEqual({ client: "WF-CLI-0001", status: "Completed" });
	expect(page.get("h1").element.parentElement!.textContent).toContain("Client: Acme");
});

it("shows a long report in part, and prints all of it", async () => {
	const print = vi.fn();
	vi.stubGlobal("print", print);
	const result = Array.from({ length: 150 }, () => PAYMENTS.result[0]);
	serve(answer({ ...PAYMENTS, result, add_total_row: 0 }));
	const { page } = await open();
	expect(page.findAll("tbody tr")).toHaveLength(20);
	expect(page.text()).toContain("20 of 150");
	await press("50");
	expect(page.findAll("tbody tr")).toHaveLength(50);
	await press("Load more");
	expect(page.findAll("tbody tr")).toHaveLength(100);
	await press("Print");
	expect(print).toHaveBeenCalledOnce();
	expect(page.findAll("tbody tr")).toHaveLength(150);
});

it("has an empty and an error state (TM-F5)", async () => {
	serve(answer({ ...PAYMENTS, result: [] }));
	expect((await open("tasks")).page.text()).toContain("Nothing to show");
	expect(findButton("Print")).toBeUndefined();
	serve(refusal("No access to this report"));
	expect((await open("tasks")).page.text()).toContain("No access to this report");
});
