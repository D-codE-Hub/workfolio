<script setup lang="ts">
/** The pagination under every table: how many rows a page has, *Load more*, and how many of them are showing.
 * It looks like frappe-ui's `ListFooter`, which is still experimental and may change between releases. */
import { Button, TabButtons } from "frappe-ui";
import { isPhone } from "../composables/usePhone";
import { PAGE_LENGTHS } from "../pagination";
import { __ } from "../translate";

defineProps<{ shown: number; total: number; loading?: boolean }>();
const emit = defineEmits<{ loadMore: [] }>();
const pageLength = defineModel<number>("pageLength", { required: true });

const OPTIONS = PAGE_LENGTHS.map((length) => ({ label: String(length), value: length }));
</script>

<template>
	<div class="flex items-center justify-between gap-2">
		<!-- On a phone, *Load more* is enough. -->
		<TabButtons
			v-if="!isPhone"
			v-model="pageLength"
			:aria-label="__('Rows per page')"
			:options="OPTIONS"
		/>
		<div
			class="flex items-center gap-3 phone:w-full phone:flex-row-reverse phone:justify-between"
		>
			<Button
				v-if="shown < total"
				:label="__('Load more')"
				:loading="loading"
				@click="emit('loadMore')"
			/>
			<span class="text-base tabular-nums text-ink-gray-5" aria-live="polite">{{
				__("{0} of {1}", [shown, total])
			}}</span>
		</div>
	</div>
</template>
