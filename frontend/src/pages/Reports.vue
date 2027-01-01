<script setup lang="ts">
/** One page for the five reports. The address says which. */
import { Button, FormControl, usePageMeta } from "frappe-ui";
import { computed } from "vue";
import { useRouter } from "vue-router";
import { isPhone } from "../composables/usePhone";
import { REPORTS } from "../reports";
import { __ } from "../translate";
import NotFound from "./NotFound.vue";
import ReportView from "./ReportView.vue";

const OPTIONS = REPORTS.map(({ slug, label }) => ({ label, value: slug }));

const props = defineProps<{ slug?: string }>();
const router = useRouter();

const report = computed(() =>
	props.slug ? REPORTS.find(({ slug }) => slug === props.slug) : REPORTS[0]
);

/** Also the name of the file when the browser saves the print as a PDF. */
usePageMeta(() => ({ title: report.value?.label ?? __("Reports") }));
</script>

<template>
	<NotFound v-if="!report" />
	<ReportView v-else :key="report.slug" :report="report">
		<FormControl
			v-if="isPhone"
			type="select"
			class="print:hidden"
			:aria-label="__('Report')"
			:options="OPTIONS"
			:model-value="report.slug"
			@update:model-value="router.push(`/reports/${$event}`)"
		/>
		<nav v-else class="flex flex-wrap gap-1 print:hidden" :aria-label="__('Reports')">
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
