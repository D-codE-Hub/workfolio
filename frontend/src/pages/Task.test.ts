import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import Task from "./Task.vue";

const TASK = {
	name: "WF-TSK-00001",
	task_title: "Design",
	project: "WF-PRJ-0001",
	status: "In Progress",
	priority: "High",
	start_date: null,
	due_date: null,
	completed_date: null,
	description: null,
	remarks: null,
	modified: "2027-01-01 10:00:00.000000",
};
const DONE = { ...TASK, status: "Completed", completed_date: "2027-01-02", modified: "later" };
const PROJECT = [{ project_name: "Website" }];
const UPDATE = {
	name: "WF-UPD-00001",
	update_title: "Task reopened",
	client_visible: 0,
	update_date: "2027-01-03",
	work_summary: "<p>Reason: Logo changed</p>",
	technical_notes: null,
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
// Runs before the cleanup above, which would take an open dialog away from under Vue.
enableAutoUnmount(afterEach);

const answer = (message: unknown) => ({ body: { message } });
const refusal = (message: string) => ({
	status: 417,
	body: { _server_messages: JSON.stringify([JSON.stringify({ message })]) },
});

async function open() {
	const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
	const router = createRouter({ history: createMemoryHistory(), routes });
	await router.push("/tasks/WF-TSK-00001");
	const page = mount(Task, {
		props: { name: "WF-TSK-00001" },
		global: { plugins: [router] },
		attachTo: document.body,
	});
	await flushPromises();
	return page;
}

type Page = Awaited<ReturnType<typeof open>>;
const findButton = (page: Page, text: string) =>
	page.findAll("button").find((button) => button.text() === text);

it("completes a task with the version that was read, and shows the server's date (TM-T3)", async () => {
	const sent = serve(
		...[TASK, PROJECT, [], DONE, DONE, [], PROJECT].map(answer)
	);
	const page = await open();
	expect(page.get("aside").text()).toContain("Website");
	await findButton(page, "Mark complete")!.trigger("click");
	await flushPromises();
	expect(sent[3].body).toEqual({
		doctype: "WF Task",
		name: TASK.name,
		fieldname: { status: "Completed", modified: TASK.modified },
	});
	expect(page.get("aside").text()).toContain("02-01-2027");
	expect(findButton(page, "Mark complete")).toBeUndefined();
	expect(page.find('[aria-haspopup="menu"]').exists()).toBe(false);
});

it("reopens with a reason, then shows the update the server added (TM-T4)", async () => {
	const sent = serve(
		...[
			DONE,
			PROJECT,
			[],
			{ name: TASK.name, status: "In Progress" },
			TASK,
			[UPDATE],
			PROJECT,
			[],
			[],
		].map(answer)
	);
	const page = await open();
	await findButton(page, "Reopen")!.trigger("click");
	await flushPromises();
	// The dialog looks for the field to focus a moment after it opens.
	await new Promise(requestAnimationFrame);
	const reason = document.querySelector<HTMLTextAreaElement>('[role="dialog"] textarea')!;
	reason.value = "Logo changed";
	reason.dispatchEvent(new Event("input", { bubbles: true }));
	document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
	await flushPromises();
	expect(sent[3].url).toContain("workfolio.api.task.reopen");
	expect(sent[3].body).toEqual({ task: TASK.name, reason: "Logo changed" });
	expect(page.text()).toContain("Task reopened");
	expect(findButton(page, "Mark complete")).toBeDefined();
});

it("keeps the status when somebody else saved first, and offers to reload (TM-F8)", async () => {
	serve(answer(TASK), answer(PROJECT), answer([]), refusal("Changed by somebody else"));
	const page = await open();
	await findButton(page, "Mark complete")!.trigger("click");
	await flushPromises();
	expect(page.get('[role="alert"]').text()).toBe("Changed by somebody else");
	expect(page.get("aside").text()).toContain("In Progress");
	serve(answer(DONE), answer([]), answer(PROJECT));
	await findButton(page, "Reload task")!.trigger("click");
	await flushPromises();
	expect(page.get("aside").text()).toContain("Completed");
	expect(page.find('[role="alert"]').exists()).toBe(false);
});

it("shows a user who may not write the status only (TM-F4)", async () => {
	const boot = makeBoot("user");
	boot.permissions["WF Task"].write = false;
	setBoot(boot);
	serve(answer(TASK), answer(PROJECT), answer([]));
	const page = await open();
	for (const text of ["Edit", "Mark complete"]) expect(findButton(page, text)).toBeUndefined();
	expect(page.get("aside").text()).toContain("In Progress");
});
