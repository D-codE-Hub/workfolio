<script setup lang="ts">
/** The side panel of a project: details, progress and money, all as the server sent them. */
import { Progress } from "frappe-ui";
import { computed, defineAsyncComponent } from "vue";
import type { ProjectOverview } from "../api/types";
import DateText from "../components/DateText.vue";
import MoneyText from "../components/MoneyText.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { __ } from "../translate";

/** Loaded only for a project with a description, because the editor that draws it is large. */
const RichText = defineAsyncComponent(() => import("../components/RichText.vue"));

const props = defineProps<{ overview: ProjectOverview }>();

const project = computed(() => props.overview.project);
const figures = computed(() => props.overview.summary);

/** Credit replaces outstanding when the client has paid too much, as in Desk. */
const money = computed(() => {
	const { received, outstanding, credit } = figures.value;
	return [
		{ label: __("Cost"), amount: project.value.project_cost },
		{ label: __("Received"), amount: received },
		credit
			? { label: __("Credit (overpaid)"), amount: credit }
			: { label: __("Outstanding"), amount: outstanding },
	];
});
</script>

<template>
	<aside
		class="card space-y-6 p-5 phone:p-4 text-base text-ink-gray-8 [&_dt]:text-ink-gray-5"
		:aria-label="__('Project details')"
	>
		<dl class="grid grid-cols-2 gap-4 md:max-lg:grid-cols-4 [&_dt]:mb-1">
			<div>
				<dt>{{ __("Status") }}</dt>
				<dd><StatusBadge :status="project.status" /></dd>
			</div>
			<div>
				<dt>{{ __("Client") }}</dt>
				<dd class="break-words">
					<RouterLink
						class="underline underline-offset-2"
						:to="`/clients/${encodeURIComponent(project.client)}`"
						>{{ project.client_name }}</RouterLink
					>
				</dd>
			</div>
			<div>
				<dt>{{ __("Start") }}</dt>
				<dd><DateText :date="project.start_date" /></dd>
			</div>
			<div>
				<dt>{{ __("Expected end") }}</dt>
				<dd><DateText :date="project.expected_end_date" /></dd>
			</div>
		</dl>

		<div class="grid gap-6 md:max-lg:grid-cols-2">
			<section>
				<Progress :value="figures.progress" size="md" :label="__('Progress')" hint />
				<p class="mt-2 text-ink-gray-6">
					{{
						__("{0} of {1} tasks completed", [
							figures.completed_tasks,
							figures.total_tasks,
						])
					}}
				</p>
			</section>

			<dl class="space-y-2">
				<div
					v-for="{ label, amount } in money"
					:key="label"
					class="flex justify-between gap-4"
				>
					<dt>{{ label }}</dt>
					<dd><MoneyText :amount="amount" /></dd>
				</div>
			</dl>
		</div>

		<section v-if="project.description">
			<h2 class="mb-1 text-ink-gray-5">{{ __("Description") }}</h2>
			<RichText :html="project.description" />
		</section>
	</aside>
</template>
