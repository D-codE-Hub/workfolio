<script setup lang="ts">
/** Every update on the tasks of one project, newest first. Internal ones too, because this is for the team. */
import { Badge } from "frappe-ui";
import { useRouter } from "vue-router";
import { listPage } from "../api/records";
import type { UpdateRow } from "../api/types";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import { useRecordList } from "../composables/useRecordList";
import { __ } from "../translate";

type Row = Omit<UpdateRow, "project" | "project_name">;

const props = defineProps<{ project: string }>();
const router = useRouter();

const COLUMNS: Column[] = [
	{ key: "update_title", label: __("Update"), width: "3fr" },
	{ key: "task_title", label: __("Task"), width: "2fr" },
	{ key: "client_visible", label: __("Visible to"), width: "5rem" },
	{ key: "update_date", label: __("Date"), width: "6rem", align: "right", phone: "corner" },
];

const { rows, total, pageLength, loading, error, loadMore, reload } = useRecordList(
	(start, length) =>
		listPage<Row>("WF Task Update", {
			fields: [
				"name",
				"update_title",
				"task",
				"task.task_title as task_title",
				"client_visible",
				"update_date",
			],
			filters: [["project", "=", props.project]],
			orderBy: ["update_date desc", "creation desc", "name desc"],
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
		v-model:page-length="pageLength"
		:total="total"
		@open="router.push(`/tasks/updates/${encodeURIComponent($event.name)}`)"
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
			<EmptyState
				icon="lucide-file-text"
				:title="__('No updates yet')"
				:message="__('Work recorded on a task of this project shows here.')"
			/>
		</template>
	</RecordList>
</template>
