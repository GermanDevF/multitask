# Base y confianza (plan 1 de 2) — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Documentación real para agentes, sistema de diseño "C con calidez" en tokens y componentes base, y cálculos de préstamos/gastos verificables (sin interés, solo MXN, edición segura, verificación de invariantes y limpieza única de datos).

**Architecture:** La lógica de dinero se extrae a funciones puras en `convex/lib/` (reparto de cuotas, fechas, verificación) que usan tanto las mutaciones/queries de Convex como las pruebas de Vitest en `tests/`. La UI consume tokens CSS nuevos en `src/app/globals.css` y componentes base en `src/components/gadgets/`. El plan 2 (inicio de gadgets, gasto rápido, celebración y migración de pantallas) se escribe al terminar este.

**Tech Stack:** Next.js 16.5, React 19.3, Convex 1.52 + `@convex-dev/auth`, Tailwind 4, shadcn `new-york`, zod 4, Vitest (nuevo), bun.

**Spec:** `docs/superpowers/specs/2026-12-19-gadgets-concepto-y-docs-agentes-design.md`

## Global Constraints

- Antes de escribir código de Convex leer `node_modules/convex/docs/what-to-use-when.md` y la guía relevante; antes de código de Next.js, `node_modules/next/dist/docs/`.
- Los bloques `<!-- BEGIN:... -->`/`<!-- END:... -->` de `AGENTS.md` no se editan ni se borran.
- Dinero siempre en centavos enteros (`*Cents`); fechas en ms; solo MXN; préstamos sin interés.
- Esquema de Convex sin cambios: `currency`, `interestType`, `interestRateBps` se conservan; los registros nuevos guardan `"MXN"`, `"NONE"`, `0`.
- Nada de colores Tailwind crudos (`red-600`, `green-*`, `yellow-*`) en componentes nuevos o tocados: solo tokens.
- Respetar `prefers-reduced-motion`; contraste AA en ambos temas.
- Textos de UI y mensajes de error en español.
- Gestor de paquetes `bun`.

## Review Focus

1. Capital no divisible entre cuotas (p. ej. 10001 centavos en 3) → las cuotas suman exactamente el capital y el capital guardado es el que escribió el usuario. *(Task 2)*
2. Préstamo mensual que empieza un día 29–31 → la cuota cae en el último día del mes corto, no se brinca al mes siguiente. *(Task 2)*
3. Editar un préstamo con un solo centavo pagado en una sola cuota → monto, cuotas, frecuencia y fechas quedan bloqueados en servidor, no solo en el formulario. *(Task 4)*
4. Cuenta vacía o solo con préstamos cancelados → la verificación devuelve `ok: true` sin problemas. *(Task 5)*
5. Pagos sin `installmentId` (el campo es opcional) → no rompen la verificación ni se cuentan contra ninguna cuota. *(Task 5)*

---

## Estructura de archivos

| Archivo | Responsabilidad |
|---|---|
| `AGENTS.md` (mod.) | Sección propia del proyecto fuera de los bloques generados |
| `README.md` (reemplazo) | README real en español |
| `docs/design-system.md` (nuevo) | Guía de diseño "C con calidez" |
| `vitest.config.ts` (nuevo) | Runner de pruebas con alias `@` |
| `convex/lib/schedule.ts` (nuevo) | Reparto de capital, fechas de cuotas, detección de cambio de calendario |
| `convex/lib/verification.ts` (nuevo) | Revisión pura de invariantes |
| `convex/verification.ts` (nuevo) | Query `check` |
| `convex/maintenance.ts` (nuevo) | `internalMutation` de limpieza única |
| `convex/loans.ts`, `convex/expenses.ts` (mod.) | Usar `schedule.ts`; sin interés ni moneda en args; regla de edición |
| `src/lib/money.ts` (nuevo) | `formatMXN` |
| `src/components/gadgets/*` (nuevo) | `Money`, `GadgetTile`, `VerifiedBadge`, `CalcBreakdown` |
| `src/features/verification/api/use-get-verification.ts` (nuevo) | Hook de la query |
| Formularios y sheets de préstamos y gastos (mod.) | Quitar interés y moneda; bloqueo de edición |
| `tests/**` (nuevo) | Pruebas de Vitest |

