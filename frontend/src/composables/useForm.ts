import { computed, reactive, ref, shallowRef } from "vue";

/** The values of a form, what has changed in them, and how the last save went. A failed save keeps the values. */
export function useForm<Values extends object>(empty: Values) {
	const values = reactive({ ...empty }) as Values;
	const original = shallowRef<Values>({ ...empty });
	const saving = ref(false);
	const error = shallowRef<unknown>(null);

	const changes = computed(() => {
		const keys = Object.keys(empty) as (keyof Values)[];
		const changed = keys.filter((key) => !isSame(values[key], original.value[key]));
		return Object.fromEntries(changed.map((key) => [key, values[key]])) as Partial<Values>;
	});
	const isDirty = computed(() => Object.keys(changes.value).length > 0);

	/** Takes the form's own fields from a record, and leaves the rest. */
	function reset(record: Partial<Values> = {}) {
		for (const key of Object.keys(empty) as (keyof Values)[]) {
			values[key] = record[key] ?? empty[key];
		}
		original.value = { ...values };
		error.value = null;
	}

	/** Whether the save worked. */
	async function submit(save: () => Promise<unknown>): Promise<boolean> {
		if (saving.value) return false;
		saving.value = true;
		error.value = null;
		try {
			await save();
			return true;
		} catch (reason) {
			error.value = reason;
			return false;
		} finally {
			saving.value = false;
		}
	}

	return { values, changes, isDirty, saving, error, reset, submit };
}

/** The server has null where an untouched input has an empty text. */
function isSame(one: unknown, other: unknown): boolean {
	return JSON.stringify(one ?? "") === JSON.stringify(other ?? "");
}
