/** Who is signed in and what they may do, loaded once before the first screen. */
import { reactive, readonly } from "vue";
import { getBoot, signOut as requestSignOut } from "./api/session";
import { cookieUser, goToLogin, rememberUser } from "./api/signIn";
import type { Action, Boot, DocType } from "./api/types";

const state = reactive<{ boot: Boot | null; error: unknown }>({ boot: null, error: null });

export const session = readonly(state);

export async function loadSession(): Promise<void> {
	state.error = null;
	try {
		setBoot(await getBoot());
	} catch (error) {
		// Frappe redirects a guest before this page loads. The development server cannot.
		if (!cookieUser()) return goToLogin();
		state.error = error;
	}
}

export function setBoot(boot: Boot | null): void {
	state.boot = boot;
	rememberUser(boot);
}

/** Decides what is shown. The server decides what is allowed. */
export function can(action: Action, doctype: DocType): boolean {
	return state.boot?.permissions[doctype][action] ?? false;
}

export async function signOut(): Promise<void> {
	await requestSignOut();
	window.location.assign("/login");
}
