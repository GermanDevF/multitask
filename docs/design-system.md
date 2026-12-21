# Sistema de diseño

Concepto: una **cuadrícula bento de gadgets**, oscura por defecto (el tema claro se deriva de la misma identidad). La calidez está en el tono y los detalles (saludo, microcopy en segunda persona, esquinas generosas, sombras con color del gadget), no en caricaturas: nada infantil.

## Tokens

Definidos en `src/app/globals.css` y expuestos como utilidades Tailwind (`bg-gadget-loans`, `text-success`, `text-danger`...). Cada token tiene su `-foreground`. Radio base: `--radius` = 1rem.

| Token | Uso | Oscuro | Claro |
| --- | --- | --- | --- |
| `--background` | Fondo de la app | `#12141c` | `#f6f3ee` |
| `--card` | Superficies | `#1b1e2a` | `#ffffff` |
| `--border` | Bordes | `#2a2f42` | `#ddd7cc` |
| `--primary` | Acción principal | `#5b5bf7` | `#4b4bd6` |
| `--destructive` | Fondo de acciones destructivas | `#b4532a` | `#b4532a` |
| `--gadget-loans` | Gadget préstamos/deudores (inicio del gradiente y fondo base de `GadgetTile`) | `#5b5bf7` (4.90:1 con blanco) | `#5b5bf7` |
| `--gadget-loans-end` | Fin del gradiente de préstamos | `#7c4ddb` (5.33:1 con blanco) | `#7c4ddb` |
| `--gadget-expenses` | Gadget gastos | `#1f6f5c` | `#1f6f5c` |
| `--gadget-expenses-foreground` | Texto sobre `--gadget-expenses` (también botón de gasto, "+" de `BottomNav` y celebración) | `#ffffff` | `#ffffff` |
| `--gadget-cards` | Gadget tarjetas de crédito (tile del inicio, tarjetas de `/cards`, resumen del detalle) | `#9b3d6b` (6.4:1 con blanco) | `#9b3d6b` |
| `--gadget-cards-foreground` | Texto sobre `--gadget-cards` | `#ffffff` | `#ffffff` |
| `--gadget-incomes` | Gadget ingresos (tile "Balance del mes", resumen de `/incomes`) | `#1d5f9e` (6.6:1 con blanco) | `#1d5f9e` |
| `--gadget-incomes-foreground` | Texto sobre `--gadget-incomes` | `#ffffff` | `#ffffff` |
| `--gadget-overdue` | Fondo de la tarjeta de vencido (variante `overdue` de `GadgetTile`) | `#b4532a` | `#b4532a` |
| `--gadget-overdue-foreground` | Texto sobre `--gadget-overdue` | `#ffffff` | `#ffffff` |
| `--gadget-neutral` | Fondo de tarjetas neutras (variante `neutral`) | `#1b1e2a` | `#ffffff` |
| `--gadget-neutral-foreground` | Texto sobre `--gadget-neutral` | `#e8eaf2` | `#1d2030` |
| `--success` | Pagado, cuadra | `#7ee2a8` | `#1b7a4a` |
| `--warning` | Por vencer | `#ffb27a` (fg `#3a2414`) | `#9a4a0a` |
| `--danger` | Vencido, no cuadra | `#ff9a73` | `#b4532a` |
| `--info` | Neutral destacado | `#7cc4ff` | `#1d62b8` |

Los tokens de estado (`success`, `warning`, `danger`, `info`) sirven a la vez como fondo (con su `-foreground`) y como color de texto sobre `--background`/`--card`: por eso son claros en oscuro y oscuros en claro (contraste AA 4.5:1 en ambos usos). Para un fondo naranja quemado "cálido" en oscuro usa `bg-destructive`; `--danger` en oscuro es un tono claro legible.
Cada gadget nuevo recibe su propio token `--gadget-<nombre>`. Los valores finales deben cumplir contraste AA en ambos temas.

## Semántica de estados

- `success`: pagado / las cuentas cuadran.
- `warning`: por vencer.
- `danger`: vencido / algo no cuadra.
- `info`: neutral destacado.

## Números

- Siempre `tabular-nums`; montos grandes y con peso.
- Dinero en centavos enteros; formatear solo con `formatMXN(cents)` (`src/lib/money.ts`) o `<Money />`. No crear otras funciones de formato.

## Movimiento

- Transiciones ≤ 300 ms (entrada y hover); celebración breve al guardar.
- Todo se desactiva con `prefers-reduced-motion`.
- Nada de animación que estorbe o retrase registrar un gasto.

## Móvil

