<script setup lang="ts">
import { usePageMeta } from "frappe-ui";
import { ref } from "vue";
import { useRouter } from "vue-router";
import { listProjects } from "../api/projects";
import type { Filter } from "../api/records";
import type { Project } from "../api/types";
import ActionButton from "../components/ActionButton.vue";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import ListFilters from "../components/ListFilters.vue";
import MoneyText from "../components/MoneyText.vue";
import PageTop from "../components/PageTop.vue";
import ProgressCell from "../components/ProgressCell.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useListQuery } from "../composables/useListQuery";
import { useRecordList } from "../composables/useRecordList";
import { can } from "../session";
import { PROJECT_STATUSES } from "../status";
import { __ } from "../translate";
import ProjectDialog from "./ProjectDialog.vue";

type Row = Pick<
	Project,
	"name" | "project_name" | "status" | "start_date" | "expected_end_date" | "project_cost"
> & { client_name: string };

const FIELDS = [
	"name",
	"project_name",
	"client.client_name as client_name",
	"status",
	"start_date",
	"expected_end_date",
	"project_cost",
];
const SEARCHED = ["project_name", "client.client_name"];
const FILTERS = [{ key: "status", label: __("Status"), options: PROJECT_STATUSES }];
const COLUMNS: Column[] = [
	{ key: "project_name", label: __("Project"), width: "2fr" },
	{ key: "client_name", label: __("Client"), width: "1.5fr" },
	{ key: "status", label: __("Status"), width: "6rem", phone: "corner" },
	{ key: "start_date", label: __("Start"), width: "6rem", wideOnly: true },
	{ key: "expected_end_date", label: __("Expected end"), width: "6.5rem", wideOnly: true },
	{ key: "project_cost", label: __("Cost"), width: "8rem", align: "right", wideOnly: true },
	{ key: "progress", label: __("Progress"), width: "8rem" },
];

usePageMeta(() => ({ title: __("Projects") }));

const router = useRouter();
const { search, filters, isFiltered } = useListQuery(["status"]);

const list = useRecordList(loadPage, () => [search.value, filters.value]);
const { rows, total, pageLength, loading, error } = list;

const isDialogOpen = ref(false);

function loadPage(start: number, length: number) {
	const { status } = filters.value;
	const text = search.value.trim();
	return listProjects<Row>({
		fields: FIELDS,
		filters: status ? [["status", "=", status]] : undefined,
		orFilters: text
			? SEARCHED.map((field): Filter => [field, "like", `%${text}%`])
			: undefined,
		// The number settles the order of projects created together, so no page repeats or skips one.
		orderBy: "creation desc, name desc",
		start,
		length,
	});
}
</script>

<template>
	<PageTop :title="__('Projects')">
		<ActionButton
			v-if="can('create', 'WF Project')"
			variant="solid"
			icon="lucide-plus"
			:label="__('New project')"
			@click="isDialogOpen = true"
		/>
	</PageTop>

	<div class="space-y-4 p-5 phone:p-4">
		<ListFilters
			v-model:search="search"
			v-model:values="filters"
			:placeholder="__('Search projects or clients')"
			:fields="FILTERS"
		/>
		<RecordList
			:columns="COLUMNS"
			:rows="rows"
			:loading="loading"
			:error="error"
			v-model:page-length="pageLength"
			:total="total"
			@open="router.push(`/projects/${encodeURIComponent($event.name)}`)"
			@load-more="list.loadMore"
			@retry="list.reload"
		>
			<template #cell-project_name="{ row }">
				<span class="truncate text-base-medium text-ink-gray-8">{{
					row.project_name
				}}</span>
			</template>
			<template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
			<template #cell-start_date="{ row }"><DateText :date="row.start_date" /></template>
			<template #cell-expected_end_date="{ row }"
				><DateText :date="row.expected_end_date"
			/></template>
			<template #cell-project_cost="{ row }"
				><MoneyText :amount="row.project_cost"
			/></template>
			<template #cell-progress="{ row }">
				<ProgressCell :progress="row.figures.progress" />
			</template>
			<template #empty>
				<EmptyState
					v-if="isFiltered"
					icon="lucide-search"
					:title="__('No project matches')"
					:message="__('Try another search, or clear the filters.')"
				/>
				<EmptyState
					v-else
					icon="lucide-folder-kanban"
					:title="__('No projects yet')"
					:message="__('A project holds the tasks and payments of one piece of work.')"
				/>
			</template>
		</RecordList>
	</div>

	<ProjectDialog v-model:open="isDialogOpen" :name="null" @saved="list.reload" />
</template>
