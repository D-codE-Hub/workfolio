<script setup lang="ts">
/** Shown when the session has expired. The page behind it stays as it is (TM-F2). */
import { Button, Dialog, ErrorMessage } from "frappe-ui";
import { onBeforeUnmount, onMounted, ref } from "vue";
import { checkSignIn } from "../api/signIn";
import { __ } from "../translate";

const LOGIN_URL = "/login?redirect-to=%2Fworkfolio";

const checking = ref(false);
const error = ref("");

/** `quiet` when the window merely got the focus back: nobody asked, so nothing is reported. */
async function check(quiet: boolean) {
	if (checking.value) return;
	checking.value = true;
	error.value = "";
	try {
		const isSignedIn = await checkSignIn();
		if (!isSignedIn && !quiet) error.value = __("You are not signed in yet.");
	} catch (reason) {
		if (!quiet) error.value = (reason as Error).message;
	} finally {
		checking.value = false;
	}
}

const onFocus = () => check(true);
onMounted(() => window.addEventListener("focus", onFocus));
onBeforeUnmount(() => window.removeEventListener("focus", onFocus));
</script>

<template>
	<Dialog
		open
		size="sm"
		:title="__('Your session has expired')"
		:dismissible="false"
		:show-close-button="false"
	>
		<p class="text-p-base text-ink-gray-7">
			{{ __("Sign in on a new tab, then come back here. What you typed is kept.") }}
		</p>
		<ErrorMessage class="mt-3" :message="error" />
		<template #actions>
			<div class="flex justify-end gap-2">
				<Button
					:label="__('I have signed in')"
					:loading="checking"
					@click="check(false)"
				/>
				<Button variant="solid" :label="__('Sign in')" :href="LOGIN_URL" />
			</div>
		</template>
	</Dialog>
</template>
