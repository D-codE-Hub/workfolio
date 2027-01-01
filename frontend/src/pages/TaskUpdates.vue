<script setup lang="ts">
/** The updates of one task as a timeline, newest first, each with its whole content (PD-36). */
import { Button, LoadingIndicator } from "frappe-ui";
import { listTimeline } from "../api/updates";
import EmptyState from "../components/EmptyState.vue";
import ErrorState from "../components/ErrorState.vue";
import { useRecordList } from "../composables/useRecordList";
import { __ } from "../translate";
import TimelineEntry from "./TimelineEntry.vue";

const props = defineProps<{ task: string }>();

const { rows, loading, error, hasMore, loadMore, reload } = useRecordList(
	(start, length) => listTimeline(props.task, start, length),
	() => props.task
);
defineExpose({ reload });
</script>

<template>
	<div :aria-busy="loading">
		<ol v-if="rows.length">
			<TimelineEntry v-for="update in rows" :key="update.name" :update="update" />
		</ol>
		<div v-else-if="loading" class="flex justify-center py-16">
			<LoadingIndicator class="size-5 text-ink-gray-5" />
		</div>

		<ErrorState v-if="error" :error="error" @retry="reload" />
		<EmptyState
			v-else-if="!rows.length && !loading"
			icon="lucide-file-text"
			:title="__('No updates yet')"
			:message="__('Record the work done on this task with New update.')"
		/>
		<div v-else-if="hasMore" class="flex justify-center py-4">
			<Button :label="__('Load more')" :loading="loading" @click="loadMore" />
		</div>
	</div>
</template>
