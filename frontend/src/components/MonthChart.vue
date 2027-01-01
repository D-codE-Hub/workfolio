<script setup lang="ts">
/** A value for each month, as bars or as an `area`. The table holds the same values for screen readers. */
import { Skeleton } from "frappe-ui";
import { computed, defineAsyncComponent } from "vue";
import { formatMonth } from "../format";
import { __ } from "../translate";

export interface MonthValue {
	month: string;
	value: number;
}

/** Loaded after the page, because the library that draws it is large. */
const BarChart = defineAsyncComponent(() =>
	import("frappe-ui/charts").then((charts) => charts.BarChart)
);
const AreaChart = defineAsyncComponent(() =>
	import("frappe-ui/charts").then((charts) => charts.AreaChart)
);
const BRAND = ["#4f46e5"];
const BAR_WIDTH = 24;

const props = defineProps<{
	/** What a bar measures, such as *Received*. */
	label: string;
	months: MonthValue[];
	format: (value: number) => string;
	/** For the scale beside the bars, where a long value does not fit. */
	formatScale?: (value: number) => string;
	emptyMessage: string;
	area?: boolean;
}>();

const isEmpty = computed(() => props.months.every(({ value }) => !value));
const seriesConfig = computed(() => ({
	value: {
		label: props.label,
		format: props.format,
		// A monotone curve never dips below a month of zero.
		echartOptions: props.area ? { smoothMonotone: "x" } : { barMaxWidth: BAR_WIDTH },
	},
}));
</script>

<template>
	<p v-if="isEmpty" class="grid h-60 place-items-center text-center text-base text-ink-gray-6">
		{{ emptyMessage }}
	</p>
	<div v-else>
		<div class="h-60">
			<Suspense>
				<component
					:is="area ? AreaChart : BarChart"
					:smooth="area"
					:data="months"
					x="month"
					y="value"
					:palette="BRAND"
					:series-config="seriesConfig"
					:x-axis="{ type: 'category', format: (month: string) => formatMonth(month) }"
					:y-axis="{ format: formatScale ?? format }"
					:aria-label="label"
				/>
				<template #fallback><Skeleton class="h-full w-full" /></template>
			</Suspense>
		</div>
		<table class="sr-only">
			<caption>
				{{
					label
				}}
			</caption>
			<thead>
				<tr>
					<th scope="col">{{ __("Month") }}</th>
					<th scope="col">{{ label }}</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="{ month, value } in months" :key="month">
					<th scope="row">{{ formatMonth(month, "long") }}</th>
					<td>{{ format(value) }}</td>
				</tr>
			</tbody>
		</table>
	</div>
</template>
