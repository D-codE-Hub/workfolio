<script setup lang="ts">
/** How many records have each status, as a ring. The list beside it names every part, and opens its records. */
import { computed } from "vue";
import { getStatusTheme } from "../status";
import { __ } from "../translate";

export interface StatusCount {
	status: string;
	count: number;
	route: string;
}

/** In the units of the drawing. `GAP` is the white between two parts. */
const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;
const GAP = 2;

const props = defineProps<{
	counts: StatusCount[];
	/** From the server, and not added up here (TM-F6). */
	total: string;
	label: string;
}>();

const arcs = computed(() => {
	const shown = props.counts.filter(({ count }) => count);
	const unit = LENGTH / shown.reduce((sum, { count }) => sum + count, 0);
	const gap = shown.length > 1 ? GAP : 0;
	let start = 0;
	return shown.map(({ status, count }) => {
		const arc = { status, length: count * unit - gap, start };
		start += count * unit;
		return arc;
	});
});

function getColor(status: string): string {
	return `var(--status-${getStatusTheme(status)})`;
}
</script>

<template>
	<div class="flex flex-1 flex-wrap items-center justify-center gap-x-6 gap-y-4">
		<div class="relative size-36 shrink-0">
			<svg viewBox="0 0 100 100" class="size-full -rotate-90" aria-hidden="true">
				<circle
					cx="50"
					cy="50"
					:r="RADIUS"
					fill="none"
					stroke="var(--surface-gray-2)"
					stroke-width="8"
				/>
				<circle
					v-for="arc in arcs"
					:key="arc.status"
					cx="50"
					cy="50"
					:r="RADIUS"
					fill="none"
					stroke-width="8"
					:stroke="getColor(arc.status)"
					:stroke-dasharray="`${arc.length} ${LENGTH}`"
					:stroke-dashoffset="-arc.start"
				/>
			</svg>
			<p class="absolute inset-0 flex flex-col items-center justify-center">
				<span class="text-3xl-semibold text-ink-gray-9">{{ total }}</span>
				<span class="text-base text-ink-gray-6">{{ label }}</span>
			</p>
		</div>
		<ul class="min-w-40 flex-1">
			<li v-for="{ status, count, route } in counts" :key="status">
				<RouterLink
					:to="route"
					class="flex h-8 phone:h-10 items-center gap-2 rounded-4 px-2 text-base text-ink-gray-7 hover:bg-surface-gray-2"
				>
					<span
						class="size-2.5 shrink-0 rounded-full"
						:style="{ background: getColor(status) }"
						aria-hidden="true"
					/>
					<span class="min-w-0 flex-1 truncate">{{ __(status) }}</span>
					<span class="text-base-medium tabular-nums text-ink-gray-9">{{ count }}</span>
				</RouterLink>
			</li>
		</ul>
	</div>
</template>
