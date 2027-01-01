<script setup lang="ts">
/** One update in the timeline. What the client never sees is set apart, also in a client-visible update. */
import { Badge, Button } from "frappe-ui";
import { defineAsyncComponent } from "vue";
import type { TimelineUpdate } from "../api/updates";
import DateText from "../components/DateText.vue";
import FileLink from "../components/FileLink.vue";
import { can } from "../session";
import { __ } from "../translate";

/** The editor that draws it is large. */
const RichText = defineAsyncComponent(() => import("../components/RichText.vue"));

defineProps<{ update: TimelineUpdate }>();
</script>

<template>
	<li
		class="relative border-l border-outline-gray-2 pb-8 pl-5 before:absolute before:-left-[5px] before:top-2.5 before:size-[9px] before:rounded-full before:bg-surface-gray-5 last:pb-0"
	>
		<article class="space-y-3 text-base text-ink-gray-8">
			<header class="flex items-start justify-between gap-3">
				<div class="min-w-0 space-y-1">
					<h3 class="break-words text-base-medium text-ink-gray-9">
						{{ update.update_title }}
					</h3>
					<div class="flex items-center gap-2 text-ink-gray-5">
						<DateText :date="update.update_date" />
						<Badge
							:theme="update.client_visible ? 'green' : 'gray'"
							:label="update.client_visible ? __('Client-visible') : __('Internal')"
						/>
					</div>
				</div>
				<Button
					v-if="can('write', 'WF Task Update')"
					variant="ghost"
					icon="lucide-pencil"
					:aria-label="__('Edit {0}', [update.update_title])"
					:route="`/tasks/updates/${encodeURIComponent(update.name)}`"
				/>
			</header>
			<RichText :html="update.work_summary" />
			<section v-if="update.steps.length">
				<h4 class="mb-1 text-ink-gray-5">{{ __("Steps") }}</h4>
				<ol class="list-decimal space-y-1 pl-5">
					<li v-for="step in update.steps" :key="step.name" class="break-words">
						<span class="whitespace-pre-line">{{ step.description }}</span>
						<p v-if="step.remarks" class="whitespace-pre-line text-ink-gray-5">
							{{ __("Internal: {0}", [step.remarks]) }}
						</p>
					</li>
				</ol>
			</section>
			<section v-if="update.attachments.length">
				<h4 class="mb-1 text-ink-gray-5">{{ __("Files") }}</h4>
				<ul class="space-y-1">
					<li v-for="file in update.attachments" :key="file.name">
						<FileLink :file="file" />
					</li>
				</ul>
			</section>
			<section v-if="update.technical_notes" class="rounded-4 bg-surface-gray-1 p-3">
				<h4 class="mb-1 text-ink-gray-5">{{ __("Internal technical notes") }}</h4>
				<RichText :html="update.technical_notes" />
			</section>
		</article>
	</li>
</template>
