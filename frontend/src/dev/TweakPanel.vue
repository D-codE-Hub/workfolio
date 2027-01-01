<script setup lang="ts">
/** Tries variations of the design on the real screens. `yarn dev` only, and never in a build. */
import { TabButtons } from "frappe-ui";
import { reactive, watch } from "vue";

const AXES = {
	sidebar: ["Light", "Dark"],
	spacing: ["Relaxed", "Compact"],
	content: ["Card", "Flush"],
} as const;

const chosen = reactive<Record<string, string>>({
	sidebar: "Light",
	spacing: "Relaxed",
	content: "Card",
});

watch(
	chosen,
	({ sidebar, spacing, content }) => {
		const { dataset } = document.documentElement;
		dataset.spacing = spacing;
		dataset.content = content;
		const nav = document.querySelector<HTMLElement>('[data-slot="sidebar"]');
		if (nav) nav.dataset.theme = sidebar.toLowerCase();
	},
	{ flush: "post" }
);
</script>

<template>
	<aside
		class="fixed bottom-4 right-4 z-20 space-y-2 rounded-6 bg-surface-base p-3 shadow-xl print:hidden"
		aria-label="Design tweaks"
	>
		<div v-for="(options, axis) in AXES" :key="axis" class="flex items-center gap-3">
			<span class="w-16 text-sm capitalize text-ink-gray-6">{{ axis }}</span>
			<TabButtons
				v-model="chosen[axis]"
				:options="options.map((value) => ({ label: value, value }))"
			/>
		</div>
	</aside>
</template>

<style>
[data-slot="sidebar"][data-theme="dark"] {
	--surface-sidebar: #15151f;
}
[data-spacing="Compact"] {
	--row-height: 2.25rem;
}
[data-spacing="Compact"] .card {
	padding-block: 0.75rem;
}
[data-content="Flush"] .card {
	border-color: transparent;
	background: none;
	box-shadow: none;
}
</style>
