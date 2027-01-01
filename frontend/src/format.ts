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
  return writeMoney(amount);
}

/** Rounded, such as ₹1.5L. Only for the scale of a chart. */
export function formatShortMoney(amount: number): string {
  return writeMoney(amount, { notation: "compact", minimumFractionDigits: 0 });
}

/** A month as the server sends it, `YYYY-MM`. */
export function formatMonth(
  month: string,
  style: "short" | "long" = "short"
): string {
  const [year, number] = month.split("-").map(Number);
  const options = {
    month: style,
    ...(style === "long" && { year: "numeric" as const }),
  };
  return new Intl.DateTimeFormat("en", options).format(
    new Date(year, number - 1)
  );
}

function writeMoney(
  amount: number,
  options: Intl.NumberFormatOptions = {}
): string {
  const { currency, number_format } = session.boot ?? {};
  const style = currency
    ? { style: "currency" as const, currency }
    : { minimumFractionDigits: 2 };
  return new Intl.NumberFormat(LOCALES[number_format ?? ""] ?? "en-US", {
    ...style,
    ...options,
  }).format(amount);
}

/** The words of a formatted text, each paragraph on its own line. */
export function toPlainText(html: string): string {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  body
    .querySelectorAll("p, li, div, br, h1, h2, h3, tr")
    .forEach((block) => block.after("\n"));
  return body.textContent!.replace(/\n\s*/g, "\n").trim();
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const isSmall = bytes < 1024 * 1024;
  return isSmall
    ? `${Math.round(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
