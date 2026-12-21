"use client";

import { useState } from "react";

import { CardChargeDialog } from "@/features/cards/components/card-charge-dialog";
import { CardPaymentDialog } from "@/features/cards/components/card-payment-dialog";
import { EditCardSheet } from "@/features/cards/components/edit-card-sheet";
import { ImportStatementDialog } from "@/features/cards/components/import-statement-dialog";
import { NewCardSheet } from "@/features/cards/components/new-card-sheet";
import { NewDebtorSheet } from "@/features/debtors/components/new-debtor-sheet";
import { EditDebtorSheet } from "@/features/debtors/components/edit-debtor-sheet";
import { EditExpenseDialog } from "@/features/expenses/components/edit-expense-dialog";
import { NewExpenseDialog } from "@/features/expenses/components/new-expense-dialog";
import { IncomeSourceDialog } from "@/features/incomes/components/income-source-dialog";
import { NewIncomeDialog } from "@/features/incomes/components/new-income-dialog";
import { MoreSheet } from "@/components/layout/more-sheet";
import { NewLoanSheet } from "@/features/loans/components/new-loan-sheet";
import { EditLoanSheet } from "@/features/loans/components/edit-loan-sheet";

export function Sheets() {
  const [mounted] = useState(() => typeof window !== "undefined");

  if (!mounted) return null;
  return (
    <>
      <NewDebtorSheet />
      <EditDebtorSheet />
      <NewLoanSheet />
      <EditLoanSheet />
      <NewExpenseDialog />
      <EditExpenseDialog />
      <NewCardSheet />
      <EditCardSheet />
      <CardPaymentDialog />
      <CardChargeDialog />
      <ImportStatementDialog />
      <NewIncomeDialog />
      <IncomeSourceDialog />
      <MoreSheet />
    </>
  );
}
