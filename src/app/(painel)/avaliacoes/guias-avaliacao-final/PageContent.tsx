// src/app/(painel)/avaliacoes/guias-avaliacao-final/PageContent.tsx
//
// Tarefa 52 (back Tarefa 148) — guias de avaliação final das instituições de ensino
// superior. Só para administradores do Spuri (qualquer papel): lista a versão atual
// de cada academia, identificando a academia, e baixa o PDF (atual ou versão antiga).
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Icon from "@/components/ui/Icon";
import { useUserType } from "@/hooks/useRoutePermission";
import { formatApiError } from "@/lib/api/client";
import { disponibilidadeAvaliacaoFinalService, guiasAvaliacaoFinalAdminService } from "@/lib/api";
import { baixarBlob, formatarDataHora, formatarTamanho } from "@/components/avaliacoes/GuiaAvaliacaoFinalAcademia";
import type { GuiaAvaliacaoFinalAdminItem } from "@/types/guias-credenciais";

export default function GuiasAvaliacaoFinalPageContent() {
  const { isAdmin, loading: loadingUser } = useUserType();
  const [itens, setItens] = useState<GuiaAvaliacaoFinalAdminItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [baixando, setBaixando] = useState<string | null>(null);
  const [semAvaliacao, setSemAvaliacao] = useState<{ codigo_academia: string; nome: string }[]>([]);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setItens((await guiasAvaliacaoFinalAdminService.listar()).data ?? []);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar os guias de avaliação final."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { if (isAdmin) void carregar(); }, [isAdmin, carregar]);

  useEffect(() => {
    if (!isAdmin) return;
    disponibilidadeAvaliacaoFinalService.semMecanismo().then((r) => setSemAvaliacao(r.data ?? [])).catch(() => setSemAvaliacao([]));
  }, [isAdmin]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return itens;
    return itens.filter((i) => i.nome_academia.toLowerCase().includes(q) || i.codigo_academia.toLowerCase().includes(q));
  }, [itens, busca]);

  const baixar = async (i: GuiaAvaliacaoFinalAdminItem) => {
    setBaixando(i.codigo_academia);
    setErro(null);
    try {
      baixarBlob(await guiasAvaliacaoFinalAdminService.baixar(i.codigo_academia), `guia-avaliacao-final-${i.codigo_academia}.pdf`);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível baixar o guia."));
    } finally {
      setBaixando(null);
    }
  };

  if (loadingUser) {
    return <div className="flex min-h-[300px] items-center justify-center text-sm text-gray-500">Carregando…</div>;
  }
  if (!isAdmin) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
        <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">Acesso negado</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Esta página é só para administradores do Spuri.</p>
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb pageTitle="Guias de avaliação final" />
      <p className="mb-4 max-w-3xl text-sm text-gray-600 dark:text-gray-400">
        Documentos (PDF) enviados pelas instituições de ensino superior para explicar como fazem a avaliação final.
        São apenas para leitura e não afetam o cálculo das notas.
      </p>

      {semAvaliacao.length > 0 && (
        <section className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300" aria-labelledby="sem-avaliacao-titulo">
          <h3 id="sem-avaliacao-titulo" className="font-semibold">Instituições sem avaliação final</h3>
          <ul className="mt-2 list-disc pl-5">
            {semAvaliacao.map((a) => (
              <li key={a.codigo_academia}>{a.nome} ({a.codigo_academia})</li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por instituição ou código"
          aria-label="Buscar instituição"
          className="h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-brand-300 focus:outline-none focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:text-white/90 sm:max-w-sm"
        />
        <button type="button" onClick={carregar} disabled={carregando} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
          <Icon icon="mdi:refresh" width={18} /> Atualizar
        </button>
      </div>

      {erro && <p role="alert" className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700 dark:bg-error-500/10 dark:text-error-400">{erro}</p>}

      {carregando ? (
        <p className="text-sm text-gray-500">Carregando…</p>
      ) : filtrados.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">
          {itens.length === 0 ? "Nenhuma instituição enviou o guia ainda." : "Nenhuma instituição encontrada para a busca."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-white/[0.03] dark:text-gray-400">
              <tr>
                <th className="px-4 py-3">Instituição</th>
                <th className="px-4 py-3">Código</th>
                                <th className="px-4 py-3">Arquivo</th>
                <th className="px-4 py-3">Enviado em</th>
                <th className="px-4 py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filtrados.map((i) => (
                <tr key={i.codigo_academia}>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{i.nome_academia || "—"}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{i.codigo_academia}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{i.nome_arquivo} · {formatarTamanho(i.tamanho_bytes)}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatarDataHora(i.enviado_em)}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => baixar(i)} disabled={baixando === i.codigo_academia} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-600 disabled:opacity-50">
                      <Icon icon="mdi:download-outline" width={16} /> {baixando === i.codigo_academia ? "Baixando…" : "Baixar PDF"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
