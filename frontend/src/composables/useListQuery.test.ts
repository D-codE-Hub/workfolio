import { flushPromises, mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { useListQuery } from "./useListQuery";

it("starts from the address, and writes each change to it", async () => {
	let list!: ReturnType<typeof useListQuery<"status">>;
	const List = {
		setup() {
			list = useListQuery(["status"]);
			return () => null;
		},
	};
	const router = createRouter({
		history: createMemoryHistory(),
		routes: [{ path: "/clients", component: List }],
	});
	await router.push("/clients?search=acme&status=Active");
	mount(List, { global: { plugins: [router] } });
	expect([list.search.value, list.filters.value.status]).toEqual(["acme", "Active"]);
	expect(list.isFiltered.value).toBe(true);

	list.search.value = "";
	list.filters.value = { status: "Inactive" };
	await flushPromises();
	expect(router.currentRoute.value.fullPath).toBe("/clients?status=Inactive");
});
