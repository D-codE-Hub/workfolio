<script setup lang="ts">
/** The updates of one task, newest first. Slice 8.4 replaces this list with the full timeline (PD-36). */
import { Badge } from "frappe-ui";
import { listRecords } from "../api/records";
import type { TaskUpdate } from "../api/types";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import { useRecordList } from "../composables/useRecordList";
import { openInDesk } from "../desk";
import { __ } from "../translate";

type Row = Pick<TaskUpdate, "name" | "update_title" | "client_visible" | "update_date">;

const props = defineProps<{ task: string }>();

const COLUMNS: Column[] = [
	{ key: "update_title", label: __("Update"), width: "1fr" },
	{ key: "client_visible", label: __("Visible to"), width: "5rem" },
	{ key: "update_date", label: __("Date"), width: "6rem", align: "right" },
];

const { rows, loading, error, hasMore, loadMore, reload } = useRecordList(
	(start, length) =>
		listRecords<Row>("WF Task Update", {
			fields: ["name", "update_title", "client_visible", "update_date"],
			filters: [["task", "=", props.task]],
			orderBy: "update_date desc, creation desc, name desc",
			start,
			length,
		}),
	() => props.task
);
defineExpose({ reload });
</script>

<template>
	<RecordList
		:columns="COLUMNS"
		:rows="rows"
		:loading="loading"
		:error="error"
		:has-more="hasMore"
		@open="openInDesk('WF Task Update', $event.name)"
		@load-more="loadMore"
		@retry="reload"
	>
		<template #cell-update_title="{ row }">
			<span class="truncate text-base-medium text-ink-gray-8">{{ row.update_title }}</span>
		</template>
		<template #cell-client_visible="{ row }">
			<Badge
				:theme="row.client_visible ? 'green' : 'gray'"
				:label="row.client_visible ? __('Client') : __('Team only')"
			/>
		</template>
		<template #cell-update_date="{ row }"><DateText :date="row.update_date" /></template>
		<template #empty>
			<EmptyState icon="lucide-file-text" :title="__('No updates yet')" />
		</template>
	</RecordList>
</template>
