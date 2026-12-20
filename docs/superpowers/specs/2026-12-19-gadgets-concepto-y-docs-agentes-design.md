# Concepto "gadgets" y documentación para agentes — Diseño

Fecha: 2026-12-19 · Estado: borrador para aprobación

## Intención

La app (Next.js 16 + Convex + shadcn/Tailwind 4) hoy registra deudores, préstamos con cuotas y gastos del hogar, pero se ve plana y sin concepto, y su documentación (`README.md`, `AGENTS.md`, `CLAUDE.md`) es la generada por defecto. Los agentes de IA que trabajan en el proyecto no tienen guía de dominio ni de diseño, así que improvisan colores, patrones y cálculos.

El dueño (único usuario) quiere convertirla en una **caja de herramientas de finanzas personales**: gadgets que le ayuden a administrar gastos y deudas. Al abrirla quiere sentir dos cosas:

1. **Seguridad de que todos los cálculos están correctos.**
2. **Ganas de registrar gastos.**

## Objetivos

- Documentación real que cualquier agente lea antes de tocar el código: dominio, reglas de dinero, convenciones y reglas de diseño.
- Un sistema de diseño con identidad propia (dirección "C con calidez", abajo) aplicado a todas las pantallas.
- Confianza visible: la app muestra cómo calcula y avisa si algo no cuadra.
- Registrar un gasto es la acción más rápida de la app.
- Una estructura de inicio que crece agregando gadgets sin rediseñar.

## No objetivos

- Multiusuario, datos compartidos o colaboración. Solo un usuario.
- Cambiar el modelo de datos de gastos (no tiene `userId`; se deja así).
- Nuevos gadgets más allá de préstamos/deudores y gastos. La estructura los permite, pero no se construyen ahora.
- Notificaciones push, correo o WhatsApp.

## Anti-objetivos (sería un fracaso aunque funcione)

- Una celebración o animación que estorbe o haga más lento registrar.
- Un indicador de "cuentas verificadas" que diga verde sin comprobar nada real.
- Que se vea infantil: la calidez es en tono y detalles, no en caricaturas.
- Documentación que describa lo que el código ya hace en vez de las reglas que debe seguir.

## Restricciones

- `AGENTS.md` contiene bloques que Convex y Next.js regeneran (`<!-- BEGIN:... -->` / `<!-- END:... -->`). El contenido propio va **fuera** de esos marcadores y los bloques se conservan.
- Next.js 16 y Convex 1.52 difieren de lo que los modelos conocen: los agentes deben leer `node_modules/next/dist/docs/` y `node_modules/convex/docs/` antes de escribir código de esos frameworks.
- Gestor de paquetes: `bun`. UI: shadcn estilo `new-york`, Tailwind 4 con variables CSS en `src/app/globals.css`, iconos `lucide-react`, registro `@magicui` disponible.
- Accesibilidad: respetar `prefers-reduced-motion`, contraste AA en ambos temas, mantener los `aria-*` existentes.
- Los préstamos **no llevan interés** (decisión del dueño).
- **Solo pesos mexicanos (MXN)** (decisión del dueño).

## Enfoques considerados

1. **Primero guía y base, luego pantallas una por una.** *(elegido)* Documentación y sistema de diseño primero; después migración incremental. Cada pantalla nueva ya sigue la guía. Tarda más en verse el cambio completo.
2. **Rediseñar todo de golpe y documentar al final.** Resultado visible antes, pero los agentes trabajan sin guía mientras tanto y la documentación describiría lo que salió, no lo decidido.
3. **Solo documentación ahora, rediseño después.** Poco riesgo, pero nada cambia hoy y la guía no se prueba contra pantallas reales.

Se eligió el 1 porque es el único en que la documentación cumple su propósito: guiar a los agentes mientras construyen.

## Decisiones del dueño

- **Dirección visual "C con calidez"**: inicio en cuadrícula tipo bento de gadgets; cada gadget con su color y tamaño según importancia; más los toques cálidos: saludo, racha de días registrando, comparación contra el mes pasado, recordatorio en cuotas vencidas y celebración al guardar un gasto.
- Un solo usuario.
- Sin interés en préstamos.
- Solo MXN.
- Edición de préstamos y limpieza de datos: delegada al diseñador (ver sección 3, "Edición de préstamos").
- Orden de trabajo: enfoque 1.

