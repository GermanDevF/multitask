# Soporte móvil: diseño

## Intención

La app se usa mucho desde el celular y hoy se siente como una versión de escritorio recortada. El dueño quiere moverse entre secciones con el pulgar y usar **Deudores** y **Gastos** (las dos pantallas que más abre en móvil) con el dedo, sin desplazarse de lado. Las metas del proyecto siguen mandando: **confianza en los cálculos** y **ganas de registrar gastos**.

## Problemas actuales

- El menú lateral en móvil (panel de shadcn, `< md`) **no se cierra** al elegir una sección: los `Link` de `nav-main.tsx` no llaman `setOpenMobile(false)`. Además, llegar a una sección cuesta dos toques y el disparador está arriba.
- `DataTable` es de escritorio: editar con **doble clic** (no funciona en táctil) y tocar una fila la **selecciona** con casilla, sin propósito en móvil.
- **Deudores** no oculta columnas (casilla, nombre, teléfono, correo, notas, acciones): se desborda. No muestra cuánto debe cada persona. El botón "⋯" mide 32 px.
- **Gastos** no permite editar (solo eliminar); descripción recortada a 180 px.

## Metas, no metas, anti metas

- Meta: barra inferior de navegación en móvil; se llega a Inicio, Deudores y Gastos con un toque.
- Meta: Deudores en móvil como lista de tarjetas con **lo que aún debe** y el **estado del mes**.
- Meta: Gastos en móvil como lista de tarjetas agrupada por día, con **editar** y eliminar.
- Meta: áreas táctiles de al menos 44 px en todo lo nuevo.
- Meta: Préstamos, Tarjetas, Ingresos, auth y diálogos/sheets no se desbordan en 360 px de ancho.
- No meta: rediseñar el escritorio. En `md+` todo sigue igual (barra lateral y tablas).
- No meta: vistas móviles en tarjetas para Préstamos, Tarjetas o Ingresos (solo arreglos de desborde).
- No meta: PWA, modo sin conexión, gestos de deslizar.
- Anti meta: un estado verde ("Pagado") que no se haya comprobado con las cuotas.
- Anti meta: que editar un gasto deje la tarjeta descuadrada respecto al gasto.
- Anti meta: que la barra inferior tape contenido o el botón de guardar de un diálogo.

## Enfoques considerados

1. **Listas móviles propias por pantalla (elegido).** Deudores y Gastos tienen un componente de lista en tarjetas que se muestra `< md`; la tabla queda para `md+`. Cada pantalla muestra justo lo que necesita (saldo y estado del mes; gastos agrupados por día). Costo: dos vistas por pantalla.
2. Modo tarjeta dentro de `DataTable`: comparte paginación y orden, pero la agrupación por día y la paginación de 8 filas no encajan.
3. Solo CSS sobre la tabla: barato, pero no agrega saldo ni estado y deja casilla/doble clic.

Navegación: se eligió **barra inferior** sobre "solo arreglar el menú lateral" porque deja lo más usado a un toque del pulgar.

## Decisiones del dueño

- Prioridad móvil: navegación, Deudores y Gastos.
- Barra inferior de pestañas en móvil.
- Deudores muestra cuánto debe y si ya pagó este mes.
- "Pagado este mes" se calcula **por cuotas**; los atrasos de cualquier mes mandan sobre el estado.
- Gastos se pueden **editar**; en gastos con tarjeta, monto y fecha quedan bloqueados (solo descripción, categoría y quién pagó).
- Listas móviles propias por pantalla.

## Punto de corte

Móvil = `< md` (768 px), el mismo que `useIsMobile` y el panel de la barra lateral. Vistas móviles con `md:hidden`; tablas y barra lateral con `hidden md:…`. `QuickExpenseButton` del encabezado pasa de `sm:inline-flex` a `md:inline-flex` y `QuickExpenseFab` se elimina (lo reemplaza el "+" de la barra).

## Navegación

