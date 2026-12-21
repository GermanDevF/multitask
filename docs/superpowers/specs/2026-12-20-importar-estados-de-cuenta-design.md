# Importar estados de cuenta de tarjetas: diseño

## Intención

Que "lo que debes" en la app sea lo mismo que dice el banco, para confiar en los cálculos. Adjuntas el PDF del estado de cuenta de una tarjeta: si la tarjeta no existe se crea prellenada; si existe, se compara su saldo con el del banco y se proponen los movimientos que faltan, que tú confirmas.

## Metas y no metas

- Meta: cuadrar el saldo de cada tarjeta contra su estado de cuenta.
- Meta: Nu y Rappi ahora; Mercado Pago (tarjeta de crédito) cuando haya un estado de muestra. El PDF de Mercado Pago revisado es de la cuenta, no de una tarjeta, y queda fuera.
- No meta: crear o modificar gastos del hogar. Las compras que falten se proponen como **cargos de la tarjeta sin gasto**.
- Anti meta: subir el PDF a un servidor (trae RFC, CLABE y dirección).
- Anti meta: guardar algo sin que el usuario lo confirme.

## Enfoques considerados

1. **Leer el PDF en el navegador con `unpdf` (elegido).** El PDF no sale de la computadora; un lector por banco y la comparación como funciones puras con pruebas; una mutación guarda lo confirmado.
2. Subir el PDF a Convex y leerlo en una acción: centraliza, pero sube datos personales y es más difícil de probar.
3. Pegar texto o CSV: más simple de programar, pero quita las ganas de usarlo.

## Hallazgos de los PDF

- Nu y Rappi usan el mismo resumen regulado (corte, fecha límite, pago para no generar intereses, saldo a meses, límite, intereses, IVA, pagos y abonos). Movimientos con `+$` cargos y `-$` pagos. Fechas: Nu `19 NOV 2026`, Rappi `2026-11-10`.
- Nu muestra "Saldo deudor total $0.00" aunque se deben $4,585.09: la deuda total del banco se calcula siempre como **pago para no generar intereses + saldo a meses**.
- Rappi tiene compras a meses con intereses ("3 de 9"). La app no calcula intereses: el interés del periodo viene del estado como cargo `INTEREST`.

## Modelo de datos

- `cards`: `issuer?` (`NU`, `RAPPI`, `MERCADO_PAGO`, `OTHER`) y `last4?` para reconocer la tarjeta.
- `cardCharges.kind` agrega `ADJUSTMENT`. Cargos y pagos creados desde un estado guardan `statementId?`.
- Diferencia a favor: `cardPayments` con nota "Ajuste por estado de cuenta".
- Tabla `cardStatements` (índice `by_card_closing`): cardId, issuer, closingDate, dueDate, periodStart, `noInterestPaymentCents`, `msiBalanceCents`, `totalDebtCents`, `creditLimitCents?`, `appliedAt`, currency. El mismo corte no se aplica dos veces.

## Comparación

- Saldo de la app al corte (movimientos hasta `closingDate`, todas las cuotas MSI de esos cargos) contra `totalDebtCents`.
- Cada pago y compra del estado se empareja con un registro existente: monto exacto, fecha a ±3 días, cada registro una sola vez. Las compras se buscan en cargos y en gastos de esa tarjeta.
- Sugerencias: pagos, compras (cargo sin gasto), intereses + IVA, comisiones y un ajuste por lo que no se explique (positivo o negativo). Todas preseleccionadas; se muestra el saldo resultante.

## Pantalla

- "Adjuntar estado de cuenta" en `/cards` y en el detalle. Diálogo con zustand.
- Revisión: Banco dice / App dice / Diferencia, sugerencias con casillas, "Así quedaría tu saldo", botón "Cuadrar tarjeta".
- Tarjeta no encontrada: se ofrece darla de alta con los datos del estado (días de corte y pago, límite, deuda del último estado, compras a meses en curso) y el corte queda registrado.

## Decisiones de quien implementa

- Compras a meses con intereses de Rappi: se registran como compras a meses por el saldo pendiente y los pagos restantes; el interés de cada periodo se toma del estado.
- Tolerancia de ±3 días ajustable.
- Pruebas con fixtures de texto anonimizados; los PDF siguen fuera de git.
