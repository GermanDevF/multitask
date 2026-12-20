<!-- d4223d85-1316-4512-90c0-64bfc03ff290 -->
---
todos:
  - id: "t1-schema-lib"
    content: "Esquema de tarjetas + convex/lib/cards.ts (buildMsiInstallments, cardBalanceCents, assertDayOfMonth) con pruebas"
    status: pending
  - id: "t2-statements"
    content: "src/features/cards/domain/statements.ts: cortes, fechas límite, MSI por periodo, pagos FIFO, saldo a favor, con pruebas"
    status: pending
  - id: "t3-convex-cards"
    content: "convex/cards.ts: queries y mutaciones (alta con deuda existente, editar, cerrar, pagos, cargos, borrar)"
    status: pending
  - id: "t4-expenses-card"
    content: "Gastos con tarjeta y MSI: expenses.create/remove, formulario, gasto rápido y último método recordado"
    status: pending
  - id: "t5-cards-ui"
    content: "Pantallas /cards y /cards/[cardId], sheets/diálogos, sidebar y token --gadget-cards"
    status: pending
  - id: "t6-home-verification"
    content: "CardsTile en el inicio, findCardIssues y verification.check unificada con label/href"
    status: pending
  - id: "t7-docs"
    content: "AGENTS.md (glosario, reglas, invariantes) y docs/design-system.md"
    status: pending
isProject: false
---
# Gadget de tarjetas de crédito: plan de implementación

> Ejecutar tarea por tarea (superpowers:subagent-driven-development o superpowers:executing-plans). Guardar una copia de este plan en `docs/superpowers/plans/2026-12-20-tarjetas-de-credito.md` al empezar.

**Objetivo:** registrar tarjetas propias, su deuda (contado, MSI, intereses y comisiones) y saber cada mes cuánto pagar y antes de qué fecha.

**Arquitectura:** Convex guarda solo hechos (tarjetas, cargos, cuotas MSI y pagos); nunca guarda saldos. La lógica sin fechas locales (reparto de MSI, saldo e invariantes) vive en `convex/lib/cards.ts`. La asignación a periodos de corte usa hora local y corre en el cliente, en `src/features/cards/domain/statements.ts`.

**Diseño:** [docs/superpowers/specs/2026-12-20-tarjetas-de-credito-design.md](docs/superpowers/specs/2026-12-20-tarjetas-de-credito-design.md)

```mermaid
flowchart LR
  ExpenseForm -->|"cardId, msiMonths"| expensesCreate
  expensesCreate --> cardCharges
  expensesCreate --> cardInstallments
  cardsGetAll["cards.listWithMovements"] --> statements["domain/statements.ts (local)"]
  statements --> CardsPages
  statements --> CardsTile
  verificationCheck --> findCardIssues["lib/cards.ts findCardIssues"]
```

## Restricciones globales

- Centavos enteros, fechas en ms, `currency: "MXN"`, `assertPositiveCents` en toda mutación con monto, montos en UI solo con `<Money />` / `formatMXN`.
- Cuotas MSI solo con `splitPrincipal` de [convex/lib/schedule.ts](convex/lib/schedule.ts).
- Nada de fechas locales en Convex: el cliente calcula fechas de corte y anclas, y las manda en ms.
- Convex importa con rutas relativas a `convex/lib/`; `src` puede importar desde `convex/lib` (como `home-gadgets.tsx` con `LoansSummary`).
- Antes de escribir código de Convex o rutas de Next, leer `node_modules/convex/docs/what-to-use-when.md` y `node_modules/next/dist/docs/`.
- UI solo con tokens (`tests/design/no-raw-colors.test.ts`). Hooks de mutación con la forma `{ mutate, data, error, status, isPending, isSuccess, isError, isSettled }` (copiar `use-create-expense.ts`). Sheets y diálogos con zustand.
- Verificar al cerrar cada tarea: `bun run test`, `bunx tsc --noEmit`, `bun run lint`.

## Puntos a vigilar en la revisión (cada uno con su prueba en la tarea indicada)

