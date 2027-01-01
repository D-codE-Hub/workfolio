import { dialog, toast } from "frappe-ui";
import { computed, ref, shallowRef, watch, type Ref } from "vue";
import { createRecord, deleteRecord, readRecord, updateRecord } from "../api/records";
import type { DocType, Records } from "../api/types";
import { can } from "../session";
import { __ } from "../translate";
import { useForm } from "./useForm";

interface Options<Type extends DocType, Values> {
	doctype: Type;
	/** The dialog's own `open`. The record is read each time it opens. */
	open: Ref<boolean>;
	/** The record to edit, or null for a new one. */
	name: () => string | null;
	empty: Values;
	/** What a new record starts with. */
	defaults?: () => Partial<Values>;
	messages: { added: string; saved: string; deleted: string };
	onSaved: (name: string) => void;
	onDeleted: () => void;
}

/** A dialog that creates a record or edits one: reading it, saving what changed, and deleting it. */
export function useRecordForm<Type extends DocType, Values extends object>(
	options: Options<Type, Values>
) {
	const { doctype, open, messages } = options;
	const form = useForm(options.empty);
	const record = shallowRef<Records[Type] | null>(null);
	const loading = ref(false);
	const loadError = shallowRef<unknown>(null);
	const isReadonly = computed(() => !can(options.name() ? "write" : "create", doctype));
	const canDelete = computed(() => Boolean(record.value) && can("delete", doctype));

	watch(open, (isOpen) => isOpen && load());

	async function load() {
		const name = options.name();
		record.value = null;
		loadError.value = null;
		loading.value = Boolean(name);
		form.reset(name ? {} : options.defaults?.());
		if (!name) return;
		try {
			const answer = await readRecord(doctype, name);
			// Another record was opened while this one was on its way.
			if (name !== options.name()) return;
			record.value = answer;
			form.reset(answer as unknown as Partial<Values>);
		} catch (reason) {
			if (name === options.name()) loadError.value = reason;
		} finally {
			if (name === options.name()) loading.value = false;
		}
	}

	async function save() {
		const old = record.value;
		let name = "";
		const isSaved = await form.submit(async () => {
			const saved = old ? await update(old) : await create();
			name = saved.name;
		});
		if (!isSaved) return;
		close(old ? messages.saved : messages.added);
		options.onSaved(name);
	}

	function create() {
		return createRecord(doctype, { ...form.values } as Partial<Records[Type]>);
	}

	function update({ name, modified }: Records[Type]) {
		const changes = { ...form.changes.value, modified };
		return updateRecord(doctype, name, changes as Partial<Records[Type]> & { modified: string });
	}

	function askToDelete(title: string, warning: string) {
		const { name } = record.value!;
		dialog.danger({
			title: __("Delete {0}?", [title]),
			message: warning,
			onConfirm: async () => {
				await deleteRecord(doctype, name);
				close(messages.deleted);
				options.onDeleted();
			},
		});
	}

	function close(message: string) {
		open.value = false;
		toast.success(message);
	}

	return { ...form, record, loading, loadError, isReadonly, canDelete, load, save, askToDelete };
}
