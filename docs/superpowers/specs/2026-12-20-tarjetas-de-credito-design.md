# Gadget "Tarjetas de crédito" — Diseño

Fecha: 2026-12-20 · Estado: borrador para aprobación

## Intención

La app ya lleva lo que **te deben** (préstamos) y lo que **sale** (gastos). Falta lo que **tú debes**. El dueño (único usuario) quiere dar de alta sus tarjetas de crédito activas y llevar ahí su deuda, conectada con los gastos que ya registra, para saber cada mes **cuánto pagar y antes de qué fecha** sin generar intereses.

Sigue las dos metas de la app: **confianza en los cálculos** (los números de la tarjeta salen solo de lo registrado y cuadran solos) y **ganas de registrar** (pagar con tarjeta no agrega pasos obligatorios al gasto rápido).

## Objetivos

- Alta de tarjetas con día de corte, día límite de pago y límite de crédito opcional.
- Un gasto puede marcarse "pagado con tarjeta X"; el saldo de la tarjeta sube solo.
- Compras a **meses sin intereses (MSI)**: la compra se reparte en cuotas mensuales al centavo.
- Por tarjeta y por periodo: "paga $X antes del D para no generar intereses", con estado pagado / pendiente / vencido.
- Pagos a la tarjeta que bajan el saldo y **no** cuentan como gasto.
- Cargos manuales de intereses y comisiones.
- Tarjetas que ya traen deuda al darse de alta.
- Gadget en el inicio y verificación de invariantes de tarjetas.

## No objetivos

- Ingresos (siguiente proyecto, se diseña aparte).
- Calcular intereses, pago mínimo o CAT.
- Importar estados de cuenta o conectar con bancos.
- Notificaciones push, correo o WhatsApp.
- Tarjetas de débito, de otras personas, o en otra moneda (solo MXN).
- Historial congelado de estados de cuenta (se calculan al vuelo; ver Enfoques).

## Anti-objetivos (sería un fracaso aunque funcione)

- Un saldo o "monto a pagar" que no cuadre con lo registrado sin poder ver por qué. Todo monto de la tarjeta debe poder abrirse en su desglose (`CalcBreakdown`).
- Que registrar un gasto sea más lento: elegir tarjeta es opcional y no agrega pasos al flujo de efectivo.
- Montos estimados o inventados por la app (intereses calculados, proyecciones).
- Que un pago a la tarjeta infle los gastos del mes.

## Restricciones

- Reglas existentes de `AGENTS.md`: centavos enteros, fechas en ms, solo MXN, `formatMXN` / `<Money />`, solo tokens de diseño, `assertPositiveCents` en mutaciones.
- Las cuotas MSI se reparten **solo** con `splitPrincipal` de `convex/lib/schedule.ts`.
- **Convex corre en UTC.** Los cortes son en hora local, así que la asignación de movimientos a periodos **no** se calcula en el servidor (mismo problema resuelto en el inicio con `localMonthBounds`).
- Los gastos hoy solo se crean y borran (`expenses.create`, `expenses.remove`); no hay edición. Los gastos no tienen `userId`; las tablas nuevas sí lo llevan (como préstamos).
- Nueva tabla de diseño: el gadget recibe su token `--gadget-cards` (leer `docs/design-system.md`).

## Enfoques considerados

1. **Tablas nuevas y estado de cuenta calculado al vuelo.** *(elegido)* Tablas para tarjetas, cargos, cuotas MSI y pagos; los gastos ganan un `cardId` opcional. Lo que toca pagar cada periodo se calcula con las fechas de corte, como hoy se calcula "vencida". Corregir un registro viejo recalcula todo y sigue cuadrando; la verificación lo revisa.
2. **Guardar un estado de cuenta en cada corte.** Historial fijo, pero se descuadra si editas algo viejo y exige una tarea programada que choca con UTC vs. hora local.
3. **Reusar las tablas de préstamos.** Menos código, pero mezcla lo que te deben con lo que debes y rompe glosario, invariantes y totales del inicio.

Se eligió el 1 porque es el único que mantiene los cálculos confiables cuando se corrige algo y reusa el reparto de cuotas existente.

## Decisiones del dueño

- Empezar por tarjetas; ingresos después.
- Opción "gasto y deuda a la vez" **con MSI**.
- Una compra a MSI cuenta **completa en gastos el día de la compra**; la tarjeta muestra las cuotas mensuales.
- Cada tarjeta tiene **día de corte y día límite de pago**; la app calcula el monto para no generar intereses y marca vencidos.
- La app **no calcula intereses**; intereses y comisiones se capturan a mano como cargo (sube el saldo, no es gasto).
- Enfoque 1.

