<script setup lang="ts">
/** Instead of the whole application, when it could not start. */
import { Button, type FrappeResourceError } from "frappe-ui";
import { computed } from "vue";
import EmptyState from "../components/EmptyState.vue";
import ErrorState from "../components/ErrorState.vue";
import { loadSession, session, signOut } from "../session";
import { __ } from "../translate";

const isForbidden = computed(() => (session.error as FrappeResourceError)?.status === 403);
</script>

<template>
	<main class="flex h-full items-center justify-center">
		<EmptyState
			v-if="isForbidden"
			icon="lucide-lock"
			:title="__('You do not have access to Workfolio')"
			:message="__('Ask your administrator to give you the WF User or WF Manager role.')"
		>
			<Button :label="__('Log out')" @click="signOut" />
		</EmptyState>
		<ErrorState v-else :error="session.error" @retry="loadSession" />
	</main>
</template>
