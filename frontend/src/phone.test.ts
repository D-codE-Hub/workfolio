/** What a phone shows in place of tables, filters in a row and the sidebar. */
import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it } from "vitest";
import AppTabBar from "./components/AppTabBar.vue";
import ListFilters from "./components/ListFilters.vue";
import PageTop from "./components/PageTop.vue";
import RecordList from "./components/RecordList.vue";
import { isPhone } from "./composables/usePhone";
import { setBoot } from "./session";
import { makeBoot } from "./test/boot";
import { openPage, press } from "./test/page";

beforeEach(() => (isPhone.value = true));
afterEach(() => {
	isPhone.value = false;
	document.body.innerHTML = "";
});

it("tells the styles", () => {
	expect(document.documentElement.hasAttribute("data-phone")).toBe(true);
	isPhone.value = false;
	expect(document.documentElement.hasAttribute("data-phone")).toBe(false);
});

it("shows each record as a card that opens it, without what is empty", async () => {
	const columns = [
		{ key: "title", label: "Title", width: "2fr" },
		{ key: "cost", label: "Cost", width: "6rem", align: "right" as const },
		{ key: "email", label: "Email", width: "6rem", align: "right" as const },
		{ key: "start", label: "Start", width: "6rem", wideOnly: true },
	];
	const row = { name: "A", title: "First", cost: 0, email: null, start: "2027-01-01" };
	const list = mount(RecordList as any, {
		props: { columns, rows: [row], loading: false, error: null, total: 45 },
	});
	const card = list.get("li button");
	expect(card.text()).toMatch(/First\s*Cost\s*0$/);
	await card.trigger("click");
	expect(list.emitted("open")).toEqual([[row]]);
	expect(list.text()).toContain("Load more");
	expect(list.text()).toContain("1 of 45");
});

it("keeps the filters closed, and says how many are set", async () => {
	const fields = [{ key: "status", label: "Status", options: ["Active"] }];
	const props = { placeholder: "Search", fields, search: "", values: { status: "Active" } };
	const filters = mount(ListFilters as any, { props, attachTo: document.body });
	const toggle = filters.get("button[aria-expanded]");
	const panel = filters.get<HTMLElement>('[role="search"] > div:last-child');
	expect(toggle.text()).toBe("Filters (1)");
	expect(panel.element.style.display).toBe("none");
	await toggle.trigger("click");
	expect(panel.element.style.display).toBe("");
	filters.unmount();
});

it("has the daily screens as tabs and the others behind More", async () => {
	const boot = makeBoot("user");
	boot.permissions["WF Payment"].read = false;
	setBoot(boot);
	const { page } = await openPage(AppTabBar, "/clients/C-1");
	const tabs = page.findAll('[data-slot="mobile-nav-item"]');
	expect(tabs.map((tab) => tab.text())).toEqual(["Dashboard", "Projects", "Tasks", "More"]);
	expect(tabs.at(-1)!.attributes("data-state")).toBe("active");

	await press("More");
	const sheet = document.querySelector('[role="dialog"]')!;
	for (const text of ["Clients", "Reports", "Open Desk", "Log out"])
		expect(sheet.textContent).toContain(text);
	page.unmount();
});

it("has a way back in place of the path", async () => {
	const parents = [{ label: "Tasks", route: "/tasks" }];
	const { page, router } = await openPage(PageTop, "/tasks/T-1", { title: "Checkout", parents });
	const back = document.querySelector<HTMLElement>('button[aria-label="Back"]')!;
	expect(document.body.textContent).toContain("Checkout");
	back.click();
	await expect.poll(() => router.currentRoute.value.path).toBe("/tasks");
	page.unmount();
});
