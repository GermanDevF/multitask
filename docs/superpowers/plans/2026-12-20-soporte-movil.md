# Soporte móvil: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la app sea cómoda en el celular: barra inferior de navegación, Deudores y Gastos como listas táctiles, edición de gastos y sin desbordes en el resto.

**Architecture:** Cálculos nuevos como funciones puras (`convex/lib/debtorStatus.ts`, `convex/lib/expenseEdit.ts`, `src/features/expenses/domain/by-day.ts`) con pruebas Vitest. Vistas móviles propias (`md:hidden`) junto a las tablas de escritorio (`hidden md:block`). Navegación móvil con `BottomNav` + sheet "Más" controlado con zustand; la lista de secciones se comparte con la barra lateral.

**Tech Stack:** Next.js (App Router), Convex, Tailwind v4 con tokens, shadcn/ui, zustand, react-hook-form + zod, Vitest, bun.

**Spec:** `docs/superpowers/specs/2026-12-20-soporte-movil-design.md`

## Global Constraints

- Móvil = `< md` (768 px). En `md+` nada cambia salvo lo indicado (doble clic y "Editar" en la tabla de gastos).
- Solo tokens de color (`text-danger`, `bg-success`, `text-warning`, `text-muted-foreground`, `bg-gadget-expenses`…); `tests/design/no-raw-colors.test.ts` debe seguir pasando.
- Montos siempre con `<Money />` o `formatMXN`; dinero en centavos enteros.
- Áreas táctiles nuevas ≥ 44 px (`size-11` / `min-h-11`).
- Animaciones ≤ 300 ms y con `motion-safe:`.
- Convex importa helpers con rutas relativas a `convex/lib/`; `src` usa `@/`.
- Hooks de mutación devuelven `{ mutate, data, error, status, isPending, isSuccess, isError, isSettled }` (copiar la forma de `use-create-expense.ts`).
- Límites de mes calculados **una vez** en el cliente con `localMonthBounds` (`src/features/home/lib/month-bounds.ts`).
- Textos en español, segunda persona.
- Verificación por tarea: `bun run test`, `bun run lint`, `bunx tsc --noEmit`.

## Review Focus

1. Cuota con `dueDate` exactamente en `monthStart` (cuenta en el mes) o en `monthEnd` (no cuenta): el estado del deudor debe respetar `[monthStart, monthEnd)`. Prueba en Task 1.
2. Editar un gasto con tarjeta sin tocar monto ni fecha debe guardarse: react-hook-form **omite** los campos `disabled` del submit, así que el diálogo no debe mandar `amountCents`/`date` para gastos con tarjeta, y la mutación debe aceptar valores iguales a los guardados. Pruebas en Task 4.
3. Deudor cuyos préstamos están todos `PAID` o `CANCELLED`: debe decir "Sin cuotas este mes" o "Pagado este mes" según sus cuotas del mes, nunca "Vencido", y `owedCents = 0`. Prueba en Task 1.
4. Gasto registrado justo a medianoche local y el paso de mes ("Ayer" el día 1): la agrupación por día usa fecha local, no UTC. Prueba en Task 6.
5. La barra inferior no tapa el último elemento de las listas ni el botón "Guardar" de diálogos: padding inferior en el contenedor de páginas y diálogos con `z-50` sobre la barra (`z-40`). Verificación manual en Task 8.

---

### Task 1: Estado del mes por deudor (puro)

**Files:**
- Create: `convex/lib/debtorStatus.ts`
- Test: `tests/convex/debtor-status.test.ts`

**Interfaces:**
- Consumes: tipos `HLoan`, `HInstallment`, `HDebtor` de `convex/lib/home.ts`.
- Produces:
  ```ts
  export type DebtorMonthStatus = "OVERDUE" | "PENDING" | "PAID" | "NONE";
  export type DebtorStatusRow = {
    debtorId: string;
    owedCents: number;
    overdueCents: number;
    monthDueCents: number;
    status: DebtorMonthStatus;
  };
  export function buildDebtorStatuses(data: {
    debtors: HDebtor[]; loans: HLoan[]; installments: HInstallment[];
    now: number; monthStart: number; monthEnd: number;
  }): Map<string, DebtorStatusRow>; // una entrada por cada deudor, aunque no tenga préstamos
  export const STATUS_ORDER: Record<DebtorMonthStatus, number>; // OVERDUE 0, PENDING 1, PAID 2, NONE 3
  ```

