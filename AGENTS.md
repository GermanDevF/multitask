## Proyecto

Caja de herramientas de finanzas personales para **un solo usuario**. Gadgets actuales: préstamos/deudores, gastos del hogar, tarjetas de crédito e ingresos. Dos metas de UX que guían toda decisión: **confianza en los cálculos** y **ganas de registrar gastos**.

## Comandos

- `bun install`: instalar dependencias (gestor: bun).
- `npx convex dev`: backend Convex en desarrollo.
- `bun dev`: servidor Next.js.
- `bun run lint`: ESLint.
- `bun run test`: pruebas (Vitest, `tests/**/*.test.ts`).
- `bunx tsc --noEmit`: typecheck (no usar `npx tsc`, resuelve un stub).

## Dominio

Glosario:

- **Deudor**: persona que te debe dinero.
- **Préstamo**: dinero prestado a un deudor; se divide en cuotas.
- **Cuota (installment)**: parte del préstamo con `dueDate` y `amountCents`.
- **Pago**: abono registrado contra una cuota.
- **Gasto**: egreso del hogar.
- **Prorrateo**: reparto de un gasto entre personas; se calcula al vuelo, no hay porcentajes guardados.
- **Tarjeta**: tarjeta de crédito propia (lo que **tú debes**) con día de corte (`closingDay`) y día límite de pago (`dueDay`).
- **Cargo**: lo que sube la deuda de una tarjeta (`cardCharges`): compra de contado o a MSI, interés, comisión, saldo inicial o ajuste (`ADJUSTMENT`).
- **Cuota MSI**: parte mensual de una compra a meses sin intereses (`cardInstallments`); no guarda fecha, su periodo se deriva.
- **Periodo**: movimientos entre dos cortes; se **calcula**, no se guarda.
- **Estado de cuenta del banco**: PDF que se adjunta para cuadrar una tarjeta; se guarda su resumen en `cardStatements` (un registro por corte).
- **Pago a tarjeta**: abono que baja la deuda (`cardPayments`); no es gasto.
- **Ingreso**: dinero que te entra (`incomes`), con categoría `SALARY`, `SALES`, `REFUND` u `OTHER`.
- **Ingreso fijo**: plantilla quincenal (`incomeSources`, `frequency: "BIWEEKLY"`) que se propone el día 15 y el último día del mes; cada quincena se identifica por `occurrenceKey` (`"YYYY-MM-DD"`).
- **Balance del mes**: ingresos + cobros de préstamos − todos los gastos del hogar del mes; se **calcula**, no se guarda.

Reglas:

