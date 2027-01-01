<script setup lang="ts">
/** The filters of one report. An empty one is not applied. */
import { Button, FormControl } from "frappe-ui";
import { computed, ref } from "vue";
import type { LinkOption } from "../api/types";
import type { ReportFilter } from "../reports";
import { isPhone } from "../composables/usePhone";
import { __ } from "../translate";
import DateField from "./DateField.vue";
import FilterToggle from "./FilterToggle.vue";
import LinkField from "./LinkField.vue";

const props = defineProps<{
	filters: ReportFilter[];
	/** The titles of the chosen records, by filter. */
	titles: Record<string, string>;
}>();
const values = defineModel<Record<string, string>>({ required: true });

/** On a phone only. Elsewhere there is room for the filters. */
const isOpen = ref(false);
const count = computed(() => Object.values(values.value).filter(Boolean).length);

/** A project of another client, or a task of another project, would leave the report empty. */
function setValue(key: string, value: string | null) {
	const changed = { ...values.value, [key]: value ?? "" };
	const emptied = [key];
	for (const filter of props.filters) {
		if (!filter.within || !emptied.includes(filter.within)) continue;
		changed[filter.key] = "";
		emptied.push(filter.key);
	}
	values.value = changed;
}

function clear() {
	values.value = Object.fromEntries(props.filters.map(({ key }) => [key, ""]));
}

function getOptions(options: readonly string[]) {
	const all = { label: __("All"), value: "" };
	return [all, ...options.map((option) => ({ label: __(option), value: option }))];
}

function getLinkFilters({ within }: ReportFilter) {
	return within && values.value[within] ? { [within]: values.value[within] } : undefined;
}

function getSelected(key: string): LinkOption | null {
	return values.value[key] ? { value: values.value[key], label: props.titles[key] } : null;
}
</script>

<template>
	<div class="flex flex-wrap items-end gap-3" role="search">
		<FilterToggle v-if="isPhone" v-model:open="isOpen" :count="count" />
		<div
			v-show="!isPhone || isOpen"
			class="contents phone:grid phone:w-full phone:grid-cols-2 phone:items-end phone:gap-3"
		>
			<div
				v-for="filter in filters"
				:key="filter.key"
				class="w-40 phone:w-auto phone:min-w-0"
			>
				<LinkField
					v-if="filter.doctype"
					:model-value="values[filter.key]"
					:doctype="filter.doctype"
					:label="filter.label"
					:placeholder="__('All')"
					:empty-label="__('All')"
					:filters="getLinkFilters(filter)"
					:selected="getSelected(filter.key)"
					show-label
					@update:model-value="setValue(filter.key, $event)"
				/>
				<FormControl
					v-else-if="filter.options"
					type="select"
					:label="filter.label"
					:options="getOptions(filter.options)"
					:model-value="values[filter.key]"
					@update:model-value="setValue(filter.key, $event)"
				/>
				<DateField
					v-else
					:model-value="values[filter.key]"
					:label="filter.label"
					@update:model-value="setValue(filter.key, $event)"
				/>
			</div>
			<Button v-if="count" variant="ghost" :label="__('Clear')" @click="clear" />
		</div>
	</div>
</template>
