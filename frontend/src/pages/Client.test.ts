import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import Client from "./Client.vue";

const ACME = { name: "WF-CLI-0001", client_name: "Acme", status: "Active", email: "a@acme.in" };
const PROJECTS = [
	{ name: "WF-PRJ-0002", project_name: "Mobile", status: "On Hold", project_cost: 500 },
	{ name: "WF-PRJ-0001", project_name: "Website", status: "In Progress", project_cost: 100 },
];
const FIGURES = {
	"WF-PRJ-0001": { progress: 66.6, outstanding: 45 },
	"WF-PRJ-0002": { progress: 20, outstanding: 7 },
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

async function open() {
	const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
	const router = createRouter({ history: createMemoryHistory(), routes });
	const wrapper = mount(Client, {
		props: { name: ACME.name },
		global: { plugins: [router] },
		attachTo: document.body,
	});
	await flushPromises();
	return wrapper;
}

const pageText = () => document.body.textContent;

it("lists the client's projects with figures from one call (TM-F6)", async () => {
	const sent = serve(
		{ body: { message: ACME } },
		{ body: { message: PROJECTS } },
		{ body: { message: FIGURES } }
	);
	const page = await open();
	expect(sent).toHaveLength(3);
	const query = (url: string) => new URL(url, "http://site").searchParams;
	expect(query(sent[1].url).get("filters")).toBe('[["client","=","WF-CLI-0001"]]');
	expect(query(sent[2].url).get("projects")).toBe('["WF-PRJ-0002","WF-PRJ-0001"]');
	const rows = page.findAll('button[data-slot="list-row"]').map((row) => row.text());
	expect(rows[0]).toContain("20%");
	expect(rows[1]).toContain("66.6%");
	expect(rows[1]).toContain("₹45.00");
});

it("creates a project in Desk for this client, unless the client is inactive", async () => {
	const openTab = vi.spyOn(window, "open").mockReturnValue(null);
	serve({ body: { message: ACME } }, { body: { message: [] } });
	const page = await open();
	expect(pageText()).toContain("No projects yet");
	const button = Array.from(document.querySelectorAll("button")).find((one) =>
		one.textContent?.includes("New project")
	)!;
	button.click();
	expect(openTab).toHaveBeenCalledWith(
		"/desk/wf-project/new?client=WF-CLI-0001",
		"_blank",
		"noopener"
	);
	page.unmount();

	serve({ body: { message: { ...ACME, status: "Inactive" } } }, { body: { message: [] } });
	await open();
	expect(pageText()).toContain("Edit");
	expect(pageText()).not.toContain("New project");
});
