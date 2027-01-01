<script setup lang="ts">
/** The steps of an update. Each change gives a new list, so the form can tell it from the saved one. */
import { Button, FormControl } from "frappe-ui";
import { nextTick, ref } from "vue";
import type { FormStep } from "../composables/useUpdateForm";
import { __ } from "../translate";

defineProps<{ readonly?: boolean }>();
const steps = defineModel<FormStep[]>({ required: true });

const list = ref<HTMLElement | null>(null);
let added = 0;

async function add() {
	steps.value = [...steps.value, { key: `new-${++added}`, description: "", remarks: "" }];
	await nextTick();
	focus(steps.value.length - 1, "textarea");
}

function change(index: number, values: Partial<FormStep>) {
	steps.value = steps.value.map((step, at) => (at === index ? { ...step, ...values } : step));
}

function remove(index: number) {
	steps.value = steps.value.filter((_, at) => at !== index);
}

/** The focus goes along, so a step can be moved several places with the keyboard. */
async function move(index: number, offset: -1 | 1) {
	const moved = [...steps.value];
	const [step] = moved.splice(index, 1);
	moved.splice(index + offset, 0, step);
	steps.value = moved;
	await nextTick();
	const used = offset < 0 ? "up" : "down";
	const other = offset < 0 ? "down" : "up";
	focus(index + offset, `[data-move="${used}"]:enabled, [data-move="${other}"]:enabled`, used);
}

function focus(index: number, selector: string, preferred?: string) {
	const found = Array.from(list.value!.children[index].querySelectorAll<HTMLElement>(selector));
	(found.find((element) => element.dataset.move === preferred) ?? found[0])?.focus();
}
</script>

<template>
	<section class="space-y-3">
		<h2 class="text-sm text-ink-gray-6">{{ __("Steps") }}</h2>
		<ol v-if="steps.length" ref="list" class="space-y-3">
			<li
				v-for="(step, index) in steps"
				:key="step.key"
				class="flex items-start gap-2 rounded-4 border border-outline-gray-1 p-3"
			>
				<div class="grid min-w-0 flex-1 gap-3 sm:grid-cols-[3fr_2fr]">
					<FormControl
						type="textarea"
						:rows="2"
						:label="__('Step {0}', [index + 1])"
						:model-value="step.description"
						@update:model-value="change(index, { description: $event })"
					/>
					<FormControl
						type="textarea"
						:rows="2"
						:label="__('Internal remarks')"
						:model-value="step.remarks ?? ''"
						@update:model-value="change(index, { remarks: $event })"
					/>
				</div>
				<div v-if="!readonly" class="flex flex-col">
					<Button
						variant="ghost"
						icon="lucide-arrow-up"
						data-move="up"
						:aria-label="__('Move step {0} up', [index + 1])"
						:disabled="index === 0"
						@click="move(index, -1)"
					/>
					<Button
						variant="ghost"
						icon="lucide-arrow-down"
						data-move="down"
						:aria-label="__('Move step {0} down', [index + 1])"
						:disabled="index === steps.length - 1"
						@click="move(index, 1)"
					/>
					<Button
						variant="ghost"
						icon="lucide-trash-2"
						:aria-label="__('Remove step {0}', [index + 1])"
						@click="remove(index)"
					/>
				</div>
			</li>
		</ol>
		<Button v-if="!readonly" icon-left="lucide-plus" :label="__('Add step')" @click="add" />
	</section>
</template>
