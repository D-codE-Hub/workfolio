import { flushPromises } from "@vue/test-utils";
import { expect, it } from "vitest";
import { ref } from "vue";
import { useRecordList } from "./useRecordList";

const makeRows = (count: number) => Array.from({ length: count }, (_, index) => ({ name: `R${index}` }));

it("loads a page at a time until there are no more (TM-F5)", async () => {
	const all = makeRows(45);
	const list = useRecordList(async (start, length) => all.slice(start, start + length), () => 0);
	expect(list.loading.value).toBe(true);
	await flushPromises();
	expect([list.rows.value.length, list.hasMore.value]).toEqual([20, true]);
	await list.loadMore();
	await list.loadMore();
	expect([list.rows.value.length, list.hasMore.value]).toEqual([45, false]);
	await list.reload();
	expect(list.rows.value).toHaveLength(45);
});

it("does not repeat a row that moved to the next page", async () => {
	let all = makeRows(25);
	const list = useRecordList(async (start, length) => all.slice(start, start + length), () => 0);
	await flushPromises();
	all = [{ name: "New" }, ...all];
	await list.loadMore();
	const names = list.rows.value.map((row) => row.name);
	expect(new Set(names).size).toBe(names.length);
});

it("ignores a slow answer to an earlier filter", async () => {
	const filter = ref("old");
	const answers: Record<string, (rows: { name: string }[]) => void> = {};
	const list = useRecordList<{ name: string }>(
		() => new Promise((resolve) => (answers[filter.value] = resolve)),
		() => filter.value
	);
	filter.value = "new";
	await flushPromises();
	answers.new([{ name: "new" }]);
	await flushPromises();
	answers.old([{ name: "old" }]);
	await flushPromises();
	expect(list.rows.value).toEqual([{ name: "new" }]);
});

it("keeps the rows and the error when a page fails", async () => {
	let isDown = false;
	const list = useRecordList(
		async (start, length) => {
			if (isDown) throw new Error("Down");
			return makeRows(45).slice(start, start + length);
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
