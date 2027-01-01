<script setup lang="ts">
/** Writes formatted text in a form. */
import {
	BulletList,
	Bold,
	Editor,
	EditorContent,
	EditorFixedMenu,
	InsertLink,
	Italic,
	OrderedList,
	Separator,
} from "frappe-ui/editor";
import { computed, useId } from "vue";
import { EXTENSIONS, toStandardHtml } from "../richText";

defineProps<{
	label: string;
	description?: string;
	required?: boolean;
	readonly?: boolean;
}>();
const model = defineModel<string>({ required: true });

const TOOLBAR = [Bold, Italic, Separator, BulletList, OrderedList, InsertLink];

const labelId = useId();
const content = computed({
	get: () => toStandardHtml(model.value),
	// What the editor makes of no text at all.
	set: (html) => (model.value = !html || html === "<p></p>" ? "" : html),
});
</script>

<template>
	<div>
		<span :id="labelId" class="mb-1.5 block text-sm text-ink-gray-6"
			>{{ label
			}}<span v-if="required" class="text-ink-red-6" aria-hidden="true"> *</span></span
		>
		<Editor v-model="content" :extensions="EXTENSIONS" :editable="!readonly">
			<div
				class="rounded-4 border border-transparent bg-surface-gray-2 focus-within:border-outline-gray-4 focus-within:bg-surface-base"
			>
				<EditorFixedMenu
					v-if="!readonly"
					class="border-b border-outline-gray-1 px-1.5 py-1"
					:items="TOOLBAR"
				/>
				<EditorContent
					class="max-h-64 min-h-24 overflow-y-auto px-2 py-1.5"
					role="textbox"
					aria-multiline="true"
					:aria-labelledby="labelId"
					:aria-required="required || undefined"
				/>
			</div>
		</Editor>
		<p v-if="description" class="mt-1.5 text-p-sm text-ink-gray-5">{{ description }}</p>
	</div>
</template>