- [ ] **Step 1: Escribir las pruebas que fallan** (mismos helpers `loan`/`inst` y `NOW = 15 dic 2026` que `tests/convex/home.test.ts`):
  - `deudor sin préstamos → NONE y owedCents 0`.
  - `cuota del mes sin pagar y futura → PENDING, monthDueCents = restante`.
  - `todas las cuotas del mes pagadas → PAID, monthDueCents 0`.
  - `cuota vencida de noviembre + cuota de diciembre pagada → OVERDUE, overdueCents = restante de noviembre`.
  - `pago parcial: amount 5000, paid 2000, dueDate < NOW → overdueCents 3000`.
  - `préstamo CANCELLED y cuota CANCELLED se ignoran en owed, overdue y estado`.
  - `dueDate === monthStart cuenta en el mes; dueDate === monthEnd no` (Review Focus 1).
  - `préstamos PAID: sin cuotas en el mes → NONE; con cuota pagada en el mes → PAID; owedCents 0` (Review Focus 3).
  - `owedCents suma varios préstamos del mismo deudor`.
- [ ] **Step 2:** `bun run test tests/convex/debtor-status.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar `buildDebtorStatuses`. Restante por cuota = `max(0, amountCents − paidCents)`; se ignoran préstamos `CANCELLED` y cuotas `CANCELLED`; estado con la prioridad del spec (OVERDUE > PENDING > PAID > NONE); `PAID` exige que exista al menos una cuota no cancelada con `dueDate` en `[monthStart, monthEnd)`. Módulo puro, sin imports de Convex.
- [ ] **Step 4:** `bun run test tests/convex/debtor-status.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat(debtors): estado del mes por deudor`.

### Task 2: Consulta `debtors.listWithStatus` y hook

**Files:**
- Modify: `convex/debtors.ts`
- Create: `src/features/debtors/api/use-get-debtors-with-status.ts`

**Interfaces:**
- Consumes: `buildDebtorStatuses`, `STATUS_ORDER` (Task 1).
- Produces:
  - `api.debtors.listWithStatus({ now, monthStart, monthEnd })` → `Array<Doc<"debtors"> & { owedCents: number; overdueCents: number; monthDueCents: number; status: DebtorMonthStatus }>`, ordenado por `STATUS_ORDER` y luego `fullName` con `localeCompare("es")`. Sin sesión → `[]`. Parámetros no finitos o `monthStart >= monthEnd` → `Error("Parámetros de fecha inválidos")` (igual que `home.summary`).
  - `useGetDebtorsWithStatus(): { debtors: …[]; isLoading: boolean }`, con `args` fijados en `useState` como `use-get-home-summary.ts`.

- [ ] **Step 1:** Añadir la query cargando `loans`, `installments` y `debtors` por `by_user` (igual que `convex/home.ts`) y combinando con `buildDebtorStatuses`.
- [ ] **Step 2:** Crear el hook.
- [ ] **Step 3:** `bunx tsc --noEmit` y `bun run lint` → sin errores (con `npx convex dev` corriendo para regenerar `_generated`).
- [ ] **Step 4:** Commit `feat(debtors): consulta de deudores con estado del mes`.

### Task 3: Lista móvil de deudores

**Files:**
- Create: `src/features/debtors/components/debtors-mobile-list.tsx`
- Modify: `src/app/(main)/debtors/actions.tsx` (prop `size?: "sm" | "touch"`; `touch` → botón `size-11`)
- Modify: `src/app/(main)/debtors/card.tsx`

**Interfaces:**
- Consumes: `useGetDebtorsWithStatus` (Task 2), `useOpenDebtor`, `Actions`.
- Produces: `DebtorsMobileList()` sin props.

- [ ] **Step 1:** `DebtorsMobileList`: lista de tarjetas (`<ul>`/`<li>`), cada una un `button` de ancho completo (abre `useOpenDebtor().onOpen(id)`) con nombre (`truncate`) y `<Money cents={owedCents} />` a la derecha; debajo, punto + texto del estado: `OVERDUE` "Vencido " + `<Money cents={overdueCents} size="sm" />` en `text-danger`; `PENDING` "Falta " + `<Money cents={monthDueCents} size="sm" />` en `text-warning`; `PAID` "Pagado este mes" en `text-success`; `NONE` "Sin cuotas este mes" en `text-muted-foreground`. `Actions size="touch"` a la derecha, fuera del botón de la tarjeta (no anidar botones). Carga: 4 `Skeleton` de `h-20`. Vacío: "Agrega tu primer deudor" con el botón de nuevo deudor.
- [ ] **Step 2:** En `card.tsx`: `<div className="md:hidden"><DebtorsMobileList /></div>` y envolver `DataTable` en `hidden md:block`.
- [ ] **Step 3:** `bun run test`, `bun run lint`, `bunx tsc --noEmit` → PASS.
- [ ] **Step 4:** Commit `feat(debtors): lista móvil con saldo y estado del mes`.

### Task 4: Regla y mutación para editar gastos

**Files:**
- Create: `convex/lib/expenseEdit.ts`
- Modify: `convex/expenses.ts`
- Create: `src/features/expenses/api/use-update-expense.ts`
- Test: `tests/convex/expense-edit.test.ts`

**Interfaces:**
- Produces:
  ```ts
  // convex/lib/expenseEdit.ts
  export function canEditAmountAndDate(expense: { cardId?: string }): boolean; // true si no hay cardId
  export function assertExpenseEdit(
    expense: { cardId?: string; amountCents: number; date: number },
    patch: { description: string; paidByName: string; amountCents?: number; date?: number },
  ): void; // lanza Error con mensaje de usuario
  export const CARD_LOCK_MESSAGE =
    "El monto y la fecha de un gasto con tarjeta no se pueden editar; elimínalo y regístralo de nuevo";
  ```
  - `api.expenses.update({ id, description, category, paidByName, amountCents?: number, date?: number })` → `null`.
  - `useUpdateExpense()` con `mutate(values: { id: Id<"expenses">; description: string; category: string; paidByName: string; amountCents?: number; date?: number }, options?)`.

- [ ] **Step 1: Pruebas que fallan** en `tests/convex/expense-edit.test.ts`:
  - `canEditAmountAndDate` → `true` sin `cardId`, `false` con `cardId`.
  - efectivo: acepta cambiar monto y fecha.
  - efectivo: rechaza `amountCents` 0, negativo o no entero (usa `assertPositiveCents`).
  - rechaza descripción o `paidByName` vacíos o solo espacios.
  - tarjeta: rechaza `amountCents` distinto con `CARD_LOCK_MESSAGE`; rechaza `date` distinta con `CARD_LOCK_MESSAGE`.
  - tarjeta: acepta `amountCents`/`date` iguales a los guardados y acepta que no vengan (Review Focus 2).
- [ ] **Step 2:** `bun run test tests/convex/expense-edit.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `convex/lib/expenseEdit.ts` (usa `assertPositiveCents` de `./money`; fecha debe ser finita).
- [ ] **Step 4:** `bun run test tests/convex/expense-edit.test.ts` → PASS.
- [ ] **Step 5:** `expenses.update` en `convex/expenses.ts`: sesión obligatoria (`Error("Sin autorización")`), gasto existente, `asUserError(() => assertExpenseEdit(...))` para que el mensaje llegue al cliente como `ConvexError`; `patch` con campos recortados (`trim`) y `updatedAt: Date.now()`, sin tocar `currency`, `cardId`, `createdAt`. Si hay `cardId`: por cada cargo de `cardCharges.by_expense`, `patch({ description, updatedAt })`.
- [ ] **Step 6:** `useUpdateExpense` copiando la forma de `use-create-expense.ts`.
- [ ] **Step 7:** `bun run test`, `bun run lint`, `bunx tsc --noEmit` → PASS.
- [ ] **Step 8:** Commit `feat(expenses): editar gastos con bloqueo de monto y fecha en tarjeta`.

