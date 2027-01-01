import { computed, ref, shallowRef, watch } from "vue";

export const PAGE_LENGTH = 20;

type LoadPage<Row> = (start: number, length: number) => Promise<Row[]>;

/** A list that loads in pages, and starts again when `filters` changes. */
export function useRecordList<Row extends { name: string }>(
	loadPage: LoadPage<Row>,
	filters: () => unknown
) {
	const rows = shallowRef<Row[]>([]);
	const hasMore = ref(false);
	const error = shallowRef<unknown>(null);
	const pending = ref(0);
	let newest = 0;

	/** Asks for one row too many, which tells whether there is another page. */
	async function load(start: number, length: number) {
		const request = ++newest;
		pending.value++;
		error.value = null;
		try {
			const page = await loadPage(start, length + 1);
			// A slow answer to an earlier filter must not replace the newer one.
			if (request !== newest) return;
			hasMore.value = page.length > length;
			rows.value = append(rows.value.slice(0, start), page.slice(0, length));
		} catch (reason) {
			if (request === newest) error.value = reason;
		} finally {
			pending.value--;
		}
	}

	const loadMore = () => load(rows.value.length, PAGE_LENGTH);
	/** Keeps as many rows as are showing, so a save does not move the reader back to the first page. */
	const reload = () => load(0, Math.max(rows.value.length, PAGE_LENGTH));

	watch(filters, () => load(0, PAGE_LENGTH), { immediate: true, deep: true });

	return { rows, hasMore, error, loading: computed(() => pending.value > 0), loadMore, reload };
}

/** A record added meanwhile moves the others down a place, so a page can repeat the last row before it. */
function append<Row extends { name: string }>(shown: Row[], page: Row[]): Row[] {
	const names = new Set(shown.map((row) => row.name));
	return [...shown, ...page.filter((row) => !names.has(row.name))];
}
