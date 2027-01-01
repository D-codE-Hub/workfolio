import { dialog } from "frappe-ui";
import { onBeforeUnmount } from "vue";
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRouter } from "vue-router";
import { __ } from "../translate";

export function askToDiscard(onDiscard: () => void, onKeep?: () => void): void {
	dialog.confirm({
		title: __("Discard changes?"),
		message: __("What you typed has not been saved."),
		confirmLabel: __("Discard"),
		cancelLabel: __("Keep editing"),
		onConfirm: onDiscard,
		onCancel: onKeep,
	});
}

/** For a page with a form: asks before unsaved changes are lost, by a link, *Back* or closing the tab (PD-39). */
export function useLeaveGuard(isDirty: () => boolean) {
	const router = useRouter();
	let isAllowed = false;

	function check(): boolean | Promise<boolean> {
		if (isAllowed || !isDirty()) return true;
		return new Promise((resolve) =>
			askToDiscard(
				() => resolve(true),
				() => resolve(false)
			)
		);
	}
	onBeforeRouteLeave(check);
	onBeforeRouteUpdate(check);

	/** The browser shows its own question, in its own words. */
	function checkTab(event: BeforeUnloadEvent) {
		if (isDirty()) event.preventDefault();
	}
	window.addEventListener("beforeunload", checkTab);
	onBeforeUnmount(() => window.removeEventListener("beforeunload", checkTab));

	/** Moves on without asking, in place of the form in the history. */
	async function leaveFor(path: string) {
		isAllowed = true;
		try {
			await router.replace(path);
		} finally {
			isAllowed = false;
		}
	}

	return { leaveFor };
}
