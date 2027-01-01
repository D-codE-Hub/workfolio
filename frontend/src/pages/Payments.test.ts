import { enableAutoUnmount, flushPromises } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { answer, openPage, readQuery } from "../test/page";
import { serve, setCookieUser } from "../test/server";
import Payments from "./Payments.vue";

const PAYMENT = {
	name: "WF-PAY-00001",
	project_name: "Website",
	client_name: "Acme",
	payment_date: "2027-01-01",
	amount: 20000,
	payment_mode: "Cash",
	docstatus: 1,
};
/** Figures that do not follow from the rows, so one calculated here would show. */
const ALL = { received: 500, outstanding: 70, credit: 9 };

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

it("lists payments under the figures of all projects, and opens one (TM-F6, PD-42)", async () => {
	serve(answer([PAYMENT]), answer({ figures: ALL }));
	const { page, router } = await openPage(Payments, "/payments");
	expect(page.get("section").text()).toContain("All projects");
	for (const text of ["₹500.00", "₹70.00", "₹9.00"]) {
		expect(page.get("section").text()).toContain(text);
	}
	const row = page.get('button[data-slot="list-row"]');
	for (const text of ["Website", "Acme", "Submitted", "₹20,000.00"]) {
		expect(row.text()).toContain(text);
	}
	await row.trigger("click");
	await flushPromises();
	expect(router.currentRoute.value.path).toBe("/payments/WF-PAY-00001");
});

it("filters by what is in the address, and shows that project's figures", async () => {
	const project = "WF-PRJ-0001";
	const sent = serve(
		answer([]),
		answer([{ project_name: "Website" }]),
		answer({ [project]: { ...ALL, received: 300 } })
	);
	const { page } = await openPage(
		Payments,
		`/payments?status=Draft&payment_mode=UPI&project=${project}`
	);
	expect(readQuery(sent[0].url).get("filters")).toBe(
		`[["docstatus","=",0],["payment_mode","=","UPI"],["project","=","${project}"]]`
	);
	expect(page.get("section").text()).toContain("Website");
	expect(page.get("section").text()).toContain("₹300.00");
	expect(page.text()).toContain("No payment matches");
});
