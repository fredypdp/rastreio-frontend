"use client";
// src/components/paineis/CredenciaisDasInstituicoes.tsx
//
// Parte 36 do Plano 2 — o que o administrador vê das instituições em
// /financas/configuracoes/provedor: a lista paginada e, por instituição, as credenciais dela em cada
// provedor. É SÓ CONSULTA: nada se grava daqui e nenhum segredo é mostrado (os valores vêm
// mascarados do servidor, e o segredo de webhook de uma instituição o servidor nem entrega).

import { useCallback, useEffect, useState } from "react";
import Pagination from "@/components/common/Pagination";
import Button from "@/components/ui/button/Button";
import Alert from "@/components/ui/alert/Alert";
import { Subtela } from "@/components/ui/subtela";
import { consultasService, financeiroService, useApi } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { emPreparacao } from "@/lib/provedores";
import type { AcademiaDetalhada, FinanceiroCredencial, FinanceiroProvedor } from "@/types/api";

export const INSTITUICOES_POR_PAGINA = 10;

const barra = "animate-pulse rounded bg-gray-200 dark:bg-gray-700";
function Carregando({ aviso }: { aviso: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">{aviso}</span>
      {[0, 1, 2].map((i) => <div key={i} className={`h-14 ${barra}`} />)}
    </div>
  );
}

function dataHora(valor: string) {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : new Intl.DateTimeFormat("pt-AO", { dateStyle: "short", timeStyle: "short" }).format(data);
}

export default function CredenciaisDasInstituicoes({ provedores, catalogo }: {
  /** Todos os provedores da lista, incluindo os em preparação. */
  provedores: FinanceiroProvedor[];
  catalogo: FinanceiroProvedor[];
}) {
  const [pagina, setPagina] = useState(1);
  const [aberta, setAberta] = useState<AcademiaDetalhada | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const { execute, data, loading } = useApi(consultasService.listarAcademias);

  const carregar = useCallback(() => {
    execute({ limit: INSTITUICOES_POR_PAGINA, offset: (pagina - 1) * INSTITUICOES_POR_PAGINA })
      .then(() => setErro(null))
      .catch((e) => setErro(formatApiError(e, "Não foi possível carregar as instituições.")));
  }, [execute, pagina]);

  useEffect(() => carregar(), [carregar]);

  const lista = data?.academias ?? [];
  const total = data?.total_geral ?? lista.length;
  const fechar = useCallback(() => setAberta(null), []);

  return (
    <section aria-labelledby="titulo-credenciais-instituicoes" className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <h3 id="titulo-credenciais-instituicoes" className="text-base font-semibold text-gray-800 dark:text-white/90">Credenciais das Instituições</h3>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Consulta das credenciais que cada instituição configurou em cada provedor.</p>
      <div className="mt-4">
        {erro ? (
          <div className="space-y-3">
            <Alert variant="error" title="Atenção" message={erro} />
            <Button size="sm" variant="outline" onClick={carregar}>Tentar novamente</Button>
          </div>
        ) : loading || !data ? (
          <Carregando aviso="Carregando instituições..." />
        ) : lista.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">Nenhuma instituição cadastrada.</p>
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/[0.05]">
            {lista.map((i) => (
              <li key={i.codigo_academia} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-white/90">{i.nome}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{i.codigo_academia}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setAberta(i)}>Ver credenciais</Button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {total > INSTITUICOES_POR_PAGINA && (
        <Pagination currentPage={pagina} totalPages={Math.ceil(total / INSTITUICOES_POR_PAGINA)} totalItems={total} itemsPerPage={INSTITUICOES_POR_PAGINA} onPageChange={setPagina} loading={loading} />
      )}
      <Subtela isOpen={!!aberta} onClose={fechar} titulo={aberta ? `Credenciais de ${aberta.nome}` : undefined} voltarPara="provedores">
        {aberta && <CredenciaisDaInstituicao key={aberta.codigo_academia} codigo={aberta.codigo_academia} provedores={provedores} catalogo={catalogo} />}
      </Subtela>
    </section>
  );
}

function CredenciaisDaInstituicao({ codigo, provedores, catalogo }: { codigo: string; provedores: FinanceiroProvedor[]; catalogo: FinanceiroProvedor[] }) {
  const { execute, data } = useApi(financeiroService.listarCredenciais);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(() => {
    execute({ contexto_tipo: "academia", codigo_academia: codigo })
      .then(() => setErro(null))
      .catch((e) => setErro(formatApiError(e, "Não foi possível carregar as credenciais desta instituição.")));
  }, [codigo, execute]);

  useEffect(() => carregar(), [carregar]);

  if (erro) {
    return (
      <div className="space-y-3">
        <Alert variant="error" title="Atenção" message={erro} />
        <Button size="sm" variant="outline" onClick={carregar}>Tentar novamente</Button>
      </div>
    );
  }
  if (!data) return <Carregando aviso="Carregando credenciais..." />;

  const credenciais = data as FinanceiroCredencial[];
  return (
    <ul className="space-y-3">
      {provedores.map((p) => {
        const credencial = credenciais.find((c) => c.provedor === p.id);
        return (
          <li key={p.id} data-provedor={p.id} className="rounded-xl border border-gray-200 p-4 text-sm dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-semibold text-gray-800 dark:text-white/90">{p.nome}</h4>
              {credencial?.ativo && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-300">Provedor ativo</span>}
            </div>
            {!credencial ? (
              <p className="mt-2 text-gray-500 dark:text-gray-400">{emPreparacao(p.id, catalogo) ? "Integração em preparação." : "Sem credenciais."}</p>
            ) : (
              <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                <Campo rotulo="Ambiente" valor={credencial.ambiente} />
                {Object.entries(credencial.credenciais_mascaradas ?? {}).map(([chave, valor]) => (
                  <Campo key={chave} rotulo={p.campos_credenciais.find((c) => c.chave === chave)?.rotulo ?? chave} valor={valor} />
                ))}
                <Campo rotulo="Atualizado em" valor={dataHora(credencial.updated_at)} />
              </dl>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function Campo({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex gap-2">
      <dt className="text-gray-500 dark:text-gray-400">{rotulo}:</dt>
      <dd className="min-w-0 break-all text-gray-800 dark:text-white/90">{valor}</dd>
    </div>
  );
}