---

### Task 1: Documentación para agentes

**Files:**
- Modify: `AGENTS.md` (agregar al **inicio**, antes de `<!-- BEGIN:convex-agent-rules -->`)
- Replace: `README.md`
- Create: `docs/design-system.md`

**Interfaces:**
- Produces: nombres que las tareas siguientes usan y que la documentación debe citar tal cual: tokens `--gadget-loans`, `--gadget-expenses`, `--success`, `--warning`, `--danger`, `--info` (cada uno con su `-foreground`); componentes `Money`, `GadgetTile`, `VerifiedBadge`, `CalcBreakdown` en `src/components/gadgets/`; utilidad `formatMXN` en `src/lib/money.ts`; lógica pura en `convex/lib/`; comando `bun run test`.

- [ ] **Step 1: Escribir la sección de `AGENTS.md`** con estos encabezados, en español:
  - `## Proyecto`: caja de herramientas de finanzas personales de un solo usuario; gadgets actuales: préstamos/deudores y gastos del hogar. Las dos metas de UX: confianza en los cálculos y ganas de registrar.
  - `## Comandos`: `bun install`, `npx convex dev`, `bun dev`, `bun run lint`, `bun run test`, `npx tsc --noEmit`.
  - `## Dominio`: glosario (deudor, préstamo, cuota/installment, pago, gasto, prorrateo) y reglas: centavos enteros, ms, solo MXN, sin interés, cuotas generadas solo con `convex/lib/schedule.ts`, "vencida" = no pagada con `dueDate` pasada (calculado, `LATE` es heredado).
  - `## Invariantes`: copiar las cuatro reglas de la sección 3 del spec y la regla de edición (sin pagos regenera, con pagos bloquea).
  - `## Convenciones`: `src/features/<gadget>/{api,components,hooks,schemas,domain}`; forma de los hooks de mutación (`mutate`, `data`, `error`, `status`, `isPending`, `isSuccess`, `isError`, `isSettled`); sheets/diálogos con zustand; lógica de cálculo pura con pruebas en `tests/`.
  - `## Diseño`: leer `docs/design-system.md` antes de tocar UI; solo tokens; usar `Money` para montos.
- [ ] **Step 2: Escribir `docs/design-system.md`**: concepto (cuadrícula bento de gadgets, oscuro por defecto, calidez en tono y detalles, no infantil), tabla de tokens con su uso, semántica de estados (success = pagado/cuadra, warning = por vencer, danger = vencido/no cuadra, info = neutral destacado), números (`tabular-nums`, `Money`), movimiento (≤ 300 ms, desactivado con `prefers-reduced-motion`), componentes base con su API (de las Interfaces de las Tasks 7 y 8), lista "Sí / No" (incluye "No: `text-red-600`; Sí: `text-danger`").
- [ ] **Step 3: Reemplazar `README.md`**: qué es, requisitos, `bun install` → `npx convex dev` → `bun dev`, estructura de carpetas, enlaces a `AGENTS.md` y `docs/design-system.md`.
- [ ] **Step 4: Verificar** que `git diff AGENTS.md` no cambia ninguna línea entre marcadores `BEGIN`/`END`.
- [ ] **Step 5: Commit** `docs: documentación del proyecto para agentes y guía de diseño`

---

### Task 2: Vitest y reparto de cuotas puro

