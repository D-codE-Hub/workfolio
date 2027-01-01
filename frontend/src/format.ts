/** Writes the server's plain numbers and ISO dates as the site's System Settings say, so they look as in Desk. */
import { session } from "./session";

export const EMPTY = "—";

/** A language whose grouping matches each of Frappe's number formats. Any other format is written as in English. */
const LOCALES: Record<string, string> = {
	"#,##,###.##": "en-IN",
	"#.###,##": "de-DE",
	"# ###,##": "fr-FR",
	"#'###.##": "de-CH",
};

export function formatDate(value: string | null | undefined): string {
	if (!value) return EMPTY;
	const [year, month, day] = value.slice(0, 10).split("-");
	const format = session.boot?.date_format ?? "yyyy-mm-dd";
	return format.replace("yyyy", year).replace("mm", month).replace("dd", day);
}

export function formatMoney(amount: number): string {
	const { currency, number_format } = session.boot ?? {};
	const style = currency ? { style: "currency" as const, currency } : { minimumFractionDigits: 2 };
	return new Intl.NumberFormat(LOCALES[number_format ?? ""] ?? "en-US", style).format(amount);
}

export function formatSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} B`;
	const isSmall = bytes < 1024 * 1024;
	return isSmall ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