- Punto de corte: móvil = `< md` (768 px). En `md+` se usan barra lateral, tablas y `QuickExpenseButton`; en móvil, `BottomNav` y listas de tarjetas.
- Áreas táctiles nuevas ≥ 44 px (`size-11` / `min-h-11`).
- `SidebarInset` deja `pb-[calc(4.5rem+env(safe-area-inset-bottom))]` en móvil para no quedar bajo `BottomNav`.
- `DialogContent` tiene `max-h-[90dvh]` con scroll; `SheetContent` lateral ocupa todo el ancho en móvil y hace scroll.

## Componentes base

En `src/components/gadgets/`:

- `formatMXN(cents: number): string` (en `src/lib/money.ts`): único formateador de dinero.
- `<Money cents size? className? />`: monto formateado, siempre `tabular-nums`. `size`: `"sm" | "md" | "lg" | "xl"`.
- `<GadgetTile gadget title href? span? className?>children</GadgetTile>`: bloque de la cuadrícula. `gadget`: `"loans" | "expenses" | "cards" | "overdue" | "neutral"` (fondo del token correspondiente; `neutral` lleva borde). `span`: `1 | 2` columnas. `className` opcional se fusiona al final con `cn`. Con `href` es un enlace con hover/foco; sin él, una `section`.
- `<VerifiedBadge />`: "● cuentas verificadas" (success) o "algo no cuadra" (danger), con popover que lista los problemas (cada uno enlaza a su `href`: detalle del préstamo o de la tarjeta). Lee `api.verification.check`; nunca muestra verde sin comprobar: sin sesión (`null`) no muestra nada.
- `<HeaderVerifiedBadge />`: versión del encabezado (`site-header-dashboard.tsx`); devuelve `null` en `/dashboard` porque el saludo del inicio ya muestra `VerifiedBadge`.
- `<CalcBreakdown title rows={[{ label, cents }]} totalLabel>trigger</CalcBreakdown>`: popover "ver cálculo" con las filas y su suma.

- `<QuickExpenseButton />` (`quick-expense-button.tsx`, sin props; encabezado, visible desde `md`) y el botón central "+" de `BottomNav` (`aria-label="Registrar gasto"`): ambos llaman a `useNewExpense().onOpen` y abren el diálogo global de gasto, que recuerda la última categoría y persona.
- `<BottomNav />` (`src/components/layout/bottom-nav.tsx`, sin props; solo `< md`, fija abajo, respeta `safe-area-inset-bottom`): Inicio, Deudores, "+" de gasto, Gastos y "Más". Las secciones salen de `NAV_ITEMS`/`MORE_ITEMS` (`nav-items.ts`, con `isPathActive`); "Más" se marca activo si la ruta está en `MORE_ITEMS`.
- `<MoreSheet />` (`more-sheet.tsx`, sin props): sheet inferior con `MORE_ITEMS`, tema y cerrar sesión. Se abre con `useMoreSheet` (zustand, `src/hooks/use-more-sheet.ts`).
- `<DebtorsMobileList />` (`src/features/debtors/components/`): tarjetas con saldo y estado del mes (vencido, falta, pagado este mes, sin cuotas) desde `api.debtors.listWithStatus`.
- `<ExpensesMobileList expenses isLoading />` (`src/features/expenses/components/`): gastos agrupados por día (`groupExpensesByDay`, `domain/by-day.ts`; "Hoy", "Ayer") con total por día, de 30 en 30 con "Ver más"; tocar uno abre `EditExpenseDialog`.
- `celebrate({ amountCents, streakDays })` (`celebration.tsx`): toast de sonner "¡Listo! <Money/> guardado" y, con racha ≥ 2, "llevas N días seguidos". Dura 4 s; animación `motion-safe:` de 300 ms. La racha sale de `currentStreak` en `src/features/expenses/domain/habits.ts`.

## Prueba guardián

`tests/design/no-raw-colors.test.ts` recorre `src/**/*.tsx` y falla si una línea contiene `(red|green|yellow|emerald|amber|blue|orange|purple|pink|indigo|violet|sky|teal|lime|rose|cyan|fuchsia)-\d{2,3}`. Si falla, sustituye por un token; no se añaden excepciones. Al añadir un token nuevo, regístralo en `globals.css` (`:root`, `.dark` y `@theme inline`) y en la tabla de arriba.

## Sí / No

- No: `text-red-600`, `bg-green-500`, `text-yellow-*`. Sí: `text-danger`, `bg-success`, `text-warning`.
- No: `` `$${(cents / 100).toFixed(2)}` ``. Sí: `<Money cents={cents} />` o `formatMXN(cents)`.
- No: sumar dinero con decimales. Sí: centavos enteros.
- No: números sin `tabular-nums`. Sí: `<Money />`.
- No: animaciones sin respetar `prefers-reduced-motion`.
- No: indicar "verificado" sin comprobarlo. Sí: `VerifiedBadge` con `api.verification.check`.
- No: selector de moneda ni opción de interés. Sí: solo MXN, sin interés.
- No: quitar los `aria-*` existentes. Sí: mantenerlos y cuidar contraste AA.