1. Día de corte 31 en febrero o en meses de 30 días: el corte se ajusta al último día del mes (tarea 2).
2. Una compra hecha el mismo día del corte cae en ese periodo, no en el siguiente, por el cierre a las 23:59:59.999 (tarea 2).
3. Si el día de pago es menor o igual que el de corte, la fecha límite cae en el mes siguiente; si es mayor, en el mismo mes (tarea 2).
4. Si los pagos superan la deuda, queda saldo a favor que se descuenta de los siguientes periodos, sin montos negativos por periodo (tarea 2).
5. Borrar un gasto con tarjeta a MSI borra su cargo y todas sus cuotas, y la verificación sigue en verde (tareas 4 y 6).

---

### Tarea 1: Esquema y lógica pura sin fechas

**Archivos:** crear [convex/schema/cards.ts](convex/schema/cards.ts) y [convex/lib/cards.ts](convex/lib/cards.ts); modificar [convex/schema/index.ts](convex/schema/index.ts), [convex/schema.ts](convex/schema.ts) y [convex/schema/expenses.ts](convex/schema/expenses.ts) (agregar `cardId: v.optional(v.id("cards"))` e índice `by_card`). Pruebas en `tests/convex/cards.test.ts`.

- Tablas, todas con `userId`, `createdAt`, `updatedAt` e índice `by_user`:
  - `cards`: `name`, `closingDay`, `dueDay`, `creditLimitCents?`, `status` (`ACTIVE` | `CLOSED`), `notes?`, `currency`.
  - `cardCharges`: `cardId`, `kind` (`PURCHASE` | `INTEREST` | `FEE` | `OPENING_BALANCE`), `description`, `amountCents`, `date`, `expenseId?`, `msiMonths?`, `currency`. Índices `by_card` y `by_expense`.
  - `cardInstallments`: `cardId`, `chargeId`, `number`, `amountCents`, `billedBeforeTracking`. Índices `by_card` y `by_charge`.
  - `cardPayments`: `cardId`, `amountCents`, `date`, `notes?`, `currency`. Índice `by_card`.
- `buildMsiInstallments(amountCents: number, months: number, billedBefore = 0): Array<{ number; amountCents; billedBeforeTracking }>`. Usa `splitPrincipal`. Lanza error si `months` no es entero entre 2 y 48, o si `billedBefore` no es entero entre 0 y `months - 1`.
- `cardBalanceCents({ charges, installments, payments }): number`. Suma los cargos sin `msiMonths`, más las cuotas con `billedBeforeTracking: false`, menos los pagos.
- `assertDayOfMonth(day: number, label: string)`: exige un entero entre 1 y 31.
- Pruebas:
  - $1,000.00 a 3 meses da `[33334, 33333, 33333]`.
  - Con `billedBefore` 2 de 6, las cuotas 1 y 2 quedan marcadas como facturadas antes del alta.
  - `months` 1 o 49 lanza error.
  - El saldo excluye cuotas facturadas antes del alta y puede salir negativo (saldo a favor).
  - `assertDayOfMonth(0)` y `assertDayOfMonth(32)` lanzan error.

### Tarea 2: Estado de cuenta en el cliente (hora local)

**Archivos:** crear [src/features/cards/domain/statements.ts](src/features/cards/domain/statements.ts); pruebas en `tests/cards/statements.test.ts`.

- `periodKey`: entero `año * 12 + mes` del corte que contiene la fecha.
- `closingDateFor(periodKey, closingDay): number`: día `min(closingDay, últimoDíaDelMes)` a las 23:59:59.999 local.
- `periodKeyOf(dateMs, closingDay): number`.
- `dueDateFor(periodKey, closingDay, dueDay): number`: la siguiente ocurrencia de `dueDay` después del corte, con el mismo ajuste de fin de mes.
- `lastClosingDate(now, closingDay): number`: último corte menor o igual que `now`. Se usa para fechar el saldo del último estado de cuenta al dar de alta la tarjeta.
- `msiAnchorDate(now, closingDay, billedBefore): number`: una fecha dentro del periodo `periodoEnCurso - billedBefore`, para que la cuota `billedBefore + 1` caiga en el periodo en curso.
- `buildCardStatement({ card, charges, installments, payments, now }): CardStatement`:
  - `periods`: arreglo de `{ key, closingDate, dueDate, requiredCents, coveredCents, remainingCents, status: "PAID" | "PENDING" | "OVERDUE" | "OPEN", rows: { label, cents }[] }`.
  - También devuelve `balanceCents`, `creditAvailableCents` (`number | null`), `nextPayment` (`{ periodKey, remainingCents, dueDate } | null`) y `upcomingInstallments`.
  - La cuota MSI `n` cae en `periodKeyOf(cargo.date) + n - 1`.
  - Los pagos se aplican en orden a los periodos más antiguos (FIFO): primero los ya cortados, después el periodo en curso.
