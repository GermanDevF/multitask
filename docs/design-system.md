# Sistema de diseño

Concepto: una **cuadrícula bento de gadgets**, oscura por defecto (el tema claro se deriva de la misma identidad). La calidez está en el tono y los detalles (saludo, microcopy en segunda persona, esquinas generosas, sombras con color del gadget), no en caricaturas: nada infantil.

## Tokens

Definidos en `src/app/globals.css` y expuestos como utilidades Tailwind (`bg-gadget-loans`, `text-success`, `text-danger`...). Cada token tiene su `-foreground`. Radio base: `--radius` = 1rem.

| Token | Uso | Referencia (oscuro) |
| --- | --- | --- |
| `--background` | Fondo de la app | `#12141c` |
| `--card` | Superficies | `#1b1e2a` |
| `--border` | Bordes | `#2a2f42` |
| `--gadget-loans` | Gadget préstamos/deudores | índigo `#5b5bf7` → violeta `#8b5cf6` (gradiente) |
| `--gadget-expenses` | Gadget gastos | `#1f6f5c` |
| `--success` | Pagado, cuadra | texto `#7ee2a8` |
| `--warning` | Por vencer | ámbar |
| `--danger` | Vencido, no cuadra | naranja quemado `#b4532a` |
| `--info` | Neutral destacado | azul |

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
- `<VerifiedBadge />`: "● cuentas verificadas" (success) o "algo no cuadra" (danger), con popover que lista los problemas. Lee `api.verification.check`; nunca muestra verde sin comprobar.
- `<CalcBreakdown title rows={[{ label, cents }]} totalLabel>trigger</CalcBreakdown>`: popover "ver cálculo" con las filas y su suma.

Próximamente (plan 2): `QuickExpenseButton`, `Celebration`.

## Sí / No

- No: `text-red-600`, `bg-green-500`, `text-yellow-*`. Sí: `text-danger`, `bg-success`, `text-warning`.
- No: `` `$${(cents / 100).toFixed(2)}` ``. Sí: `<Money cents={cents} />` o `formatMXN(cents)`.
- No: sumar dinero con decimales. Sí: centavos enteros.
- No: números sin `tabular-nums`. Sí: `<Money />`.
- No: animaciones sin respetar `prefers-reduced-motion`.
- No: indicar "verificado" sin comprobarlo. Sí: `VerifiedBadge` con `api.verification.check`.
- No: selector de moneda ni opción de interés. Sí: solo MXN, sin interés.
- No: quitar los `aria-*` existentes. Sí: mantenerlos y cuidar contraste AA.
