<script setup lang="ts" generic="Values extends Record<string, string>">
/** A search box and a choice for each filter. An empty value means all, unless the filter says otherwise. The slot
 * is for a filter of another kind. */
import { Button, debounce, FormControl } from "frappe-ui";
import { computed, ref, watch } from "vue";
import { __ } from "../translate";

export interface FilterField {
	key: string;
	label: string;
	options: string[];
	/** What an empty value shows, if not all. */
	emptyLabel?: string;
}

defineProps<{ placeholder: string; fields: FilterField[] }>();
const search = defineModel<string>("search", { required: true });
const values = defineModel<Values>("values", { required: true });

/** What is in the box. `search` follows when the typing stops. The input's own `debounce` is not used, because it
 * sends the old text again after *Clear*. */
const text = ref(search.value);
watch(
	text,
	debounce(() => (search.value = text.value), 300)
);

const isFiltered = computed(() =>
	Boolean(search.value || Object.values(values.value).some(Boolean))
);

function getOptions(field: FilterField) {
	const empty = { label: field.emptyLabel ?? __("{0}: all", [field.label]), value: "" };
	return [empty, ...field.options.map((option) => ({ label: __(option), value: option }))];
}

function setValue(key: string, value: string | null) {
	values.value = { ...values.value, [key]: value ?? "" };
}

function clear() {
	text.value = "";
	search.value = "";
	values.value = Object.fromEntries(Object.keys(values.value).map((key) => [key, ""])) as Values;
}
</script>

<template>
	<div class="flex flex-wrap items-center gap-2" role="search">
		<FormControl
			v-model="text"
			type="text"
			class="w-64"
			:placeholder="placeholder"
			:aria-label="placeholder"
		>
			<template #prefix>
				<span class="lucide-search size-4 text-ink-gray-5" aria-hidden="true" />
			</template>
		</FormControl>
		<!-- The width is on a wrapper, because a select puts its class on the inner button. -->
		<div v-for="field in fields" :key="field.key" class="w-36">
			<FormControl
				type="select"
				:aria-label="field.label"
				:options="getOptions(field)"
				:model-value="values[field.key]"
				@update:model-value="setValue(field.key, $event)"
			/>
		</div>
		<slot />
		<Button v-if="isFiltered" variant="ghost" :label="__('Clear')" @click="clear" />
	</div>
</template>
