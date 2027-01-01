<script setup lang="ts">
/** An attached file, opened in a new tab. The server checks who may read it. */
import { formatSize } from "../format";
import type { Attachment } from "../api/types";

defineProps<{ file: Attachment }>();
</script>

<template>
	<span class="flex min-w-0 items-center gap-2 text-base">
		<span class="lucide-paperclip size-4 shrink-0 text-ink-gray-5" aria-hidden="true" />
		<a
			class="truncate text-ink-gray-8 underline underline-offset-2"
			:href="file.file_url"
			target="_blank"
			rel="noopener"
			>{{ file.file_name }}</a
		>
		<span class="shrink-0 text-ink-gray-5">{{ formatSize(file.file_size) }}</span>
	</span>
</template>
