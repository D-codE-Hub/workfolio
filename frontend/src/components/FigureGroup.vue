<script setup lang="ts">
/** Figures side by side under one heading. */
export interface Figure {
	label: string;
	/** As it is shown. Empty while loading. */
	value: string;
}

defineProps<{ title: string; figures: Figure[] }>();
</script>

<template>
	<section>
		<h2 class="text-base text-ink-gray-5">{{ title }}</h2>
		<dl class="mt-3 grid grid-cols-3 gap-x-6 gap-y-4 lg:grid-cols-5">
			<div
				v-for="figure in figures"
				:key="figure.label"
				class="flex flex-col-reverse justify-end gap-1"
			>
				<dt class="text-base text-ink-gray-6">{{ figure.label }}</dt>
				<dd class="min-h-7 text-2xl-semibold tabular-nums text-ink-gray-9">
					{{ figure.value }}
				</dd>
			</div>
		</dl>
	</section>
</template>
