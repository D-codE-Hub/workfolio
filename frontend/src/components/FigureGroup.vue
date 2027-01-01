<script setup lang="ts">
/** Figures side by side on one card. The slot is for what belongs under them, such as their chart. */
export interface Figure {
	label: string;
	/** As it is shown. Empty while loading. */
	value: string;
	icon?: string;
}

defineProps<{
	title: string;
	figures: Figure[];
	/** The figures the page is about. */
	large?: boolean;
	/** Leaves the title to screen readers, where the figures speak for themselves. */
	titleHidden?: boolean;
}>();
</script>

<template>
	<section class="card overflow-hidden">
		<h2
			:class="
				titleHidden
					? 'sr-only'
					: 'px-6 pt-5 text-base-medium text-ink-gray-6 phone:px-4 phone:pt-4'
			"
		>
			{{ title }}
		</h2>
		<!-- On a phone two stand side by side, and a long amount takes a line of its own. -->
		<dl
			class="grid gap-x-4 gap-y-5 px-6 py-5 phone:flex phone:flex-wrap phone:px-4 phone:py-4 xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none"
			:class="large ? 'grid-cols-2' : 'grid-cols-3'"
		>
			<div
				v-for="figure in figures"
				:key="figure.label"
				class="min-w-0 phone:min-w-fit phone:grow phone:basis-[40%] xl:border-l xl:border-outline-gray-1 xl:pl-6 xl:first:border-0 xl:first:pl-0"
			>
				<dt class="flex items-center gap-1.5 text-base text-ink-gray-5">
					<span
						v-if="figure.icon"
						:class="figure.icon"
						class="size-4 shrink-0"
						aria-hidden="true"
					/>
					{{ figure.label }}
				</dt>
				<dd
					class="mt-2 break-words text-ink-gray-9 phone:whitespace-nowrap"
					:class="
						large
							? 'min-h-8 text-[26px] font-semibold leading-8 tracking-[-0.025em] phone:min-h-7 phone:text-[18px] phone:leading-7'
							: 'min-h-7 text-2xl-semibold phone:text-[18px]'
					"
				>
					{{ figure.value }}
				</dd>
			</div>
		</dl>
		<slot />
	</section>
</template>