### Task 5: Diálogo de edición de gasto

**Files:**
- Create: `src/features/expenses/hooks/use-edit-expense.ts`
- Create: `src/features/expenses/components/edit-expense-dialog.tsx`
- Modify: `src/features/expenses/components/expense-form.tsx`
- Modify: `src/components/sheets.tsx`
- Modify: `src/features/expenses/components/expenses-columns.tsx`, `expenses-dashboard.tsx`

**Interfaces:**
- Consumes: `useUpdateExpense`, `canEditAmountAndDate`, `CARD_LOCK_MESSAGE` (Task 4).
- Produces:
  - `useEditExpense` (zustand): `{ isOpen: boolean; id: Id<"expenses"> | null; onOpen(id): void; onClose(): void }`.
  - `ExpenseForm` nuevas props opcionales: `lockedPayment?: string` (texto de solo lectura; si viene, no se renderiza el selector ni el efecto que vuelve a efectivo), `lockAmountAndDate?: boolean` (deshabilita monto y fecha y muestra `CARD_LOCK_MESSAGE` en su `FormDescription`), `submitLabel?: string` (por defecto "Guardar gasto").

- [ ] **Step 1:** `useEditExpense`, con la forma de `use-open-debtor.ts`.
- [ ] **Step 2:** Props nuevas en `ExpenseForm`. Con `lockedPayment`, mostrar bloque "¿Cómo pagaste?" con el texto en `text-muted-foreground`.
- [ ] **Step 3:** `EditExpenseDialog`: busca el gasto en `useGetExpenses` por `id` y la tarjeta en `useGetCards` (incluye cerradas). `lockedPayment` = `"Efectivo / débito"` o `"<nombre de la tarjeta>"` + `" · a N meses"` si su cargo tiene `msiMonths` (si no se tiene a mano, solo el nombre). `defaultValues` del gasto (monto como `(amountCents / 100).toFixed(2)`, `date: new Date(date)`). Al enviar: `description`, `category`, `paidByName` siempre; `amountCents = Math.round(Number(amount) * 100)` y `date` **solo** si `canEditAmountAndDate(expense)`. Éxito: `toast.success("Gasto actualizado")` y cerrar; error: `toast.error(errorMessage(error, "No se pudo actualizar el gasto"))`. Mismo `DialogContent` que `NewExpenseDialog`. Título "Editar gasto".
- [ ] **Step 4:** Montar `<EditExpenseDialog />` en `sheets.tsx` tras `NewExpenseDialog`.
- [ ] **Step 5:** Escritorio: columna de acciones con botón "Editar" (`Pencil`, `aria-label="Editar gasto"`) junto a eliminar; `onEdit` del `DataTable` en `expenses-dashboard.tsx` llama `useEditExpense().onOpen(row._id)`.
- [ ] **Step 6:** `bun run test`, `bun run lint`, `bunx tsc --noEmit` → PASS. Manual: editar gasto en efectivo (monto cambia), con tarjeta (monto/fecha deshabilitados, descripción se refleja en el detalle de la tarjeta) y `VerifiedBadge` sigue en verde.
- [ ] **Step 7:** Commit `feat(expenses): diálogo para editar gastos`.

