# Debts

Caja de herramientas de finanzas personales para un solo usuario. Hoy incluye dos gadgets: **préstamos y deudores** (cuotas, pagos) y **gastos del hogar** (con prorrateo). Muestra cómo calcula y avisa si algo no cuadra.

## Requisitos

- [bun](https://bun.sh)
- Node.js
- Cuenta de Convex (opcional: `npx convex dev` puede correr un backend local)

## Cómo correrla

```bash
bun install
npx convex dev   # en una terminal
bun dev          # en otra terminal
```

Otros comandos: `bun run lint`, `bun run test`, `bunx tsc --noEmit`.

## Estructura

- `src/app/`: rutas de Next.js.
- `src/features/<gadget>/`: `api`, `components`, `hooks`, `schemas`, `domain`.
- `src/components/`: componentes compartidos (`gadgets/` para los del sistema de diseño).
- `src/lib/`: utilidades (`money.ts`).
- `convex/`: backend; lógica pura de dinero en `convex/lib/`.
- `tests/`: pruebas (Vitest).
- `docs/`: documentación y diseños.

## Documentación

- [`AGENTS.md`](AGENTS.md): dominio, invariantes y convenciones.
- [`docs/design-system.md`](docs/design-system.md): sistema de diseño.