- Dinero siempre en **centavos enteros** (`*Cents`); nunca `float` para sumar. Fechas en **ms**.
- Solo **MXN**. Los registros nuevos guardan `currency: "MXN"`. Formatear solo con `formatMXN` (`src/lib/money.ts`) o `<Money />`.
- Préstamos **sin interés** (`interestType: "NONE"`, `interestRateBps: 0`; los campos del esquema se conservan).
- Las cuotas se generan **solo** con `convex/lib/schedule.ts` (`splitPrincipal`, `dueDateFor`, `buildSchedule`, `scheduleChanged`). No repartir cuotas a mano.
- "Vencida" = cuota no pagada con `dueDate` pasada; se **calcula** por fecha. `LATE` es estado heredado y no se exige.
- Lógica de dinero pura en `convex/lib/` (`schedule.ts`, `verification.ts` con `findIssues`, `cards.ts` con `findCardIssues`, `incomes.ts` con `findIncomeIssues`). La query `api.verification.check` revisa invariantes de préstamos, tarjetas e ingresos; la limpieza única es `internal.maintenance.cleanupData`. Sin sesión devuelve `null` (nunca "ok" sin comprobar); cada problema incluye `label` (deudor o tarjeta) y `href` (detalle).
- **Tarjetas**: nunca se guarda un saldo; se deriva de cargos, cuotas y pagos (`cardBalanceCents`). Las cuotas MSI se reparten solo con `buildMsiInstallments` (usa `splitPrincipal`). La asignación a periodos usa hora local y corre **en el cliente** con `buildCardStatement` (`src/features/cards/domain/statements.ts`); Convex nunca calcula cortes. Las fechas que dependen del corte (`lastClosingDate`, `msiAnchorDate`) las calcula el cliente y las manda en ms. Pagos FIFO: primero lo cortado, luego el periodo en curso; lo que sobre es saldo a favor.
- Toda compra con tarjeta entra como **gasto** (`expenses.create` con `cardId` y `msiMonths?`, que crea su cargo en la misma mutación) y cuenta completa el día de la compra, aunque sea a MSI. `expenses.remove` borra también su cargo y cuotas. Intereses, comisiones y saldo inicial se registran directo en la tarjeta y no son gasto. La app **no calcula intereses**.
- **Inicio**: la query `api.home.summary` recibe `now`, `monthStart` y `monthEnd` (exclusivo), calculados **una vez en el cliente** con `localMonthBounds` (`src/features/home/lib/month-bounds.ts`, usado por `use-get-home-summary.ts`). Convex corre en UTC y `Date.now()` dentro de una query no es reactivo, así que nunca se calcula el mes en el servidor. La lógica pura está en `convex/lib/home.ts`. `getInstallmentsDashboard` ya no existe.
- **Ingresos**: los abonos de préstamos cuentan como ingreso leyéndolos **al vuelo** de `payments`; nunca se copian a `incomes`. La query `api.incomes.month` recibe `monthStart`/`monthEnd` del cliente (`localMonthBounds`) y devuelve el balance (`buildMonthBalance`, `convex/lib/incomes.ts`). Las quincenas pendientes se calculan **en el cliente** con `pendingOccurrences` (`src/features/incomes/domain/recurring.ts`, hora local); nada se registra solo: el usuario confirma cada una o la omite (`skippedOccurrences`). Archivar un ingreso fijo conserva sus ingresos. La gráfica de flujo del inicio usa `api.incomes.flow`, que recibe los límites de los últimos 6 meses calculados en el cliente (`lastMonthsBounds`) y suma con `buildMonthlyFlow` (misma regla que `buildMonthBalance`).
- **Estado del mes por deudor** (`buildDebtorStatuses` en `convex/lib/debtorStatus.ts`, servido por `api.debtors.listWithStatus` con `now`, `monthStart`, `monthEnd` de `localMonthBounds`): se calcula por cuotas, no por pagos. `OVERDUE` si hay saldo vencido; si no, `PENDING` si queda saldo en cuotas del mes; `PAID` ("Pagado este mes") si tuvo cuotas en el mes y todas están pagadas; `NONE` si no tuvo cuotas en el mes.
- Hábitos de gastos (racha, mes a la fecha) en `src/features/expenses/domain/habits.ts`; totales por mes en `monthlyTotals` (`domain/monthly.ts`).
- Montos en mutaciones: `assertPositiveCents` (`convex/lib/money.ts`) exige entero > 0 (`expenses.create`, `loans.registerPayment`, mutaciones de `cards`, `incomes` e `incomeSources`).
- El código de Convex importa helpers compartidos con rutas **relativas** a `convex/lib/` (el alias `@/` no existe en Convex), p. ej. `formatMXN` desde `convex/lib/money.ts`; el código de `src` usa `@/lib/money`.

## Invariantes

No se pueden romper (los revisa `api.verification.check`):

1. Por préstamo: la suma de cuotas no canceladas = capital.
2. Por cuota: `0 ≤ paidCents ≤ amountCents`, y la suma de sus pagos = `paidCents`.
3. Por cuota: `PAID` si y solo si `paidCents = amountCents`.
4. Por préstamo `ACTIVE` o `PAID`: `PAID` si y solo si todas sus cuotas no canceladas están pagadas. `CANCELLED` se excluye; `DEFAULTED` solo se revisa en sumas, no en el estado.
5. Por cargo con `msiMonths`: exactamente `msiMonths` cuotas, numeradas 1..n, que suman `amountCents`. Un cargo sin `msiMonths` no tiene cuotas.
6. Por cargo con `expenseId`: el gasto existe con el mismo monto, fecha y `cardId`. Todo gasto con `cardId` tiene exactamente un cargo.
7. Montos de cargos, cuotas MSI y pagos a tarjeta: enteros > 0.
8. Ingresos: montos enteros > 0 y nunca dos con la misma `sourceId` + `occurrenceKey` (`findIncomeIssues`).

