import { beforeEach, expect, it } from "vitest";
import {
  formatDate,
  formatMoney,
  formatMonth,
  formatShortMoney,
  toPlainText,
} from "./format";
import { setBoot } from "./session";
import { makeBoot } from "./test/boot";

beforeEach(() => setBoot(makeBoot()));

it("writes dates in the site's format", () => {
  expect(formatDate("2027-01-31")).toBe("31-01-2027");
  expect(formatDate("2027-01-31 10:20:30.123456")).toBe("31-01-2027");
  expect(formatDate(null)).toBe("—");
  setBoot(makeBoot("user", { date_format: "mm/dd/yyyy" }));
  expect(formatDate("2027-01-31")).toBe("01/31/2027");
});

it("writes money in the site's currency and grouping", () => {
  expect(formatMoney(1234567.5)).toBe("₹12,34,567.50");
  setBoot(makeBoot("user", { currency: "USD", number_format: "#,###.##" }));
  expect(formatMoney(1234567.5)).toBe("$1,234,567.50");
  setBoot(makeBoot("user", { currency: null, number_format: "#,###.##" }));
  expect(formatMoney(5)).toBe("5.00");
});

it("takes the words out of formatted text, and runs nothing in it", () => {
  expect(
    toPlainText("<p>One <b>two</b></p><ul><li>Three</li></ul><p></p>")
  ).toBe("One two\nThree");
  expect(toPlainText("a &lt;b&gt;")).toBe("a <b>");
});

it("writes months, and short money for a chart's scale", () => {
  expect([formatMonth("2026-12"), formatMonth("2027-01", "long")]).toEqual([
    "Dec",
    "January 2027",
  ]);
  expect([formatShortMoney(0), formatShortMoney(150000)]).toEqual([
    "₹0",
    "₹1.5L",
  ]);
  setBoot(makeBoot("user", { currency: null, number_format: "#,###.##" }));
  expect(formatShortMoney(1500)).toBe("1.5K");
});
