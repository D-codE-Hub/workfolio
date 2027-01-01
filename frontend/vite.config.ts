import vue from "@vitejs/plugin-vue";
import frappeui from "frappe-ui/vite";
import { defineConfig } from "vite";

export default defineConfig({
	// Proxies the bench during development. A build goes to workfolio/public/frontend, and its page to
	// workfolio/www/workfolio.html.
	plugins: [frappeui({ frontendRoute: "/workfolio" }), vue()],
});
