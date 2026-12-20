import { expect, test } from "vitest";
import { formatMXN } from "@/lib/money";

test("formatMXN", () => {
  expect(formatMXN(1245000)).toBe("$12,450.00");
  expect(formatMXN(1)).toBe("$0.01");
  expect(formatMXN(0)).toBe("$0.00");
  expect(formatMXN(-50)).toBe("-$0.50");
});
