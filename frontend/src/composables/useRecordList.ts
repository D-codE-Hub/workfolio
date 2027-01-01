import { computed, ref, shallowRef, watch } from "vue";
import type { Page } from "../api/records";
import { PAGE_LENGTH } from "../pagination";

type LoadPage<Row> = (start: number, length: number) => Promise<Page<Row>>;

/** A list that loads in pages, and starts again when `filters` or the page length changes. */
export function useRecordList<Row extends { name: string }>(
	loadPage: LoadPage<Row>,
	filters: () => unknown
) {
	const rows = shallowRef<Row[]>([]);
	const total = ref(0);
	const pageLength = ref(PAGE_LENGTH);
	const error = shallowRef<unknown>(null);
	const pending = ref(0);
	let newest = 0;

	async function load(start: number, length: number) {
		const request = ++newest;
		pending.value++;
		error.value = null;
		try {
			const page = await loadPage(start, length);
			// A slow answer to an earlier filter must not replace the newer one.
			if (request !== newest) return;
			rows.value = append(rows.value.slice(0, start), page.rows);
			// After the last page nothing is left to load, even if a repeated row was left out.
			const isLast = start + page.rows.length >= page.total;
			total.value = isLast ? rows.value.length : page.total;
		} catch (reason) {
			if (request === newest) error.value = reason;
		} finally {
			pending.value--;
		}
	}

	const loadMore = () => load(rows.value.length, pageLength.value);
	/** Keeps as many rows as are showing, so a save does not move the reader back to the first page. */
	const reload = () => load(0, Math.max(rows.value.length, pageLength.value));

	watch([filters, pageLength], () => load(0, pageLength.value), { immediate: true, deep: true });

	return {
		rows,
		total,
		pageLength,
		hasMore: computed(() => rows.value.length < total.value),
		error,
		loading: computed(() => pending.value > 0),
		loadMore,
		reload,
	};
}

/** A record added meanwhile moves the others down a place, so a page can repeat the last row before it. */
function append<Row extends { name: string }>(shown: Row[], page: Row[]): Row[] {
	const names = new Set(shown.map((row) => row.name));
	return [...shown, ...page.filter((row) => !names.has(row.name))];
}
