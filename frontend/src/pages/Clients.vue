<script setup lang="ts">
import { Avatar, Button, PageHeader, PageHeaderTitle, usePageMeta } from "frappe-ui";
import { ref } from "vue";
import { useRouter } from "vue-router";
import { listPage, type Filter } from "../api/records";
import type { Client } from "../api/types";
import DateText from "../components/DateText.vue";
import EmptyState from "../components/EmptyState.vue";
import ListFilters from "../components/ListFilters.vue";
import RecordList, { type Column } from "../components/RecordList.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useListQuery } from "../composables/useListQuery";
import { useRecordList } from "../composables/useRecordList";
import { can } from "../session";
import { __ } from "../translate";
import ClientDialog from "./ClientDialog.vue";

type Row = Pick<
	Client,
	"name" | "client_name" | "company_name" | "status" | "email" | "phone" | "creation"
>;

const FIELDS = ["name", "client_name", "company_name", "status", "email", "phone", "creation"];
const SEARCHED = ["client_name", "company_name", "email", "phone"];
const FILTERS = [{ key: "status", label: __("Status"), options: ["Active", "Inactive"] }];
const COLUMNS: Column[] = [
	{ key: "client_name", label: __("Client"), width: "2fr" },
	{ key: "company_name", label: __("Company"), width: "2fr" },
	{ key: "status", label: __("Status"), width: "5rem" },
	{ key: "email", label: __("Email"), width: "2fr", wideOnly: true },
	{ key: "phone", label: __("Phone"), width: "9rem", wideOnly: true },
	{ key: "creation", label: __("Added"), width: "6rem", align: "right" },
];

usePageMeta(() => ({ title: __("Clients") }));

const router = useRouter();
const { search, filters, isFiltered } = useListQuery(["status"]);

const list = useRecordList<Row>(loadPage, () => [search.value, filters.value]);
const { rows, total, pageLength, loading, error } = list;

const isDialogOpen = ref(false);

function loadPage(start: number, length: number) {
	const { status } = filters.value;
	const text = search.value.trim();
	return listPage<Row>("WF Client", {
		fields: FIELDS,
		filters: status ? [["status", "=", status]] : undefined,
		orFilters: text
			? SEARCHED.map((field): Filter => [field, "like", `%${text}%`])
			: undefined,
		// The number settles the order of clients with the same name, so no page repeats or skips one.
		orderBy: "client_name asc, name asc",
		start,
		length,
	});
}
</script>

<template>
	<PageHeader>
		<PageHeaderTitle :title="__('Clients')" />
		<Button
			v-if="can('create', 'WF Client')"
			variant="solid"
			icon-left="lucide-plus"
			:label="__('New client')"
			@click="isDialogOpen = true"
		/>
	</PageHeader>

	<div class="space-y-4 p-5">
		<ListFilters
			v-model:search="search"
			v-model:values="filters"
			:placeholder="__('Search clients')"
			:fields="FILTERS"
		/>
		<RecordList
			:columns="COLUMNS"
			:rows="rows"
			:loading="loading"
			:error="error"
			v-model:page-length="pageLength"
			:total="total"
			@open="router.push(`/clients/${encodeURIComponent($event.name)}`)"
			@load-more="list.loadMore"
			@retry="list.reload"
		>
			<template #cell-client_name="{ row }">
				<Avatar
					size="md"
					theme="violet"
					:label="row.client_name"
					aria-hidden="true"
					class="mr-2"
				/><span class="truncate text-base-medium text-ink-gray-8">{{
					row.client_name
				}}</span>
			</template>
			<template #cell-status="{ row }"><StatusBadge :status="row.status" /></template>
			<template #cell-creation="{ row }"><DateText :date="row.creation" /></template>
			<template #empty>
				<EmptyState
					v-if="isFiltered"
					icon="lucide-search"
					:title="__('No client matches')"
					:message="__('Try another search, or clear the filters.')"
				/>
				<EmptyState
					v-else
					icon="lucide-users"
					:title="__('No clients yet')"
					:message="__('Every project belongs to a client, so start here.')"
				/>
			</template>
		</RecordList>
	</div>

	<ClientDialog v-model:open="isDialogOpen" :name="null" @saved="list.reload" />
</template>
