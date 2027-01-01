<script setup lang="ts">
/** A card with a heading. */
defineProps<{ title: string; subtitle?: string }>();
</script>

<template>
	<section class="card flex min-w-0 flex-col gap-4 p-5 phone:p-4">
		<header class="space-y-1">
			<h2 class="text-lg-semibold text-ink-gray-9">{{ title }}</h2>
			<p v-if="subtitle" class="text-base text-ink-gray-6">{{ subtitle }}</p>
		</header>
		<slot />
	</section>
</template>
