<script setup lang="ts">
/** Tasks of every project. It opens with the ones still to be done (PD-37). */
import { usePageMeta } from "frappe-ui";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { readTitle, type Filter } from "../api/records";
import { listTasks } from "../api/tasks";
import ActionButton from "../components/ActionButton.vue";
import DueDate from "../components/DueDate.vue";
import EmptyState from "../components/EmptyState.vue";
import LinkField from "../components/LinkField.vue";
import ListFilters from "../components/ListFilters.vue";
import PageTop from "../components/PageTop.vue";
import PriorityText from "../components/PriorityText.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useListQuery } from "../composables/useListQuery";
import { useLoad } from "../composables/useLoad";
import { useRecordList } from "../composables/useRecordList";
import { can } from "../session";
import { isOverdue, OPEN_TASK_STATUSES, PRIORITIES, TASK_STATUSES } from "../status";
import { __ } from "../translate";
import TaskDialog from "./TaskDialog.vue";

const ANY_STATUS = "All tasks";
const FILTERS = [
	{
		key: "status",
		label: __("Status"),
		options: [ANY_STATUS, ...TASK_STATUSES],
		emptyLabel: __("Open tasks"),
	},
	{ key: "priority", label: __("Priority"), options: PRIORITIES },
];
const COLUMNS: Column[] = [
	{ key: "task_title", label: __("Task"), width: "2fr" },
	{ key: "project_name", label: __("Project"), width: "1.5fr" },
	{ key: "status", label: __("Status"), width: "6rem", phone: "corner" },
	{ key: "priority", label: __("Priority"), width: "6rem", wideOnly: true, phone: "detail" },
	{ key: "due_date", label: __("Due"), width: "7rem", align: "right" },
];

usePageMeta(() => ({ title: __("Tasks") }));

const router = useRouter();
const { search, filters, isFiltered } = useListQuery(["status", "priority", "project"]);

const list = useRecordList(loadPage, () => [search.value, filters.value]);
const { rows, total, pageLength, loading, error } = list;

/** The address holds only the project's number. */
const { data: projectName } = useLoad(
	async () => (filters.value.project ? readTitle("WF Project", filters.value.project) : null),
	() => filters.value.project
);
const project = computed(() =>
	projectName.value ? { value: filters.value.project, label: projectName.value } : null
);

const isDialogOpen = ref(false);

function loadPage(start: number, length: number) {
	return listTasks(getFilters(), search.value.trim(), start, length);
}

function getFilters(): Filter[] {
	const { status, priority, project } = filters.value;
	const chosen: Filter[] = [];
	if (!status) chosen.push(["status", "in", OPEN_TASK_STATUSES]);
	else if (status !== ANY_STATUS) chosen.push(["status", "=", status]);
	if (priority) chosen.push(["priority", "=", priority]);
	if (project) chosen.push(["project", "=", project]);
	return chosen;
}
</script>

<template>
	<PageTop :title="__('Tasks')">
		<ActionButton
			v-if="can('create', 'WF Task')"
			variant="solid"
			icon="lucide-plus"
			:label="__('New task')"
			@click="isDialogOpen = true"
		/>
	</PageTop>

	<div class="space-y-4 p-5 phone:p-4">
		<ListFilters
			v-model:search="search"
			v-model:values="filters"
			:placeholder="__('Search tasks or projects')"
			:fields="FILTERS"
		>
			<div class="w-48 phone:w-auto">
				<LinkField
					:model-value="filters.project"
					doctype="WF Project"
					:label="__('Project')"
					:placeholder="__('Project: all')"
					:empty-label="__('Project: all')"
					:selected="project"
					@update:model-value="filters = { ...filters, project: $event }"
				/>
			</div>
		</ListFilters>
		<RecordList
			:columns="COLUMNS"
			:rows="rows"
			:loading="loading"
			:error="error"
			v-model:page-length="pageLength"
			:total="total"
			@open="router.push(`/tasks/${encodeURIComponent($event.name)}`)"
			@load-more="list.loadMore"
			@retry="list.reload"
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
				<EmptyState
					v-if="isFiltered"
					icon="lucide-search"
					:title="__('No task matches')"
					:message="__('Try another search, or clear the filters.')"
				/>
				<EmptyState
					v-else
					icon="lucide-list-checks"
					:title="__('No open tasks')"
					:message="__('Choose “All tasks” to see completed and cancelled ones.')"
				/>
			</template>
		</RecordList>
	</div>

	<TaskDialog v-model:open="isDialogOpen" :name="null" :project="project" @saved="list.reload" />
</template>
