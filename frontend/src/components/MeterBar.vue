<script setup lang="ts">
/** How far along something is. A native bar, because it takes the server's amounts and needs no percentage. */
defineProps<{ value: number; max: number; label: string }>();
</script>

<template>
	<progress class="meter-bar" :value="value" :max="max" :aria-label="label" :title="label" />
</template>

<style scoped>
.meter-bar {
	display: block;
	width: 100%;
	height: 6px;
	overflow: hidden;
	appearance: none;
	border: 0;
	border-radius: 3px;
	background: var(--surface-gray-3);
}
.meter-bar::-webkit-progress-bar {
	background: var(--surface-gray-3);
}
.meter-bar::-webkit-progress-value {
	border-radius: 3px;
	background: var(--brand);
}
.meter-bar::-moz-progress-bar {
	border-radius: 3px;
	background: var(--brand);
}
</style>
