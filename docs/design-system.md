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

## Componentes base

En `src/components/gadgets/`:

- `formatMXN(cents: number): string` (en `src/lib/money.ts`): único formateador de dinero.
- `<Money cents size? className? />`: monto formateado, siempre `tabular-nums`. `size`: `"sm" | "md" | "lg" | "xl"`.
- `<GadgetTile gadget title href? span?>children</GadgetTile>`: bloque de la cuadrícula. `gadget`: `"loans" | "expenses"` (fondo del token del gadget). `span`: `1 | 2` columnas.
- `<VerifiedBadge />`: "● cuentas verificadas" (success) o "algo no cuadra" (danger), con popover que lista los problemas (cada uno enlaza al detalle del préstamo). Lee `api.verification.check`; nunca muestra verde sin comprobar: sin sesión (`null`) no muestra nada.
- `<CalcBreakdown title rows={[{ label, cents }]} totalLabel>trigger</CalcBreakdown>`: popover "ver cálculo" con las filas y su suma.

- `<QuickExpenseButton />` (encabezado, sm+) y `<QuickExpenseFab />` (flotante en móvil, `aria-label="Registrar gasto"`): abren el diálogo global de gasto con la última categoría y persona recordadas.
- `celebrate({ amountCents, streakDays })`: toast de sonner "Gasto registrado" + monto y, con racha ≥ 2, "Racha: N días". Animación `motion-safe:` de 300 ms.

## Sí / No

- No: `text-red-600`, `bg-green-500`, `text-yellow-*`. Sí: `text-danger`, `bg-success`, `text-warning`.
- No: `` `$${(cents / 100).toFixed(2)}` ``. Sí: `<Money cents={cents} />` o `formatMXN(cents)`.
- No: sumar dinero con decimales. Sí: centavos enteros.
- No: números sin `tabular-nums`. Sí: `<Money />`.
- No: animaciones sin respetar `prefers-reduced-motion`.
- No: indicar "verificado" sin comprobarlo. Sí: `VerifiedBadge` con `api.verification.check`.
- No: selector de moneda ni opción de interés. Sí: solo MXN, sin interés.
- No: quitar los `aria-*` existentes. Sí: mantenerlos y cuidar contraste AA.
