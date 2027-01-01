<script setup lang="ts">
/** One project: its tasks, updates and payments, with the details and figures beside them (PD-30). */
import {
	Button,
	LoadingIndicator,
	TabList,
	TabPanel,
	Tabs,
	TabTrigger,
	usePageMeta,
} from "frappe-ui";
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import type { DocType } from "../api/types";
import { getProjectOverview } from "../api/workfolio";
import ActionButton from "../components/ActionButton.vue";
import ErrorState from "../components/ErrorState.vue";
import PageTop from "../components/PageTop.vue";
import { useLoad } from "../composables/useLoad";
import { isPhone } from "../composables/usePhone";
import { can } from "../session";
import { __ } from "../translate";
import PaymentDialog from "./PaymentDialog.vue";
import ProjectDetails from "./ProjectDetails.vue";
import ProjectDialog from "./ProjectDialog.vue";
import ProjectPayments from "./ProjectPayments.vue";
import ProjectTasks from "./ProjectTasks.vue";
import ProjectUpdates from "./ProjectUpdates.vue";
import TaskDialog from "./TaskDialog.vue";

interface Tab {
	value: string;
	label: string;
	list: typeof ProjectTasks | typeof ProjectUpdates | typeof ProjectPayments;
	doctype: DocType;
	create: string;
}

const TABS: Tab[] = [
	{
		value: "tasks",
		label: __("Tasks"),
		list: ProjectTasks,
		doctype: "WF Task",
		create: __("New task"),
	},
	{
		value: "updates",
		label: __("Updates"),
		list: ProjectUpdates,
		doctype: "WF Task Update",
		create: __("New update"),
	},
	{
		value: "payments",
		label: __("Payments"),
		list: ProjectPayments,
		doctype: "WF Payment",
		create: __("New payment"),
	},
];

/** On a phone the details are a tab too, so the lists do not start below them. */
const DETAILS = "details";

const props = defineProps<{ name: string }>();
const route = useRoute();
const router = useRouter();

const {
	data: overview,
	error,
	reload,
} = useLoad(
	() => getProjectOverview(props.name),
	() => props.name
);

const project = computed(() => overview.value?.project);
const title = computed(() => project.value?.project_name ?? props.name);
const client = computed(
	() => project.value && { value: project.value.client, label: project.value.client_name }
);
const isDialogOpen = ref(false);
const isTaskDialogOpen = ref(false);
const isPaymentDialogOpen = ref(false);
/** Counts the tasks added here. A new number makes the open list read its rows again. */
const addedTasks = ref(0);

/** In the address, so a reload or *Back* finds the same tab. */
const tab = computed(() => {
	if (isPhone.value && route.query.tab === DETAILS) return DETAILS;
	return (TABS.find(({ value }) => value === route.query.tab) ?? TABS[0]).value;
});
/** The open tab's list. None while the details are open. */
const list = computed(() => TABS.find(({ value }) => value === tab.value));

function openTab(value: string | number) {
	router.replace({ query: value === TABS[0].value ? {} : { tab: value } });
}

function create({ doctype }: Tab) {
	if (doctype === "WF Task") isTaskDialogOpen.value = true;
	else if (doctype === "WF Task Update")
		router.push(`/tasks/updates/new?project=${encodeURIComponent(props.name)}`);
	else isPaymentDialogOpen.value = true;
}

function showNewTask() {
	addedTasks.value++;
	reload();
}

usePageMeta(() => ({ title: title.value }));
</script>

<template>
	<PageTop :title="title" :parents="[{ label: __('Projects'), route: '/projects' }]">
		<template v-if="overview">
			<ActionButton
				v-if="can('write', 'WF Project')"
				:label="__('Edit')"
				icon="lucide-pencil"
				@click="isDialogOpen = true"
			/>
			<ActionButton
				v-if="isPhone && list && can('create', list.doctype)"
				variant="solid"
				icon="lucide-plus"
				:label="list.create"
				@click="create(list)"
			/>
		</template>
	</PageTop>

	<ErrorState v-if="error" :error="error" @retry="reload" />
	<div v-else-if="!overview" class="flex justify-center py-16">
		<LoadingIndicator class="size-5 text-ink-gray-5" />
	</div>
	<div
		v-else
		class="grid items-start gap-5 p-5 phone:p-4 phone:pt-2 lg:grid-cols-[minmax(0,1fr)_20rem]"
	>
		<Tabs class="min-w-0" :model-value="tab" @update:model-value="openTab">
			<div class="relative">
				<TabList>
					<TabTrigger
						v-for="{ value, label } in TABS"
						:key="value"
						:value="value"
						:label="label"
					/>
					<TabTrigger v-if="isPhone" :value="DETAILS" :label="__('Details')" />
				</TabList>
				<Button
					v-if="!isPhone && list && can('create', list.doctype)"
					class="absolute right-0 top-0"
					icon-left="lucide-plus"
					:label="list.create"
					@click="create(list)"
				/>
			</div>
			<TabPanel
				v-for="{ value, list: records } in TABS"
				:key="value"
				:value="value"
				class="pt-3"
			>
				<component :is="records" :key="addedTasks" :project="name" />
			</TabPanel>
			<TabPanel v-if="isPhone" :value="DETAILS" class="pt-3">
				<ProjectDetails :overview="overview" />
			</TabPanel>
		</Tabs>

		<ProjectDetails v-if="!isPhone" class="max-lg:order-first" :overview="overview" />
	</div>

	<ProjectDialog
		v-model:open="isDialogOpen"
		:name="name"
		:client="client"
		@saved="reload"
		@deleted="router.replace('/projects')"
	/>
	<TaskDialog
		v-model:open="isTaskDialogOpen"
		:name="null"
		:project="{ value: name, label: title }"
		@saved="showNewTask"
	/>
	<PaymentDialog
		v-model:open="isPaymentDialogOpen"
		:project="{ value: name, label: title }"
		@saved="router.push(`/payments/${encodeURIComponent($event)}`)"
	/>
</template>
