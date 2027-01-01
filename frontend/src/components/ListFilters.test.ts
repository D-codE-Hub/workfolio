import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ListFilters from "./ListFilters.vue";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("searches when the typing stops, and stays clear after Clear", async () => {
	const wrapper: VueWrapper<any> = mount(ListFilters as any, {
		props: {
			placeholder: "Search",
			fields: [],
			values: { status: "" },
			search: "",
			"onUpdate:search": (search: string) => wrapper.setProps({ search }),
		},
	});
	const input = wrapper.get("input");
	await input.setValue("acme");
	expect(wrapper.props("search")).toBe("");
	await vi.advanceTimersByTimeAsync(300);
	expect(wrapper.props("search")).toBe("acme");

	// Pressing the button takes the focus from the box, which reports its text once more.
	await input.trigger("change");
	await wrapper.get("button").trigger("click");
	await vi.advanceTimersByTimeAsync(1000);
	expect([wrapper.props("search"), input.element.value]).toEqual(["", ""]);
});
