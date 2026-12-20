import { expect, test } from "vitest";
import {
  loanFormSchema,
  loanNotesOnlySchema,
} from "@/features/loans/schemas/loan";

const base = {
  debtorId: "d1",
  amount: "100",
  startDate: "2026-12-19",
  firstDueDate: "2027-01-02",
  installmentsCount: 3,
  frequency: "WEEKLY" as const,
};

test("rechaza cuotas de menos de $0.01 (capital < número de cuotas)", () => {
  const result = loanFormSchema.safeParse({
    ...base,
    amount: "0.02",
    installmentsCount: 3,
  });
  expect(result.success).toBe(false);
  if (!result.success) {
    const issue = result.error.issues.find(
      (i) => i.path[0] === "installmentsCount"
    );
    expect(issue?.message).toBe(
      "Cada cuota debe ser de al menos $0.01: aumenta el monto o reduce el número de cuotas"
    );
  }
});

test("acepta capital igual al número de cuotas (cuotas de $0.01)", () => {
  const result = loanFormSchema.safeParse({
    ...base,
    amount: "0.03",
    installmentsCount: 3,
  });
  expect(result.success).toBe(true);
});

test("el esquema de solo notas ignora las reglas del calendario", () => {
  const legacy = {
    ...base,
    amount: "0.02",
    firstDueDate: "2026-12-01",
    installmentsCount: 3,
  };
  expect(loanFormSchema.safeParse(legacy).success).toBe(false);
  expect(loanNotesOnlySchema.safeParse(legacy).success).toBe(true);
});
