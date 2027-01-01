<script setup lang="ts">
/** The newest updates of every project, as a feed. */
import { Skeleton } from "frappe-ui";
import type { UpdateRow } from "../api/types";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import { __ } from "../translate";

defineProps<{ updates: UpdateRow[]; loading: boolean }>();
</script>

<template>
	<Skeleton v-if="loading && !updates.length" class="h-60 w-full" />
	<EmptyState
		v-else-if="!updates.length"
		icon="lucide-file-text"
		:title="__('No updates yet')"
		:message="__('Work recorded on a task shows here.')"
	/>
	<ol v-else class="-mx-2">
		<li v-for="update in updates" :key="update.name">
			<RouterLink
				:to="`/tasks/updates/${encodeURIComponent(update.name)}`"
				class="flex items-center gap-3 rounded-5 p-2 text-base hover:bg-surface-gray-2"
			>
				<span
					class="grid size-8 shrink-0 place-items-center rounded-full bg-[--brand-soft] text-[--brand]"
					aria-hidden="true"
				>
					<span
						:class="update.client_visible ? 'lucide-eye' : 'lucide-file-text'"
						class="size-4"
					/>
				</span>
				<span class="min-w-0 flex-1 space-y-1">
					<span class="block truncate text-base-medium text-ink-gray-8">{{
						update.update_title
					}}</span>
					<span class="block truncate text-ink-gray-5">
						{{ update.project_name }} · {{ update.task_title }}
					</span>
				</span>
				<DateText class="shrink-0 text-ink-gray-5" :date="update.update_date" />
			</RouterLink>
		</li>
	</ol>
</template>