## Diseño

### 1. Documentación

- **`AGENTS.md`**: se agrega una sección propia (fuera de los bloques generados) con:
  - Qué es la app y para quién (una línea de intención).
  - Comandos: `bun dev`, `npx convex dev`, `bun run lint`, comando de pruebas.
  - Glosario del dominio: deudor, préstamo, cuota (installment), pago, gasto, prorrateo.
  - Reglas de dinero y tiempo: montos en **centavos enteros** (`*Cents`), fechas en **ms**, solo MXN, formateo solo con la utilidad compartida, nunca `float` para sumar dinero, préstamos sin interés.
  - Invariantes que no se pueden romper (ver sección 3).
  - Convenciones: `src/features/<gadget>/{api,components,hooks,schemas,domain}`; hooks de mutación con la forma `{ mutate, data, error, status, isPending, ... }`; sheets/diálogos controlados con zustand; lógica de cálculo en funciones puras en `domain/` con pruebas.
  - Regla de diseño: leer `docs/design-system.md` antes de tocar UI; nunca colores Tailwind crudos (`red-600`, etc.) en componentes, solo tokens.
- **`CLAUDE.md`**: sigue siendo `@AGENTS.md`.
- **`README.md`**: real y en español: qué es, capturas cuando existan, cómo correrla (Convex + Next), estructura y enlace a la documentación.
- **`docs/design-system.md`**: concepto, tokens, paleta de gadgets, semántica de estados, tipografía de números, movimiento, componentes base y una lista de "sí / no".

### 2. Sistema de diseño ("C con calidez")

- **Tema**: oscuro por defecto; el claro se mantiene, derivado de la misma identidad. Fondo oscuro azulado (referencia `#12141c`), superficies un nivel más claras.
- **Color por gadget** como token (`--gadget-loans`, `--gadget-expenses`, ...). Referencias del mockup aprobado: préstamos índigo→violeta, gastos verde azulado. Cada gadget nuevo recibe su token.
- **Estados semánticos** como tokens (`--success`, `--warning`, `--danger`, `--info`) usados en lugar de los `green/yellow/red-*` actuales (hoy en `dashboard-stats.tsx`, `stat-card.tsx` y otros).
- **Números**: `tabular-nums`, montos grandes y con peso, siempre con la misma utilidad de formato.
- **Calidez**: saludo según la hora, microcopy en segunda persona y cercano, esquinas generosas (`--radius` mayor), sombras con color del gadget.
- **Movimiento**: transiciones cortas al entrar y en hover; celebración breve al guardar; todo desactivado con `prefers-reduced-motion`.
- **Componentes base** (en `src/components/`): `GadgetTile` (bloque de la cuadrícula, tamaños 1x1 / 2x1), `Money` (monto formateado), `VerifiedBadge`, `QuickExpenseButton`, `Celebration`, `CalcBreakdown` ("ver cálculo").

### 3. Confianza: "cuentas verificadas" y "ver cálculo"

- Una query de Convex revisa invariantes sobre los datos del usuario y devuelve `ok` o la lista de problemas:
  - Por préstamo: suma de cuotas no canceladas = capital.
  - Por cuota: `0 ≤ paidCents ≤ amountCents`; suma de sus pagos = `paidCents`; `PAID` si y solo si `paidCents = amountCents`.
  - Por préstamo `ACTIVE` o `PAID`: `PAID` si y solo si todas sus cuotas no canceladas están pagadas. Los préstamos `CANCELLED` se excluyen de la revisión; los `DEFAULTED` solo se revisan en sumas, no en el estado.