### Task 6: Lista móvil de gastos

**Files:**
- Create: `src/features/expenses/domain/by-day.ts`
- Test: `tests/expenses/by-day.test.ts`
- Create: `src/features/expenses/components/expenses-mobile-list.tsx`
- Modify: `src/features/expenses/components/expenses-dashboard.tsx`

**Interfaces:**
- Consumes: `useEditExpense` (Task 5), `DeleteAction` de `expenses-columns.tsx` (exportarla; prop `size?: "sm" | "touch"`).
- Produces:
  ```ts
  export type ExpenseDayGroup<T> = { dayStart: number; label: string; totalCents: number; items: T[] };
  export function groupExpensesByDay<T extends { date: number; amountCents: number }>(
    expenses: T[], now: number,
  ): ExpenseDayGroup<T>[]; // días en orden descendente, items en el orden recibido
  ```

- [ ] **Step 1: Pruebas que fallan:**
  - agrupa por día local y suma `totalCents` por grupo.
  - `label` "Hoy" para el día de `now`, "Ayer" para el anterior, y `toLocaleDateString("es-MX", { day: "numeric", month: "short" })` para los demás ("18 dic").
  - gasto a las 00:00 locales cae en ese día, no en el anterior (Review Focus 4).
  - `now` = 1 ene 2027: un gasto del 31 dic 2026 es "Ayer"; uno del 15 dic 2026 muestra el día y mes.
  - otro año (p. ej. 2025) incluye el año en la etiqueta.
  - lista vacía → `[]`.