## Diseño

### 1. Glosario (se agrega a `AGENTS.md`)

- **Tarjeta**: tarjeta de crédito propia con día de corte y día límite de pago.
- **Cargo**: lo que sube la deuda de una tarjeta: compra (de contado o a MSI), interés, comisión o saldo inicial.
- **Cuota MSI**: parte mensual de una compra a meses sin intereses.
- **Periodo / estado de cuenta**: movimientos entre dos cortes; se **calcula**, no se guarda.
- **Pago a tarjeta**: abono que baja la deuda; no es gasto.

### 2. Datos (Convex)

Nuevas tablas, todas con `userId`, `createdAt`, `updatedAt`, índice `by_user` y los índices por tarjeta que se necesiten:

- **`cards`**: `name`, `closingDay` (1–31), `dueDay` (1–31), `creditLimitCents?`, `status` (`ACTIVE` | `CLOSED`), `notes?`, `currency: "MXN"`.
- **`cardCharges`**: `cardId`, `kind` (`PURCHASE` | `INTEREST` | `FEE` | `OPENING_BALANCE`), `description`, `amountCents`, `date`, `expenseId?`, `msiMonths?` (ausente = contado), `currency: "MXN"`.
- **`cardInstallments`**: `cardId`, `chargeId`, `number` (1..n), `amountCents`, `billedBeforeTracking` (boolean). **No** guarda fecha: su periodo se deriva (sección 3).
- **`cardPayments`**: `cardId`, `amountCents`, `date`, `notes?`, `currency: "MXN"`.
- **`expenses`**: nuevo campo opcional `cardId?`. Los gastos existentes no cambian.

No se guarda ningún saldo: todo se deriva de cargos, cuotas y pagos.

### 3. Cálculo del estado de cuenta (lógica pura, en el cliente)

Funciones puras en `src/features/cards/domain/` con pruebas en `tests/`. La query de Convex devuelve datos crudos de la tarjeta; el cliente asigna a periodos con fechas **locales**.

- **Corte**: día `closingDay` de cada mes a las 23:59:59.999 local; si el mes no tiene ese día, el último día del mes (como `dueDateFor`).
- **Periodo k**: del corte anterior (exclusivo) al corte k (inclusivo).
- **Fecha límite** del periodo: la siguiente ocurrencia de `dueDay` después del corte, con el mismo ajuste de fin de mes.
- **Monto para no generar intereses** del periodo = cargos de contado (`PURCHASE` sin MSI, `INTEREST`, `FEE`, `OPENING_BALANCE`) con fecha en el periodo + cuotas MSI que caen en el periodo.
- **Cuota MSI n** de una compra cae en el periodo que contiene la compra + (n − 1) periodos. Las cuotas con `billedBeforeTracking` se excluyen de saldo y periodos.
- **Pagos**: se aplican en orden a los periodos más antiguos con monto pendiente (FIFO), primero los ya cortados y después el periodo en curso; lo que sobre es saldo a favor. Un periodo cortado es **pagado** si quedó cubierto, **vencido** si no y ya pasó su fecha límite, **pendiente** si no. El periodo que aún no corta se muestra como **en curso**, con su monto acumulado hasta hoy. *(Decisión del diseñador.)*
- **Próximo pago**: el periodo cortado más antiguo que no esté pagado (monto pendiente y fecha límite). Si no hay ninguno, se muestra "Al corriente" y el periodo en curso con su fecha de corte. *(Decisión del diseñador.)*
- **Saldo total** = cargos de contado + cuotas MSI no `billedBeforeTracking` − pagos. Si es negativo se muestra como **saldo a favor** y se descuenta de los siguientes periodos.
- **Crédito disponible** (si hay límite) = límite − saldo total.
- Cada monto expone su desglose para `CalcBreakdown`.

### 4. Gastos con tarjeta

