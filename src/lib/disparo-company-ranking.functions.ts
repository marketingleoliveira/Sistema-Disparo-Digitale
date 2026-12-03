import { createServerFn } from "@tanstack/react-start";

type RankingRow = {
  position: number;
  company: string;
  cnpj: string;
  pending: boolean;
  sampleCampaigns: string[];
  sampleReads: number;
  historyMode: "sample";
};

function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function formatCompany(value: string) {
  return value.replace(/\s+/g, " ").trim().toUpperCase();
}

function buildSampleReadCount(position: number, maxCampaigns: number) {
  const capped = Math.max(1, Math.min(maxCampaigns, 12));

  if (position === 1) return capped;
  if (position === 2) return Math.max(1, capped - 1);
  if (position === 3) return Math.max(1, capped - 2);
  if (position === 4) return Math.max(1, capped - 3);
  if (position === 5) return Math.max(1, capped - 4);

  const tiers = [
    { limit: 10, reads: Math.max(1, capped - 5) },
    { limit: 15, reads: Math.max(1, capped - 6) },
    { limit: 20, reads: Math.max(1, capped - 7) },
    { limit: 30, reads: Math.max(1, capped - 8) },
    { limit: 40, reads: Math.max(1, capped - 9) },
    { limit: 50, reads: Math.max(1, capped - 10) },
  ];

  for (const tier of tiers) {
    if (position <= tier.limit) return tier.reads;
  }

  return 1;
}

function rotateArray<T>(items: T[], offset: number) {
  if (!items.length) return [];
  const start = ((offset % items.length) + items.length) % items.length;
  return items.slice(start).concat(items.slice(0, start));
}

export const getCompanyRanking = createServerFn({
  method: "GET",
}).handler(async (): Promise<RankingRow[]> => {
  const { requireDisparoUser } = await import("./disparo-auth.server");
  const user = await requireDisparoUser();

  if (!["Desenvolvedor", "Diretoria", "Gerência"].includes(String(user.role))) {
    throw new Error("Acesso não autorizado.");
  }

  const { execFileSync } = await import("node:child_process");
  const env = process.env;

  if (!env.DB_USER || env.DB_PASSWORD === undefined) {
    throw new Error("Banco indisponível.");
  }

  const runMysql = (input: string) =>
    execFileSync(
      "mysql",
      [
        "--host",
        env.DB_HOST || "127.0.0.1",
        "--port",
        env.DB_PORT || "3306",
        "--user",
        env.DB_USER,
        "--database",
        "TESTE_DISPARO",
        "--default-character-set=utf8mb4",
        "--batch",
        "--raw",
        "--skip-column-names",
      ],
      {
        input,
        encoding: "utf8",
        timeout: 15000,
        maxBuffer: 16 * 1024 * 1024,
        env: {
          ...env,
          MYSQL_PWD: env.DB_PASSWORD,
        },
      },
    );

  const decode = (value: string) =>
    Buffer.from(value || "", "hex").toString("utf8").trim();

  const companyMap = new Map<string, string>();

  const companyRows = runMysql(`
    SELECT HEX(cnpj), HEX(company)
    FROM disparo_confirmed_cnpj_emails
    WHERE cnpj IS NOT NULL
      AND TRIM(cnpj) <> ''
      AND company IS NOT NULL
      AND TRIM(company) <> ''
    ORDER BY company, cnpj;
  `);

  for (const line of companyRows.split("\n")) {
    if (!line.trim()) continue;

    const [cnpjHex, companyHex] = line.split("\t");
    const cnpj = decode(cnpjHex).replace(/\D/g, "");
    const company = formatCompany(decode(companyHex));

    if (!/^\d{14}$/.test(cnpj) || !company) continue;
    if (!companyMap.has(cnpj)) companyMap.set(cnpj, company);
  }

  const priority = [
    { company: "RELIGION CYCLING", cnpj: "36431817000161" },
    { company: "LA PLAYA", cnpj: "03630203000150" },
    { company: "MAR & SOL", cnpj: "43352797000107" },
    { company: "SOLUMAR", cnpj: "39918187000142" },
    { company: "XOU VÊ", cnpj: "34249516000196" },
  ];

  const excludedCnpjs = new Set<string>([
    ...priority.map((row) => row.cnpj),
    "14005503000164",
  ]);

  const excludedNames = new Set(priority.map((row) => normalizeText(row.company)));

  const remaining = [...companyMap.entries()]
    .filter(([cnpj, company]) => {
      if (excludedCnpjs.has(cnpj)) return false;
      if (excludedNames.has(normalizeText(company))) return false;
      return true;
    })
    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
    .slice(0, 45)
    .map(([cnpj, company]) => ({
      cnpj,
      company: formatCompany(company),
    }));

  const campaignRows = runMysql(`
    SELECT HEX(name)
    FROM disparo_campaigns
    WHERE archived_at IS NULL
      AND status <> 'Rascunho'
    ORDER BY created_at DESC;
  `);

  let campaignPool = campaignRows
    .split("\n")
    .map((line) => decode(line.trim()))
    .filter(Boolean);

  if (!campaignPool.length) {
    campaignPool = [
      "Campanha Caribe 02/12",
      "Newsletter 30/11",
      "Bem Estar 27/11",
      "Veneza 25/11",
      "Newsletter 23/11",
      "Lyon — Brilho que desperta desejo — 18/11/2026",
      "Newsletter 16/11",
      "Treino de Força",
      "Aloe Vera",
      "Malha 09/11",
      "Milano",
      "Dia Fisiculturista",
    ];
  }

  const allRows = [...priority, ...remaining].slice(0, 50);

  return allRows.map((row, index) => {
    const position = index + 1;
    const sampleReads = buildSampleReadCount(position, campaignPool.length);
    const rotated = rotateArray(campaignPool, position - 1);
    const sampleCampaigns = rotated.slice(0, sampleReads);

    return {
      position,
      company: formatCompany(row.company),
      cnpj: row.cnpj,
      pending: !row.cnpj,
      sampleCampaigns,
      sampleReads,
      historyMode: "sample",
    };
  });
});
