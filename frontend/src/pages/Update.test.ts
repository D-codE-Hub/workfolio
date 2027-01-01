import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { isSignInNeeded } from "../api/signIn";
import { setBoot } from "../session";
import { makeBoot } from "../test/boot";
import { serve, serveUploads, setCookieUser } from "../test/server";
import Update from "./Update.vue";

const TASK = { name: "WF-TSK-00001", task_title: "Design", project: "WF-PRJ-0001" };
const PROJECT = [{ project_name: "Website" }];
const STEPS = ["One", "Two"].map((description, index) => ({
	name: `row${index + 1}`,
	idx: index + 1,
	parent: "WF-UPD-00001",
	description,
	remarks: null,
}));
const UPDATE = {
	name: "WF-UPD-00001",
	task: TASK.name,
	project: TASK.project,
	update_title: "Logo",
	update_date: "2027-01-01",
	client_visible: 0,
	work_summary: "<p>Drawn</p>",
	steps: STEPS,
	technical_notes: null,
	modified: "2027-01-01 10:00:00.000000",
};
const FILE = {
	name: "file1",
	file_name: "logo.png",
	file_url: "/private/files/logo.png",
	file_size: 2048,
	attached_to_name: UPDATE.name,
};

beforeEach(() => {
	setCookieUser("ann@example.com");
	setBoot(makeBoot());
	vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
	document.body.innerHTML = "";
	isSignInNeeded.value = false;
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

async function open(path: string) {
	const other = { template: "<div />" };
	const routes = [
		{ path: "/tasks/updates/:name", component: Update, props: true },
		{ path: "/:path(.*)*", component: other },
	];
	const router = createRouter({ history: createMemoryHistory(), routes });
	await router.push(path);
	const page = mount(
		{ template: "<RouterView />" },
		{ global: { plugins: [router] }, attachTo: document.body }
	);
	await settle();
	return { page, router };
}

const openNew = () => open(`/tasks/updates/new?task=${TASK.name}`);
const openSaved = () => open(`/tasks/updates/${UPDATE.name}`);
type Page = Awaited<ReturnType<typeof open>>["page"];

async function settle() {
	await flushPromises();
	await vi.dynamicImportSettled();
	await flushPromises();
}

const titleInput = (page: Page) => page.get<HTMLInputElement>("input[required]");
const press = (page: Page, label: string) => page.get(`[aria-label="${label}"]`).trigger("click");

async function pressText(text: string) {
	const buttons = Array.from(document.querySelectorAll("button"));
	buttons.find((button) => button.textContent?.trim() === text)!.click();
	await settle();
}

async function addFile(page: Page, name = "screen.png") {
	const input = page.get<HTMLInputElement>('input[type="file"]');
	Object.defineProperty(input.element, "files", {
		value: [new File(["content"], name)],
		configurable: true,
	});
	await input.trigger("change");
}

async function save(page: Page) {
	await page.get("form").trigger("submit");
	await settle();
}

it("adds an update to its task, internal unless ticked, then its file as private (TM-U10)", async () => {
	const sent = serve(...[TASK, PROJECT, UPDATE].map(answer));
	const uploads = serveUploads(answer(FILE));
	const { page, router } = await openNew();
	expect(page.text()).toContain("Only the team sees this update.");
	await titleInput(page).setValue("Logo");
	await pressText("Add step");
	await pressText("Add step");
	await page.findAll("li textarea")[0].setValue("Sketched");
	await addFile(page);
	expect(uploads).toHaveLength(0);
	await save(page);

	const { doc } = sent[2].body;
	expect(doc).toMatchObject({ doctype: "WF Task Update", task: TASK.name, client_visible: 0 });
	// The step that was left empty is not sent.
	expect(doc.steps).toEqual([{ description: "Sketched", remarks: "" }]);
	expect(uploads[0].get("doctype")).toBe("WF Task Update");
	expect(uploads[0].get("docname")).toBe(UPDATE.name);
	expect(uploads[0].get("is_private")).toBe("1");
	expect(router.currentRoute.value.path).toBe(`/tasks/${TASK.name}`);
});

it("moves a step, and sends only what changed with the version that was read (TM-U4)", async () => {
	const sent = serve(...[UPDATE, [FILE], TASK, PROJECT, UPDATE].map(answer));
	const { page } = await openSaved();
	expect(page.text()).toContain("logo.png");
	await press(page, "Move step 2 up");
	expect(document.activeElement?.getAttribute("aria-label")).toBe("Move step 1 down");
	await page.get('[role="switch"]').trigger("click");
	expect(page.text()).toContain("The client report shows");
	await save(page);
	expect(sent[4].body.fieldname).toEqual({
		client_visible: 1,
		steps: [
			{ name: "row2", description: "Two", remarks: null },
			{ name: "row1", description: "One", remarks: null },
		],
		modified: UPDATE.modified,
	});
});

it("keeps the text when the save is refused (TM-F8)", async () => {
	serve(...[UPDATE, [], TASK, PROJECT].map(answer), refusal("Changed by somebody else"));
	const { page, router } = await openSaved();
	await titleInput(page).setValue("Typed");
	await save(page);
	expect(page.get('form [role="alert"]').text()).toBe("Changed by somebody else");
	expect(titleInput(page).element.value).toBe("Typed");
	expect(router.currentRoute.value.path).toBe(`/tasks/updates/${UPDATE.name}`);
});

it("does not add the update twice when only its file failed", async () => {
	const sent = serve(...[TASK, PROJECT, UPDATE].map(answer));
	const uploads = serveUploads(refusal("File too large"), answer(FILE));
	const { page, router } = await openNew();
	await titleInput(page).setValue("Logo");
	await addFile(page);
	await save(page);
	expect(page.get('form [role="alert"]').text()).toContain("File too large");
	expect(page.text()).toContain("screen.png");
	expect(router.currentRoute.value.path).toBe(`/tasks/updates/${UPDATE.name}`);
	await save(page);
	expect(uploads).toHaveLength(2);
	expect(sent).toHaveLength(3);
	expect(router.currentRoute.value.path).toBe(`/tasks/${TASK.name}`);
});

it("waits for a sign-in when the session ends before an upload (TM-F2)", async () => {
	serve(...[UPDATE, [], TASK, PROJECT].map(answer));
	serveUploads({ status: 403, body: { exc_type: "PermissionError" } });
	const { page } = await openSaved();
	await addFile(page);
	setCookieUser(null);
	await save(page);
	expect(isSignInNeeded.value).toBe(true);
	expect(page.text()).toContain("screen.png");
});

it("asks before unsaved text is lost, and not otherwise (PD-39)", async () => {
	serve(...[UPDATE, [], TASK, PROJECT].map(answer));
	const { page, router } = await openSaved();
	const closing = () => {
		const event = new Event("beforeunload", { cancelable: true });
		window.dispatchEvent(event);
		return event.defaultPrevented;
	};
	expect(closing()).toBe(false);
	await titleInput(page).setValue("Typed");
	expect(closing()).toBe(true);

	const path = router.currentRoute.value.path;
	void router.push("/tasks");
	await settle();
	// The dialogs are drawn by the app's provider, which this test has not. Their state is enough.
	const { dialogs } = await import("../../node_modules/frappe-ui/src/utils/dialog");
	expect(dialogs.value).toHaveLength(1);
	expect(router.currentRoute.value.path).toBe(path);
});

it("offers to delete the update to a WF Manager only (TM-F4)", async () => {
	for (const [role, allowed] of [["manager", true], ["user", false]] as const) {
		setBoot(makeBoot(role));
		serve(...[UPDATE, [], TASK, PROJECT].map(answer));
		const { page } = await openSaved();
		expect(page.findAll("button").some((button) => button.text() === "Delete")).toBe(allowed);
		page.unmount();
	}
});
