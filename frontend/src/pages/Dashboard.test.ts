import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import Dashboard from "./Dashboard.vue";

// No figure follows from the others, so one calculated here would differ (TM-F6).
const FIGURES = {
	total_projects: 41,
	active_projects: 12,
	completed_projects: 13,
	pending_tasks: 14,
	completed_tasks: 15,
	total_value: 100000,
	received: 55001,
	outstanding: 45002.5,
	credit: 103,
};
const TASK = {
	name: "WF-TSK-0001",
	task_title: "Login page",
	project: "WF-PRJ-0001",
	project_name: "Website",
	status: "To Do",
	priority: "High",
	due_date: "2027-01-03",
};
const SUMMARY = {
	figures: FIGURES,
	due_soon: {
		total: 12,
		tasks: [
			{ ...TASK, overdue: true },
			{ ...TASK, name: "WF-TSK-0002", overdue: false },
		],
	},
	recent_updates: [],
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

const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
const router = createRouter({ history: createMemoryHistory(), routes });

async function open() {
	const wrapper = mount(Dashboard, {
		global: { plugins: [router] },
		attachTo: document.body,
	});
	await flushPromises();
	return wrapper;
}

it("shows every figure as the server sent it (TM-F6, TM-X3)", async () => {
	setBoot(makeBoot("user"));
	serve({ body: { message: SUMMARY } });
	const figures = (await open()).findAll("dd").map((figure) => figure.text());
	expect(figures).toEqual([
		"₹1,00,000.00",
		"₹55,001.00",
		"₹45,002.50",
		"₹103.00",
		"41",
		"12",
		"13",
		"14",
		"15",
	]);
});

it("marks overdue tasks, counts those left out, and opens a task", async () => {
	serve({ body: { message: SUMMARY } });
	const page = await open();
	expect(page.findAll('[aria-label="Overdue"]')).toHaveLength(1);
	expect(page.text()).toContain("And 10 more");
	expect(page.text()).toContain("No updates yet");
	await page.get('button[data-slot="list-row"]').trigger("click");
	await flushPromises();
	expect(router.currentRoute.value.path).toBe("/tasks/WF-TSK-0001");
});

it("offers to try again when it cannot be loaded (TM-F5)", async () => {
	serve();
	const page = await open();
	expect(page.text()).toContain("Could not reach the server");
	serve({ body: { message: SUMMARY } });
	await page.get("button").trigger("click");
	await flushPromises();
	expect(page.text()).toContain("Login page");
});
