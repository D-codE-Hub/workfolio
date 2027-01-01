<script setup lang="ts">
import { __ } from "../translate";
import DateText from "./DateText.vue";

defineProps<{ date: string | null; overdue: boolean }>();
</script>

<template>
	<span class="flex items-center gap-1" :class="overdue && 'text-ink-red-6'">
		<!-- An icon too, because colour alone does not reach everyone. -->
		<span
			v-if="overdue"
			class="lucide-circle-alert size-3.5"
			role="img"
			:aria-label="__('Overdue')"
		/>
		<DateText :date="date" />
	</span>
</template>
