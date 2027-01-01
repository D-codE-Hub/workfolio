import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import RecordList from "./RecordList.vue";

const COLUMNS = [
	{ key: "title", label: "Title", width: "2fr" },
	{ key: "amount", label: "Amount", width: "6rem", align: "right" as const },
];
const ROWS = [{ name: "A", title: "First", amount: 0 }];

function mountList(props: object) {
	return mount(RecordList as any, {
		props: { columns: COLUMNS, rows: [], loading: false, error: null, ...props },
	});
}

it("has a loading, an empty and an error state (TM-F5)", async () => {
	expect(mountList({ loading: true }).attributes("aria-busy")).toBe("true");
	expect(mountList({}).text()).toContain("Nothing here yet");

	const failed = mountList({ error: new Error("No connection") });
	expect(failed.text()).toContain("No connection");
	expect(failed.text()).not.toContain("Nothing here yet");
	await failed.get("button").trigger("click");
	expect(failed.emitted("retry")).toHaveLength(1);
});

it("shows a zero, and opens the row that is clicked", async () => {
	const list = mountList({ rows: ROWS });
	expect(list.text()).toContain("0");
	// A button, so the keyboard reaches it (TM-F9).
	await list.get('button[data-slot="list-row"]').trigger("click");
	expect(list.emitted("open")).toEqual([[ROWS[0]]]);
});

it("offers the next page only when there is one, and other page lengths (TM-F5)", async () => {
	const whole = mountList({ rows: ROWS, total: 1 });
	expect(whole.text()).toContain("1 of 1");
	expect(whole.text()).not.toContain("Load more");

	const list = mountList({ rows: ROWS, total: 45 });
	expect(list.text()).toContain("1 of 45");
	const find = (text: string) => list.findAll("button").find((one) => one.text() === text)!;
	await find("Load more").trigger("click");
	expect(list.emitted("loadMore")).toHaveLength(1);
	await find("50").trigger("click");
	expect(list.emitted("update:pageLength")).toEqual([[50]]);
});

it("has no pagination without a total", () => {
	expect(mountList({ rows: ROWS }).findAll("button")).toHaveLength(1);
});
