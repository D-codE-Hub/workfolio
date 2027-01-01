import { config } from "@vue/test-utils";
import { __ } from "../translate";

/** jsdom has none of these, and frappe-ui's components use them. */
window.matchMedia ??= (query: string) =>
	({
		matches: false,
		media: query,
		addEventListener: () => {},
		removeEventListener: () => {},
	}) as unknown as MediaQueryList;
window.ResizeObserver ??= class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};

config.global.mocks = { __ };
