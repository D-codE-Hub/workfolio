<script setup lang="ts">
/** A project's progress in a list. */
import { __ } from "../translate";
import MeterBar from "./MeterBar.vue";

defineProps<{ progress: number }>();
</script>

<template>
	<span class="flex w-full min-w-28 items-center gap-2">
		<MeterBar :value="progress" :max="100" :label="__('Progress')" />
		<span class="w-11 shrink-0 text-right tabular-nums">{{ progress }}%</span>
	</span>
</template>
