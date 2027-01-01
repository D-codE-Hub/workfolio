/** Gets past an expired session without leaving the page, so typed text is kept (TM-F2). The user signs in on
 * another tab, which works with every way of signing in, and the refused request is then sent again. */
import type { FrappeResourceError } from "frappe-ui";
import { ref } from "vue";
import type { Boot } from "./types";

type GetBoot = () => Promise<Boot>;

/** True while `SignInDialog` has to show. */
export const isSignInNeeded = ref(false);

let user: string | null = null;
let getBoot: GetBoot;
let waiting: { promise: Promise<void>; done: () => void } | null = null;

/** Set by `api/session.ts`, which needs this module itself. */
export function setBootSource(source: GetBoot): void {
	getBoot = source;
}

export function rememberUser(boot: Boot | null): void {
	user = boot?.user.name ?? null;
	if (boot) window.csrf_token = boot.csrf_token;
}

/** Whether the refused request is worth sending again. Waits for the user to sign in if it has to. */
export async function renewSession(error: FrappeResourceError): Promise<boolean> {
	if (!user) return false;
	// Signed in again on another tab: the session is good and only this page's token is old.
	if (error.exc_type === "CSRFTokenError" && cookieUser() === user) {
		rememberUser(await getBoot());
		return true;
	}
	if (!isExpired(error)) return false;
	await waitForSignIn();
	return true;
}

/** Called when the user comes back from the other tab. */
export async function checkSignIn(): Promise<boolean> {
	if (!cookieUser()) return false;
	// Another person's page would show what they may not see.
	if (cookieUser() !== user) {
		window.location.reload();
		return false;
	}
	rememberUser(await getBoot());
	isSignInNeeded.value = false;
	waiting?.done();
	waiting = null;
	return true;
}

/** The user of Frappe's own cookie, which it clears when the session ends. Null for a guest. */
export function cookieUser(): string | null {
	const value = new URLSearchParams(document.cookie.replaceAll("; ", "&")).get("user_id");
	return value && value !== "Guest" ? value : null;
}

export function getLoginUrl(): string {
	return `/login?redirect-to=${encodeURIComponent(location.pathname + location.search)}`;
}

export function goToLogin(): void {
	window.location.assign(getLoginUrl());
}

/** A standard method refuses an expired session with 403, like a forbidden action. The cookie tells them apart. */
function isExpired(error: FrappeResourceError): boolean {
	if (error.status === 401) return true;
	return [400, 403].includes(error.status ?? 0) && cookieUser() !== user;
}

/** Requests refused together wait for one sign-in. */
function waitForSignIn(): Promise<void> {
	if (!waiting) {
		let done = () => {};
		const promise = new Promise<void>((resolve) => (done = resolve));
		waiting = { promise, done };
		isSignInNeeded.value = true;
	}
	return waiting.promise;
}
