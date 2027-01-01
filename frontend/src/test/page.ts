import { flushPromises, mount } from "@vue/test-utils";
import type { Component } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

/** Mounts a page at an address, in a router where every other address is an empty page. */
export async function openPage(page: Component, path: string, props: object = {}) {
	const routes = [{ path: "/:path(.*)*", component: { template: "<div />" } }];
	const router = createRouter({ history: createMemoryHistory(), routes });
	await router.push(path);
	const wrapper = mount(page, { props, global: { plugins: [router] }, attachTo: document.body });
	await flushPromises();
	return { page: wrapper, router };
}

export const answer = (message: unknown) => ({ body: { message } });
export const refusal = (message: string) => ({
	status: 417,
	body: { _server_messages: JSON.stringify([JSON.stringify({ message })]) },
});

/** In the whole document, because a dialog is not inside its page. The last is in the newest dialog. */
export function findButton(text: string): HTMLButtonElement | undefined {
	const buttons = Array.from(document.querySelectorAll("button"));
	return buttons.filter((button) => button.textContent?.trim() === text).at(-1);
}

export async function press(text: string) {
	findButton(text)!.click();
	await flushPromises();
}

export const readQuery = (url: string) => new URL(url, "http://site").searchParams;

/** A dialog looks for the field to focus a moment after it opens. */
export async function settleDialog() {
	await flushPromises();
	await new Promise(requestAnimationFrame);
}
