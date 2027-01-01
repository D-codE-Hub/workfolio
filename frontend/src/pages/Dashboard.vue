<script setup lang="ts">
import { PageHeader, PageHeaderTitle, usePageMeta } from "frappe-ui";
import { computed } from "vue";
import type { DashboardSummary } from "../api/types";
import { getDashboard } from "../api/workfolio";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import ErrorState from "../components/ErrorState.vue";
import FigureGroup, { type Figure } from "../components/FigureGroup.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import { useLoad } from "../composables/useLoad";
import { openInDesk } from "../desk";
import { formatMoney } from "../format";
import { __ } from "../translate";

type FigureName = keyof DashboardSummary["figures"];

const MONEY: [FigureName, string][] = [
	["total_value", __("Total value")],
	["received", __("Received")],
	["outstanding", __("Outstanding")],
	["credit", __("Credit")],
];
const WORK: [FigureName, string][] = [
	["total_projects", __("Projects")],
	["active_projects", __("Active projects")],
	["completed_projects", __("Completed projects")],
	["pending_tasks", __("Pending tasks")],
	["completed_tasks", __("Completed tasks")],
];
const TASK_COLUMNS: Column[] = [
	{ key: "task_title", label: __("Task"), width: "2fr" },
	{ key: "project_name", label: __("Project"), width: "1.5fr" },
	{ key: "priority", label: __("Priority"), width: "4rem" },
	{ key: "due_date", label: __("Due"), width: "7rem", align: "right" },
];
const UPDATE_COLUMNS: Column[] = [
	{ key: "update_title", label: __("Update"), width: "2fr" },
	{ key: "project_name", label: __("Project"), width: "1.5fr" },
	{ key: "update_date", label: __("Date"), width: "6rem", align: "right" },
];

usePageMeta(() => ({ title: __("Dashboard") }));

const { data: summary, loading, error, reload } = useLoad(getDashboard);

const money = computed(() => getFigures(MONEY, formatMoney));
const work = computed(() => getFigures(WORK, String));
const tasks = computed(() => summary.value?.due_soon.tasks ?? []);
const updates = computed(() => summary.value?.recent_updates ?? []);
const hiddenTasks = computed(() => (summary.value?.due_soon.total ?? 0) - tasks.value.length);

function getFigures(names: [FigureName, string][], format: (value: number) => string): Figure[] {
	return names.map(([name, label]) => ({
		label,
		value: summary.value ? format(summary.value.figures[name]) : "",
	}));
}
</script>

<template>
	<PageHeader><PageHeaderTitle :title="__('Dashboard')" /></PageHeader>

	<ErrorState v-if="error" :error="error" @retry="reload" />
	<div v-else class="space-y-10 px-5 py-6" :aria-busy="loading">
		<div class="space-y-8">
			<FigureGroup :title="__('Money')" :figures="money" />
			<FigureGroup :title="__('Work')" :figures="work" />
		</div>

		<div class="grid gap-10 xl:grid-cols-2">
			<section class="min-w-0 space-y-2">
				<h2 class="text-lg-semibold text-ink-gray-9">{{ __("Tasks due soon") }}</h2>
				<RecordList
					:columns="TASK_COLUMNS"
					:rows="tasks"
					:loading="loading"
					:error="null"
					:has-more="false"
					@open="openInDesk('WF Task', $event.name)"
				>
					<template #cell-task_title="{ row }">
						<span class="truncate text-base-medium text-ink-gray-8">{{
							row.task_title
						}}</span>
					</template>
					<template #cell-due_date="{ row }">
						<span
							class="flex items-center gap-1"
							:class="row.overdue && 'text-ink-red-6'"
						>
							<!-- An icon too, because colour alone does not reach everyone. -->
							<span
								v-if="row.overdue"
								class="lucide-circle-alert size-3.5"
								role="img"
								:aria-label="__('Overdue')"
							/>
							<DateText :date="row.due_date" />
						</span>
					</template>
					<template #empty>
						<EmptyState
							icon="lucide-list-checks"
							:title="__('Nothing due soon')"
							:message="__('No open task is overdue or due within 7 days.')"
						/>
					</template>
				</RecordList>
				<p v-if="hiddenTasks > 0" class="px-3 text-base text-ink-gray-6">
					{{ __("And {0} more", [hiddenTasks]) }}
				</p>
			</section>

			<section class="min-w-0 space-y-2">
				<h2 class="text-lg-semibold text-ink-gray-9">{{ __("Recent updates") }}</h2>
				<RecordList
					:columns="UPDATE_COLUMNS"
					:rows="updates"
					:loading="loading"
					:error="null"
					:has-more="false"
					@open="openInDesk('WF Task Update', $event.name)"
				>
					<template #cell-update_title="{ row }">
						<span class="truncate text-base-medium text-ink-gray-8">{{
							row.update_title
						}}</span>
					</template>
					<template #cell-update_date="{ row }">
						<DateText :date="row.update_date" />
					</template>
					<template #empty>
						<EmptyState
							icon="lucide-file-text"
							:title="__('No updates yet')"
							:message="__('Work recorded on a task shows here.')"
						/>
					</template>
				</RecordList>
			</section>
		</div>
	</div>
</template>
