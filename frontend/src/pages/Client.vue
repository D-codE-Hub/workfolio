<script setup lang="ts">
/** One client: the projects, with the contact details beside them. */
import { Breadcrumbs, Button, LoadingIndicator, PageHeader, usePageMeta } from "frappe-ui";
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { readRecord } from "../api/records";
import ErrorState from "../components/ErrorState.vue";
import StatusBadge from "../components/StatusBadge.vue";
import { useLoad } from "../composables/useLoad";
import { EMPTY } from "../format";
import { can } from "../session";
import { __ } from "../translate";
import ClientDialog from "./ClientDialog.vue";
import ClientProjects from "./ClientProjects.vue";
import ProjectDialog from "./ProjectDialog.vue";

const props = defineProps<{ name: string }>();
const router = useRouter();

const {
	data: client,
	error,
	reload,
} = useLoad(
	() => readRecord("WF Client", props.name),
	() => props.name
);

const title = computed(() => client.value?.client_name ?? props.name);
const isDialogOpen = ref(false);
const isProjectDialogOpen = ref(false);
const projects = ref<InstanceType<typeof ClientProjects> | null>(null);
/** The server refuses a new project for an inactive client (INV-1). */
const canAddProject = computed(
	() => client.value?.status === "Active" && can("create", "WF Project")
);

usePageMeta(() => ({ title: title.value }));
</script>

<template>
	<PageHeader>
		<Breadcrumbs
			:items="[
				{ label: __('Clients'), route: '/clients' },
				{ label: title, route: `/clients/${encodeURIComponent(name)}` },
			]"
		/>
		<div v-if="client" class="flex shrink-0 gap-2">
			<Button
				v-if="can('write', 'WF Client')"
				:label="__('Edit')"
				icon-left="lucide-pencil"
				@click="isDialogOpen = true"
			/>
			<Button
				v-if="canAddProject"
				variant="solid"
				icon-left="lucide-plus"
				:label="__('New project')"
				@click="isProjectDialogOpen = true"
			/>
		</div>
	</PageHeader>

	<ErrorState v-if="error" :error="error" @retry="reload" />
	<div v-else-if="!client" class="flex justify-center py-16">
		<LoadingIndicator class="size-5 text-ink-gray-5" />
	</div>
	<div v-else class="grid items-start gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
		<ClientProjects ref="projects" :client="name" />

		<aside class="card p-5 max-lg:order-first" :aria-label="__('Client details')">
			<dl
				class="grid gap-4 text-base text-ink-gray-8 max-lg:grid-cols-2 [&_dt]:mb-1 [&_dt]:text-ink-gray-5"
			>
				<div>
					<dt>{{ __("Status") }}</dt>
					<dd><StatusBadge :status="client.status" /></dd>
				</div>
				<div>
					<dt>{{ __("Company") }}</dt>
					<dd class="break-words">{{ client.company_name || EMPTY }}</dd>
				</div>
				<div>
					<dt>{{ __("Email") }}</dt>
					<dd class="break-words">
						<a
							v-if="client.email"
							class="underline underline-offset-2"
							:href="`mailto:${client.email}`"
							>{{ client.email }}</a
						>
						<template v-else>{{ EMPTY }}</template>
					</dd>
				</div>
				<div>
					<dt>{{ __("Phone") }}</dt>
					<dd>
						<a
							v-if="client.phone"
							class="underline underline-offset-2"
							:href="`tel:${client.phone}`"
							>{{ client.phone }}</a
						>
						<template v-else>{{ EMPTY }}</template>
					</dd>
				</div>
				<div v-if="client.address">
					<dt>{{ __("Address") }}</dt>
					<dd class="whitespace-pre-line break-words text-p-base">
						{{ client.address }}
					</dd>
				</div>
				<div v-if="client.notes">
					<dt>{{ __("Internal notes") }}</dt>
					<dd class="whitespace-pre-line break-words text-p-base">{{ client.notes }}</dd>
				</div>
			</dl>
		</aside>
	</div>

	<ClientDialog
		v-model:open="isDialogOpen"
		:name="name"
		@saved="reload"
		@deleted="router.replace('/clients')"
	/>
	<ProjectDialog
		v-model:open="isProjectDialogOpen"
		:name="null"
		:client="{ value: name, label: title }"
		@saved="projects?.reload()"
	/>
</template>