Regla de edición de préstamos:

- **Sin pagos**: al cambiar monto, cuotas, frecuencia o fechas se regeneran todas las cuotas con el mismo reparto que al crear.
- **Con pagos**: monto, cuotas, frecuencia y fechas quedan bloqueados (en el formulario y rechazados en la mutación); solo se editan deudor y notas.

Regla de edición de gastos (`convex/lib/expenseEdit.ts`, `api.expenses.update`):

- **Efectivo**: se edita completo.
- **Con tarjeta** (`cardId`): monto y fecha bloqueados (en el formulario con `canEditAmountAndDate` y rechazados en la mutación con `assertExpenseEdit`); descripción, categoría y quién pagó sí se editan.

Regla de tarjetas:

- Los movimientos no se editan, se borran (pagos, cargos manuales y compras MSI sin gasto); las compras ligadas a un gasto se corrigen borrando el gasto.
- Una tarjeta solo se cierra (`CLOSED`) con saldo 0. `cards.remove` la elimina con sus cargos, cuotas MSI, pagos y estados de cuenta; los gastos pagados con ella se conservan sin `cardId`.
- Las compras a meses capturadas al dar de alta la tarjeta son `OPENING_BALANCE` (deuda previa), aunque se anclen en cortes posteriores.

Regla de estados de cuenta (`src/features/cards/statements/`):

- El PDF se lee **en el navegador** con `unpdf` (`extract.ts`) y nunca se sube. Lectores por banco en `parse.ts` (Nu y RappiCard comparten formato) y `parse-mercado-pago.ts` (tarjeta Mercado Pago); el PDF de cuenta de Mercado Pago ("Estado de saldos y movimientos") se rechaza porque no es de tarjeta. `noInterestPaymentCents` puede ser negativo (saldo a favor): al crear la tarjeta desde el estado se registra como pago inicial (`opening.creditCents`).
- Un estado de cuenta **solo cuadra la tarjeta**: nunca crea ni modifica gastos del hogar. Las compras que falten se registran como cargos de la tarjeta sin gasto.
- La deuda del banco es siempre pago para no generar intereses + saldo a meses (el "saldo deudor total" de Nu viene en $0.00).
- `reconcileStatement` compara contra `balanceAtClosing` y empareja por monto exacto a ±3 días; `projectBalance` da el saldo resultante y el ajuste. El usuario confirma cada sugerencia; `cards.applyStatement` guarda el corte y lo confirmado, y rechaza un corte repetido o más viejo que el último aplicado.
- Fixtures de prueba en `tests/cards/fixtures/` solo **anonimizados**; los PDF reales viven en `src/assets/bank-statements/` y están en `.gitignore`.

## Convenciones

- Estructura: `src/features/<gadget>/{api,components,hooks,schemas,domain}`.
- Hooks de mutación devuelven `{ mutate, data, error, status, isPending, isSuccess, isError, isSettled }`; para mutaciones nuevas usar `useConvexMutation` (`src/hooks/use-convex-mutation.ts`).
- Sheets y diálogos se controlan con zustand.
- Lógica de cálculo en funciones puras, con pruebas en `tests/`.

## Diseño

Leer `docs/design-system.md` antes de tocar UI. Solo tokens (nunca colores Tailwind crudos como `red-600`). Montos siempre con `<Money />`. La prueba `tests/design/no-raw-colors.test.ts` falla si `src/**/*.tsx` usa colores crudos de la paleta.
<!-- BEGIN:convex-agent-rules -->

## This is NOT the Convex you know

<!-- prettier-ignore -->
This version of Convex may differ from your training data: APIs, conventions and
recommended components may all have changed. Before writing any Convex code,
read `node_modules/convex/docs/what-to-use-when.md` first, then the relevant
guide in `node_modules/convex/docs/`. They match the installed version.

<!-- prettier-ignore -->
If your user has no Convex account, `npx convex dev` runs a backend on this
machine only. To put the app online without an account, follow
`node_modules/convex/docs/auth.md`.

`npx convex dev` adds this block back if it's removed, so commit it with your
work.

<!-- To turn this off, run npx convex ai-files disable. -->
<!-- END:convex-agent-rules -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
