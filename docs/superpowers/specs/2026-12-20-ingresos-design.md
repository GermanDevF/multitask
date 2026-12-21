# Ingresos: diseño

## Intención

Saber **cuánto me entró vs. cuánto gasté este mes**: lo que me queda o me falta. Es la pieza que faltaba junto a gastos, préstamos y tarjetas.

## Metas y no metas

- Meta: registrar ingresos a mano tan rápido como un gasto.
- Meta: los ingresos fijos quincenales (día 15 y último día del mes) se proponen en su fecha para registrarlos con un clic; el monto se puede editar.
- Meta: los abonos de préstamos cuentan como ingreso automáticamente ("Cobros de préstamos"), sin capturarlos dos veces.
- Meta: balance del mes en el inicio, con su desglose (`CalcBreakdown`).
- No meta: presupuestos, proyecciones o ingresos en otra moneda.
- No meta: otras frecuencias (mensual, semanal); el esquema las admite después.
- Anti meta: registrar un ingreso que no pasó (nada se crea solo).
- Anti meta: que un cobro de préstamo se cuente dos veces.

## Enfoques considerados

1. **Ingresos fijos como plantilla; lo pendiente se calcula en el cliente (elegido).** El cliente calcula las quincenas del mes en hora local y muestra como pendiente cada una que no tenga ingreso registrado ni esté omitida.
2. Tarea programada que crea las quincenas: choca con UTC en Convex y registraría dinero que quizá no llegó.
3. Solo "repetir el último ingreso": no recuerda nada.

## Decisiones del dueño

- Meta: entró vs. gastado del mes.
- Abonos de préstamos = ingreso automático.
- Ingresos fijos propuestos en su fecha, frecuencia quincenal.
- El balance resta **todos** los gastos del hogar del mes.

## Modelo de datos

- `incomes`: userId, description, amountCents, currency `MXN`, category (`SALARY`, `SALES`, `REFUND`, `OTHER`), date, `sourceId?`, `occurrenceKey?` (`"2026-12-15"`), createdAt, updatedAt. Índices `by_user_date`, `by_source_occurrence`.
- `incomeSources`: userId, name, amountCents, category, frequency (`BIWEEKLY`), startDate, active, skippedOccurrences. Índice `by_user`.
- Los cobros de préstamos se leen al vuelo de `payments` (`by_user_paymentDate`); no se copian.

## Cálculos

- Quincenas: día 15 y último día del mes, hora local. Pendiente = ya llegó (fecha ≤ hoy), es del mes en curso, la fuente estaba activa desde `startDate`, sin ingreso con la misma `sourceId` + `occurrenceKey` y no omitida.
- Balance = ingresos del mes + cobros de préstamos del mes − gastos del hogar del mes. Los gastos a meses cuentan completos el día de la compra; los pagos a tarjetas no son gasto. Mes `[monthStart, monthEnd)` calculado en el cliente con `localMonthBounds`.

## Invariantes nuevas (`api.verification.check`)

- No hay dos ingresos con la misma `sourceId` + `occurrenceKey`.
- Todo `amountCents` de ingreso es entero > 0.

## Llamadas del constructor

- Categorías: Sueldo, Ventas, Reembolso, Otro.
- Fin de semana: la quincena se propone en su fecha; el usuario ajusta la fecha al registrar.
- Quincenas no registradas de meses pasados ya no se proponen.
- Archivar una fuente no borra sus ingresos.
