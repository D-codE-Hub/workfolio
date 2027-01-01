<script setup lang="ts">
/** Changes a task's status in place (PD-38). A completed task can only be reopened, which asks for a reason. */
import { Button, Dropdown, ErrorMessage, toast } from "frappe-ui";
import { computed, ref, shallowRef, watch } from "vue";
import { updateRecord } from "../api/records";
import type { Task, TaskStatus } from "../api/types";
import StatusBadge from "../components/StatusBadge.vue";
import { can } from "../session";
import { OPEN_TASK_STATUSES, TASK_STATUSES } from "../status";
import { __ } from "../translate";
import ReopenDialog from "./ReopenDialog.vue";

const props = defineProps<{ task: Task }>();
/** The task on screen is out of date. */
const emit = defineEmits<{ changed: [] }>();

const saving = ref(false);
const error = shallowRef<unknown>(null);
const isReopening = ref(false);

const canWrite = computed(() => can("write", "WF Task"));
const isCompleted = computed(() => props.task.status === "Completed");
const isOpen = computed(() => OPEN_TASK_STATUSES.includes(props.task.status));
const options = computed(() =>
	TASK_STATUSES.filter((status) => status !== props.task.status).map((status) => ({
		label: __(status),
		onClick: () => setStatus(status),
	}))
);

watch(
	() => props.task,
	() => (error.value = null)
);

async function setStatus(status: TaskStatus) {
	const { name, modified } = props.task;
	saving.value = true;
	error.value = null;
	try {
		await updateRecord("WF Task", name, { status, modified });
		toast.success(__("Status changed to {0}", [__(status)]));
		emit("changed");
	} catch (reason) {
		error.value = reason;
	} finally {
		saving.value = false;
	}
}
</script>

<template>
	<div class="space-y-3">
		<div class="flex flex-wrap items-center gap-2">
			<StatusBadge v-if="isCompleted || !canWrite" :status="task.status" />
			<Dropdown v-else :options="options">
				<Button
					icon-right="lucide-chevron-down"
					:aria-label="__('Status: {0}. Change it', [__(task.status)])"
					:disabled="saving"
				>
					<StatusBadge :status="task.status" />
				</Button>
			</Dropdown>
			<Button
				v-if="canWrite && isOpen"
				icon-left="lucide-check"
				:label="__('Mark complete')"
				:loading="saving"
				@click="setStatus('Completed')"
			/>
			<Button
				v-if="canWrite && isCompleted"
				icon-left="lucide-rotate-ccw"
				:label="__('Reopen')"
				@click="isReopening = true"
			/>
		</div>
		<!-- Most often somebody else saved first, and only the newer task can be changed (TM-F8). -->
		<div v-if="error" class="space-y-2">
			<ErrorMessage :message="error as Error" />
			<Button
				:label="__('Reload task')"
				icon-left="lucide-refresh-cw"
				@click="emit('changed')"
			/>
		</div>
		<ReopenDialog v-model:open="isReopening" :task="task.name" @reopened="emit('changed')" />
	</div>
</template>
