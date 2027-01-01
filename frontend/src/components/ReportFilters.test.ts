import { mount } from "@vue/test-utils";
import { expect, it } from "vitest";
import { REPORTS } from "../reports";
import LinkField from "./LinkField.vue";
import ReportFilters from "./ReportFilters.vue";

it("empties the project and task when another client is chosen", () => {
	const { filters } = REPORTS.find(({ slug }) => slug === "task-work")!;
	const modelValue = { client: "C1", project: "P1", task: "T1", from_date: "2027-01-01", to_date: "" };
	const wrapper = mount(ReportFilters, { props: { filters, modelValue, titles: {} } });
	const [client, project] = wrapper.findAllComponents(LinkField);
	expect(project.props("filters")).toEqual({ client: "C1" });
	client.vm.$emit("update:modelValue", "C2");
	expect(wrapper.emitted("update:modelValue")).toEqual([
		[{ client: "C2", project: "", task: "", from_date: "2027-01-01", to_date: "" }],
	]);
});
