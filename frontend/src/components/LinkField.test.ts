import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { serve, setCookieUser } from "../test/server";
import LinkField from "./LinkField.vue";

afterEach(() => {
	document.body.innerHTML = "";
	vi.unstubAllGlobals();
});

it("offers what the server finds, and shows the title of the one chosen", async () => {
	setCookieUser("ann@example.com");
	const sent = serve({ body: { message: [{ value: "WF-CLI-0002", label: "Beta" }] } });
	const field = mount(LinkField, {
		props: {
			doctype: "WF Client" as const,
			label: "Client",
			placeholder: "Choose a client",
			filters: { status: "Active" },
			selected: { value: "WF-CLI-0001", label: "Acme" },
			modelValue: "WF-CLI-0001",
			"onUpdate:modelValue": (value: string) => setValue(value),
		},
		attachTo: document.body,
	});
	const setValue = (value: string) => field.setProps({ modelValue: value });
	expect(field.get("button").text()).toContain("Acme");
	await field.get("button").trigger("click");
	await flushPromises();
	expect(sent[0].body).toMatchObject({ doctype: "WF Client", filters: { status: "Active" } });
	const options = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]'));
	expect(options).toHaveLength(2);
	options.find((option) => option.textContent?.includes("Beta"))!.click();
	await flushPromises();
	expect(field.props("modelValue")).toBe("WF-CLI-0002");
	expect(field.get("button").text()).toContain("Beta");
});
