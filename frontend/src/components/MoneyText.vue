<script setup lang="ts">
import { formatMoney } from "../format";

defineProps<{ amount: number }>();
</script>

<template>
	<span class="tabular-nums">{{ formatMoney(amount) }}</span>
</template>