- Nuevo `BottomNav` (`src/components/layout/bottom-nav.tsx`), fijo abajo, `md:hidden`, fondo `bg-background/95` con borde superior y `padding-bottom: env(safe-area-inset-bottom)`.
- Cinco espacios: **Inicio** (`/dashboard`), **Deudores** (`/debtors`), **+ Gasto** al centro (abre `useNewExpense().onOpen`, color `gadget-expenses`, `aria-label="Registrar gasto"`), **Gastos** (`/expenses`), **Más**.
- Activo con la misma regla de `isPathActive` de `nav-main.tsx` (extraerla a un helper compartido); `aria-current="page"` en la pestaña activa.
- **Más** abre un `Sheet` desde abajo con Préstamos, Tarjetas, Ingresos, cambio de tema y los datos/cierre de sesión de `NavUser`. Se cierra al elegir. Se controla con zustand (convención de sheets). "Más" se marca activo si la ruta actual está dentro de sus secciones.
- La lista de secciones vive en un solo lugar (extraer `navMain` de `app-sidebar.tsx`) para que barra lateral y barra inferior no diverjan.
- `NavMain`: los enlaces llaman `setOpenMobile(false)` (por si el panel lateral se abre en móvil por otro camino).
- En móvil el encabezado oculta `SidebarTrigger` y su separador (`hidden md:flex`); el `AppSidebar` no se renderiza visible en móvil.
- `SidebarInset` (o el contenedor de páginas) recibe `pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0` para que la barra no tape el final.

## Deudores en móvil

### Cálculo (puro, `convex/lib/debtorStatus.ts`)

Entrada: deudores, préstamos, cuotas, `now`, `monthStart`, `monthEnd` (exclusivo). Se consideran préstamos distintos de `CANCELLED` y cuotas distintas de `CANCELLED`. Por deudor:

- `owedCents` = Σ (`amountCents − paidCents`) de sus cuotas (con `max(0, …)`, igual que `buildLoansSummary`).
- `overdueCents` = Σ restante de cuotas no pagadas con `dueDate < now` (cualquier mes).
- `monthDueCents` = Σ restante de cuotas con `monthStart ≤ dueDate < monthEnd`.
- `monthHasInstallments` = existe alguna cuota con `dueDate` en el mes.
- `status`, con esta prioridad:
  1. `OVERDUE` si `overdueCents > 0` → "Vencido $X" (X = `overdueCents`), token `danger`.
  2. `PENDING` si `monthDueCents > 0` → "Falta $X" (X = `monthDueCents`), token `warning`.
  3. `PAID` si `monthHasInstallments` y `monthDueCents = 0` → "Pagado este mes", token `success`.
  4. `NONE` → "Sin cuotas este mes", `muted-foreground`.

Reutiliza la forma de tipos de `convex/lib/home.ts` (`HLoan`, `HInstallment`, `HDebtor`); si conviene, extraer el restante por cuota a un helper común. Pruebas en `tests/` para cada estado, la prioridad de atrasos sobre el mes, préstamos/cuotas canceladas y cuotas en el borde del mes.

### Consulta

`api.debtors.listWithStatus({ now, monthStart, monthEnd })`: sin sesión devuelve `[]`; filtra por `userId`; devuelve cada deudor con sus campos y `owedCents`, `monthDueCents`, `overdueCents`, `status`. El cliente calcula los límites **una vez** con `localMonthBounds`, igual que `use-get-home-summary.ts`. La tabla de escritorio sigue usando `api.debtors.list`.

### Vista

`DebtorsMobileList` (`src/features/debtors/components/`), `md:hidden`:

```text
┌─────────────────────────────────┐
│ Juan Pérez              $4,500  │
│ ● Vencido $750             ⋯    │
└─────────────────────────────────┘
```

- Nombre y `<Money cents={owedCents} />` arriba; estado con punto de color y monto con `<Money />`.
- Tocar la tarjeta abre el sheet de edición existente (`useOpenDebtor`), donde están teléfono, correo y notas.
- "⋯" (44 px) con Editar y Eliminar, el mismo `Actions` con botón más grande.
- Orden: vencidos primero, luego pendientes, pagados y sin cuotas; dentro de cada grupo por nombre.
- Estados de carga (esqueletos) y vacío ("Agrega tu primer deudor").

## Gastos en móvil

### Vista

`ExpensesMobileList` (`src/features/expenses/components/`), `md:hidden`, sobre los mismos `expenses` de `useGetExpenses`:

```text
Hoy                              $1,430
┌─────────────────────────────────┐
│ Súper Walmart          $1,250   │
│ Pagó: Ana · Despensa · 💳 BBVA   │
└─────────────────────────────────┘
```

- Agrupado por día local ("Hoy", "Ayer", "18 dic"), con el total del día. Agrupación como función pura en `src/features/expenses/domain/` con pruebas.
- Tocar un gasto abre el diálogo de **editar**; "⋯" (44 px) con Editar y Eliminar (mismo `useConfirm` de hoy).
- Carga incremental: muestra los 30 más recientes y un botón "Ver más" (+30). La consulta actual trae todo; no se cambia.
- El resto del tablero (resúmenes, gráfica, prorrateo) se queda, revisado para 360 px. Se quita el botón "Nuevo gasto" del encabezado en móvil (lo cubre el "+" de la barra).

