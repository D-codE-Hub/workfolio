<script setup lang="ts" generic="Row extends { name: string }">
/** Every list of records: its columns, its loading, empty and error states, and its pagination. A cell shows
 * its plain value unless the page fills the slot `cell-<key>`. The slot `empty` replaces the empty state. */
import { Skeleton } from "frappe-ui";
import { List, ListCell, ListHeader, ListHeaderCell, ListRow, ListRows } from "frappe-ui/list";
import { computed } from "vue";
import { EMPTY } from "../format";
import { PAGE_LENGTH } from "../pagination";
import { __ } from "../translate";
import { isPhone } from "../composables/usePhone";
import EmptyState from "./EmptyState.vue";
import ErrorState from "./ErrorState.vue";
import RecordCards from "./RecordCards.vue";
import TableFooter from "./TableFooter.vue";

export interface Column {
	key: string;
	label: string;
	/** A CSS width or a share such as `2fr`. Not `auto`, because each row is its own grid. */
	width: string;
	align?: "right";
	/** Left out on a tablet. */
	wideOnly?: boolean;
	/** Where a phone shows it. If not said, the first column is the title, the others are details, and those
	 * that are `wideOnly` are left out. */
	phone?: "title" | "corner" | "detail" | "hidden";
}

const props = defineProps<{
	columns: Column[];
	rows: Row[];
	loading: boolean;
	error: unknown;
	/** Of every page together. Left out for a list that is only a summary, which has no pagination. */
	total?: number;
	/** On a card that is already there, such as one with a heading. */
	plain?: boolean;
}>();
const pageLength = defineModel<number>("pageLength", { default: PAGE_LENGTH });
const emit = defineEmits<{ open: [row: Row]; loadMore: []; retry: [] }>();
defineSlots<
	{ [cell: `cell-${string}`]: (props: { row: Row }) => unknown } & { empty?: () => unknown }
>();

const SKELETON_ROWS = 5;

const templates = computed(() => ({
	base: props.columns.filter((column) => !column.wideOnly).map(getTrack),
	lg: props.columns.map(getTrack),
}));
const isFirstLoad = computed(() => props.loading && !props.rows.length);

/** `minmax(0, …)` lets a long name be cut short instead of widening its column. */
function getTrack(column: Column): string {
	return column.width.endsWith("fr") ? `minmax(0,${column.width})` : column.width;
}

function getCellClass(column: Column) {
	return [column.align === "right" && "justify-end", column.wideOnly && "max-lg:hidden"];
}

function getText(row: Row, column: Column): string {
	const value = (row as Record<string, unknown>)[column.key];
	return value === null || value === undefined || value === "" ? EMPTY : String(value);
}
</script>

<template>
	<div :class="!plain && 'card overflow-hidden p-2 phone:p-0'" :aria-busy="loading">
		<RecordCards
			v-if="isPhone && (rows.length || isFirstLoad)"
			:columns="columns"
			:rows="rows"
			:skeletons="SKELETON_ROWS"
			@open="emit('open', $event)"
		>
			<template
				v-for="column in columns"
				:key="column.key"
				#[`cell-${column.key}`]="{ row }"
			>
				<slot :name="`cell-${column.key}`" :row="row">
					<span class="truncate">{{ getText(row, column) }}</span>
				</slot>
			</template>
		</RecordCards>
		<List
			v-else-if="rows.length || isFirstLoad"
			:columns="templates"
			class="list-row-px-3 list-gap-4"
		>
			<ListHeader>
				<ListHeaderCell
					v-for="column in columns"
					:key="column.key"
					:class="getCellClass(column)"
				>
					{{ column.label }}
				</ListHeaderCell>
			</ListHeader>
			<template v-if="isFirstLoad">
				<ListRow
					v-for="index in SKELETON_ROWS"
					:key="index"
					class="h-[--row-height]"
					data-state="loading"
				>
					<ListCell
						v-for="column in columns"
						:key="column.key"
						:class="getCellClass(column)"
					>
						<Skeleton class="h-3.5 w-2/3" />
					</ListCell>
				</ListRow>
			</template>
			<ListRows v-else v-slot="{ item, value }" :items="rows">
				<ListRow :value="value" class="h-[--row-height]" @click="emit('open', item)">
					<ListCell
						v-for="column in columns"
						:key="column.key"
						class="text-base text-ink-gray-7"
						:class="getCellClass(column)"
					>
						<slot :name="`cell-${column.key}`" :row="item">
							<span class="truncate">{{ getText(item, column) }}</span>
						</slot>
					</ListCell>
				</ListRow>
			</ListRows>
		</List>

		<ErrorState v-if="error" :error="error" @retry="emit('retry')" />
		<slot v-else-if="!rows.length && !loading" name="empty">
			<EmptyState icon="lucide-inbox" :title="__('Nothing here yet')" />
		</slot>
		<TableFooter
			v-else-if="rows.length && total !== undefined"
			v-model:page-length="pageLength"
			class="border-t border-outline-gray-1 px-3 pb-1 pt-3 phone:px-4 phone:py-3"
			:shown="rows.length"
			:total="total"
			:loading="loading"
			@load-more="emit('loadMore')"
		/>
	</div>
</template>