- [ ] **Step 2:** `bun run test tests/expenses/by-day.test.ts` → FAIL.
- [ ] **Step 3:** Implementar con `new Date(y, m, d).getTime()` como `dayStart`.
- [ ] **Step 4:** `bun run test tests/expenses/by-day.test.ts` → PASS.
- [ ] **Step 5:** `ExpensesMobileList({ expenses })`: muestra los primeros 30 (estado local, "Ver más" suma 30, visible solo si quedan); agrupa con `groupExpensesByDay(visibles, Date.now())`; encabezado de grupo con etiqueta y `<Money cents={totalCents} size="sm" />`; cada gasto es un `button` (abre `useEditExpense().onOpen`) con descripción (`truncate`), `<Money />`, y debajo "Pagó: X · Categoría" + " · " + nombre de tarjeta si tiene `cardId`; `DeleteAction size="touch"` fuera del botón. Vacío: "Aún no registras gastos".
- [ ] **Step 6:** En `expenses-dashboard.tsx`: `ExpensesMobileList` en `md:hidden`, tabla en `hidden md:block`; botón "Nuevo gasto" del encabezado con `hidden md:inline-flex`.
- [ ] **Step 7:** `bun run test`, `bun run lint`, `bunx tsc --noEmit` → PASS.
- [ ] **Step 8:** Commit `feat(expenses): lista móvil agrupada por día`.

### Task 7: Barra inferior de navegación

**Files:**
- Create: `src/components/layout/nav-items.ts`
- Test: `tests/layout/nav-items.test.ts`
- Create: `src/components/layout/bottom-nav.tsx`
- Create: `src/components/layout/more-sheet.tsx`
- Create: `src/hooks/use-more-sheet.ts`
- Modify: `src/components/layout/app-sidebar.tsx`, `nav-main.tsx`, `site-header-dashboard.tsx`, `src/app/(main)/layout.tsx`
- Modify: `src/components/gadgets/quick-expense-button.tsx` (quitar `QuickExpenseFab`; botón del encabezado a `hidden md:inline-flex`)

**Interfaces:**
- Produces:
  ```ts
  // nav-items.ts
  export type NavItem = { title: string; url: string; icon: LucideIcon };
  export const NAV_ITEMS: NavItem[]; // los 6 de app-sidebar.tsx, mismo orden
  export const BOTTOM_PRIMARY = ["/dashboard", "/debtors", "/expenses"] as const;
  export const MORE_ITEMS: NavItem[]; // NAV_ITEMS cuyo url no está en BOTTOM_PRIMARY
  export function isPathActive(pathname: string, url: string): boolean; // movida de nav-main.tsx sin cambios
  ```
  - `useMoreSheet` (zustand): `{ isOpen; onOpen(); onClose() }`.

