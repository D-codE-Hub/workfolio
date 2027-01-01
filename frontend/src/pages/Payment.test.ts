import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { FrappeUIProvider } from "frappe-ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { h } from "vue";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { answer, findButton, openPage, press, refusal, settleDialog } from "../test/page";
import { serve, setCookieUser } from "../test/server";
import Payment from "./Payment.vue";

const DRAFT = {
	name: "WF-PAY-00002",
	project: "WF-PRJ-0001",
	client: "WF-CLI-0001",
	payment_date: "2027-01-02",
	amount: 30000,
	payment_mode: "UPI",
	transaction_reference: "REF-1",
	notes: null,
	amended_from: null,
	docstatus: 0,
	modified: "2027-01-02 10:00:00.000000",
};
const SUBMITTED = { ...DRAFT, docstatus: 1 };
const CANCELLED = { ...DRAFT, docstatus: 2 };
const NAMES = [{ project_name: "Website", client_name: "Acme" }];

beforeEach(() => {
	setCookieUser("ann@example.com");
	setBoot(makeBoot("user"));
	vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
	document.body.innerHTML = "";
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});
enableAutoUnmount(afterEach);

/** The answers a page needs for one payment: the record, its names, and the amendment of a cancelled one. */
const read = (payment: typeof DRAFT, amendment: object[] = []) =>
	[payment, NAMES, ...(payment.docstatus === 2 ? [amendment] : [])].map(answer);

/** In the provider, which shows the questions that `dialog` asks. */
function open() {
	const page = () => h(FrappeUIProvider, () => h(Payment, { name: DRAFT.name }));
	return openPage(page, `/payments/${DRAFT.name}`);
}

const getQuestion = () => document.querySelector('[role="dialog"], [role="alertdialog"]');

it("submits after a question that names the amount and project (TM-Y4)", async () => {
	const sent = serve(...read(DRAFT), answer(SUBMITTED), ...read(SUBMITTED));
	const { page } = await open();
	for (const text of ["Website", "Acme", "REF-1", "Draft"]) expect(page.text()).toContain(text);
	await press("Submit");
	expect(getQuestion()!.textContent).toContain("₹30,000.00 for Website");
	expect(sent).toHaveLength(2);
	await press("Submit");
	expect(sent[2].url).toContain("frappe.client.submit");
	expect(sent[2].body.doc).toEqual({ ...DRAFT, doctype: "WF Payment" });
	expect(page.text()).toContain("Submitted");
	expect(findButton("Edit")).toBeUndefined();
});

it("cancels after a question, and then offers to amend", async () => {
	const sent = serve(...read(SUBMITTED), answer(CANCELLED), ...read(CANCELLED));
	await open();
	await press("Cancel payment");
	expect(getQuestion()!.textContent).toContain("₹30,000.00 for Website");
	await press("Cancel payment");
	expect(sent[2].url).toContain("frappe.client.cancel");
	expect(sent[2].body).toEqual({ doctype: "WF Payment", name: DRAFT.name });
	expect(findButton("Amend")).toBeDefined();
});

it("shows the refusal when somebody else changed it first, and reads it again (TM-F8)", async () => {
	serve(...read(DRAFT), refusal("Changed by somebody else"), ...read({ ...DRAFT, amount: 5 }));
	const { page } = await open();
	await press("Submit");
	await press("Submit");
	expect(getQuestion()!.textContent).toContain("Changed by somebody else");
	expect(page.text()).toContain("₹5.00");
	// An open question would stay for the next test.
	await press("Cancel");
});

it("amends with a new draft that is linked to the cancelled one (TM-Y7)", async () => {
	const sent = serve(
		...read(CANCELLED),
		answer([{ client_name: "Acme" }]),
		answer({ ...DRAFT, name: "WF-PAY-00002-1" })
	);
	const { router } = await open();
	await press("Amend");
	await settleDialog();
	document.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }));
	await flushPromises();
	expect(sent[4].url).toContain("frappe.client.insert");
	expect(sent[4].body.doc).toEqual({
		doctype: "WF Payment",
		project: DRAFT.project,
		payment_date: DRAFT.payment_date,
		amount: 30000,
		payment_mode: "UPI",
		transaction_reference: "REF-1",
		notes: "",
		amended_from: DRAFT.name,
	});
	expect(router.currentRoute.value.path).toBe("/payments/WF-PAY-00002-1");
});

it("links to the correction in place of a second one", async () => {
	serve(...read(CANCELLED, [{ name: "WF-PAY-00002-1" }]));
	const { page } = await open();
	expect(page.find('a[href="/payments/WF-PAY-00002-1"]').exists()).toBe(true);
	expect(findButton("Amend")).toBeUndefined();
});

it("offers only what the user may do (TM-F4)", async () => {
	const boot = makeBoot("user");
	Object.assign(boot.permissions["WF Payment"], { write: false, submit: false });
	setBoot(boot);
	serve(...read(DRAFT));
	await open();
	for (const text of ["Edit", "Submit"]) expect(findButton(text)).toBeUndefined();
});