- Pruebas: los cinco puntos a vigilar 1 a 4, además de:
  - $12,000 a 12 meses da 12 periodos de $1,000.
  - Una compra a MSI ya en curso, con `msiAnchorDate`, deja la cuota `k + 1` en el periodo en curso.
  - `nextPayment` es el periodo cortado más antiguo con saldo pendiente, o `null` si todo está pagado.
  - Un periodo cortado sin pagar cuya fecha límite ya pasó queda `OVERDUE`.

### Tarea 3: Módulo Convex de tarjetas

**Archivos:** crear [convex/cards.ts](convex/cards.ts).

- Queries:
  - `list()`: tarjetas del usuario.
  - `get({ cardId })` y `listWithMovements()`: devuelven `{ card, charges, installments, payments }[]` con los datos crudos.
- Mutaciones (todas validan sesión, que la tarjeta sea del usuario y los montos):
  - `create`: recibe `{ name, closingDay, dueDay, creditLimitCents?, notes?, opening?: { statementCents?, statementDate?, unbilledCents?, unbilledDate?, msi?: { description, amountCents, months, billedBefore, date }[] } }`. Inserta la tarjeta, los cargos `OPENING_BALANCE` y las compras MSI en curso con `buildMsiInstallments`.
  - `update`: edita nombre, días, límite y notas.
  - `close`: rechaza si `cardBalanceCents` es distinto de 0.
  - `registerPayment({ cardId, amountCents, date, notes? })`.
  - `addCharge({ cardId, kind: "INTEREST" | "FEE", amountCents, date, description })`.
  - `removePayment({ paymentId })`.
  - `removeCharge({ chargeId })`: rechaza si el cargo tiene `expenseId`; borra también sus cuotas.

### Tarea 4: Gastos con tarjeta y MSI

**Archivos:**
- Modificar [convex/expenses.ts](convex/expenses.ts).
- Modificar [src/features/expenses/schemas/expense.ts](src/features/expenses/schemas/expense.ts): agregar `paymentMethod` (`"CASH"` o el id de una tarjeta) y `msiMonths` (`"0"` | `"3"` | `"6"` | `"9"` | `"12"` | `"18"` | `"24"`).
- Modificar [src/features/expenses/components/expense-form.tsx](src/features/expenses/components/expense-form.tsx): campo "¿Cómo pagaste?" (por defecto "Efectivo / débito") y "¿A meses?" (por defecto "De contado"), que solo aparece si se elige una tarjeta activa.
- Modificar [new-expense-dialog.tsx](src/features/expenses/components/new-expense-dialog.tsx), [use-create-expense.ts](src/features/expenses/api/use-create-expense.ts) y [last-expense.ts](src/features/expenses/lib/last-expense.ts) (también recuerda `paymentMethod`).

Detalles:

- `expenses.create` acepta `cardId?` y `msiMonths?`. La tarjeta debe estar `ACTIVE` y ser del usuario. En la misma mutación inserta el gasto con `cardId`, el cargo `PURCHASE` con el mismo monto, fecha y `expenseId` y, si hay MSI, sus cuotas.
- `expenses.remove` borra el cargo ligado (índice `by_expense`) y sus cuotas.
- Si la tarjeta recordada ya no está activa, el formulario vuelve a "Efectivo / débito".
- Pruebas:
  - `last-expense` guarda y lee `paymentMethod` y rechaza valores no válidos.
  - El esquema del formulario acepta efectivo sin meses y una tarjeta con 12 meses.

### Tarea 5: Pantallas de tarjetas