**Files:**
- Create: `vitest.config.ts`, `convex/lib/schedule.ts`, `tests/convex/schedule.test.ts`, `tests/expenses/calc.test.ts`
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`), `convex/loans.ts:5-25,72-99`, `src/features/loans/components/new-loan-sheet.tsx:34-48`

**Interfaces:**
- Produces (en `convex/lib/schedule.ts`, sin imports de Convex):
  - `type Frequency = "WEEKLY" | "BIWEEKLY" | "MONTHLY"`
  - `splitPrincipal(principalCents: number, count: number): number[]`
  - `dueDateFor(firstDueDate: number, index: number, frequency: Frequency): number`
  - `buildSchedule(input: { principalCents: number; installmentsCount: number; frequency: Frequency; firstDueDate: number }): Array<{ number: number; dueDate: number; amountCents: number }>`

- [ ] **Step 1: Configurar Vitest** (`bun add -d vitest`), `vitest.config.ts` con `test.include: ["tests/**/*.test.ts"]`, `environment: "node"` y alias `@` → `./src`. Las pruebas viven en `tests/` para que Convex no intente empaquetarlas.
- [ ] **Step 2: Escribir las pruebas que fallan**

```ts
// tests/convex/schedule.test.ts
test("splitPrincipal reparte el residuo en las primeras cuotas", () => {
  expect(splitPrincipal(10000, 3)).toEqual([3334, 3333, 3333]);
  expect(splitPrincipal(10001, 3)).toEqual([3334, 3334, 3333]);
  expect(splitPrincipal(10000, 4)).toEqual([2500, 2500, 2500, 2500]);
  expect(splitPrincipal(1, 3)).toEqual([1, 0, 0]);
});
test("splitPrincipal siempre suma el capital", () => {
  for (const [p, n] of [[99999, 7], [5, 5], [123456, 12]]) {
    expect(splitPrincipal(p, n).reduce((a, b) => a + b, 0)).toBe(p);
  }
});
test("splitPrincipal rechaza entradas inválidas", () => {
  expect(() => splitPrincipal(1000, 0)).toThrow();
  expect(() => splitPrincipal(-1, 2)).toThrow();
  expect(() => splitPrincipal(10.5, 2)).toThrow();
});
test("dueDateFor mensual ajusta al último día del mes corto", () => {
  const jan31 = new Date(2027, 0, 31).getTime();
  expect(new Date(dueDateFor(jan31, 1, "MONTHLY"))).toEqual(new Date(2027, 1, 28));
  expect(new Date(dueDateFor(jan31, 2, "MONTHLY"))).toEqual(new Date(2027, 2, 31));
});
test("dueDateFor semanal y quincenal", () => {
  const d = new Date(2027, 0, 1).getTime();
  expect(new Date(dueDateFor(d, 2, "WEEKLY"))).toEqual(new Date(2027, 0, 15));
  expect(new Date(dueDateFor(d, 1, "BIWEEKLY"))).toEqual(new Date(2027, 0, 15));
});
test("buildSchedule numera desde 1 y suma el capital", () => {
  const s = buildSchedule({ principalCents: 10000, installmentsCount: 3, frequency: "WEEKLY", firstDueDate: new Date(2027, 0, 1).getTime() });
  expect(s.map((x) => x.number)).toEqual([1, 2, 3]);
  expect(s.map((x) => x.amountCents)).toEqual([3334, 3333, 3333]);
});
```

```ts
// tests/expenses/calc.test.ts
test("calculatePaidPercentages suma 100", () => {
  const r = calculatePaidPercentages([{ id: "1", amountCents: 300, paidBy: "A" }, { id: "2", amountCents: 100, paidBy: "B" }]);
  expect(r.reduce((a, s) => a + s.sharePct, 0)).toBeCloseTo(100);
});
test("calculateBalances con reparto equitativo", () => {
  const shares = calculatePaidPercentages([{ id: "1", amountCents: 300, paidBy: "A" }, { id: "2", amountCents: 100, paidBy: "B" }]);
  expect(calculateBalances(shares)).toEqual([{ from: "B", to: "A", amountCents: 100 }]);
});
test("calculateBalances con tres personas compensa todo", () => {
  const shares = calculatePaidPercentages([{ id: "1", amountCents: 900, paidBy: "A" }, { id: "2", amountCents: 0, paidBy: "B" }, { id: "3", amountCents: 0, paidBy: "C" }]);
  const b = calculateBalances(shares);
  expect(b.reduce((a, x) => a + x.amountCents, 0)).toBe(600);
  expect(b.every((x) => x.to === "A")).toBe(true);
});
test("listas vacías devuelven []", () => {
  expect(calculatePaidPercentages([])).toEqual([]);
  expect(calculateBalances([])).toEqual([]);
});
```

- [ ] **Step 3: Correr** `bun run test` → FALLA (`schedule.ts` no existe; `calc.test.ts` debe pasar ya).
- [ ] **Step 4: Implementar `convex/lib/schedule.ts`**. `dueDateFor` mensual: sumar meses con día objetivo = día de `firstDueDate`, recortado al último día del mes destino (fecha local, como hoy).
- [ ] **Step 5: Usar `buildSchedule` en `createLoanWithInstallments`** y borrar `addMonths`/`addDays`/`nextDueDate` y el bucle de reparto de `convex/loans.ts`.
- [ ] **Step 6: En `new-loan-sheet.tsx` enviar `principalCents: moneyToCents(data.amount)`** y borrar el cálculo de `adjustedPrincipalCents`.
- [ ] **Step 7: Correr** `bun run test` y `npx tsc --noEmit` → PASS.
- [ ] **Step 8: Commit** `feat: reparto de cuotas puro con pruebas y capital exacto`

---

### Task 3: Quitar interés y selector de moneda

**Files:**
- Modify: `convex/loans.ts` (args de `createLoanWithInstallments`), `convex/expenses.ts` (args de `create`), `src/features/loans/schemas/loan.ts`, `src/features/loans/components/loan-form.tsx`, `new-loan-sheet.tsx`, `edit-loan-sheet.tsx`, `src/features/loans/api/use-create-loan.ts`, `use-edit-loan.ts`, `src/app/(main)/loans/columns.tsx:193-211`, `src/features/expenses/schemas/expense.ts:31`, `src/features/expenses/components/expense-form.tsx`, `new-expense-dialog.tsx`, `src/features/expenses/api/use-create-expense.ts`

**Interfaces:**
- Consumes: `splitPrincipal` (Task 2) para la vista previa.
- Produces: `createLoanWithInstallments` args = `{ debtorId, principalCents, startDate, firstDueDate, installmentsCount, frequency, notes? }`; el servidor escribe `currency: "MXN"`, `interestType: "NONE"`, `interestRateBps: 0`. `expenses.create` args sin `currency`; el servidor escribe `"MXN"`. `LoanFormInput` sin `currency`, `interestType`, `interestRatePercent`.

- [ ] **Step 1: Mutaciones**: quitar `currency`, `interestType`, `interestRateBps` de los args y escribir las constantes en el servidor. Validar en servidor `principalCents` entero > 0 e `installmentsCount` entero entre 1 y 1000 (mensaje en español).
- [ ] **Step 2: Formularios**: quitar las secciones "Interés" y "Moneda", la fila "Tasa de interés" del resumen y el `useEffect` del interés. La vista previa muestra los montos reales de `splitPrincipal` (p. ej. "1 cuota de $33.34 y 2 de $33.33" cuando no son iguales). Quitar la columna "Interés" de la tabla de préstamos.
- [ ] **Step 3: Hooks y sheets**: ajustar tipos y llamadas a los nuevos args.
- [ ] **Step 4: Verificar** `npx tsc --noEmit`, `bun run lint` y `bun run test` → sin errores. Probar a mano con `bun dev` + `npx convex dev`: crear un préstamo de $100 en 3 cuotas y comprobar que el préstamo guarda $100.00 y las cuotas son $33.34, $33.33, $33.33; crear un gasto.
- [ ] **Step 5: Commit** `feat: préstamos sin interés y solo MXN`

---

### Task 4: Regla de edición de préstamos

**Files:**
- Modify: `convex/lib/schedule.ts`, `convex/loans.ts:105-140` (`updateLoan`), `src/features/loans/api/use-edit-loan.ts`, `src/features/loans/components/edit-loan-sheet.tsx`, `loan-form.tsx`
- Test: `tests/convex/schedule.test.ts`

**Interfaces:**
- Consumes: `buildSchedule` (Task 2).
- Produces:
  - `type ScheduleFields = { principalCents: number; installmentsCount: number; frequency: Frequency; startDate: number; firstDueDate: number }`
  - `scheduleChanged(current: ScheduleFields, next: ScheduleFields): boolean` en `convex/lib/schedule.ts`
  - `updateLoan` args = `{ loanId, debtorId, notes?, principalCents, installmentsCount, frequency, startDate, firstDueDate }`
  - `getLoan` devuelve además `hasPayments: boolean` (alguna cuota con `paidCents > 0` o algún pago en `payments.by_loan`).
  - `LoanForm` acepta la prop `lockSchedule?: boolean`.

- [ ] **Step 1: Prueba que falla**

```ts
test("scheduleChanged detecta cambios solo en campos de calendario", () => {
  const base = { principalCents: 10000, installmentsCount: 3, frequency: "WEEKLY" as const, startDate: 1, firstDueDate: 2 };
  expect(scheduleChanged(base, { ...base })).toBe(false);
  expect(scheduleChanged(base, { ...base, principalCents: 10001 })).toBe(true);
  expect(scheduleChanged(base, { ...base, firstDueDate: 3 })).toBe(true);
});
```

- [ ] **Step 2: Correr** `bun run test` → FALLA.
- [ ] **Step 3: Implementar `scheduleChanged`.**
- [ ] **Step 4: `updateLoan`**: validar que el deudor pertenece al usuario. Si `scheduleChanged` y el préstamo tiene pagos, lanzar `"Este préstamo ya tiene pagos: solo puedes cambiar el deudor y las notas"`. Si cambió y no tiene pagos, borrar sus cuotas e insertar las de `buildSchedule`. Siempre aplicar `debtorId`, `notes` y `updatedAt`.
- [ ] **Step 5: UI**: `edit-loan-sheet` pasa `lockSchedule={data.hasPayments}`. `LoanForm` deshabilita monto, cuotas, frecuencia y fechas con el aviso "Este préstamo ya tiene pagos; solo puedes cambiar el deudor y las notas." `use-edit-loan` envía `debtorId` y `notes`.
- [ ] **Step 6: Verificar** `bun run test`, `npx tsc --noEmit` y, a mano: editar un préstamo sin pagos de 3 a 4 cuotas (se regeneran 4 que suman el capital); registrar un pago de $0.01 en otro préstamo y comprobar que el formulario se bloquea y que llamar `updateLoan` con otro monto desde el panel de Convex devuelve el error.
- [ ] **Step 7: Commit** `feat: edición de préstamos regenera cuotas o se bloquea si hay pagos`

---

### Task 5: Verificación de invariantes

**Files:**
- Create: `convex/lib/verification.ts`, `convex/verification.ts`, `src/features/verification/api/use-get-verification.ts`, `tests/convex/verification.test.ts`

**Interfaces:**
- Produces:
  - `type IssueKind = "SUM_MISMATCH" | "OVERPAID" | "NEGATIVE_PAID" | "PAYMENTS_MISMATCH" | "INSTALLMENT_STATUS" | "LOAN_STATUS"`
  - `type Issue = { kind: IssueKind; loanId: string; installmentId?: string; message: string }`
  - `findIssues(data: { loans: VLoan[]; installments: VInstallment[]; payments: VPayment[] }): Issue[]`, donde `VLoan = { _id: string; principalCents: number; status: "ACTIVE" | "PAID" | "CANCELLED" | "DEFAULTED" }`, `VInstallment = { _id: string; loanId: string; amountCents: number; paidCents: number; status: "PENDING" | "PAID" | "LATE" | "CANCELLED" }`, `VPayment = { loanId: string; installmentId?: string; amountCents: number }`
  - Query `api.verification.check` → `{ ok: boolean; issues: Issue[] }` (sin sesión: `{ ok: true, issues: [] }`)
  - `useGetVerification(): { data: { ok: boolean; issues: Issue[] } | undefined; isLoading: boolean }`

- [ ] **Step 1: Pruebas que fallan** (un préstamo sano de 10000 en [5000, 5000] como base; cada prueba altera una cosa):
  - sano → `[]`
  - cuotas [5000, 4999] → un `SUM_MISMATCH`
  - cuota cancelada [5000, 5000 cancelada] con capital 5000 → `[]`
  - `paidCents` 6000 en cuota de 5000 → `OVERPAID`; `paidCents` -1 → `NEGATIVE_PAID`
  - cuota con `paidCents` 3000 y pagos que suman 2000 → `PAYMENTS_MISMATCH`
  - cuota `PAID` con `paidCents` 4000 → `INSTALLMENT_STATUS`; cuota `PENDING` con `paidCents` = monto → `INSTALLMENT_STATUS`
  - préstamo `ACTIVE` con todas pagadas → `LOAN_STATUS`; préstamo `PAID` con una pendiente → `LOAN_STATUS`
  - préstamo `CANCELLED` con cuotas que no suman → `[]`
  - préstamo `DEFAULTED` con todas pagadas → `[]`; `DEFAULTED` con cuotas que no suman → `SUM_MISMATCH`
  - cuota `PENDING` con `dueDate` pasada → `[]`
  - pago sin `installmentId` → se ignora en `PAYMENTS_MISMATCH`
  - todo vacío → `[]`
- [ ] **Step 2: Correr** → FALLA.
- [ ] **Step 3: Implementar `findIssues`** con mensajes en español que nombren el número de cuota (p. ej. "Las cuotas suman $99.99 pero el préstamo es de $100.00").
- [ ] **Step 4: Implementar la query `check`** (carga préstamos, cuotas y pagos del usuario por índices `by_user`) y el hook.
- [ ] **Step 5: Verificar** `bun run test`, `npx tsc --noEmit` y ejecutar `npx convex run verification:check` (con sesión, o desde el panel de Convex) para ver el estado de los datos reales.
- [ ] **Step 6: Commit** `feat: verificación de invariantes de préstamos`

---

### Task 6: Limpieza única de datos

**Files:**
- Create: `convex/maintenance.ts`

**Interfaces:**
- Consumes: `buildSchedule`, `findIssues`.
- Produces: `internal.maintenance.cleanupData` (`internalMutation`, sin args) → `{ interestCleared: string[]; nonMxnLoans: string[]; nonMxnExpenses: string[]; regenerated: string[]; remainingIssues: Issue[] }`.

- [ ] **Step 1: Implementar** sobre todos los usuarios: préstamos con `interestType !== "NONE"` o `interestRateBps !== 0` → `NONE`/`0`; reportar préstamos y gastos con `currency !== "MXN"` sin modificarlos; préstamos sin pagos con `SUM_MISMATCH` → regenerar cuotas con `buildSchedule`; al final, `findIssues` por usuario para `remainingIssues`. Debe ser idempotente: una segunda ejecución devuelve listas vacías en `interestCleared` y `regenerated`.
- [ ] **Step 2: Verificar** en el deployment de desarrollo: `npx convex run maintenance:cleanupData` dos veces; la segunda devuelve `interestCleared: []` y `regenerated: []`.
- [ ] **Step 3: Commit** `feat: limpieza única de datos de préstamos`. Registrar en el mensaje final al dueño que en producción se ejecuta con `npx convex run maintenance:cleanupData --prod`, y pegarle el reporte de desarrollo.

---

### Task 7: Tokens del sistema de diseño

**Files:**
- Modify: `src/app/globals.css`, `src/app/layout.tsx:40-44`

**Interfaces:**
- Produces: utilidades Tailwind `bg-gadget-loans`, `bg-gadget-expenses`, `text-success`, `bg-success`, `text-warning`, `text-danger`, `text-info` (y sus `-foreground`), vía `@theme inline`.

- [ ] **Step 1: Reescribir las variables** de `:root` (claro) y `.dark` (oscuro) con la paleta "C". Referencias del mockup aprobado para oscuro: fondo `#12141c`, tarjeta `#1b1e2a`, borde `#2a2f42`, `--gadget-loans` índigo `#5b5bf7` (degradado a `#8b5cf6` en `GadgetTile`), `--gadget-expenses` `#1f6f5c`, `--danger` naranja quemado `#b4532a` para fondos y un tono claro legible para texto, `--success` `#7ee2a8` para texto sobre oscuro. `--radius: 1rem`. El claro se deriva con la misma identidad. Valores finales a criterio, con contraste AA.
- [ ] **Step 2: Registrar en `@theme inline`** `--color-gadget-loans`, `--color-gadget-expenses`, `--color-success`, `--color-warning`, `--color-danger`, `--color-info` y sus `-foreground`.
- [ ] **Step 3: `ThemeProvider` con `defaultTheme="dark"`** (se conserva `enableSystem` y el selector de tema).
- [ ] **Step 4: Verificar** `bun dev`: la app abre en oscuro, el toggle cambia a claro y ambos se leen bien. `bun run lint` limpio.
- [ ] **Step 5: Commit** `feat: tokens del sistema de diseño C con calidez`

