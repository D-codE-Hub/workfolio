<script setup lang="ts">
/** The files of an update. New ones wait in `pending` until the form is saved. An attached one is removed at once. */
import { Button, dialog } from "frappe-ui";
import { ref } from "vue";
import { deleteRecord } from "../api/records";
import type { Attachment } from "../api/types";
import { formatSize } from "../format";
import { __ } from "../translate";
import FileLink from "./FileLink.vue";

defineProps<{ readonly?: boolean; description: string }>();
const attachments = defineModel<Attachment[]>({ required: true });
const pending = defineModel<File[]>("pending", { required: true });

const input = ref<HTMLInputElement | null>(null);

function choose() {
	pending.value = [...pending.value, ...Array.from(input.value!.files ?? [])];
	// The browser reports no change when the same file is chosen again.
	input.value!.value = "";
}

function askToRemove(file: Attachment) {
	dialog.danger({
		title: __("Delete {0}?", [file.file_name]),
		message: __("The file is deleted now, without saving the update. This cannot be undone."),
		confirmLabel: __("Delete"),
		onConfirm: async () => {
			await deleteRecord("File", file.name);
			attachments.value = attachments.value.filter(({ name }) => name !== file.name);
		},
	});
}
</script>

<template>
	<section class="space-y-3">
		<h2 class="text-sm text-ink-gray-6">{{ __("Files") }}</h2>
		<ul v-if="attachments.length || pending.length" class="space-y-1">
			<li
				v-for="file in attachments"
				:key="file.name"
				class="flex min-h-7 items-center justify-between gap-2"
			>
				<FileLink :file="file" />
				<Button
					v-if="!readonly"
					variant="ghost"
					icon="lucide-trash-2"
					:aria-label="__('Delete {0}', [file.file_name])"
					@click="askToRemove(file)"
				/>
			</li>
			<li
				v-for="(file, index) in pending"
				:key="`pending-${index}`"
				class="flex min-h-7 items-center justify-between gap-2"
			>
				<span class="flex min-w-0 items-center gap-2 text-base">
					<span
						class="lucide-upload size-4 shrink-0 text-ink-gray-5"
						aria-hidden="true"
					/>
					<span class="truncate text-ink-gray-8">{{ file.name }}</span>
					<span class="shrink-0 text-ink-gray-5">
						{{ formatSize(file.size) }} · {{ __("Uploaded when you save") }}
					</span>
				</span>
				<Button
					variant="ghost"
					icon="lucide-x"
					:aria-label="__('Do not upload {0}', [file.name])"
					@click="pending = pending.filter((_, at) => at !== index)"
				/>
			</li>
		</ul>
		<template v-if="!readonly">
			<input
				ref="input"
				type="file"
				multiple
				hidden
				:aria-label="__('Files')"
				@change="choose"
			/>
			<Button
				icon-left="lucide-paperclip"
				:label="__('Add files')"
				@click="input!.click()"
			/>
		</template>
		<p class="text-p-sm text-ink-gray-5">{{ description }}</p>
	</section>
</template>
