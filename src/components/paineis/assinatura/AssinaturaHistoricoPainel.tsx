"use client";

import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { AssinaturaSubtela, useAssinaturaTela } from "@/components/paineis/assinatura/AssinaturaTela";
import { NOME_DA_ORIGEM, NOME_DO_PLANO, ROTULO_DA_SITUACAO, formatarData, situacaoDoPeriodo } from "@/components/paineis/modulosShared";

/** /assinatura/historico — histórico de períodos de todos os módulos. */
export default function AssinaturaHistoricoPainel() {
  const { dados, carregando, erro } = useAssinaturaTela();
  const nomeDe = (id: string) => NOME_DO_MODULO[id as keyof typeof NOME_DO_MODULO] ?? id;
  if (carregando) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando...</p>;
  return (
    <AssinaturaSubtela titulo="Histórico de períodos" descricao="Todos os períodos contratados, de demonstração ou concedidos, de cada módulo." erro={erro}>
      <section aria-label="Histórico de períodos" className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
        {!dados || dados.periodos.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Ainda não há períodos. Contrate um módulo ou comece a demonstração.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Módulo</th>
                  <th className="py-2 pr-4 font-medium">Plano</th>
                  <th className="py-2 pr-4 font-medium">Origem</th>
                  <th className="py-2 pr-4 font-medium">Início</th>
                  <th className="py-2 pr-4 font-medium">Fim</th>
                  <th className="py-2 pr-4 font-medium">Limite</th>
                  <th className="py-2 pr-4 font-medium">Valor</th>
                  <th className="py-2 font-medium">Situação</th>
                </tr>
              </thead>
              <tbody className="text-gray-700 dark:text-gray-300">
                {dados.periodos.map((p) => (
                  <tr key={p.id} className="border-t border-gray-100 dark:border-white/[0.05]">
                    <td className="py-2 pr-4">{nomeDe(p.modulo)}</td>
                    <td className="py-2 pr-4">{NOME_DO_PLANO[p.plano] ?? p.plano}</td>
                    <td className="py-2 pr-4">{NOME_DA_ORIGEM[p.origem] ?? p.origem}</td>
                    <td className="py-2 pr-4">{formatarData(p.inicio)}</td>
                    <td className="py-2 pr-4">{formatarData(p.fim)}</td>
                    <td className="py-2 pr-4">
                      {p.limite > 0 ? p.limite : "—"}
                      {p.acrescimos
                        ?.filter((a) => a.vale_desde && new Date(a.vale_desde).getTime() > Date.now())
                        .map((a) => (
                          <span key={`${a.vale_desde}-${a.quantidade}`} className="block text-xs text-gray-500 dark:text-gray-400">
                            +{a.quantidade} a partir de {formatarData(a.vale_desde)}
                          </span>
                        ))}
                    </td>
                    <td className="py-2 pr-4">{p.origem === "demonstracao" ? "Grátis" : formatarKz(p.valor)}</td>
                    <td className="py-2">{ROTULO_DA_SITUACAO[situacaoDoPeriodo(p)]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AssinaturaSubtela>
  );
}
