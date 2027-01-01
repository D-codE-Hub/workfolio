/** Stands in for the types of `frappe-ui/experimental` (see `paths` in tsconfig.json), whose own sources fail this
 * project's type check. Only the part in use is described. */
import type { DefineComponent } from "vue";

export const ListFooter: DefineComponent<{
	modelValue?: number;
	options?: { rowCount: number; totalCount: number; pageLengthOptions?: number[] };
}>;
