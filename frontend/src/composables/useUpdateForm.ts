import { computed, ref, shallowRef, watch } from "vue";
import { attachFile, createRecord, updateRecord } from "../api/records";
import { readTask } from "../api/tasks";
import type { Attachment, Step, TaskUpdate } from "../api/types";
import { readUpdate } from "../api/updates";
import { can } from "../session";
import { getToday } from "../status";
import { __ } from "../translate";
import { useForm } from "./useForm";

/** `key` keeps a step's inputs in place while it moves. It is never sent. */
export type FormStep = Step & { key: string };

interface Source {
	/** The update to edit, or null for a new one. */
	name: () => string | null;
	/** The task a new update is for, when it is known. */
	task: () => string | undefined;
}

const EMPTY = {
	task: "",
	update_date: "",
	update_title: "",
	client_visible: 0 as 0 | 1,
	work_summary: "",
	steps: [] as FormStep[],
	technical_notes: "",
};

/** An update with its steps and files. Files are uploaded after the update is saved, because they belong to it. */
export function useUpdateForm(source: Source) {
	const form = useForm(EMPTY);
	const record = shallowRef<TaskUpdate | null>(null);
	const task = shallowRef<Awaited<ReturnType<typeof readTask>> | null>(null);
	const attachments = shallowRef<Attachment[]>([]);
	const pendingFiles = shallowRef<File[]>([]);
	const loading = ref(false);
	const loadError = shallowRef<unknown>(null);
	let newest = 0;

	const isReadonly = computed(() => !can(source.name() ? "write" : "create", "WF Task Update"));
	const isDirty = computed(() => form.isDirty.value || pendingFiles.value.length > 0);

	watch(
		[source.name, source.task],
		// An update that was just created here gets its own address, and is already on screen.
		() => (!source.name() || source.name() !== record.value?.name) && load(),
		{ immediate: true }
	);

	async function load() {
		const request = ++newest;
		loading.value = true;
		loadError.value = null;
		record.value = task.value = null;
		attachments.value = [];
		pendingFiles.value = [];
		form.reset({ task: source.task(), update_date: getToday() });
		try {
			const answer = await read();
			if (request !== newest) return;
			task.value = answer.task;
			attachments.value = answer.attachments;
			if (answer.update) keep(answer.update);
		} catch (reason) {
			if (request === newest) loadError.value = reason;
		} finally {
			if (request === newest) loading.value = false;
		}
	}

	async function read() {
		const name = source.name();
		if (name) return readUpdate(name);
		const newTask = source.task();
		return { update: null, attachments: [], task: newTask ? await readTask(newTask) : null };
	}

	/** Whether everything was saved. When only a file failed, the update is kept and the file can be tried again. */
	function save(): Promise<boolean> {
		return form.submit(async () => {
			if (!record.value) {
				keep(await createRecord("WF Task Update", toRecord(form.values)));
			} else if (form.isDirty.value) {
				const { name, modified } = record.value;
				const changes = { ...toRecord(form.changes.value), modified };
				keep(await updateRecord("WF Task Update", name, changes));
			}
			await uploadFiles(record.value!.name);
		});
	}

	async function uploadFiles(update: string) {
		for (const file of pendingFiles.value) {
			try {
				const { name, file_name, file_url, file_size } = await attachFile(
					"WF Task Update",
					update,
					file
				);
				const added = { name: name!, file_name, file_url, file_size };
				attachments.value = [...attachments.value, { ...added, attached_to_name: update }];
			} catch (reason) {
				throw new Error(
					__("The update is saved, but {0} could not be attached. {1}", [
						file.name,
						(reason as Error).message,
					])
				);
			}
			pendingFiles.value = pendingFiles.value.filter((pending) => pending !== file);
		}
	}

	function keep(update: TaskUpdate) {
		record.value = update;
		form.reset({
			...update,
			steps: update.steps.map(toFormStep),
			technical_notes: update.technical_notes ?? "",
		});
	}

	return {
		...form,
		record,
		task,
		attachments,
		pendingFiles,
		isDirty,
		isReadonly,
		loading,
		loadError,
		load,
		save,
	};
}

/** The server sends more fields with each step than the form has. */
function toFormStep({ name, description, remarks }: Step): FormStep {
	return { key: name!, name, description, remarks };
}

/** Steps left empty are not saved. The server numbers the others in this order. */
function toRecord({ steps, ...values }: Partial<typeof EMPTY>): Partial<TaskUpdate> {
	if (!steps) return values;
	const filled = steps.filter((step) => step.description.trim() || step.remarks?.trim());
	return { ...values, steps: filled.map(({ key, ...step }) => step) };
}
