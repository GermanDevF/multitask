import { describe, expect, it } from "vitest";

import {
  BOTTOM_PRIMARY,
  MORE_ITEMS,
  NAV_ITEMS,
  isPathActive,
} from "../../src/components/layout/nav-items";

describe("isPathActive", () => {
  it("activa la sección en rutas anidadas", () => {
    expect(isPathActive("/loans/abc/installments", "/loans")).toBe(true);
    expect(isPathActive("/loans", "/loans")).toBe(true);
  });

  it("no activa por prefijo parcial", () => {
    expect(isPathActive("/loansx", "/loans")).toBe(false);
  });

  it("/ solo activa /", () => {
    expect(isPathActive("/", "/")).toBe(true);
    expect(isPathActive("/loans", "/")).toBe(false);
  });

  it("ignora query y hash", () => {
    expect(isPathActive("/loans?tab=1", "/loans")).toBe(true);
    expect(isPathActive("/loans#top", "/loans")).toBe(true);
    expect(isPathActive("/debtors", "/loans?x=1")).toBe(false);
  });
});

describe("NAV_ITEMS / MORE_ITEMS", () => {
  it("NAV_ITEMS conserva las 6 secciones en orden", () => {
    expect(NAV_ITEMS.map((i) => i.url)).toEqual([
      "/dashboard",
      "/debtors",
      "/loans",
      "/expenses",
      "/cards",
      "/incomes",
    ]);
  });

  it("MORE_ITEMS son las secciones fuera de la barra inferior", () => {
    expect(MORE_ITEMS.map((i) => i.url)).toEqual([
      "/loans",
      "/cards",
      "/incomes",
    ]);
    for (const url of BOTTOM_PRIMARY) {
      expect(MORE_ITEMS.some((i) => i.url === url)).toBe(false);
    }
  });
});
