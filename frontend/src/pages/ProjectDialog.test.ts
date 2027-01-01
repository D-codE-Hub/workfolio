import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import ProjectDialog from "./ProjectDialog.vue";

const ACME = { value: "WF-CLI-0001", label: "Acme" };
const WEBSITE = {
	name: "WF-PRJ-0001",
	project_name: "Website",
	client: ACME.value,
	status: "In Progress",
	start_date: "2027-01-01",
	expected_end_date: null,
	project_cost: 100000,
	description: '<ol><li data-list="bullet">Fast</li></ol>',
	notes: null,
	modified: "2027-01-01 10:00:00.000000",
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
	const wrapper = mount(ProjectDialog, {
		props: { open: false, name, client: ACME },
		attachTo: document.body,
	});
	await wrapper.setProps({ open: true });
	await flushPromises();
	await vi.dynamicImportSettled();
	return wrapper;
}

async function type(input: HTMLInputElement, text: string) {
	input.value = text;
	input.dispatchEvent(new Event("input", { bubbles: true }));
	await flushPromises();
}

async function save() {
	document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
	await flushPromises();
}

const nameInput = () => document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
const costInput = () => document.querySelector<HTMLInputElement>('input[type="number"]')!;

it("creates a project for the client it was opened with", async () => {
	const sent = serve({ body: { message: { name: "WF-PRJ-0009" } } });
	const wrapper = await openDialog(null);
	await type(nameInput(), "Shop");
	await type(costInput(), "2500.5");
	await save();
	expect(sent[0].body.doc).toMatchObject({
		doctype: "WF Project",
		project_name: "Shop",
		client: ACME.value,
		status: "Not Started",
		project_cost: 2500.5,
	});
	expect(wrapper.emitted("saved")).toEqual([["WF-PRJ-0009"]]);
});

it("sends only what changed, and not a text or cost that is the same again", async () => {
	const sent = serve({ body: { message: WEBSITE } }, { body: { message: WEBSITE } });
	await openDialog(WEBSITE.name);
	expect(document.querySelector('[role="dialog"]')?.textContent).toContain("Acme");
	expect(document.querySelector('[role="dialog"] ul')?.textContent).toBe("Fast");
	await type(costInput(), "1");
	await type(costInput(), "100000");
	await type(nameInput(), "Shop");
	await save();
	expect(sent[1].body.fieldname).toEqual({ project_name: "Shop", modified: WEBSITE.modified });
});

it("shows the server's refusal and keeps what was typed (TM-F3)", async () => {
	const message = JSON.stringify({ message: "Client cannot be changed" });
	serve(
		{ body: { message: WEBSITE } },
		{ status: 417, body: { _server_messages: JSON.stringify([message]) } }
	);
	await openDialog(WEBSITE.name);
	await type(nameInput(), "Shop");
	await save();
	expect(document.querySelector('form [role="alert"]')?.textContent).toBe(
		"Client cannot be changed"
	);
	expect(nameInput().value).toBe("Shop");
});
