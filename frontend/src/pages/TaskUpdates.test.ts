import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, setCookieUser } from "../test/server";
import TaskUpdates from "./TaskUpdates.vue";

const makeUpdate = (name: string, values: object) => ({
	name,
	update_title: name,
	update_date: "2027-01-01",
	client_visible: 0,
	work_summary: "<p>Done</p>",
	technical_notes: null,
	...values,
});

beforeEach(() => {
	setCookieUser("ann@example.com");
	setBoot(makeBoot());
});
afterEach(() => vi.unstubAllGlobals());

it("shows each update whole, newest first, with what is internal marked (TM-U3, PD-36)", async () => {
	const updates = [
		makeUpdate("Second", { client_visible: 1, technical_notes: "<p>Cache</p>" }),
		makeUpdate("First", {}),
	];
	const steps = [
		{ name: "a", parent: "First", description: "Draw", remarks: null },
		{ name: "b", parent: "Second", description: "Build", remarks: "Slow" },
	];
	const file = { name: "f", file_name: "a.png", file_url: "/private/files/a.png", file_size: 9 };
	const sent = serve(
		...[updates, steps, [{ ...file, attached_to_name: "First" }]].map((message) => ({
			body: { message },
		}))
	);
	const stubs = { RouterLink: { template: "<a><slot /></a>" } };
	const page = mount(TaskUpdates, { props: { task: "T" }, global: { stubs } });
	await flushPromises();
	await vi.dynamicImportSettled();
	await flushPromises();

	const [second, first] = page.findAll("article");
	for (const text of ["Second", "Client-visible", "Build", "Internal: Slow", "Cache"]) {
		expect(second.text()).toContain(text);
	}
	for (const text of ["First", "Internal", "Draw", "Done"]) expect(first.text()).toContain(text);
	expect(first.get("a[target]").attributes("href")).toBe("/private/files/a.png");
	expect(second.find("a[target]").exists()).toBe(false);
	// One call for the steps and one for the files, however many updates there are.
	expect(sent).toHaveLength(3);
	expect(new URL(sent[1].url, "http://site").searchParams.get("parent")).toBe("WF Task Update");
});
