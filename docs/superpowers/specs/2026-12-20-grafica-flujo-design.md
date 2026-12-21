# Gráfica de flujo mensual: diseño

## Intención

Entender de un vistazo, en el inicio, el flujo de los **últimos 6 meses**: cuánto entró, cuánto se gastó y cuánto quedó cada mes.

## Decisiones del dueño

- La gráfica contesta "mi flujo mes a mes" (no categorías ni deudas).
- Periodo fijo: últimos 6 meses, incluido el mes en curso.

## Enfoques considerados

1. **Query que suma por mes con límites calculados en el cliente (elegido).** Respeta la regla de meses locales (Convex corre en UTC) y solo viajan 6 totales.
2. Traer todos los movimientos al cliente: no hay queries de listado de ingresos y abonos, y bajaría mucho dato.

## Diseño

- Por mes: barra "Entró" apilada (Ingresos + Cobros de préstamos), barra "Gastaste" (gastos del hogar) y línea "Te quedó" (puede ser negativa).
- Misma regla que `buildMonthBalance`: el mes en curso cuadra con el tile "Balance del mes".
- `lastMonthsBounds(now, 6)` (cliente) da 7 límites; `incomes.flow({ boundaries })` devuelve los totales por mes con `buildMonthlyFlow` (puro, `convex/lib/incomes.ts`). Sin sesión, `null`.
- Recuadro al pasar el cursor con el desglose (`formatMXN`); mes actual marcado "(en curso)"; mensaje si no hay datos.
- Colores solo con tokens (`--gadget-incomes`, `--gadget-expenses`, `--foreground`). Accesible con `role="img"`, `aria-label` y tabla `sr-only`.
