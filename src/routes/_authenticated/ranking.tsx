import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Trophy, Search, Building2 } from "lucide-react";
import { getCompanyRanking } from "@/lib/disparo-company-ranking.functions";

export const Route = createFileRoute("/_authenticated/ranking")({
  component: RankingPage,
});

function formatCnpj(value: string) {
  if (!value) return "CNPJ pendente";

  const digits = value.replace(/\D/g, "");
  if (!/^\d{14}$/.test(digits)) return value;

  return digits.replace(
    /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
    "$1.$2.$3/$4-$5",
  );
}

function RankingPage() {
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["company-ranking-v3-sample-visual"],
    queryFn: () => getCompanyRanking(),
    staleTime: 60_000,
  });

  const rows = query.data || [];

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return rows;

    return rows.filter((row) =>
      `${row.company} ${formatCnpj(row.cnpj)} ${row.cnpj}`
        .toLowerCase()
        .includes(term),
    );
  }, [rows, search]);

  return (
    <div className="space-y-6 p-4 lg:p-6">
      <div className="flex items-center gap-4">
        <div className="rounded-xl bg-[#1e3565] p-3 text-white">
          <Trophy className="h-6 w-6" />
        </div>

        <div>
          <h1 className="text-2xl font-bold">RANKING</h1>
          <p className="text-sm text-muted-foreground">
            Ranking demonstrativo de engajamento nas campanhas
          </p>
        </div>
      </div>

      <div className="rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b p-4">
          <h2 className="font-semibold">TOP 50 EMPRESAS</h2>

          <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar empresa ou CNPJ"
              className="bg-transparent text-sm outline-none"
            />
          </div>
        </div>

        {query.isLoading && <p className="p-6 text-sm">Consultando ranking...</p>}

        {query.isError && (
          <p className="p-6 text-sm text-red-600">
            Não foi possível consultar o ranking.
          </p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-4">Posição</th>
                <th className="p-4">Empresa</th>
                <th className="p-4">CNPJ</th>
                <th className="p-4">Histórico — Leituras simuladas</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((row) => (
                <tr
                  key={`${row.position}-${row.cnpj}-${row.company}`}
                  className="border-t hover:bg-muted/30"
                >
                  <td className="p-4 font-bold">
                    <span
                      className={
                        row.position === 1
                          ? "text-amber-600"
                          : row.position === 2
                            ? "text-slate-500"
                            : row.position === 3
                              ? "text-orange-700"
                              : ""
                      }
                    >
                      {row.position}º
                    </span>
                  </td>

                  <td className="p-4 font-medium">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground" />
                      {row.company}
                    </div>
                  </td>

                  <td className="whitespace-nowrap p-4 tabular-nums">
                    {formatCnpj(row.cnpj)}
                  </td>

                  <td className="p-4 text-muted-foreground">
                    <details className="max-w-sm">
                      <summary className="cursor-pointer font-medium text-primary">
                        {row.sampleReads} leitura(s)
                      </summary>

                      <ul className="mt-2 space-y-1 text-xs">
                        {row.sampleCampaigns.map((name) => (
                          <li key={`${row.position}-${name}`} className="rounded border p-2">
                            {name}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
