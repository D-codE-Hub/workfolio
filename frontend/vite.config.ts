import vue from "@vitejs/plugin-vue";
import frappeui from "frappe-ui/vite";
import { defineConfig } from "vite";

export default defineConfig({
	// Proxies the bench during development. A build goes to workfolio/public/frontend, and its page to
	// workfolio/www/workfolio.html.
	plugins: [frappeui({ frontendRoute: "/workfolio" }), vue()],
	// frappe-ui is TypeScript and Vue source. Bundled in advance, as `yarn dev` does with packages, its charts do not
	// load and its editor gets two copies of its library.
	optimizeDeps: { exclude: ["frappe-ui"] },
});
