<script setup lang="ts">
import { formatDate } from "../format";

defineProps<{ date: string | null | undefined }>();
</script>

<template>
	<time class="tabular-nums" :datetime="date?.slice(0, 10)">{{ formatDate(date) }}</time>
</template>
