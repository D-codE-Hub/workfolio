import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import TaskDialog from "./TaskDialog.vue";

const WEBSITE = { value: "WF-PRJ-0001", label: "Website" };
const TASK = {
	name: "WF-TSK-00001",
	task_title: "Design",
	project: WEBSITE.value,
	status: "Completed",
	priority: "High",
	completed_date: "2027-01-02",
	modified: "2027-01-02 10:00:00.000000",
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
// Runs before the cleanup above, and stops the text editor's timer, which would outlive the test environment.
enableAutoUnmount(afterEach);

async function openDialog(name: string | null) {
	const wrapper = mount(TaskDialog, {
		props: { open: false, name, project: WEBSITE },
		attachTo: document.body,
	});
	await wrapper.setProps({ open: true });
	await flushPromises();
	await vi.dynamicImportSettled();
	return wrapper;
}

async function typeTitleAndSave(text: string) {
	const input = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
	input.value = text;
	input.dispatchEvent(new Event("input", { bubbles: true }));
	document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
	await flushPromises();
}

const getText = () => document.querySelector('[role="dialog"]')!.textContent;

it("creates a task in the project it was opened with", async () => {
	const sent = serve({ body: { message: { name: "WF-TSK-00009" } } });
	const wrapper = await openDialog(null);
	expect(getText()).toContain("Status");
	await typeTitleAndSave("Logo");
	expect(sent[0].body.doc).toMatchObject({
		doctype: "WF Task",
		task_title: "Logo",
		project: WEBSITE.value,
		status: "To Do",
		priority: "Medium",
	});
	expect(wrapper.emitted("saved")).toEqual([["WF-TSK-00009"]]);
});

it("edits a completed task's date but not its status, and sends only changes (PD-10, PD-38)", async () => {
	const sent = serve({ body: { message: TASK } }, { body: { message: TASK } });
	await openDialog(TASK.name);
	expect(getText()).toContain("Completed date");
	expect(getText()).not.toContain("Status");
	await typeTitleAndSave("Logo");
	expect(sent[1].body.fieldname).toEqual({ task_title: "Logo", modified: TASK.modified });
});

it("lets only a manager delete (TM-F4)", async () => {
	setBoot(makeBoot("user"));
	serve({ body: { message: TASK } });
	await openDialog(TASK.name);
	expect(getText()).not.toContain("Delete");
});
