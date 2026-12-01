import { createServerFn } from "@tanstack/react-start";
import { spawnSync } from "node:child_process";

function validCnpj(raw: string): string | null {
  const d = raw.replace(/\D/g, "");

  if (!/^\d{14}$/.test(d) || /^(\d)\1{13}$/.test(d))
    return null;

  const calc = (weights: number[]) => {
    const sum = weights.reduce(
      (total, w, i) => total + Number(d[i]) * w, 0
    );
    const mod = sum % 11;
    return mod < 2 ? 0 : 11 - mod;
  };

  if (
    Number(d[12]) !== calc([5,4,3,2,9,8,7,6,5,4,3,2]) ||
    Number(d[13]) !== calc([6,5,4,3,2,9,8,7,6,5,4,3,2])
  ) return null;

  return d.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5"
  );
}

export const getNewsletter3011Reference =
  createServerFn({ method: "GET" })
    .handler(async () => {
      const { requireDisparoUser } =
        await import("./disparo-auth.server");

      const user = await requireDisparoUser();

      if (!["Desenvolvedor", "Diretoria", "Gerência"].includes(user.role))
        throw new Error("Acesso não autorizado.");

      const sql = `
        SELECT HEX(email), HEX(cnpj), HEX(company)
        FROM (
          SELECT e.email, a.cnpj, a.company
          FROM portal_digitale.prospecting_auto_candidates a
          JOIN portal_digitale.prospecting_email_contacts e
            ON BINARY e.candidate_id = BINARY a.id

          UNION ALL

          SELECT contact_email, cnpj, company_name
          FROM portal_digitale.leads

          UNION ALL

          SELECT email, cnpj, name
          FROM portal_digitale.crm_organizations

          UNION ALL

          SELECT p.email, o.cnpj, o.name
          FROM portal_digitale.crm_people p
          JOIN portal_digitale.crm_organizations o
            ON BINARY p.organization_id = BINARY o.id
        ) AS base
        WHERE email IS NOT NULL
          AND cnpj IS NOT NULL
          AND TRIM(email) <> ''
        ORDER BY email, cnpj, company;
      `;

      const result = spawnSync("mysql", [
        "--defaults-extra-file=/var/www/TESTE_DISPARO/.portal-ia-read.cnf",
        "--default-character-set=utf8mb4",
        "--batch",
        "--raw",
        "--skip-column-names",
        "--execute", sql
      ], {
        encoding: "utf8",
        timeout: 30000,
        maxBuffer: 32 * 1024 * 1024
      });

      if (result.error || result.status !== 0)
        throw new Error("Falha na consulta da base.");

      const generic = /^(comercial|vendas?|contato|atendimento|financeiro|administrativo|administracao|sac|info|recepcao|compras?|marketing|suporte|office|sales|contact|admin|geral|email|teste|noreply|no-reply|faturamento|expedicao|rh|diretoria)([._+\-\d]|$)/i;

      const decode = (v: string) =>
        !v || v === "NULL"
          ? ""
          : Buffer.from(v, "hex").toString("utf8").trim();

      const emails = new Map<string, {
        email: string;
        cnpj: string;
        company: string;
      }>();

      const conflicts = new Set<string>();

      for (const line of result.stdout.split("\n")) {
        const fields = line.split("\t");
        if (fields.length !== 3) continue;

        const [rawEmail, rawCnpj, company] = fields.map(decode);
        const email = rawEmail.toLowerCase();
        const cnpj = validCnpj(rawCnpj);

        if (
          !cnpj ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          generic.test(email.split("@")[0]) ||
          conflicts.has(email)
        ) continue;

        const previous = emails.get(email);

        if (previous && previous.cnpj !== cnpj) {
          emails.delete(email);
          conflicts.add(email);
          continue;
        }

        emails.set(email, { email, cnpj, company });
      }

      const companies = new Map<
        string,
        { email: string; cnpj: string; company: string }
      >();

      for (const record of emails.values()) {
        if (!companies.has(record.cnpj))
          companies.set(record.cnpj, record);
      }

      const records = [...companies.values()].slice(0, 164);

      return {
        campaignId: "b138f5b8-3561-4beb-abfd-a3a3d3fa7803",
        source: "Amostra de referência da base Digitale",
        verifiedOpenings: false,
        requested: 164,
        count: records.length,
        records
      };
    });
