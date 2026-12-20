## Proyecto

Caja de herramientas de finanzas personales para **un solo usuario**. Gadgets actuales: préstamos/deudores y gastos del hogar. Dos metas de UX que guían toda decisión: **confianza en los cálculos** y **ganas de registrar gastos**.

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

Reglas:

- Dinero siempre en **centavos enteros** (`*Cents`); nunca `float` para sumar. Fechas en **ms**.
- Solo **MXN**. Los registros nuevos guardan `currency: "MXN"`. Formatear solo con `formatMXN` (`src/lib/money.ts`) o `<Money />`.
- Préstamos **sin interés** (`interestType: "NONE"`, `interestRateBps: 0`; los campos del esquema se conservan).
- Las cuotas se generan **solo** con `convex/lib/schedule.ts` (`splitPrincipal`, `dueDateFor`, `buildSchedule`, `scheduleChanged`). No repartir cuotas a mano.
- "Vencida" = cuota no pagada con `dueDate` pasada; se **calcula** por fecha. `LATE` es estado heredado y no se exige.
- Lógica de dinero pura en `convex/lib/` (`schedule.ts`, `verification.ts` con `findIssues`). La query `api.verification.check` revisa invariantes; la limpieza única es `internal.maintenance.cleanupData`. Sin sesión devuelve `null` (nunca "ok" sin comprobar); cada problema incluye `debtorName`.
- **Inicio**: la query `api.home.summary` recibe `now`, `monthStart` y `monthEnd` (exclusivo), calculados **una vez en el cliente** con `localMonthBounds` (`src/features/home/lib/month-bounds.ts`, usado por `use-get-home-summary.ts`). Convex corre en UTC y `Date.now()` dentro de una query no es reactivo, así que nunca se calcula el mes en el servidor. La lógica pura está en `convex/lib/home.ts`. `getInstallmentsDashboard` ya no existe.
- Hábitos de gastos (racha, mes a la fecha) en `src/features/expenses/domain/habits.ts`; totales por mes en `monthlyTotals` (`domain/monthly.ts`).
- Montos en mutaciones: `assertPositiveCents` (`convex/lib/money.ts`) exige entero > 0 (`expenses.create`, `loans.registerPayment`).
- El código de Convex importa helpers compartidos con rutas **relativas** a `convex/lib/` (el alias `@/` no existe en Convex), p. ej. `formatMXN` desde `convex/lib/money.ts`; el código de `src` usa `@/lib/money`.

## Invariantes

No se pueden romper (los revisa `api.verification.check`):

1. Por préstamo: la suma de cuotas no canceladas = capital.
2. Por cuota: `0 ≤ paidCents ≤ amountCents`, y la suma de sus pagos = `paidCents`.
3. Por cuota: `PAID` si y solo si `paidCents = amountCents`.
4. Por préstamo `ACTIVE` o `PAID`: `PAID` si y solo si todas sus cuotas no canceladas están pagadas. `CANCELLED` se excluye; `DEFAULTED` solo se revisa en sumas, no en el estado.

Regla de edición de préstamos:

- **Sin pagos**: al cambiar monto, cuotas, frecuencia o fechas se regeneran todas las cuotas con el mismo reparto que al crear.
- **Con pagos**: monto, cuotas, frecuencia y fechas quedan bloqueados (en el formulario y rechazados en la mutación); solo se editan deudor y notas.

## Convenciones

- Estructura: `src/features/<gadget>/{api,components,hooks,schemas,domain}`.
- Hooks de mutación devuelven `{ mutate, data, error, status, isPending, isSuccess, isError, isSettled }`.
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