- [ ] **Step 1: Pruebas que fallan** para `isPathActive`: `/loans/abc/installments` activa `/loans`; `/loansx` no activa `/loans`; `/` solo activa `/`; ignora query y hash; `MORE_ITEMS` contiene `/loans`, `/cards`, `/incomes`.
- [ ] **Step 2:** FAIL → mover `isPathActive` (y `toPathname`, `normalizePath`) a `nav-items.ts` → PASS. `nav-main.tsx` y `app-sidebar.tsx` usan `NAV_ITEMS`/`isPathActive`.
- [ ] **Step 3:** `NavMain`: en cada `Link`, `onClick={() => isMobile && setOpenMobile(false)}` con `useSidebar()`.
- [ ] **Step 4:** `BottomNav`: `nav aria-label="Navegación principal"`, `fixed inset-x-0 bottom-0 z-40 md:hidden`, `border-t bg-background/95 backdrop-blur`, `pb-[env(safe-area-inset-bottom)]`, 5 columnas de `min-h-14`: Inicio, Deudores, botón "+" central (`aria-label="Registrar gasto"`, círculo `size-12` `bg-gadget-expenses text-gadget-expenses-foreground`, llama `useNewExpense().onOpen`), Gastos, Más (abre `useMoreSheet`). Activo: `text-primary` + `aria-current="page"`; "Más" activo si algún `MORE_ITEMS` está activo. Icono + etiqueta `text-xs`.
- [ ] **Step 5:** `MoreSheet`: `Sheet side="bottom"`, título "Más", enlaces de `MORE_ITEMS` (`min-h-11`, cierran el sheet al tocar), `ToggleTheme` y un bloque de cuenta con nombre, correo y "Cerrar sesión" (extraer `handleSignOut` de `nav-user.tsx` a un hook `useSignOut()` en `src/features/auth/hooks/use-sign-out.ts` y usarlo en ambos). Montarlo en `sheets.tsx`.
- [ ] **Step 6:** `site-header-dashboard.tsx`: `SidebarTrigger` y `Separator` con `hidden md:flex`. Layout `(main)`: quitar `QuickExpenseFab`, añadir `<BottomNav />`, y en `SidebarInset` `pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0`.
- [ ] **Step 7:** `bun run test`, `bun run lint`, `bunx tsc --noEmit` → PASS.
- [ ] **Step 8:** Commit `feat(layout): barra inferior de navegación en móvil`.

### Task 8: Pasada de desbordes y formularios

**Files:** según lo que aparezca; como mínimo `src/app/(main)/loans/card.tsx`, `loans/[loanId]/installments/page.tsx`, `src/features/cards/components/card-detail.tsx`, `src/features/incomes/components/incomes-dashboard.tsx`, `src/components/ui/input.tsx`, `src/components/currency-input.tsx`, `src/components/ui/sheet.tsx`.

- [ ] **Step 1:** Con Playwright (MCP) a 360×800 y 390×844 contra `bun dev`, recorrer `/dashboard`, `/debtors`, `/loans`, un préstamo, `/expenses`, `/cards`, una tarjeta, `/incomes`, `/auth` y cada diálogo/sheet. Anotar cada desborde horizontal (`document.documentElement.scrollWidth > innerWidth`) y cada botón de guardar tapado.
- [ ] **Step 2:** Corregir: tablas restantes dentro de `overflow-x-auto`; textos largos con `truncate`/`break-words`; grids a una columna `< sm`; `SheetContent` lateral `w-full sm:max-w-…`; `DialogContent` con `max-h-[90dvh] overflow-y-auto`.
- [ ] **Step 3:** Inputs: `text-base md:text-sm` en `Input` (evita el zoom de iOS); `CurrencyInput` con `inputMode="decimal"`; teléfono con `type="tel"`, correo con `type="email"` y `autoComplete` adecuado en `debtor-form.tsx`.
- [ ] **Step 4:** Repetir Step 1: sin desbordes, la barra no tapa el final de las listas ni botones de guardar (Review Focus 5).
- [ ] **Step 5:** `bun run test`, `bun run lint`, `bunx tsc --noEmit` → PASS.
- [ ] **Step 6:** Commit `fix(ui): sin desbordes en móvil`.

### Task 9: Documentación

**Files:** `docs/design-system.md`, `AGENTS.md`

- [ ] **Step 1:** `design-system.md`: reemplazar `QuickExpenseFab` por `BottomNav` y `MoreSheet`; `QuickExpenseButton` visible desde `md`; añadir punto de corte `md`, mínimo táctil 44 px, y `DebtorsMobileList`/`ExpensesMobileList`.
- [ ] **Step 2:** `AGENTS.md`: en Dominio, "Pagado este mes" por cuotas (`convex/lib/debtorStatus.ts`, `api.debtors.listWithStatus` con `now/monthStart/monthEnd` del cliente); en reglas de edición, "Gastos: efectivo se edita completo; con tarjeta, monto y fecha bloqueados (formulario y `api.expenses.update`)".
- [ ] **Step 3:** `bun run test` → PASS. Commit `docs: soporte móvil en sistema de diseño y AGENTS`.
