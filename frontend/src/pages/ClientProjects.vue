<script setup lang="ts">
/** The projects of one client, newest first. */
import { useRouter } from "vue-router";
import { listProjects } from "../api/projects";
import type { Project } from "../api/types";
import EmptyState from "../components/EmptyState.vue";
import MoneyText from "../components/MoneyText.vue";
import ProgressCell from "../components/ProgressCell.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useRecordList } from "../composables/useRecordList";
import { __ } from "../translate";

type Row = Pick<Project, "name" | "project_name" | "status" | "project_cost">;

const props = defineProps<{ client: string }>();
const router = useRouter();

const COLUMNS: Column[] = [
	{ key: "project_name", label: __("Project"), width: "1fr" },
	{ key: "status", label: __("Status"), width: "6rem", phone: "corner" },
	{ key: "progress", label: __("Progress"), width: "8rem" },
	{ key: "project_cost", label: __("Cost"), width: "8rem", align: "right", wideOnly: true },
	{ key: "outstanding", label: __("Outstanding"), width: "8rem", align: "right" },
];

const { rows, total, pageLength, loading, error, loadMore, reload } = useRecordList(
	loadPage,
	() => props.client
);
defineExpose({ reload });

function loadPage(start: number, length: number) {
	return listProjects<Row>({
		fields: ["name", "project_name", "status", "project_cost"],
		filters: [["client", "=", props.client]],
		// The number settles the order of projects created together, so no page repeats or skips one.
		orderBy: ["creation desc", "name desc"],
		start,
		length,
	});
}
</script>

<template>
	<section class="min-w-0 space-y-2">
		<h2 class="text-lg-semibold text-ink-gray-9">{{ __("Projects") }}</h2>
		<RecordList
			:columns="COLUMNS"
			:rows="rows"
			:loading="loading"
			:error="error"
			v-model:page-length="pageLength"
			:total="total"
			@open="router.push(`/projects/${encodeURIComponent($event.name)}`)"
			@load-more="loadMore"
			@retry="reload"
		>
			<template #cell-project_name="{ row }">
				<span class="truncate text-base-medium text-ink-gray-8">{{
					row.project_name
				}}</span>
			</template>
			<template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
			<template #cell-progress="{ row }">
				<ProgressCell :progress="row.figures.progress" />
			</template>
			<template #cell-project_cost="{ row }"
				><MoneyText :amount="row.project_cost"
			/></template>
			<template #cell-outstanding="{ row }"
				><MoneyText :amount="row.figures.outstanding"
			/></template>
			<template #empty>
				<EmptyState icon="lucide-folder-kanban" :title="__('No projects yet')" />
			</template>
		</RecordList>
	</section>
</template>
