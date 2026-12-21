"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatMXN } from "@/lib/money";
import type { FlowMonth } from "../../../../convex/lib/incomes";

const COLORS = {
  income: "var(--gadget-incomes)",
  loans: "color-mix(in oklab, var(--gadget-incomes) 55%, transparent)",
  expenses: "var(--gadget-expenses)",
  balance: "var(--foreground)",
};

const LEGEND = [
  { label: "Ingresos", color: COLORS.income, kind: "box" },
  { label: "Cobros de préstamos", color: COLORS.loans, kind: "box" },
  { label: "Gastos", color: COLORS.expenses, kind: "box" },
  { label: "Te quedó", color: COLORS.balance, kind: "line" },
] as const;

function monthLabel(ms: number, current: boolean) {
  const label = new Date(ms).toLocaleDateString("es-MX", { month: "short" }).replace(".", "");
  return current ? `${label} (en curso)` : label;
}

function axisValue(pesos: number): string {
  const abs = Math.abs(pesos);
  const sign = pesos < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(0)}k`;
  return `${sign}${abs.toFixed(0)}`;
}

export function FlowChart({ months }: { months: FlowMonth[] }) {
  const rows = months.map((m, i) => ({
    ...m,
    label: monthLabel(m.monthStart, i === months.length - 1),
    // recharts dibuja en pesos; los montos mostrados salen de los centavos.
    income: m.incomeCents / 100,
    loans: m.loanPaymentsCents / 100,
    expenses: m.expensesCents / 100,
    balance: m.balanceCents / 100,
  }));
  const hasData = months.some((m) => m.incomeCents || m.loanPaymentsCents || m.expensesCents);

  if (!hasData) {
    return (
      <p className="text-sm text-muted-foreground">
        Cuando registres ingresos y gastos, aquí verás cómo te va mes a mes.
      </p>
    );
  }

  const last = rows[rows.length - 1];
  const summary = `Flujo de los últimos ${rows.length} meses. ${last.label}: entró ${formatMXN(
    last.incomeCents + last.loanPaymentsCents,
  )}, gastaste ${formatMXN(last.expensesCents)}, te quedó ${formatMXN(last.balanceCents)}.`;

  return (
    <div className="flex flex-col gap-3">
      <div role="img" aria-label={summary} className="h-56 w-full sm:h-64">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "currentColor" }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tickFormatter={axisValue}
              tick={{ fontSize: 11, fill: "currentColor" }}
              tickLine={false}
              axisLine={false}
              width={40}
            />
            <ReferenceLine y={0} stroke="var(--border)" />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as (typeof rows)[number];
                const items = [
                  { label: "Ingresos", cents: row.incomeCents, color: COLORS.income },
                  { label: "Cobros de préstamos", cents: row.loanPaymentsCents, color: COLORS.loans },
                  { label: "Gastos", cents: row.expensesCents, color: COLORS.expenses },
                ];
                return (
                  <div className="min-w-48 rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground shadow-sm">
                    <p className="mb-1.5 font-medium first-letter:uppercase">{row.label}</p>
                    <ul className="space-y-1 text-xs">
                      {items.map((it) => (
                        <li key={it.label} className="flex items-center justify-between gap-4">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="size-2 rounded-sm" style={{ backgroundColor: it.color }} />
                            {it.label}
                          </span>
                          <span className="tabular-nums">{formatMXN(it.cents)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 flex justify-between gap-4 border-t pt-1.5 text-xs font-semibold">
                      <span>{row.balanceCents < 0 ? "Te faltó" : "Te quedó"}</span>
                      <span className="tabular-nums">{formatMXN(row.balanceCents)}</span>
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="income" stackId="in" fill={COLORS.income} maxBarSize={28} />
            <Bar dataKey="loans" stackId="in" fill={COLORS.loans} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="expenses" fill={COLORS.expenses} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Line
              type="monotone"
              dataKey="balance"
              stroke={COLORS.balance}
              strokeWidth={2}
              dot={{ r: 3, fill: COLORS.balance }}
              activeDot={{ r: 5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs" aria-hidden="true">
        {LEGEND.map((l) => (
          <li key={l.label} className="inline-flex items-center gap-1.5">
            <span
              className={l.kind === "line" ? "h-0.5 w-3 rounded-full" : "size-2.5 rounded-sm"}
              style={{ backgroundColor: l.color }}
            />
            {l.label}
          </li>
        ))}
      </ul>
      <div className="sr-only">
        <table>
          <caption>Flujo por mes</caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              <th scope="col">Ingresos</th>
              <th scope="col">Cobros de préstamos</th>
              <th scope="col">Gastos</th>
              <th scope="col">Te quedó</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.monthStart}>
                <th scope="row">{r.label}</th>
                <td>{formatMXN(r.incomeCents)}</td>
                <td>{formatMXN(r.loanPaymentsCents)}</td>
                <td>{formatMXN(r.expensesCents)}</td>
                <td>{formatMXN(r.balanceCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
