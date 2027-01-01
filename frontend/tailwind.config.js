import preset, { content } from "frappe-ui/tailwind";
import plugin from "tailwindcss/plugin";

/** @type {import('tailwindcss').Config} */
export default {
	presets: [preset],
	content: [...content, "./index.html", "./src/**/*.{vue,ts}"],
	// Set by src/composables/usePhone.ts.
	plugins: [plugin(({ addVariant }) => addVariant("phone", ":root[data-phone] &"))],
};
