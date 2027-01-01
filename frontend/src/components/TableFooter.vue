<script setup lang="ts">
/** The pagination under every table: how many rows a page has, *Load more*, and how many of them are showing. */
import { Button } from "frappe-ui";
import { ListFooter } from "frappe-ui/experimental";
import { PAGE_LENGTHS } from "../pagination";
import { __ } from "../translate";

defineProps<{ shown: number; total: number; loading?: boolean }>();
const emit = defineEmits<{ loadMore: [] }>();
const pageLength = defineModel<number>("pageLength", { required: true });
</script>

<template>
	<ListFooter
		v-model="pageLength"
		role="group"
		:aria-label="__('Rows per page')"
		:options="{ rowCount: shown, totalCount: total, pageLengthOptions: PAGE_LENGTHS }"
	>
		<!-- Filled here, because frappe-ui's own words are not translated and its button shows no loading. -->
		<template #right>
			<div class="flex items-center gap-3">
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
		</template>
	</ListFooter>
</template>
