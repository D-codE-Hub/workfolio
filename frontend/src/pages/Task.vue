<script setup lang="ts">
/** One task: its updates, with the status and details beside them (PD-36). */
import { Button, LoadingIndicator, usePageMeta } from "frappe-ui";
import { computed, defineAsyncComponent, ref } from "vue";
import { useRouter } from "vue-router";
import { getClientPdfUrl } from "../api/reports";
import { readTask } from "../api/tasks";
import ActionButton from "../components/ActionButton.vue";
import DateText from "../components/DateText.vue";
import DueDate from "../components/DueDate.vue";
import ErrorState from "../components/ErrorState.vue";
import PageTop from "../components/PageTop.vue";
import PriorityText from "../components/PriorityText.vue";
import { useLoad } from "../composables/useLoad";
import { can } from "../session";
import { isOverdue } from "../status";
import { __ } from "../translate";
import TaskDialog from "./TaskDialog.vue";
import TaskStatus from "./TaskStatus.vue";
import TaskUpdates from "./TaskUpdates.vue";

/** Loaded only for a task with a description, because the editor that draws it is large. */
const RichText = defineAsyncComponent(() => import("../components/RichText.vue"));

const props = defineProps<{ name: string }>();
const router = useRouter();

const {
	data: task,
	error,
	reload,
} = useLoad(
	() => readTask(props.name),
	() => props.name
);

const title = computed(() => task.value?.task_title ?? props.name);
const project = computed(
	() => task.value && { value: task.value.project, label: task.value.project_name }
);
const isDialogOpen = ref(false);
const updates = ref<InstanceType<typeof TaskUpdates> | null>(null);

/** Reopening adds an update, so the list is read again too. */
function reloadAll() {
	reload();
	updates.value?.reload();
}

usePageMeta(() => ({ title: title.value }));
</script>

<template>
	<PageTop :title="title" :parents="[{ label: __('Tasks'), route: '/tasks' }]">
		<template v-if="task">
			<ActionButton
				:label="__('Client report')"
				icon="lucide-file-text"
				:tooltip="__('Opens the PDF. It holds client-visible updates only.')"
				:href="getClientPdfUrl('WF Task', name)"
			/>
			<ActionButton
				v-if="can('write', 'WF Task')"
				:label="__('Edit')"
				icon="lucide-pencil"
				@click="isDialogOpen = true"
			/>
		</template>
	</PageTop>

	<ErrorState v-if="error" :error="error" @retry="reload" />
	<div v-else-if="!task" class="flex justify-center py-16">
		<LoadingIndicator class="size-5 text-ink-gray-5" />
	</div>
	<div v-else class="grid items-start gap-5 p-5 phone:p-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
		<section class="card min-w-0 space-y-4 p-5 phone:p-4">
			<div class="flex items-center justify-between">
				<h2 class="text-lg-semibold text-ink-gray-9">{{ __("Updates") }}</h2>
				<Button
					v-if="can('create', 'WF Task Update')"
					icon-left="lucide-plus"
					:label="__('New update')"
					:route="`/tasks/updates/new?task=${encodeURIComponent(name)}`"
				/>
			</div>
			<TaskUpdates ref="updates" :task="name" />
		</section>

		<aside
			class="card space-y-6 p-5 phone:p-4 text-base text-ink-gray-8 max-lg:order-first [&_dt]:mb-1 [&_dt]:text-ink-gray-5"
			:aria-label="__('Task details')"
		>
			<TaskStatus :task="task" @changed="reloadAll" />
			<dl class="grid grid-cols-2 gap-4 md:max-lg:grid-cols-4">
				<div class="col-span-2">
					<dt>{{ __("Project") }}</dt>
					<dd class="break-words">
						<RouterLink
							class="underline underline-offset-2"
							:to="`/projects/${encodeURIComponent(task.project)}`"
							>{{ task.project_name }}</RouterLink
						>
					</dd>
				</div>
				<div>
					<dt>{{ __("Priority") }}</dt>
					<dd><PriorityText :priority="task.priority" /></dd>
				</div>
				<div>
					<dt>{{ __("Start") }}</dt>
					<dd><DateText :date="task.start_date" /></dd>
				</div>
				<div>
					<dt>{{ __("Due") }}</dt>
					<dd><DueDate :date="task.due_date" :overdue="isOverdue(task)" /></dd>
				</div>
				<div v-if="task.completed_date">
					<dt>{{ __("Completed") }}</dt>
					<dd><DateText :date="task.completed_date" /></dd>
				</div>
			</dl>
			<section v-if="task.description">
				<h2 class="mb-1 text-ink-gray-5">{{ __("Description") }}</h2>
				<RichText :html="task.description" />
			</section>
			<section v-if="task.remarks">
				<h2 class="mb-1 text-ink-gray-5">{{ __("Internal remarks") }}</h2>
				<p class="whitespace-pre-line break-words text-p-base">{{ task.remarks }}</p>
			</section>
		</aside>
	</div>

	<TaskDialog
		v-model:open="isDialogOpen"
		:name="name"
		:project="project"
		@saved="reload"
		@deleted="router.replace('/tasks')"
	/>
</template>