- El formulario de gasto (y el gasto rápido) agrega **"¿Cómo pagaste?"**: "Efectivo / débito" (por defecto) o una tarjeta activa. Si elige tarjeta: **"¿A meses?"** con "De contado" (por defecto), 3, 6, 9, 12, 18 o 24 meses.
- El gasto rápido recuerda el último método de pago igual que recuerda la categoría, y lo muestra visible antes de guardar.
- `expenses.create` recibe `cardId?` y `msiMonths?`. En la misma mutación inserta el gasto y su `cardCharge` (`PURCHASE`, mismo monto y fecha, `expenseId`) y, si hay MSI, sus cuotas con `splitPrincipal(amountCents, msiMonths)`.
- El gasto cuenta completo en el mes de la compra (totales, racha y comparación no cambian).
- `expenses.remove` borra también el cargo y sus cuotas. Si eso deja pagos de más, aparece como saldo a favor.
- Un gasto prorrateado entre personas sube la tarjeta por el **total**; `paidByName` y el prorrateo no cambian.
- **Toda compra con tarjeta se registra como gasto** (único camino). Intereses, comisiones y saldo inicial se registran directo en la tarjeta y no son gasto.

### 5. Pantallas

- **`/cards`**: lista de tarjetas con saldo, próximo pago (monto y fecha) y estado; botón para agregar.
- **Detalle de tarjeta**: periodo actual y siguientes con su monto y estado, periodos anteriores, compras a MSI con cuotas restantes, botones "Registrar pago" y "Agregar cargo" (interés o comisión), editar y cerrar tarjeta.
- **Alta de tarjeta**: nombre, día de corte, día de pago, límite opcional y, opcionalmente, deuda que ya trae *(decisión del diseñador)*:
  - **"Lo que debes del último estado de cuenta"** (aún sin pagar, ya incluye la cuota MSI de ese corte): cargo `OPENING_BALANCE` fechado en el **último corte**, así cae en el periodo ya cortado con su fecha límite real.
  - **"Compras de contado desde el último corte"**: cargo `OPENING_BALANCE` fechado al alta (periodo en curso).
  - **Compras a MSI en curso**: descripción, monto original, meses y cuotas ya facturadas k (contando el último estado de cuenta). Se crea el cargo `PURCHASE` con todas sus cuotas; las k primeras con `billedBeforeTracking: true`. La fecha del cargo se fija en el periodo que queda k periodos antes del periodo en curso, para que la cuota k+1 caiga en el periodo en curso. No crean gasto.
- **Corregir movimientos** *(decisión del diseñador)*: pagos, cargos manuales (`INTEREST`, `FEE`, `OPENING_BALANCE`) y compras a MSI en curso sin gasto se pueden **borrar** (no editar, igual que los gastos) desde el detalle; borrar un cargo borra sus cuotas. Las compras ligadas a un gasto se corrigen borrando el gasto.
- **Editar tarjeta**: nombre, días, límite y notas. Cambiar los días recalcula todos los periodos (se avisa en el formulario).
- **Cerrar tarjeta**: solo con saldo 0; pasa a `CLOSED` y deja de ofrecerse en gastos. No se borran tarjetas con movimientos.
- Sheets y diálogos con zustand; hooks de mutación con la forma estándar.

### 6. Inicio

- Nuevo `GadgetTile` "Tarjetas": total que debes, próximo pago (monto, fecha y tarjeta) y periodos vencidos destacados con enlace al detalle.
- El cálculo usa la misma lógica pura del cliente (sección 3).

### 7. Verificación

`findIssues` (o una función hermana en `convex/lib/`) agrega invariantes de tarjetas, revisados por `api.verification.check`; cada problema incluye el nombre de la tarjeta:

1. Cargo con `msiMonths`: tiene exactamente `msiMonths` cuotas, numeradas 1..n, que suman `amountCents`.
2. Cargo sin `msiMonths`: no tiene cuotas.
3. Cargo con `expenseId`: el gasto existe, tiene el mismo monto, fecha y `cardId`. Todo gasto con `cardId` tiene exactamente un cargo.
4. Montos de cargos, cuotas y pagos: enteros > 0.

Los invariantes se agregan a la sección "Invariantes" de `AGENTS.md`.

### Fases

1. Esquema, lógica pura del estado de cuenta y pruebas.
2. Tarjetas: alta (con deuda existente), edición, cierre, pagos y cargos.
3. Gastos con tarjeta y MSI.
4. Gadget en el inicio y verificación.
5. Documentación: `AGENTS.md` (glosario, invariantes, reglas) y `docs/design-system.md` (token del gadget).

## Lo que queda al constructor

- Valor del token `--gadget-cards` (contraste AA en ambos temas).
- Nombres exactos de queries y mutaciones, e índices.
- Cuántos periodos pasados y futuros muestra el detalle.
- Disposición de las pantallas y redacción del microcopy.
- Si el desglose de la verificación de tarjetas vive en `verification.ts` o en un módulo propio de `convex/lib/`.
