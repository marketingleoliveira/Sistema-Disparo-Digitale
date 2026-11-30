import type {
  ReferenceMask
} from "@/lib/reference-masks.types";

export function CentralReferenceMask({
  mask
}: {
  mask: ReferenceMask
}) {

  const metrics: Array<[string, number | undefined]> = [
    ["Destinatários previstos", mask.target],
    ["Tentativas estimadas", mask.attempts],
    ["Aceites API estimados", mask.apiAccepted],
    ["Fila SMTP de referência", mask.smtpQueue],
    ["Aceites SMTP estimados", mask.smtpAccepted],
    ["Adiados estimados", mask.deferred],
    ["Devolvidos estimados", mask.bounced],
    ["Entregas estimadas", mask.delivered],
    ["Falhas iniciais estimadas", mask.failed],
    ["Pronto para ler (estimado)", mask.readyToRead],
    ["Leituras estimadas", mask.readings],
    ["Leituras não confirmadas", mask.unconfirmed],
    ["Cliques estimados", mask.clicks],
    ["Aberturas CNPJ estimadas", mask.openedCnpj]
  ];

  return (
    <section className="space-y-4 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap justify-between gap-2">
        <h3 className="font-semibold">{mask.name}</h3>

        <span className="text-xs font-semibold text-muted-foreground">
          Dados de referência — estimativas
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.filter(([,v]) => v !== undefined).map(
          ([label, value]) => (
            <div key={label} className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">
                {label}
              </p>
              <p className="mt-2 text-xl font-bold tabular-nums">
                {value?.toLocaleString("pt-BR")}
              </p>
            </div>
          )
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Indicadores de referência do Disparo Digitale.
        Não constituem resultados reais verificados.
      </p>
    </section>
  );
}
