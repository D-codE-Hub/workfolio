<script setup lang="ts">
/** Chooses a record by its title. The server searches, so a long list is never loaded whole. */
import { Combobox, debounce } from "frappe-ui";
import { computed, ref, shallowRef, watch } from "vue";
import { searchLink } from "../api/records";
import type { DocType, LinkOption } from "../api/types";
import { __ } from "../translate";

const props = defineProps<{
	doctype: DocType;
	label: string;
	placeholder: string;
	/** Which records are offered. */
	filters?: Record<string, unknown>;
	/** The title of the value the form starts with, which the server sends apart from the record. */
	selected?: LinkOption | null;
	required?: boolean;
	/** For a filter: the label is only read aloud, and this option empties the field. */
	emptyLabel?: string;
	/** Shows a filter's label too. */
	showLabel?: boolean;
}>();
const model = defineModel<string>({ required: true });

/** Still read aloud. The button takes no `aria-label` of its own. */
const HIDDEN_LABEL = "[&>label]:sr-only [&>div]:!mt-0";

const isOpen = ref(false);
const query = ref("");
const found = shallowRef<LinkOption[]>([]);
const chosen = shallowRef<LinkOption | null>(null);
const searching = ref(false);
const failed = ref(false);
let newest = 0;

/** The value stays among the options, or the button could not show its title. */
const options = computed(() => {
	const value = model.value;
	const known = [chosen.value, props.selected].find((option) => option?.value === value);
	const isMissing = value && !found.value.some((option) => option.value === value);
	const all = isMissing ? [known ?? { value }, ...found.value] : found.value;
	return props.emptyLabel
		? [emptyOption(props.emptyLabel), ...all.map(toOption)]
		: all.map(toOption);
});

const searchLater = debounce(search, 250);
watch(query, () => isOpen.value && searchLater());

function setOpen(open: boolean) {
	isOpen.value = open;
	if (!open) return;
	query.value = "";
	search();
}

async function search() {
	const request = ++newest;
	searching.value = true;
	failed.value = false;
	try {
		const answer = await searchLink(props.doctype, query.value, props.filters);
		if (request === newest) found.value = answer;
	} catch {
		if (request !== newest) return;
		found.value = [];
		failed.value = true;
	} finally {
		if (request === newest) searching.value = false;
	}
}

function choose(value: string | number | null | undefined) {
	chosen.value = found.value.find((option) => option.value === value) ?? chosen.value;
	model.value = String(value ?? "");
}

function emptyOption(label: string) {
	return { type: "custom" as const, key: "empty", label, onClick: () => choose("") };
}

/** The number tells apart two records with the same title. */
function toOption({ value, label }: LinkOption) {
	return label ? { value, label, description: value } : { value, label: value };
}
</script>

<template>
	<Combobox
		v-model:query="query"
		trigger="button"
		:open="isOpen"
		:model-value="model || null"
		:options="options"
		:filterable="false"
		:loading="searching && !found.length"
		:label="label"
		:class="emptyLabel && !showLabel && HIDDEN_LABEL"
		:placeholder="placeholder"
		:required="required"
		:empty-text="failed ? __('The search failed. Try again.') : __('No match')"
		@update:open="setOpen"
		@update:model-value="choose"
	/>
</template>
