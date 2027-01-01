<script setup lang="ts">
import { Button, Skeleton, usePageMeta } from "frappe-ui";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import type { DashboardSummary } from "../api/types";
import { getDashboard, getDashboardCharts } from "../api/workfolio";
import ActionButton from "../components/ActionButton.vue";
import DueDate from "../components/DueDate.vue";
import EmptyState from "../components/EmptyState.vue";
import ErrorState from "../components/ErrorState.vue";
import FigureGroup, { type Figure } from "../components/FigureGroup.vue";
import MonthChart from "../components/MonthChart.vue";
import PageTop from "../components/PageTop.vue";
import PanelCard from "../components/PanelCard.vue";
import PriorityText from "../components/PriorityText.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import { isPhone } from "../composables/usePhone";
import { useLoad } from "../composables/useLoad";
import { formatMoney, formatShortMoney } from "../format";
import { can, session } from "../session";
import { __ } from "../translate";
import DashboardCharts from "./DashboardCharts.vue";
import DashboardUpdates from "./DashboardUpdates.vue";
import ProjectDialog from "./ProjectDialog.vue";

type FigureName = keyof DashboardSummary["figures"];

const MONEY: [FigureName, string, string][] = [
	["total_value", __("Total value"), "lucide-briefcase-business"],
	["received", __("Received"), "lucide-banknote"],
	["outstanding", __("Outstanding"), "lucide-hourglass"],
	["credit", __("Credit"), "lucide-undo-2"],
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
	{ key: "priority", label: __("Priority"), width: "6rem" },
	{ key: "due_date", label: __("Due"), width: "7rem", align: "right", phone: "corner" },
];

usePageMeta(() => ({ title: __("Dashboard") }));

const router = useRouter();
const { data: summary, loading, error, reload } = useLoad(getDashboard);
/** Read apart, so the figures show even when the charts cannot be loaded. */
const { data: charts, error: chartsError, reload: reloadCharts } = useLoad(getDashboardCharts);
const isDialogOpen = ref(false);

const money = computed(() => getFigures(MONEY, formatMoney));
const work = computed(() => getFigures(WORK, String));
const tasks = computed(() => summary.value?.due_soon.tasks ?? []);
const updates = computed(() => summary.value?.recent_updates ?? []);
const received = computed(() =>
	(charts.value?.received_by_month ?? []).map(({ month, amount }) => ({ month, value: amount }))
);
const hiddenTasks = computed(() => (summary.value?.due_soon.total ?? 0) - tasks.value.length);

function reloadAll() {
	reload();
	reloadCharts();
}

function getGreeting(): string {
	const hour = new Date().getHours();
	if (hour < 12) return __("Good morning");
	return hour < 17 ? __("Good afternoon") : __("Good evening");
}

function getFigures(
	names: [name: FigureName, label: string, icon?: string][],
	format: (value: number) => string
): Figure[] {
	return names.map(([name, label, icon]) => ({
		label,
		icon,
		value: summary.value ? format(summary.value.figures[name]) : "",
	}));
}
</script>

<template>
	<PageTop :title="__('Dashboard')">
		<ActionButton
			v-if="isPhone && can('create', 'WF Project')"
			variant="solid"
			icon="lucide-plus"
			:label="__('New project')"
			@click="isDialogOpen = true"
		/>
	</PageTop>

	<ErrorState v-if="error" :error="error" @retry="reloadAll" />
	<div
		v-else
		class="mx-auto max-w-[1400px] space-y-5 p-6 phone:space-y-4 phone:p-4"
		:aria-busy="loading"
	>
		<div class="flex flex-wrap items-end justify-between gap-4 pb-1">
			<div class="space-y-1">
				<h1
					class="text-[24px] phone:text-[20px] font-semibold leading-8 tracking-[-0.02em] text-ink-gray-9"
				>
					{{ getGreeting() }}, {{ session.boot?.user.full_name }}
				</h1>
				<p class="text-base text-ink-gray-5">
					{{ __("Here is how your money and work are going.") }}
				</p>
			</div>
			<Button
				v-if="!isPhone && can('create', 'WF Project')"
				variant="solid"
				size="md"
				icon-left="lucide-plus"
				:label="__('New project')"
				@click="isDialogOpen = true"
			/>
		</div>

		<FigureGroup :title="__('Money')" :figures="money" large title-hidden>
			<div class="border-t border-outline-gray-1 px-6 pb-4 pt-5 phone:px-4">
				<h3 class="text-base-medium text-ink-gray-8">{{ __("Payments received") }}</h3>
				<p class="mb-3 mt-1 text-base text-ink-gray-5">
					{{ __("By month, last 12 months") }}
				</p>
				<ErrorState v-if="chartsError" :error="chartsError" @retry="reloadCharts" />
				<Skeleton v-else-if="!charts" class="h-60 w-full" />
				<MonthChart
					v-else
					area
					:label="__('Received')"
					:months="received"
					:format="formatMoney"
					:format-scale="formatShortMoney"
					:empty-message="__('No payment was received in the last 12 months.')"
				/>
			</div>
		</FigureGroup>
		<FigureGroup :title="__('Work')" :figures="work" title-hidden />

		<DashboardCharts v-if="!chartsError" :charts="charts" :total-projects="work[0].value" />

		<div class="grid items-start gap-5 xl:grid-cols-2">
			<PanelCard :title="__('Tasks due soon')">
				<RecordList
					plain
					class="-mx-3 phone:-mx-4"
					:columns="TASK_COLUMNS"
					:rows="tasks"
					:loading="loading"
					:error="null"
					@open="router.push(`/tasks/${encodeURIComponent($event.name)}`)"
				>
					<template #cell-task_title="{ row }">
						<span class="truncate text-base-medium text-ink-gray-8">{{
							row.task_title
						}}</span>
					</template>
					<template #cell-priority="{ row }"
						><PriorityText :priority="row.priority"
					/></template>
					<template #cell-due_date="{ row }">
						<DueDate :date="row.due_date" :overdue="row.overdue" />
					</template>
					<template #empty>
						<EmptyState
							icon="lucide-list-checks"
							:title="__('Nothing due soon')"
							:message="__('No open task is overdue or due within 7 days.')"
						/>
					</template>
				</RecordList>
				<p v-if="hiddenTasks > 0" class="text-base text-ink-gray-6">
					{{ __("And {0} more", [hiddenTasks]) }}
				</p>
			</PanelCard>

			<PanelCard :title="__('Recent updates')">
				<DashboardUpdates :updates="updates" :loading="loading" />
			</PanelCard>
		</div>
	</div>

	<ProjectDialog
		v-model:open="isDialogOpen"
		:name="null"
		@saved="router.push(`/projects/${encodeURIComponent($event)}`)"
	/>
</template>
