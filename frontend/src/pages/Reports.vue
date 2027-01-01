<script setup lang="ts">
/** One page for the five reports. The address says which. */
import { Button, usePageMeta } from "frappe-ui";
import { computed } from "vue";
import { REPORTS } from "../reports";
import { __ } from "../translate";
import NotFound from "./NotFound.vue";
import ReportView from "./ReportView.vue";

const props = defineProps<{ slug?: string }>();

const report = computed(() =>
	props.slug ? REPORTS.find(({ slug }) => slug === props.slug) : REPORTS[0]
);

/** Also the name of the file when the browser saves the print as a PDF. */
usePageMeta(() => ({ title: report.value?.label ?? __("Reports") }));
</script>

<template>
	<NotFound v-if="!report" />
	<ReportView v-else :key="report.slug" :report="report">
		<nav class="flex flex-wrap gap-1 print:hidden" :aria-label="__('Reports')">
			<Button
				v-for="{ slug: other, label } in REPORTS"
				:key="other"
				:variant="other === report.slug ? 'subtle' : 'ghost'"
				:label="label"
				:route="`/reports/${other}`"
				:aria-current="other === report.slug ? 'page' : undefined"
			/>
		</nav>
	</ReportView>
</template>
