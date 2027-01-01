import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [vue()],
	// One test compares the report filters with the reports' own scripts, which are outside this folder.
	server: { fs: { allow: [".."] } },
	test: {
		environment: "jsdom",
		include: ["src/**/*.test.ts"],
		setupFiles: ["src/test/setup.ts"],
		// frappe-ui ships Vue and TypeScript sources, which vitest has to transform.
		server: { deps: { inline: ["frappe-ui"] } },
	},
});