**Archivos:**
- Crear `src/features/cards/{api,components,hooks,schemas}`: hooks de API por query y mutación; stores zustand `use-new-card`, `use-edit-card`, `use-card-payment-dialog` y `use-card-charge-dialog`; esquemas zod del alta, el pago y el cargo.
- Crear rutas [src/app/(main)/cards/page.tsx](src/app/(main)/cards/page.tsx) y [src/app/(main)/cards/[cardId]/page.tsx](src/app/(main)/cards/[cardId]/page.tsx).
- Modificar [app-sidebar.tsx](src/components/layout/app-sidebar.tsx) (entrada "Tarjetas"), [globals.css](src/app/globals.css) (`--gadget-cards` y `--gadget-cards-foreground` en ambos temas, con contraste AA, y sus `--color-*`) y [gadget-tile.tsx](src/components/gadgets/gadget-tile.tsx) (variante `cards`).

Pantallas:

- **Lista:** cada tarjeta con saldo, próximo pago y estado.
- **Detalle:**
  - Periodos con su estado y desglose en `CalcBreakdown`.
  - Compras a MSI con sus cuotas restantes.
  - Pagos y cargos, con opción de borrar.
  - Botones "Registrar pago", "Agregar cargo", "Editar" y "Cerrar tarjeta".
- **Alta:** incluye la sección opcional "Deuda que ya traes":
  - El saldo del último estado de cuenta, fechado con `lastClosingDate`.
  - Las compras de contado desde el último corte, fechadas hoy.
  - Las compras MSI en curso, fechadas con `msiAnchorDate`.
- **Edición:** avisa que cambiar los días recalcula todos los periodos.

### Tarea 6: Tile del inicio y verificación

**Archivos:** modificar [home-gadgets.tsx](src/features/home/components/home-gadgets.tsx) (`CardsTile`), [dashboard/page.tsx](src/app/(main)/dashboard/page.tsx), [convex/lib/cards.ts](convex/lib/cards.ts), [convex/verification.ts](convex/verification.ts) y [verified-badge.tsx](src/components/gadgets/verified-badge.tsx). Pruebas en `tests/convex/cards.test.ts`.

- **`CardsTile`:**
  - Muestra el total que debes, con `CalcBreakdown` por tarjeta.
  - Muestra el próximo pago: monto, fecha y nombre de la tarjeta.
  - Destaca los periodos vencidos con enlace a `/cards/[id]`.
  - Si no hay tarjetas, muestra un estado vacío con botón para agregar una.
- **`findCardIssues({ charges, installments, expenses }): CardIssue[]`**, con `CardIssue` igual a `{ kind, cardId, chargeId?, message }`. Tipos de problema:
  - `MSI_COUNT` y `MSI_SUM`: las cuotas no son exactamente `msiMonths`, numeradas 1..n, o no suman el monto.
  - `CASH_HAS_INSTALLMENTS`: una compra de contado tiene cuotas.
  - `EXPENSE_MISSING`: el cargo apunta a un gasto que no existe.
  - `EXPENSE_MISMATCH`: el gasto ligado difiere en monto, fecha o `cardId`.
  - `EXPENSE_WITHOUT_CHARGE`: un gasto con `cardId` no tiene exactamente un cargo.
  - `NON_POSITIVE_AMOUNT`: algún monto no es entero positivo.
- **`verification.check`:**
  - Devuelve `{ ok, issues: { message, label, href }[] }`.
  - Para préstamos: `label = debtorName` y `href = /loans/{loanId}/installments`.
  - Para tarjetas: `label = nombre de la tarjeta` y `href = /cards/{cardId}`.
  - Sin sesión sigue devolviendo `null`. El badge usa `label` y `href`.
- **Pruebas:** un caso sano, una prueba por cada tipo de problema, y una que confirme que borrar un gasto a MSI junto con su cargo y sus cuotas no deja problemas.

### Tarea 7: Documentación

- [AGENTS.md](AGENTS.md):
  - Glosario: tarjeta, cargo, cuota MSI, periodo, pago a tarjeta.
  - Reglas: saldo derivado, periodos calculados en el cliente, toda compra con tarjeta entra como gasto, intereses capturados a mano.
  - Invariantes de tarjetas.
  - Los bloques generados `BEGIN`/`END` no se tocan.
- [docs/design-system.md](docs/design-system.md): token `--gadget-cards`.
