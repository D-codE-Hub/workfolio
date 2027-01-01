<script setup lang="ts">
/** Every task of one project, those changed last first. */
import { useRouter } from "vue-router";
import { listRecords } from "../api/records";
import type { Task } from "../api/types";
import DueDate from "../components/DueDate.vue";
import EmptyState from "../components/EmptyState.vue";
import PriorityText from "../components/PriorityText.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useRecordList } from "../composables/useRecordList";
import { isOverdue } from "../status";
import { __ } from "../translate";

type Row = Pick<Task, "name" | "task_title" | "status" | "priority" | "due_date">;

const props = defineProps<{ project: string }>();
const router = useRouter();

const COLUMNS: Column[] = [
	{ key: "task_title", label: __("Task"), width: "1fr" },
	{ key: "status", label: __("Status"), width: "6rem" },
	{ key: "priority", label: __("Priority"), width: "6rem", wideOnly: true },
	{ key: "due_date", label: __("Due"), width: "6rem", align: "right" },
];

const { rows, loading, error, hasMore, loadMore, reload } = useRecordList(
	(start, length) =>
		listRecords<Row>("WF Task", {
			fields: ["name", "task_title", "status", "priority", "due_date"],
			filters: [["project", "=", props.project]],
			orderBy: "modified desc, name desc",
			start,
			length,
		}),
	() => props.project
);
</script>

<template>
	<RecordList
		:columns="COLUMNS"
		:rows="rows"
		:loading="loading"
		:error="error"
		:has-more="hasMore"
		@open="router.push(`/tasks/${encodeURIComponent($event.name)}`)"
		@load-more="loadMore"
		@retry="reload"
	>
		<template #cell-task_title="{ row }">
			<span class="truncate text-base-medium text-ink-gray-8">{{ row.task_title }}</span>
		</template>
		<template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
		<template #cell-priority="{ row }"><PriorityText :priority="row.priority" /></template>
		<template #cell-due_date="{ row }"
			><DueDate :date="row.due_date" :overdue="isOverdue(row)"
		/></template>
		<template #empty>
			<EmptyState icon="lucide-list-checks" :title="__('No tasks yet')" />
		</template>
	</RecordList>
</template>
