/**
 * Convierte las cuentas de contraseña de Convex Auth v1 (0.0.x) a las tablas
 * de los componentes de Convex Auth 2.x.
 *
 * Uso:
 *   npx convex export --path backups/backup-auth-v1.zip
 *   bun scripts/migrate-auth-v1.ts backups/backup-auth-v1.zip
 *   npx convex import --component authEmail --table verifiedEmails --append backups/migration/verifiedEmails.jsonl
 *   npx convex import --component authPassword --table passwords --append backups/migration/passwords.jsonl
 *   npx convex run users:markLegacyUsersCreated
 *
 * La salida contiene hashes de contraseñas: queda en `backups/`, que git ignora.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import init, {
  encode_phc,
} from "../node_modules/password-hash-wasm/rust/pkg/scrypt-encode/scrypt-encode.js";

type LegacyAccount = {
  provider: string;
  providerAccountId: string;
  userId: string;
  secret?: string;
};

// Parámetros fijos del `Scrypt` de lucia que usaba Convex Auth v1.
const LUCIA_SCRYPT = { ln: 14, r: 16, p: 1 };

const readJsonl = <T>(path: string): T[] =>
  readFileSync(path, "utf8")
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line) as T);

const hexToBytes = (hex: string) =>
  Uint8Array.from(hex.match(/.{2}/g) ?? [], (byte) => parseInt(byte, 16));

// Un hash de lucia es `<salt>:<hex>`; la sal son los bytes UTF-8 del texto.
const luciaToPHC = (secret: string) => {
  const [salt, key] = secret.split(":");
  if (!salt || !key) throw new Error("Formato de hash v1 no reconocido");
  return encode_phc(
    LUCIA_SCRYPT.ln,
    LUCIA_SCRYPT.r,
    LUCIA_SCRYPT.p,
    new TextEncoder().encode(salt),
    hexToBytes(key)
  );
};

const normalizeEmail = (email: string) => email.toLowerCase().normalize("NFC");

async function main() {
  const zipPath = resolve(process.argv[2] ?? "backups/backup-auth-v1.zip");
  const outDir = resolve("backups/migration");
  const exportDir = join(outDir, "export");

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(exportDir, { recursive: true });
  execFileSync("tar", ["-xf", zipPath, "-C", exportDir]);

  await init({
    module_or_path: readFileSync(
      resolve(
        "node_modules/password-hash-wasm/rust/pkg/scrypt-encode/scrypt-encode_bg.wasm"
      )
    ),
  });

  const accounts = readJsonl<LegacyAccount>(
    join(exportDir, "authAccounts", "documents.jsonl")
  ).filter((account) => account.provider === "password");

  const verifiedEmails = accounts.map((account) => ({
    email: account.providerAccountId,
    normalizedEmail: normalizeEmail(account.providerAccountId),
    userId: account.userId,
    isPrimary: true,
  }));

  const passwords = accounts
    .filter((account) => account.secret)
    .map((account) => ({
      userId: account.userId,
      passwordHashPHC: luciaToPHC(account.secret!),
    }));

  const toJsonl = (rows: object[]) =>
    rows.map((row) => JSON.stringify(row)).join("\n") + "\n";

  writeFileSync(join(outDir, "verifiedEmails.jsonl"), toJsonl(verifiedEmails));
  writeFileSync(join(outDir, "passwords.jsonl"), toJsonl(passwords));
  rmSync(exportDir, { recursive: true, force: true });

  console.log(
    `Cuentas: ${accounts.length}, emails: ${verifiedEmails.length}, contraseñas: ${passwords.length}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
