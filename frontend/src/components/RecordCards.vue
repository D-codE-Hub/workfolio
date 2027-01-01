<script setup lang="ts" generic="Row extends { name: string }">
/** The rows of a `RecordList` on a phone: a title, one value in the corner, and the details under them. */
import { Skeleton } from "frappe-ui";
import { computed } from "vue";
import type { Column } from "./RecordList.vue";

const props = defineProps<{ columns: Column[]; rows: Row[]; skeletons: number }>();
const emit = defineEmits<{ open: [row: Row] }>();
defineSlots<{ [cell: `cell-${string}`]: (props: { row: Row }) => unknown }>();

const places = computed(() => {
	const find = (place: string) =>
		props.columns.filter((column, index) => getPlace(column, index) === place);
	return { title: find("title"), corner: find("corner"), detail: find("detail") };
});

function getPlace(column: Column, index: number): string {
	if (column.phone) return column.phone;
	if (index === 0) return "title";
	return column.wideOnly ? "hidden" : "detail";
}
/** A dash under no heading tells nothing. Values that are not in the row, such as figures, are always shown. */
function getDetails(row: Row): Column[] {
	const values = row as Record<string, unknown>;
	return places.value.detail.filter(({ key }) => values[key] !== null && values[key] !== "");
}
</script>

<template>
	<ul class="divide-y divide-outline-gray-1">
		<li
			v-for="index in rows.length ? 0 : skeletons"
			:key="index"
			class="space-y-3 px-4 py-3.5"
		>
			<Skeleton class="h-4 w-2/3" />
			<Skeleton class="h-3.5 w-1/2" />
		</li>
		<li v-for="row in rows" :key="row.name">
			<button
				type="button"
				class="w-full space-y-2 px-4 py-3.5 text-left text-base text-ink-gray-7 active:bg-surface-gray-2"
				@click="emit('open', row)"
			>
				<span class="flex items-center justify-between gap-3 text-lg">
					<span
						v-for="{ key } in places.title"
						:key="key"
						class="flex min-w-0 items-center"
					>
						<slot :name="`cell-${key}`" :row="row" />
					</span>
					<span v-for="{ key } in places.corner" :key="key" class="shrink-0 text-base">
						<slot :name="`cell-${key}`" :row="row" />
					</span>
				</span>
				<span
					v-if="getDetails(row).length"
					class="flex flex-wrap items-center gap-x-4 gap-y-1.5"
				>
					<span
						v-for="{ key, label, align } in getDetails(row)"
						:key="key"
						class="flex min-w-0 max-w-full items-center gap-1.5"
					>
						<!-- A number or a date says little without its heading. -->
						<span v-if="align === 'right'" class="text-ink-gray-5">{{ label }}</span>
						<slot :name="`cell-${key}`" :row="row" />
					</span>
				</span>
			</button>
		</li>
	</ul>
</template>
