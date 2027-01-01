import { ref, shallowRef, watch } from "vue";

/** What a page shows, read at once and again when `key` changes. A reload keeps the old data on screen. */
export function useLoad<Data>(read: () => Promise<Data>, key: () => unknown = () => null) {
	const data = shallowRef<Data | null>(null);
	const loading = ref(false);
	const error = shallowRef<unknown>(null);
	let newest = 0;

	async function reload() {
		const request = ++newest;
		loading.value = true;
		error.value = null;
		try {
			const answer = await read();
			if (request === newest) data.value = answer;
		} catch (reason) {
			if (request === newest) error.value = reason;
		} finally {
			if (request === newest) loading.value = false;
		}
	}

	watch(
		key,
		() => {
			data.value = null;
			reload();
		},
		{ immediate: true }
	);

	return { data, loading, error, reload };
}
