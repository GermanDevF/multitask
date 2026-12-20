import { test, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const SRC = join(process.cwd(), "src");
const RAW = /(red|green|yellow|emerald|amber|blue|orange|purple|pink|indigo|violet|sky|teal|lime|rose|cyan|fuchsia)-\d{2,3}/;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walk(p);
    return p.endsWith(".tsx") ? [p] : [];
  });
}

test("ningún componente usa colores crudos de la paleta de Tailwind", () => {
  const hits: string[] = [];
  for (const file of walk(SRC)) {
    readFileSync(file, "utf8")
      .split(/\r?\n/)
      .forEach((line, i) => {
        if (RAW.test(line)) {
          hits.push(`${relative(process.cwd(), file)}:${i + 1}: ${line.trim()}`);
        }
      });
  }
  expect(hits, `Usa tokens en lugar de:\n${hits.join("\n")}`).toEqual([]);
});