### Editar gasto

Regla (análoga a préstamos con pagos):

- **Gasto en efectivo** (sin `cardId`): se editan descripción, monto, categoría, quién pagó y fecha.
- **Gasto con tarjeta**: solo descripción, categoría y quién pagó. **Monto, fecha, tarjeta y meses sin intereses quedan bloqueados** en el formulario y **rechazados en la mutación**. Para corregirlos se elimina y se vuelve a registrar. Motivo: regenerar el cargo puede descuadrar una tarjeta cerrada (solo se cierra con saldo $0), un estado de cuenta ya conciliado con el banco, o cuotas a meses ya cobradas, sin que `api.verification.check` lo detecte.

Backend:

- Mutación `api.expenses.update({ id, description, category, paidByName, amountCents?, date? })`: exige sesión; valida descripción y quién pagó no vacíos y, si vienen, `assertPositiveCents(amountCents)` y fecha finita. Si el gasto tiene `cardId` y `amountCents` o `date` vienen **distintos** de los guardados → `ConvexError("El monto y la fecha de un gasto con tarjeta no se pueden editar; elimínalo y regístralo de nuevo")`. Actualiza `updatedAt`; conserva `currency`, `cardId` y `createdAt`.
- Si el gasto tiene `cardId`, el cargo vinculado (`cardCharges.by_expense`) recibe la nueva `description` con `patch` (sin borrarlo ni regenerar cuotas), para que gasto y cargo no diverjan.
- La decisión "¿se puede cambiar monto/fecha?" como función pura (p. ej. `canEditAmountAndDate(expense)`) con pruebas; la usan la mutación y el formulario.
- `AGENTS.md`: añadir la regla en "Regla de edición" junto a la de préstamos.

Cliente:

- `useEditExpense` (zustand, `{ id, isOpen, onOpen, onClose }`) y `EditExpenseDialog` montado junto a `NewExpenseDialog`, reutilizando `ExpenseForm` con los valores del gasto. Hook de mutación `useUpdateExpense` con la forma estándar `{ mutate, data, error, status, … }`.
- El método de pago **no** pasa por el selector de `ExpenseForm` (que cae en silencio a "Efectivo" si la tarjeta ya no está activa y se oculta sin tarjetas activas): en edición se muestra como texto de solo lectura con el nombre de la tarjeta (aunque esté cerrada) y "a N meses" si aplica, o "Efectivo".
- Con tarjeta, monto y fecha se muestran deshabilitados con la nota "Para cambiar el monto o la fecha, elimina el gasto y regístralo de nuevo".
- Sin celebración al guardar; toast "Gasto actualizado".
- En escritorio, el doble clic de la tabla de gastos abre el mismo diálogo y la columna de acciones gana "Editar".

## Resto de pantallas

- Préstamos, cuotas de un préstamo, Tarjetas (lista y detalle), Ingresos, Inicio y auth: revisar a 360 px y corregir desbordes (contenedores con `overflow-x-auto` donde haya tabla, textos con `truncate`/`break-words`, grids a una columna).
- Diálogos y sheets: contenido con scroll propio, alto máximo de `90dvh`, botón de guardar visible con el teclado abierto; sheets laterales a ancho completo en móvil.
- Formularios: `inputMode="decimal"` en montos y `type`/`autoComplete` correctos para que aparezca el teclado adecuado; tamaño de fuente ≥ 16 px en inputs para evitar el zoom de iOS.

## Documentación

- `docs/design-system.md`: agregar `BottomNav`, quitar `QuickExpenseFab`, anotar el punto de corte `md` y el mínimo de 44 px.
- `AGENTS.md`: regla de "Pagado este mes" por cuotas, regla de edición de gastos con tarjeta, y la existencia de `api.debtors.listWithStatus` y `api.expenses.update`.

## Verificación

- `bun run test`, `bun run lint`, `bunx tsc --noEmit`.
- Pruebas puras nuevas: estado por deudor y agrupación de gastos por día.
- Pruebas de la regla de edición: efectivo edita todo; con tarjeta se rechaza cambiar monto o fecha y se acepta descripción/categoría/quién pagó.
- Revisión manual con Playwright a 360×800 y 390×844: navegación, cierre del "Más", Deudores, Gastos (editar con y sin tarjeta), y que `api.verification.check` siga en verde tras editar un gasto con tarjeta.

## Llamadas del constructor

- Íconos de la barra (lucide, los mismos del menú lateral).
- Animaciones ≤ 300 ms y con `motion-safe:`.
- Texto exacto de estados vacíos y de carga.
