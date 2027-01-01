import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { isOverdue } from "./status";

beforeEach(() => void vi.useFakeTimers({ now: new Date(2027, 0, 5, 0, 30) }));
afterEach(() => void vi.useRealTimers());

it("marks an open task as overdue from the day after its due date (PD-27)", () => {
	expect(isOverdue({ status: "On Hold", due_date: "2027-01-04" })).toBe(true);
	expect(isOverdue({ status: "To Do", due_date: "2027-01-05" })).toBe(false);
	expect(isOverdue({ status: "To Do", due_date: null })).toBe(false);
	expect(isOverdue({ status: "Completed", due_date: "2027-01-04" })).toBe(false);
	expect(isOverdue({ status: "Cancelled", due_date: "2027-01-04" })).toBe(false);
});