---

### Task 8: Componentes base

**Files:**
- Create: `src/lib/money.ts`, `src/components/gadgets/money.tsx`, `gadget-tile.tsx`, `verified-badge.tsx`, `calc-breakdown.tsx`, `tests/lib/money.test.ts`

**Interfaces:**
- Consumes: tokens (Task 7), `useGetVerification` (Task 5).
- Produces:
  - `formatMXN(cents: number): string`
  - `<Money cents: number; className?: string; size?: "sm" | "md" | "lg" | "xl" />` (siempre `tabular-nums`)
  - `<GadgetTile gadget: "loans" | "expenses"; title: string; href?: string; span?: 1 | 2; children: ReactNode />` (fondo con el token del gadget; `span` = columnas)
  - `<VerifiedBadge />`: "● cuentas verificadas" (success) si `ok`; "algo no cuadra" (danger) si no, con un popover que lista `issue.message`; esqueleto mientras carga
  - `<CalcBreakdown title: string; rows: Array<{ label: string; cents: number }>; totalLabel: string; children: ReactNode />`: el `children` es el disparador; abre un popover con las filas y el total, que es la suma de `rows`

- [ ] **Step 1: Prueba que falla**

```ts
test("formatMXN", () => {
  expect(formatMXN(1245000)).toBe("$12,450.00");
  expect(formatMXN(1)).toBe("$0.01");
  expect(formatMXN(0)).toBe("$0.00");
  expect(formatMXN(-50)).toBe("-$0.50");
});
```

- [ ] **Step 2: Correr** → FALLA. **Step 3:** implementar con `Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" })` (ajustar la prueba si el separador del runtime difiere, pero no el formato visible).
- [ ] **Step 4: Implementar los cuatro componentes** con shadcn `Popover`/`Skeleton`; animaciones de entrada solo con `motion-safe:`.
- [ ] **Step 5: Mostrar `VerifiedBadge`** en `src/components/layout/site-header-dashboard.tsx` para que se vea desde ya (el plan 2 lo integra al inicio de gadgets).
- [ ] **Step 6: Verificar** `bun run test`, `npx tsc --noEmit`, `bun run lint` y, a mano, que el badge aparece y su popover lista problemas si los hay.
- [ ] **Step 7: Commit** `feat: componentes base de gadgets y badge de verificación`

---

## Fuera de este plan (plan 2)

Inicio en cuadrícula de gadgets (saludo, racha, comparación mensual, recordatorio de vencidas), `QuickExpenseButton` con valores recordados, `Celebration` al guardar, uso de `CalcBreakdown` en los totales del inicio, reemplazo de los formateadores duplicados por `Money`/`formatMXN` y de los colores crudos por tokens en todas las pantallas, y migración de gastos, préstamos (cuotas) y deudores.
