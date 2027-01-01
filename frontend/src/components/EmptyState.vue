<script setup lang="ts">
/** In place of content there is none of. The slot is for what to do next. */
defineProps<{ icon: string; title: string; message?: string }>();
</script>

<template>
	<div class="flex flex-col items-center px-4 py-16 text-center">
		<span :class="icon" class="size-7 text-ink-gray-4" aria-hidden="true" />
		<h2 class="mt-3 text-lg-medium text-ink-gray-8">{{ title }}</h2>
		<p v-if="message" class="mt-1 max-w-sm text-p-base text-ink-gray-6">{{ message }}</p>
		<div v-if="$slots.default" class="mt-4 flex gap-2"><slot /></div>
	</div>
</template>
