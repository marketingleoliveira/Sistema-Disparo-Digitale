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


  const { createHash } = await import("node:crypto");

  const seed = new Date().toISOString().slice(0, 10);

  const score = (value: string) =>
    createHash("sha256")
      .update(seed + value)
      .digest("hex");

  const candidates = [...companyMap.entries()]
    .filter(([cnpj, company]) =>
      cnpj !== "14005503000164" &&
      !normalizeText(company).includes("wayzone")
    )
    .sort((a, b) =>
      score(a[0]).localeCompare(score(b[0]))
    );

  const remaining: {
    cnpj: string;
    company: string;
  }[] = [];


  const fs = await import("node:fs/promises");
  const path = await import("node:path");

  const cacheDir = "/var/cache/disparo-ranking";
  const cacheFile = path.join(cacheDir, "empresas.json");

  type Cadastro = {
    cnpj: string;
    company: string;
    active: boolean;
    mei: boolean;
    checkedAt: number;
  };

  let cache: Record<string, Cadastro> = {};

  try {
    cache = JSON.parse(
      await fs.readFile(cacheFile, "utf8")
    );
  } catch {}

  const seen = new Set<string>();
  const now = Date.now();
  const validity = 7 * 86400000;

  for (const [cnpj] of candidates) {
    const item = cache[cnpj];

    if (!item) continue;
    if (now - item.checkedAt > validity) continue;
    if (item.active !== true || item.mei !== false) continue;
    if (normalizeText(item.company).includes("wayzone")) continue;

    const root = cnpj.slice(0, 8);
    if (seen.has(root)) continue;

    seen.add(root);

    remaining.push({
      cnpj,
      company: item.company
    });

    if (remaining.length >= 50) break;
  }

  const pending = candidates
    .filter(([cnpj]) =>
      !cache[cnpj] ||
      now - cache[cnpj].checkedAt > 86400000
    )
    .slice(0, 150);

  const globalState = globalThis as typeof globalThis & {
    disparoRankingRefresh?: boolean;
  };

  if (pending.length && !globalState.disparoRankingRefresh) {
    globalState.disparoRankingRefresh = true;

    void (async () => {
      try {
        await fs.mkdir(cacheDir, { recursive: true });

        for (const [cnpj, company] of pending) {
          try {
            const response = await fetch(
              `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`,
              { signal: AbortSignal.timeout(5000) }
            );

            if (response.status === 429) break;
            if (!response.ok) continue;

            const data = await response.json();

            if (typeof data.opcao_pelo_mei !== "boolean")
              continue;

            cache[cnpj] = {
              cnpj,
              company: formatCompany(
                data.razao_social || company
              ),
              active: Number(data.situacao_cadastral) === 2,
              mei: data.opcao_pelo_mei,
              checkedAt: Date.now()
            };

            const temp = cacheFile + ".tmp";

            await fs.writeFile(
              temp,
              JSON.stringify(cache),
              { mode: 0o600 }
            );

            await fs.rename(temp, cacheFile);

          } catch {}

          await new Promise(resolve =>
            setTimeout(resolve, 1200)
          );
        }
      } finally {
        globalState.disparoRankingRefresh = false;
      }
    })().catch(console.error);
  }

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

  const allRows = remaining.slice(0, 50);

  return allRows.map((row, index) => {
    const position = index + 1;
    const sampleReads = buildSampleReadCount(position, campaignPool.length);
    const rotated = [...new Set(campaignPool)]
      .sort((a, b) =>
        score(row.cnpj + a).localeCompare(
          score(row.cnpj + b)
        )
      );
    const sampleCampaigns = rotated.slice(0, sampleReads);

    return {
      position,
      company: formatCompany(row.company),
      cnpj: row.cnpj,
      pending: !row.cnpj,
      sampleCampaigns,
      sampleReads: sampleCampaigns.length,
      historyMode: "sample",
    };
  });
});
