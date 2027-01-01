import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { getToday } from "../status";
import { makeBoot } from "../test/boot";
import { answer, findButton, refusal, settleDialog } from "../test/page";
import { serve, setCookieUser } from "../test/server";
import PaymentDialog from "./PaymentDialog.vue";

const WEBSITE = { value: "WF-PRJ-0001", label: "Website" };
const CLIENT = answer([{ client_name: "Acme" }]);
const DRAFT = {
	name: "WF-PAY-00001",
	project: WEBSITE.value,
	payment_date: "2027-01-01",
	amount: 20000,
	payment_mode: "Cash",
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
enableAutoUnmount(afterEach);

async function open(name: string | null = null) {
	const wrapper = mount(PaymentDialog, {
		props: { open: false, name, project: WEBSITE },
		attachTo: document.body,
	});
	await wrapper.setProps({ open: true });
	await settleDialog();
	return wrapper;
}

async function typeAmountAndSave(amount: string) {
	const input = document.querySelector<HTMLInputElement>('input[type="number"]')!;
	input.value = amount;
	input.dispatchEvent(new Event("input", { bubbles: true }));
	document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
	await flushPromises();
}

it("shows the project's client, and never sends it (TM-Y1)", async () => {
	const sent = serve(CLIENT, answer({ name: "WF-PAY-00009" }));
	const wrapper = await open();
	const client = document.querySelector<HTMLInputElement>('input[disabled]:not([type="number"])')!;
	expect(client.value).toBe("Acme");
	await typeAmountAndSave("20000");
	expect(sent[1].body.doc).toMatchObject({
		doctype: "WF Payment",
		project: WEBSITE.value,
		amount: 20000,
		payment_date: getToday(),
	});
	expect(sent[1].body.doc).not.toHaveProperty("client");
	expect(wrapper.emitted("saved")).toEqual([["WF-PAY-00009"]]);
});

it("shows the server's refusal unchanged and keeps what was typed (TM-F3)", async () => {
	serve(CLIENT, refusal("Amount must be greater than zero."));
	await open();
	await typeAmountAndSave("0");
	const dialog = document.querySelector('[role="dialog"]')!;
	expect(dialog.textContent).toContain("Amount must be greater than zero.");
	expect(dialog.querySelector<HTMLInputElement>('input[type="number"]')!.value).toBe("0");
});

it("sends only what changed in a draft, with the version that was read", async () => {
	const sent = serve(answer(DRAFT), CLIENT, answer(DRAFT));
	await open(DRAFT.name);
	await typeAmountAndSave("25000");
	expect(sent.at(-1)!.body.fieldname).toEqual({ amount: 25000, modified: DRAFT.modified });
});

it("lets only a manager delete a draft (TM-X5, TM-F4)", async () => {
	serve(answer(DRAFT), CLIENT);
	const wrapper = await open(DRAFT.name);
	expect(findButton("Delete")).toBeDefined();
	wrapper.unmount();
	setBoot(makeBoot("user"));
	serve(answer(DRAFT), CLIENT);
	await open(DRAFT.name);
	expect(findButton("Delete")).toBeUndefined();
});
