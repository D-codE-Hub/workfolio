import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import Tasks from "./Tasks.vue";

const TASK = {
	name: "WF-TSK-00001",
	task_title: "Design",
	project: "WF-PRJ-0001",
	project_name: "Website",
	status: "To Do",
	priority: "High",
	due_date: "2020-01-01",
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

async function open(query = "") {
	const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
	const router = createRouter({ history: createMemoryHistory(), routes });
	await router.push(`/tasks${query}`);
	const page = mount(Tasks, { global: { plugins: [router] }, attachTo: document.body });
	await flushPromises();
	return { page, router };
}

const readQuery = (url: string) => new URL(url, "http://site").searchParams;

it("opens with the open tasks, the earliest due first, and marks overdue ones (PD-37)", async () => {
	const sent = serve({ body: { message: [TASK] } });
	const { page, router } = await open();
	expect(sent).toHaveLength(1);
	const query = readQuery(sent[0].url);
	expect(query.get("filters")).toBe('[["status","in",["To Do","In Progress","On Hold"]]]');
	expect(query.get("order_by")).toBe("`tabWF Task`.due_date is null asc, `tabWF Task`.due_date asc, `tabWF Task`.creation desc, `tabWF Task`.name desc");
	expect(page.findAll('[aria-label="Overdue"]')).toHaveLength(1);
	await page.get('button[data-slot="list-row"]').trigger("click");
	await flushPromises();
	expect(router.currentRoute.value.path).toBe("/tasks/WF-TSK-00001");
});

it("filters by what is in the address, and names the project there", async () => {
	const sent = serve(
		{ body: { message: [] } },
		{ body: { message: [{ project_name: "Website" }] } }
	);
	const { page } = await open("?status=Completed&priority=Urgent&project=WF-PRJ-0001");
	expect(readQuery(sent[0].url).get("filters")).toBe(
		'[["status","=","Completed"],["priority","=","Urgent"],["project","=","WF-PRJ-0001"]]'
	);
	expect(page.get('[role="search"]').text()).toContain("Website");
	expect(page.text()).toContain("No task matches");
});

it("shows every status when asked", async () => {
	const sent = serve({ body: { message: [] } });
	await open("?status=All tasks");
	expect(readQuery(sent[0].url).get("filters")).toBe("[]");
});

it("counts the tasks with the same filters and search when there is another page (TM-F5)", async () => {
	const tasks = Array.from({ length: 21 }, (_, index) => ({ ...TASK, name: `T${index}` }));
	const sent = serve(
		{ body: { message: [{ name: "WF-PRJ-0001" }] } },
		{ body: { message: tasks } },
		{ body: { message: [{ total: 45 }] } }
	);
	const { page } = await open("?search=des");
	expect(page.findAll('button[data-slot="list-row"]')).toHaveLength(20);
	expect(page.text()).toContain("20 of 45");
	const [projects, list, count] = sent;
	expect(readQuery(projects.url).get("filters")).toBe('[["project_name","like","%des%"]]');
	expect(list.body.or_filters).toEqual([
		["task_title", "like", "%des%"],
		["project", "in", ["WF-PRJ-0001"]],
	]);
	expect(count.body.fields).toEqual(["count(name) as total"]);
	for (const key of ["filters", "or_filters"]) expect(count.body[key]).toEqual(list.body[key]);
});