- *Decisión del diseñador:* "vencida" siempre se calcula por fecha (cuota no pagada con `dueDate` pasada). Una cuota `PENDING` vencida **no** es un problema; el estado `LATE` se trata como heredado y no se exige.
- *Decisión del diseñador:* el prorrateo de gastos se calcula al vuelo (no hay porcentajes guardados), así que no entra en la query; su corrección se cubre con pruebas de `calc.ts` (las partes suman 100% y los saldos se compensan).
- El inicio muestra "● cuentas verificadas" si todo pasa, o "algo no cuadra" con enlace al detalle si no.
- Los totales del inicio se pueden abrir para ver su desglose (p. ej. "Por cobrar = suma de lo pendiente de estas cuotas").
- **Interés**: se quita la opción del formulario, la vista previa, la edición y la columna de la tabla. Los campos del esquema se conservan (`interestType: "NONE"`, `interestRateBps: 0`) para no romper datos.
- **Moneda**: solo MXN. Se quita el selector de moneda de los formularios de préstamo y gasto; los registros nuevos guardan `currency: "MXN"`. El campo del esquema se conserva. Una sola utilidad `formatMXN` (o `Money`) reemplaza las funciones de formato duplicadas (`formatCurrency` en `dashboard-stats.tsx`, `formatCents` en `calc.ts`, etc.).
- **Edición de préstamos** *(decisión del diseñador, delegada por el dueño)*:
  - Préstamo **sin pagos**: al cambiar monto, número de cuotas, frecuencia o fechas, se regeneran todas sus cuotas con el mismo reparto que al crear.
  - Préstamo **con pagos**: monto, número de cuotas, frecuencia y fechas quedan bloqueados en el formulario (y rechazados en la mutación); solo se editan deudor y notas.
- **Limpieza única de datos** (migración interna de Convex, ejecutada una vez):
  - Préstamos con `interestType: "SIMPLE"` pasan a `NONE` y `interestRateBps: 0`.
  - Registros con moneda distinta de MXN se reportan (no se convierten).
  - Préstamos sin pagos cuyas cuotas no suman el capital se regeneran.
  - Lo que no se pueda arreglar automáticamente queda visible como "algo no cuadra".
- **Pruebas**: se agrega un runner (propuesta: Vitest) y pruebas para `src/features/expenses/domain/calc.ts` y para el reparto de cuotas, que se extrae de `convex/loans.ts` a una función pura compartida.

### 4. Ganas de registrar

- **Gasto rápido** siempre visible (botón flotante en móvil, botón en el encabezado en escritorio). Abre el diálogo de gasto existente con la última categoría, persona y moneda recordadas.
- **Celebración al guardar**: mensaje "¡Listo! $X guardado" más la racha si aplica.
- **Racha**: días consecutivos (hasta hoy o ayer) con al menos un gasto, calculada con `expenses.date`. Sin cambios de esquema.
- **Comparación mensual**: gasto del mes en curso vs el mismo periodo del mes anterior.
- **Recordatorio en vencidas**: el gadget de préstamos destaca las cuotas vencidas y enlaza a la vista de cuotas del préstamo correspondiente.

### 5. Inicio y navegación

- `/dashboard` pasa a ser la cuadrícula de gadgets (saludo, racha, badge de verificación, tiles por gadget). En móvil la cuadrícula se apila.
- La barra lateral se conserva con las secciones actuales.
- Las pantallas de gastos, préstamos y deudores adoptan el sistema de diseño sin cambiar su funcionalidad (salvo quitar el interés).

### Fases

1. Documentación: `AGENTS.md`, `README.md`, `docs/design-system.md`.
2. Base: tokens en `globals.css`, componentes base, runner de pruebas y pruebas de cálculo, extracción del reparto de cuotas.
3. Confianza: retirar interés y selector de moneda, nueva regla de edición de préstamos, limpieza única de datos, query de verificación y "ver cálculo".
4. Inicio de gadgets con los toques cálidos y el gasto rápido.
5. Migración de pantallas: gastos, préstamos (incluye cuotas) y deudores.

## Lo que queda al constructor

- Valores exactos de la paleta (respetando las referencias del mockup y el contraste AA).
- Librería o técnica de la celebración (CSS, `tw-animate-css` o un componente de Magic UI).
- Forma exacta de la query de verificación y dónde se ejecuta.
- Tamaños de los tiles y su disposición responsiva.
- Redacción final del microcopy.
