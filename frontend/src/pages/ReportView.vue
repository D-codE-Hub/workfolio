<script setup lang="ts">
/** One report: its filters, its rows, and its export and print. The slot is for choosing another. */
import { Button, Dropdown, LoadingIndicator } from "frappe-ui";
import { computed, ref } from "vue";
import { readTitle } from "../api/records";
import { getExportUrl, runReport } from "../api/reports";
import EmptyState from "../components/EmptyState.vue";
import ErrorState from "../components/ErrorState.vue";
import PageTop from "../components/PageTop.vue";
import ReportFilters from "../components/ReportFilters.vue";
import ReportTable from "../components/ReportTable.vue";
import { useListQuery } from "../composables/useListQuery";
import { useLoad } from "../composables/useLoad";
import { isPhone } from "../composables/usePhone";
import { formatDate } from "../format";
import type { Report } from "../reports";
import { __ } from "../translate";

const EXPORTS = ["Excel", "CSV"] as const;

const props = defineProps<{ report: Report }>();

const { filters } = useListQuery(props.report.filters.map(({ key }) => key));
const applied = computed(() =>
	Object.fromEntries(Object.entries(filters.value).filter(([, value]) => value))
);
/** The chosen records, whose titles are read apart from the report. */
const chosen = computed(() =>
	props.report.filters.filter(({ doctype, key }) => doctype && applied.value[key])
);

const {
	data: result,
	error,
	reload,
} = useLoad(
	() => runReport(props.report.name, applied.value),
	() => JSON.stringify(applied.value)
);
const { data: titles } = useLoad(readTitles, () =>
	JSON.stringify(chosen.value.map(({ key }) => applied.value[key]))
);

const table = ref<InstanceType<typeof ReportTable> | null>(null);

/** The address holds only the numbers of the chosen records. */
async function readTitles(): Promise<Record<string, string>> {
	const entries = chosen.value.map(async ({ doctype, key }) => [
		key,
		await readTitle(doctype!, applied.value[key]),
	]);
	return Object.fromEntries(await Promise.all(entries));
}

const phoneActions = computed(() => [
	...EXPORTS.map((type) => ({
		label: __("Export as {0}", [type]),
		icon: "lucide-download",
		onClick: () =>
			window.location.assign(getExportUrl(props.report.name, applied.value, type)),
	})),
	{ label: __("Print"), icon: "lucide-printer", onClick: () => table.value!.print() },
]);

/** For the printed page, where the filters themselves are hidden. */
const description = computed(() =>
	props.report.filters
		.filter(({ key }) => applied.value[key])
		.map(({ key, label, doctype, options }) => {
			const value = applied.value[key];
			if (doctype) return `${label}: ${titles.value?.[key] ?? value}`;
			return `${label}: ${options ? __(value) : formatDate(value)}`;
		})
		.join(" · ")
);
</script>

<template>
	<PageTop :title="__('Reports')">
		<Dropdown v-if="result?.result.length && isPhone" :options="phoneActions" align="end">
			<Button icon="lucide-ellipsis-vertical" :label="__('Export or print')" />
		</Dropdown>
		<template v-else-if="result?.result.length">
			<Button
				v-for="type in EXPORTS"
				:key="type"
				:label="type"
				icon-left="lucide-download"
				:aria-label="__('Export as {0}', [type])"
				:href="getExportUrl(report.name, applied, type)"
			/>
			<Button :label="__('Print')" icon-left="lucide-printer" @click="table!.print()" />
		</template>
	</PageTop>

	<div class="space-y-4 px-5 py-4 phone:px-4 print:p-0">
		<slot />
		<header class="hidden print:block">
			<h1 class="text-xl-semibold text-ink-gray-9">{{ report.label }}</h1>
			<p v-if="description" class="mt-1 text-base text-ink-gray-6">{{ description }}</p>
		</header>
		<ReportFilters
			v-model="filters"
			class="print:hidden"
			:filters="report.filters"
			:titles="titles ?? {}"
		/>
		<ErrorState v-if="error" :error="error" @retry="reload" />
		<div v-else-if="!result" class="flex justify-center py-16">
			<LoadingIndicator class="size-5 text-ink-gray-5" />
		</div>
		<EmptyState
			v-else-if="!result.result.length"
			icon="lucide-chart-column"
			:title="__('Nothing to show')"
			:message="__('No record matches these filters.')"
		/>
		<ReportTable v-else ref="table" :report="result" />
	</div>
</template>
