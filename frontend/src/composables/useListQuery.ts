import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

/** The search and filters of a list, kept in the address. Going back to the list finds them as they were. */
export function useListQuery<Key extends string>(keys: Key[]) {
	const route = useRoute();
	const router = useRouter();

	const read = (key: string) => {
		const value = route.query[key];
		return typeof value === "string" ? value : "";
	};
	const search = ref(read("search"));
	const filters = ref(
		Object.fromEntries(keys.map((key) => [key, read(key)])) as Record<Key, string>
	);
	const isFiltered = computed(() =>
		Boolean(search.value || Object.values(filters.value).some(Boolean))
	);

	watch([search, filters], () => {
		const all = Object.entries<string>({ search: search.value, ...filters.value });
		router.replace({ query: Object.fromEntries(all.filter(([, value]) => value)) });
	});

	return { search, filters, isFiltered };
}
