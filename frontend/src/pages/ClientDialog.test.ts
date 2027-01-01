import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import ClientDialog from "./ClientDialog.vue";

const ACME = {
	name: "WF-CLI-0001",
	client_name: "Acme",
	company_name: null,
	status: "Active",
	email: null,
	phone: null,
	address: null,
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

async function openDialog(name: string | null) {
	const wrapper = mount(ClientDialog, { props: { open: false, name }, attachTo: document.body });
	await wrapper.setProps({ open: true });
	await flushPromises();
	return wrapper;
}

const input = () => document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
const buttons = () => Array.from(document.querySelectorAll("button")).map((button) => button.textContent?.trim());

async function type(text: string) {
	input().value = text;
	input().dispatchEvent(new Event("input", { bubbles: true }));
	await flushPromises();
}

async function save() {
	document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
	await flushPromises();
}

it("sends only what changed, with the time the record was read", async () => {
	const sent = serve({ body: { message: ACME } }, { body: { message: ACME } });
	const wrapper = await openDialog(ACME.name);
	await type("Acme Ltd");
	await save();
	expect(sent[1].body).toEqual({
		doctype: "WF Client",
		name: ACME.name,
		fieldname: { client_name: "Acme Ltd", modified: ACME.modified },
	});
	expect(wrapper.emitted("saved")).toHaveLength(1);
	expect(wrapper.emitted("update:open")?.at(-1)).toEqual([false]);
});

it("shows the server's message beside the form and keeps the text (TM-F3)", async () => {
	const message = JSON.stringify({ message: "nobody is not a valid Email Address" });
	serve({ status: 417, body: { _server_messages: JSON.stringify([message]) } });
	const wrapper = await openDialog(null);
	await type("Acme");
	await save();
	expect(document.querySelector('form [role="alert"]')?.textContent).toBe(
		"nobody is not a valid Email Address"
	);
	expect(input().value).toBe("Acme");
	expect(wrapper.emitted("update:open")).toBeUndefined();
});

it("offers Delete to a manager only (TM-F4)", async () => {
	serve({ body: { message: ACME } }, { body: { message: ACME } });
	const wrapper = await openDialog(ACME.name);
	expect(buttons()).toContain("Delete");
	wrapper.unmount();

	setBoot(makeBoot("user"));
	await openDialog(ACME.name);
	expect(buttons()).toContain("Save");
	expect(buttons()).not.toContain("Delete");
});
