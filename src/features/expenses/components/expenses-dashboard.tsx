"use client";
import { useMemo } from "react";
import {
  PlusIcon,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DataTable } from "@/components/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { Money } from "@/components/gadgets/money";

import { useGetExpenses } from "../api/use-get-expenses";
import { useEditExpense } from "../hooks/use-edit-expense";
import { useNewExpense } from "../hooks/use-new-expense";
import {
  calculateBalances,
  calculatePaidPercentages,
} from "../domain/calc";
import { monthlyTotals } from "../domain/monthly";
import { expenseColumns } from "./expenses-columns";
import { ExpensesBarChart } from "./expenses-bar-chart";
import { ExpensesMobileList } from "./expenses-mobile-list";

export function ExpensesDashboard() {
  const { expenses, isLoading } = useGetExpenses();
  const newExpense = useNewExpense();
  const editExpense = useEditExpense();

  const domainExpenses = useMemo(
    () =>
      expenses.map((e) => ({
        id: e._id,
        amountCents: e.amountCents,
        paidBy: e.paidByName,
      })),
    [ expenses ]
  );

  const personShares = useMemo(
    () => calculatePaidPercentages(domainExpenses),
    [ domainExpenses ]
  );

  const balances = useMemo(
    () => calculateBalances(personShares),
    [ personShares ]
  );

  const totalCents = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amountCents, 0),
    [ expenses ]
  );

  const monthly = useMemo(() => monthlyTotals(expenses), [ expenses ]);


  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-4 w-24" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold">Gastos del Hogar</h2>
          <p className="text-sm text-muted-foreground">
            Registro y prorrateo de gastos compartidos
          </p>
        </div>
        <Button
          size="sm"
          className="hidden md:inline-flex"
          onClick={() => newExpense.onOpen()}>
          <PlusIcon className="size-4" />
          Nuevo gasto
        </Button>
      </div>

      {/* Tarjetas de resumen */}
      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total gastado
            </CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Money cents={totalCents} size="lg" />
            <p className="text-xs text-muted-foreground mt-1">
              {expenses.length} gastos registrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Personas
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{personShares.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Con gastos registrados
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Gastos este mes
            </CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {
                expenses.filter((e) => {
                  const now = new Date();
                  const d = new Date(e.date);
                  return (
                    d.getMonth() === now.getMonth() &&
                    d.getFullYear() === now.getFullYear()
                  );
                }).length
              }
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              En {new Date().toLocaleString("es-MX", { month: "long" })}
            </p>
          </CardContent>
        </Card>
      </div>

      <ExpensesBarChart data={monthly} />

      {/* Porcentajes pagados */}
      {personShares.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="size-4 text-muted-foreground" />
              Prorrateo pagado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {personShares.map((s) => (
                <div
                  key={s.person}
                  className="flex flex-col items-start gap-1 rounded-lg border p-3">
                  <span className="text-sm font-medium">{s.person}</span>
                  <span className="text-2xl font-bold">
                    {s.sharePct.toFixed(1)}%
                  </span>
                  <Money
                    cents={s.paidCents}
                    size="sm"
                    className="text-xs font-normal text-muted-foreground"
                  />
                  {/* Barra de progreso */}
                  <div className="mt-1 h-1.5 w-full rounded-full bg-muted">
                    <div
                      className="h-1.5 rounded-full bg-primary"
                      style={{ width: `${Math.min(100, s.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {balances.length === 0 && personShares.length > 1 && (
        <Card className="border-success">
          <CardContent className="py-4">
            <p className="text-sm text-success text-center font-medium">
              ¡Están al día! Los gastos están equilibrados.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Tabla de historial */}
      <div>
        <h3 className="text-base font-semibold mb-3">Historial de gastos</h3>
        <div className="md:hidden">
          <ExpensesMobileList expenses={expenses} isLoading={isLoading} />
        </div>
        <div className="hidden overflow-x-auto md:block">
          <DataTable
            columns={expenseColumns}
            data={expenses}
            loading={isLoading}
            onEdit={(row) => editExpense.onOpen(row._id)}
          />
        </div>
      </div>
    </div>
  );
}
