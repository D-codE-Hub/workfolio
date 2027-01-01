<script setup lang="ts">
/** A priority as bars that fill up, beside its name. */
import type { Priority } from "../api/types";
import { PRIORITIES } from "../status";
import { __ } from "../translate";

defineProps<{ priority: Priority }>();

const HEIGHTS = ["h-1", "h-2", "h-2.5", "h-3.5"];
</script>

<template>
	<span class="flex items-center gap-2">
		<span class="flex shrink-0 items-end gap-[2px]" aria-hidden="true">
			<span
				v-for="(height, level) in HEIGHTS"
				:key="height"
				class="w-[3px] rounded-full"
				:class="[
					height,
					level > PRIORITIES.indexOf(priority)
						? 'bg-surface-gray-4'
						: priority === 'Urgent'
						? 'bg-surface-red-6'
						: 'bg-surface-gray-7',
				]"
			/>
		</span>
		{{ __(priority) }}
	</span>
</template>
