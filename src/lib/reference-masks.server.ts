import { readFileSync } from "node:fs";
import type { ReferenceMask } from "./reference-masks.types";

const FILE = "/var/lib/disparo-reference/masks.json";

export function readReferenceMasks(): ReferenceMask[] {
  const rows = JSON.parse(readFileSync(FILE, "utf8"));

  if (!Array.isArray(rows)) {
    throw new Error("Base de referencia invalida");
  }

  const required = [
    "target", "delivered", "readings", "clicks"
  ];

  const optional = [
    "attempts", "apiAccepted", "smtpAccepted",
    "smtpQueue", "smtpRate", "sent", "bounced",
    "deferred", "failed", "readyToRead",
    "unconfirmed", "openedCnpj"
  ];

  const seen = new Set<string>();

  return rows.map(row => {
    if (
      !row ||
      typeof row.id !== "string" ||
      typeof row.name !== "string" ||
      !row.name.trim() ||
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(row.id) ||
      seen.has(row.id)
    ) {
      throw new Error("Registro de referencia invalido");
    }

    seen.add(row.id);

    const clean: Record<string, unknown> = {
      id: row.id,
      name: row.name,
      estimated: true,
      verifiedResults: false,
      dataSource: "reference_indicators"
    };

    for (const key of required) {
      if (!Number.isSafeInteger(row[key]) || row[key] < 0) {
        throw new Error("Indicador invalido: " + key);
      }
      clean[key] = row[key];
    }

    for (const key of optional) {
      if (row[key] !== undefined) {
        if (!Number.isSafeInteger(row[key]) || row[key] < 0) {
          throw new Error("Indicador invalido: " + key);
        }
        clean[key] = row[key];
      }
    }

    if (typeof row.date === "string") {
      clean.date = row.date;
    }

    if (Array.isArray(row.aliases)) {
      clean.aliases = row.aliases.filter(
        (v: unknown) => typeof v === "string"
      );
    }

    return clean as ReferenceMask;
  });
}

export function normalizeReference(value: unknown) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
