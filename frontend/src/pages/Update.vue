<script setup lang="ts">
/** Records work on a task, or edits an update. What the client gets to see is always stated (PD-31, PD-39). */
import {
	Button,
	dialog,
	ErrorMessage,
	FormControl,
	LoadingIndicator,
	Switch,
	toast,
	usePageMeta,
} from "frappe-ui";
import { computed, defineAsyncComponent, nextTick, ref } from "vue";
import { useRoute } from "vue-router";
import { deleteRecord } from "../api/records";
import ActionButton from "../components/ActionButton.vue";
import DateField from "../components/DateField.vue";
import ErrorState from "../components/ErrorState.vue";
import FilesField from "../components/FilesField.vue";
import LinkField from "../components/LinkField.vue";
import PageTop from "../components/PageTop.vue";
import StepsField from "../components/StepsField.vue";
import { useLeaveGuard } from "../composables/useLeaveGuard";
import { isPhone } from "../composables/usePhone";
import { useUpdateForm } from "../composables/useUpdateForm";
import { can } from "../session";
import { __ } from "../translate";

/** The editor is larger than the rest of the frontend, so it is loaded when a form opens. */
const RichTextField = defineAsyncComponent(() => import("../components/RichTextField.vue"));

const FORM_ID = "update-form";

const props = defineProps<{ name: string }>();
const route = useRoute();

const isNew = computed(() => props.name === "new");
const project = computed(() => getQuery("project"));
const form = useUpdateForm({
	name: () => (isNew.value ? null : props.name),
	task: () => getQuery("task"),
});
const { values, record, task, attachments, pendingFiles, isReadonly, saving, error } = form;
const { leaveFor } = useLeaveGuard(() => form.isDirty.value);

const title = computed(() => {
	if (isNew.value) return __("New update");
	return record.value?.update_title ?? props.name;
});
const parents = computed(() => [
	{ label: __("Tasks"), route: "/tasks" },
	...(task.value ? [{ label: task.value.task_title, route: getTaskPath(task.value.name) }] : []),
]);
/** Where *Cancel* goes: the page the form belongs to. */
const parentPath = computed(() => {
	if (task.value) return getTaskPath(task.value.name);
	if (project.value) return `/projects/${encodeURIComponent(project.value)}?tab=updates`;
	return "/tasks";
});
const isVisible = computed({
	get: () => Boolean(values.client_visible),
	set: (visible) => (values.client_visible = visible ? 1 : 0),
});

const top = ref<HTMLElement | null>(null);

async function save() {
	const isSaved = await form.save();
	// The form is long, and *Save* stays in view while the message above the form may not.
	if (!isSaved) nextTick(() => top.value?.scrollIntoView({ block: "center" }));
	if (isSaved) {
		toast.success(isNew.value ? __("Update added") : __("Update saved"));
		await leaveFor(getTaskPath(record.value!.task));
	} else if (isNew.value && record.value) {
		// Only a file failed. From here on the form edits the update that now exists.
		await leaveFor(`/tasks/updates/${encodeURIComponent(record.value.name)}`);
	}
}

function askToDelete() {
	const { name, update_title, task } = record.value!;
	dialog.danger({
		title: __("Delete {0}?", [update_title]),
		message: __("Its steps and files are deleted too. This cannot be undone."),
		confirmLabel: __("Delete"),
		onConfirm: async () => {
			await deleteRecord("WF Task Update", name);
			toast.success(__("Update deleted"));
			await leaveFor(getTaskPath(task));
		},
	});
}

function getQuery(key: string): string | undefined {
	const value = route.query[key];
	return typeof value === "string" && value ? value : undefined;
}

function getTaskPath(name: string): string {
	return `/tasks/${encodeURIComponent(name)}`;
}

usePageMeta(() => ({ title: title.value }));
</script>

<template>
	<PageTop :title="title" :parents="parents">
		<template v-if="!form.loading.value && !form.loadError.value">
			<ActionButton
				v-if="record && can('delete', 'WF Task Update')"
				variant="ghost"
				theme="red"
				icon="lucide-trash-2"
				:label="__('Delete')"
				:disabled="saving"
				@click="askToDelete"
			/>
			<!-- On a phone, the way back does the same. -->
			<Button v-if="!isPhone" :label="__('Cancel')" :disabled="saving" :route="parentPath" />
			<Button
				v-if="!isReadonly"
				type="submit"
				variant="solid"
				:form="FORM_ID"
				:label="__('Save')"
				:loading="saving"
			/>
		</template>
	</PageTop>

	<ErrorState v-if="form.loadError.value" :error="form.loadError.value" @retry="form.load" />
	<div v-else-if="form.loading.value" class="flex justify-center py-16">
		<LoadingIndicator class="size-5 text-ink-gray-5" />
	</div>
	<form v-else :id="FORM_ID" class="p-5 phone:p-4" @submit.prevent="save">
		<div ref="top"><ErrorMessage class="mb-4" :message="error as Error" /></div>
		<!-- Not disabled while saving: an editor that is switched off and on reports a change nobody made. -->
		<fieldset
			:disabled="isReadonly"
			:inert="saving"
			class="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]"
		>
			<div class="card min-w-0 space-y-6 p-5 phone:p-4">
				<LinkField
					v-if="!task"
					v-model="values.task"
					doctype="WF Task"
					:label="__('Task')"
					:placeholder="__('Choose a task')"
					:filters="project ? { project } : undefined"
					required
				/>
				<FormControl
					v-model="values.update_title"
					:label="__('Update title')"
					required
					autofocus
				/>
				<div class="min-h-40">
					<RichTextField
						v-model="values.work_summary"
						:label="__('Work summary')"
						:readonly="isReadonly"
						required
					/>
				</div>
				<StepsField v-model="values.steps" :readonly="isReadonly" />
				<FilesField
					v-model="attachments"
					v-model:pending="pendingFiles"
					:readonly="isReadonly"
					:description="
						isVisible
							? __('The client report names these files. Send them separately.')
							: __('Only the team can open these files.')
					"
				/>
				<div class="min-h-40 border-t border-outline-gray-1 pt-6">
					<RichTextField
						v-model="values.technical_notes"
						:label="__('Internal technical notes')"
						:description="__('Never shown to the client.')"
						:readonly="isReadonly"
					/>
				</div>
			</div>

			<div class="card space-y-6 p-5 phone:p-4 max-lg:order-first">
				<section class="space-y-2 rounded-4 border border-outline-gray-1 p-3">
					<Switch v-model="isVisible" :label="__('Client-visible')" />
					<p class="text-p-sm text-ink-gray-6" aria-live="polite">
						{{
							isVisible
								? __(
										"The client report shows the date, title, work summary, steps and file names. Internal remarks and notes stay with the team."
								  )
								: __("Only the team sees this update.")
						}}
					</p>
				</section>
				<DateField v-model="values.update_date" :label="__('Date')" required />
			</div>
		</fieldset>
	</form>
</template>
