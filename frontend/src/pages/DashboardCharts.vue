<script setup lang="ts">
/** What is behind the figures (PD-48 to PD-50). Payments by month stand under the money itself. */
import { Skeleton } from "frappe-ui";
import { computed } from "vue";
import type { DashboardCharts } from "../api/types";
import EmptyState from "../components/EmptyState.vue";
import MeterBar from "../components/MeterBar.vue";
import MonthChart from "../components/MonthChart.vue";
import PanelCard from "../components/PanelCard.vue";
import StatusRing from "../components/StatusRing.vue";
import { formatMoney } from "../format";
import { __ } from "../translate";

const props = defineProps<{
	/** Empty while loading. */
	charts: DashboardCharts | null;
	/** The number of projects, as the dashboard's figures have it. */
	totalProjects: string;
}>();

const completed = computed(() =>
	(props.charts?.completed_by_month ?? []).map(({ month, tasks }) => ({ month, value: tasks }))
);
const statuses = computed(() =>
	(props.charts?.projects_by_status ?? []).map(({ status, projects }) => ({
		status,
		count: projects,
		route: `/projects?status=${encodeURIComponent(status)}`,
	}))
);
</script>

<template>
	<div class="grid gap-5 xl:grid-cols-3" :aria-busy="!charts">
		<PanelCard :title="__('Projects by status')">
			<Skeleton v-if="!charts" class="h-60 w-full" />
			<StatusRing v-else :counts="statuses" :total="totalProjects" :label="__('Projects')" />
		</PanelCard>

		<PanelCard :title="__('Tasks completed')" :subtitle="__('By month, last 12 months')">
			<Skeleton v-if="!charts" class="h-60 w-full" />
			<MonthChart
				v-else
				:label="__('Completed')"
				:months="completed"
				:format="String"
				:empty-message="__('No task was completed in the last 12 months.')"
			/>
		</PanelCard>

		<PanelCard
			:title="__('Most outstanding')"
			:subtitle="__('What is left to pay. The bar shows what is paid.')"
		>
			<Skeleton v-if="!charts" class="h-60 w-full" />
			<EmptyState
				v-else-if="!charts.most_outstanding.length"
				icon="lucide-circle-check"
				:title="__('Nothing outstanding')"
				:message="__('Every project is paid.')"
			/>
			<ul v-else class="-mx-2">
				<li v-for="project in charts.most_outstanding" :key="project.name">
					<RouterLink
						:to="`/projects/${encodeURIComponent(project.name)}`"
						class="block space-y-1.5 rounded-4 p-2 text-base hover:bg-surface-gray-2"
					>
						<span class="flex justify-between gap-4">
							<span class="min-w-0 truncate">
								<span class="text-base-medium text-ink-gray-8">{{
									project.project_name
								}}</span>
								<span class="text-ink-gray-6"> · {{ project.client_name }}</span>
							</span>
							<span class="shrink-0 text-base-medium tabular-nums text-ink-gray-9">
								{{ formatMoney(project.outstanding) }}
							</span>
						</span>
						<MeterBar
							:value="project.received"
							:max="project.project_cost"
							:label="
								__('{0} received of {1}', [
									formatMoney(project.received),
									formatMoney(project.project_cost),
								])
							"
						/>
					</RouterLink>
				</li>
			</ul>
		</PanelCard>
	</div>
</template>
