import { flushPromises } from "@vue/test-utils";
import { expect, it } from "vitest";
import { ref } from "vue";
import { useRecordList } from "./useRecordList";

interface Row {
	name: string;
}

const makeRows = (count: number) => Array.from({ length: count }, (_, index) => ({ name: `R${index}` }));
const cut = (all: Row[], start: number, length: number) => ({
	rows: all.slice(start, start + length),
	total: all.length,
});

it("loads a page at a time until there are no more (TM-F5)", async () => {
	const all = makeRows(45);
	const list = useRecordList(async (start, length) => cut(all, start, length), () => 0);
	expect(list.loading.value).toBe(true);
	await flushPromises();
	expect([list.rows.value.length, list.total.value, list.hasMore.value]).toEqual([20, 45, true]);
	await list.loadMore();
	await list.loadMore();
	expect([list.rows.value.length, list.total.value, list.hasMore.value]).toEqual([45, 45, false]);
	await list.reload();
	expect(list.rows.value).toHaveLength(45);
});

it("does not repeat a row that moved to the next page", async () => {
	let all = makeRows(25);
	const list = useRecordList(async (start, length) => cut(all, start, length), () => 0);
	await flushPromises();
	all = [{ name: "New" }, ...all];
	await list.loadMore();
	const names = list.rows.value.map((row) => row.name);
	expect(new Set(names).size).toBe(names.length);
	// The new record is not among the rows, but there is no further page to ask for.
	expect(list.hasMore.value).toBe(false);
});

it("ignores a slow answer to an earlier filter", async () => {
	const filter = ref("old");
	const answers: Record<string, (page: { rows: Row[]; total: number }) => void> = {};
	const list = useRecordList<Row>(
		() => new Promise((resolve) => (answers[filter.value] = resolve)),
		() => filter.value
	);
	filter.value = "new";
	await flushPromises();
	answers.new({ rows: [{ name: "new" }], total: 1 });
	await flushPromises();
	answers.old({ rows: [{ name: "old" }], total: 1 });
	await flushPromises();
	expect(list.rows.value).toEqual([{ name: "new" }]);
});

it("keeps the rows and the error when a page fails", async () => {
	let isDown = false;
	const list = useRecordList(
		async (start, length) => {
			if (isDown) throw new Error("Down");
			return cut(makeRows(45), start, length);
		},
		() => 0
	);
	await flushPromises();
	isDown = true;
	await list.loadMore();
	expect(list.rows.value).toHaveLength(20);
	expect((list.error.value as Error).message).toBe("Down");
	isDown = false;
	await list.loadMore();
	expect(list.error.value).toBeNull();
});

it("starts again with the chosen page length, and keeps it for the next page", async () => {
	const all = makeRows(120);
	const list = useRecordList(async (start, length) => cut(all, start, length), () => 0);
	await flushPromises();
	list.pageLength.value = 50;
	await flushPromises();
	expect(list.rows.value).toHaveLength(50);
	await list.loadMore();
	expect(list.rows.value).toHaveLength(100);
	list.pageLength.value = 20;
	await flushPromises();
	expect(list.rows.value).toHaveLength(20);
});
