interface Window {
	/** Sent with every request by frappe-ui. Set by www/workfolio.py, and by `setBoot` after signing in again. */
	csrf_token?: string;
}

declare module "*.vue" {
	import type { DefineComponent } from "vue";
	const component: DefineComponent<object, object, unknown>;
	export default component;
}
