/** Every text on screen goes through here (FC17). Only English exists today, so it fills in values and
 * nothing else. */
export function __(message: string, values: (string | number)[] = []): string {
	return message.replace(/\{(\d+)\}/g, (match, index) => String(values[index] ?? match));
}

declare module "vue" {
	interface ComponentCustomProperties {
		__: typeof __;
	}
}
