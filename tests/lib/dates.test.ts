import { expect, test } from "vitest";
import { dateInputToDate, dateInputToMs, msToDateInput } from "@/lib/utils";
import { loanFormSchema } from "@/features/loans/schemas/loan";

const base = {
  debtorId: "d1",
  amount: "100",
  installmentsCount: 3,
  frequency: "WEEKLY" as const,
};

test("msToDateInput y dateInputToMs son inversos (hora local)", () => {
  expect(msToDateInput(dateInputToMs("2026-12-19"))).toBe("2026-12-19");
  expect(msToDateInput(new Date(2026, 0, 1, 0, 0).getTime())).toBe("2026-01-01");
  expect(msToDateInput(new Date(2026, 0, 1, 23, 59).getTime())).toBe("2026-01-01");
});

test("el mismo día como string o Date es válido", () => {
  const day = new Date(2026, 11, 19, 15, 30);
  const cases = [
    { startDate: "2026-12-19", firstDueDate: day },
    { startDate: day, firstDueDate: "2026-12-19" },
    { startDate: "2026-12-19", firstDueDate: "2026-12-19" },
  ];
  for (const dates of cases) {
    expect(loanFormSchema.safeParse({ ...base, ...dates }).success).toBe(true);
  }
});

test("primera fecha anterior al inicio es inválida", () => {
  const r = loanFormSchema.safeParse({
    ...base,
    startDate: "2026-12-19",
    firstDueDate: new Date(2026, 11, 18, 23, 0),
  });
  expect(r.success).toBe(false);
});

test("dateInputToDate muestra el día local para strings y respeta Date", () => {
  const d = dateInputToDate("2026-12-19");
  expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 19]);
  const same = new Date(2026, 11, 19, 15);
  expect(dateInputToDate(same)).toBe(same);
});