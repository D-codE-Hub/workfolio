<script setup lang="ts">
import { Badge } from "frappe-ui";
import { getStatusTheme } from "../status";
import { __ } from "../translate";

defineProps<{ status: string }>();
</script>

<template>
	<Badge :theme="getStatusTheme(status)" :label="__(status)" />
</template>
