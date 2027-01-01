<script setup lang="ts">
/** Creates a task, or edits the one called `name`. An existing task's status changes on its page (PD-38). */
import { Button, FormControl } from "frappe-ui";
import { defineAsyncComponent } from "vue";
import type { LinkOption } from "../api/types";
import DateField from "../components/DateField.vue";
import FormDialog from "../components/FormDialog.vue";
import LinkField from "../components/LinkField.vue";
import { useRecordForm } from "../composables/useRecordForm";
import { PRIORITIES, TASK_STATUSES } from "../status";
import { __ } from "../translate";

/** The editor is larger than the rest of the frontend, so it is loaded when a form opens. */
const RichTextField = defineAsyncComponent(() => import("../components/RichTextField.vue"));

const props = defineProps<{
	name: string | null;
	/** The task's project. A new task starts with it. */
	project?: LinkOption | null;
}>();
const open = defineModel<boolean>("open", { required: true });
const emit = defineEmits<{ saved: [name: string]; deleted: [] }>();

const form = useRecordForm({
	doctype: "WF Task",
	open,
	name: () => props.name,
	empty: {
		task_title: "",
		project: "",
		status: TASK_STATUSES[0],
		priority: PRIORITIES[1],
		start_date: "",
		due_date: "",
		completed_date: "",
		description: "",
		remarks: "",
	},
	defaults: () => ({ project: props.project?.value }),
	messages: {
		added: __("Task added"),
		saved: __("Task saved"),
		deleted: __("Task deleted"),
	},
	onSaved: (name) => emit("saved", name),
	onDeleted: () => emit("deleted"),
});
const { values, record: task, isDirty, saving, error, loading, loadError } = form;

const toOptions = (values: string[]) => values.map((value) => ({ label: __(value), value }));

function askToDelete() {
	form.askToDelete(
		task.value!.task_title,
		__("This cannot be undone. A task with updates cannot be deleted.")
	);
}
</script>

<template>
	<FormDialog
		v-model:open="open"
		:title="name ? __('Edit task') : __('New task')"
		size="2xl"
		:is-dirty="isDirty"
		:saving="saving"
		:error="error"
		:loading="loading"
		:load-error="loadError"
		:readonly="form.isReadonly.value"
		@save="form.save"
		@retry="form.load"
	>
		<div class="grid gap-4 sm:grid-cols-2">
			<FormControl
				v-model="values.task_title"
				class="sm:col-span-2"
				:label="__('Task title')"
				required
				autofocus
			/>
			<LinkField
				v-model="values.project"
				:class="name && 'sm:col-span-2'"
				doctype="WF Project"
				:label="__('Project')"
				:placeholder="__('Choose a project')"
				:selected="project"
				required
			/>
			<FormControl
				v-if="!name"
				v-model="values.status"
				type="select"
				:label="__('Status')"
				:options="toOptions(TASK_STATUSES)"
			/>
			<DateField v-model="values.start_date" :label="__('Start date')" />
			<DateField v-model="values.due_date" :label="__('Due date')" />
			<FormControl
				v-model="values.priority"
				type="select"
				:label="__('Priority')"
				:options="toOptions(PRIORITIES)"
			/>
			<DateField
				v-if="values.status === 'Completed'"
				v-model="values.completed_date"
				:label="__('Completed date')"
				:description="__('Today is used when this is left empty.')"
			/>
			<div class="min-h-40 sm:col-span-2">
				<RichTextField
					v-model="values.description"
					:label="__('Description')"
					:readonly="form.isReadonly.value"
				/>
			</div>
			<FormControl
				v-model="values.remarks"
				class="sm:col-span-2"
				type="textarea"
				:label="__('Internal remarks')"
				:description="__('Never shown to the client.')"
			/>
		</div>
		<template #aside>
			<Button
				v-if="form.canDelete.value"
				variant="ghost"
				theme="red"
				icon-left="lucide-trash-2"
				:label="__('Delete')"
				@click="askToDelete"
			/>
		</template>
	</FormDialog>
</template>
