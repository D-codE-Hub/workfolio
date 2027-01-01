import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import Project from "./Project.vue";

/** Figures that do not follow from each other, so one calculated here would show. */
const OVERVIEW = {
	project: {
		name: "WF-PRJ-0001",
		project_name: "Website",
		client: "WF-CLI-0001",
		client_name: "Acme",
		status: "In Progress",
		start_date: "2027-01-01",
		expected_end_date: null,
		project_cost: 100,
		description: null,
	},
	summary: {
		total_tasks: 3,
		completed_tasks: 1,
		open_tasks: 2,
		progress: 66.6,
		received: 20,
		outstanding: 45,
		credit: 0,
	},
	recent_tasks: [],
	recent_updates: [],
	recent_payments: [],
};
const TASK = { name: "WF-TSK-00001", task_title: "Design", status: "To Do", priority: "High" };
const PAYMENTS = [
	{ name: "WF-PAY-00002", payment_date: "2027-01-02", docstatus: 2, amount: 30 },
	{ name: "WF-PAY-00001", payment_date: "2027-01-01", docstatus: 1, amount: 20 },
];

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

async function open(query = "") {
	const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
	const router = createRouter({ history: createMemoryHistory(), routes });
	await router.push(`/projects/WF-PRJ-0001${query}`);
	const wrapper = mount(Project, {
		props: { name: "WF-PRJ-0001" },
		global: { plugins: [router] },
		attachTo: document.body,
	});
	await flushPromises();
	return wrapper;
}

it("shows the server's figures and every task of the project (TM-F6, PD-35)", async () => {
	const sent = serve({ body: { message: OVERVIEW } }, { body: { message: [TASK] } });
	const page = await open();
	const details = page.get("aside").text();
	for (const text of ["Acme", "66.6%", "1 of 3 tasks", "₹100.00", "₹20.00", "₹45.00"]) {
		expect(details).toContain(text);
	}
	expect(details).not.toContain("Credit");
	const query = new URL(sent[1].url, "http://site").searchParams;
	expect(query.get("doctype")).toBe("WF Task");
	expect(query.get("filters")).toBe('[["project","=","WF-PRJ-0001"]]');
	expect(page.get('button[data-slot="list-row"]').text()).toContain("Design");
});

it("shows credit in place of outstanding", async () => {
	const summary = { ...OVERVIEW.summary, outstanding: 0, credit: 10 };
	serve({ body: { message: { ...OVERVIEW, summary } } }, { body: { message: [] } });
	const details = (await open()).get("aside").text();
	expect(details).toContain("Credit");
	expect(details).not.toContain("Outstanding");
});

it("opens the tab in the address, and the form for a payment of this project", async () => {
	serve(
		{ body: { message: OVERVIEW } },
		{ body: { message: PAYMENTS } },
		{ body: { message: [{ client_name: "Acme" }] } }
	);
	const page = await open("?tab=payments");
	const rows = page.findAll('button[data-slot="list-row"]').map((row) => row.text());
	expect(rows[0]).toContain("Cancelled");
	expect(rows[1]).toContain("Submitted");
	await page.findAll("button").find((one) => one.text() === "New payment")!.trigger("click");
	await flushPromises();
	const dialog = document.querySelector('[role="dialog"]')!;
	expect(dialog.textContent).toContain("New payment");
	expect(dialog.textContent).toContain("Website");
});
