// src/app/(painel)/estudantes/credenciais/PageContent.tsx
//
// Tarefa 52 (back Tarefa 148) — credenciais de estudantes e encarregados ainda
// por entregar: cadastrados durante a demonstração gratuita (não há SMS) ou com
// um SMS que não saiu (Parte 23). A página abre com ou sem o módulo pago e
// mostra o caso; o botão de enviar só fica ativo com a Gestão Acadêmica paga.
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Icon from "@/components/ui/Icon";
import { useUserType } from "@/hooks/useRoutePermission";
import { formatApiError } from "@/lib/api/client";
import { credenciaisPendentesService } from "@/lib/api";
import { formatarDataHora } from "@/components/avaliacoes/GuiaAvaliacaoFinalAcademia";
import type { CredenciaisPendentesResponse, EnviarCredenciaisPendentesResponse } from "@/types/guias-credenciais";

type Info = CredenciaisPendentesResponse["data"];

function AvisoEstado({ info }: { info: Info }) {
  if (info.em_demonstracao) {
    return (
      <div className="rounded-xl border border-warning-500/30 bg-warning-50 p-4 text-sm text-warning-700 dark:bg-warning-500/10 dark:text-warning-400">
        <p className="font-semibold">Você está na demonstração gratuita</p>
        <p className="mt-1">
          Durante a demonstração o cadastro de estudantes e encarregados funciona (até {info.limite_demonstracao} estudantes),
          mas as credenciais <strong>não são enviadas por SMS</strong>. Elas ficam pendentes aqui.
          {info.demonstracao_fim ? ` A demonstração termina em ${formatarDataHora(info.demonstracao_fim)}.` : ""}{" "}
          Para enviar, contrate a Gestão Acadêmica em <Link href="/assinatura" className="font-medium underline">Assinatura</Link>.
        </p>
      </div>
    );
  }
  if (!info.gestao_ativa) {
    return (
      <div className="rounded-xl border border-gray-200 p-4 text-sm text-gray-600 dark:border-gray-800 dark:text-gray-400">
        A Gestão Acadêmica não está ativa. Contrate-a em <Link href="/assinatura" className="font-medium underline">Assinatura</Link> para poder enviar as credenciais.
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-success-500/30 bg-success-50 p-4 text-sm text-success-700 dark:bg-success-500/10 dark:text-success-400">
      A Gestão Acadêmica está paga: você pode enviar as credenciais pendentes.
    </div>
  );
}

export default function CredenciaisEstudantesPageContent() {
  const { isAcademia, loading: loadingUser } = useUserType();
  const [info, setInfo] = useState<Info | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<EnviarCredenciaisPendentesResponse["data"] | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      setInfo((await credenciaisPendentesService.obter()).data);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar as credenciais pendentes."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { if (isAcademia) void carregar(); }, [isAcademia, carregar]);

  const enviar = async () => {
    setEnviando(true);
    setErro(null);
    setResultado(null);
    try {
      setResultado((await credenciaisPendentesService.enviar()).data);
      await carregar();
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível enviar as credenciais."));
    } finally {
      setEnviando(false);
    }
  };

  if (loadingUser) return <div className="flex min-h-[300px] items-center justify-center text-sm text-gray-500">Carregando…</div>;
  if (!isAcademia) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
        <h2 className="mb-2 text-xl font-semibold text-gray-900 dark:text-white">Acesso negado</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Esta página é da conta da instituição.</p>
      </div>
    );
  }

  return (
    <div>
      <PageBreadcrumb pageTitle="Credenciais dos estudantes" />
      <p className="mb-4 max-w-3xl text-sm text-gray-600 dark:text-gray-400">
        Credenciais de estudantes e encarregados ainda por entregar: cadastrados durante a demonstração ou com um SMS que não
        foi enviado. No ensino escolar o SMS vai sempre para o telefone do encarregado. Ao enviar, é gerada uma senha temporária
        nova para cada conta.
      </p>

      {erro && <p role="alert" className="mb-4 rounded-lg bg-error-50 px-3 py-2 text-sm text-error-700 dark:bg-error-500/10 dark:text-error-400">{erro}</p>}

      {carregando && !info ? (
        <p className="text-sm text-gray-500">Carregando…</p>
      ) : info ? (
        <div className="space-y-4">
          <AvisoEstado info={info} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-gray-900 dark:text-white">{info.total} credencial(is) pendente(s)</p>
            <div className="flex flex-col items-end gap-1">
              <button
                type="button"
                onClick={enviar}
                disabled={!info.pode_enviar || enviando}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Icon icon="mdi:send-outline" width={18} /> {enviando ? "Enviando…" : "Enviar credenciais"}
              </button>
              {info.envio_bloqueado && <span className="text-xs text-gray-500 dark:text-gray-400">Disponível com a Gestão Acadêmica paga.</span>}
            </div>
          </div>

          {resultado && (
            <div role="status" className="rounded-xl border border-gray-200 p-4 text-sm dark:border-gray-800">
              <p className="font-medium text-gray-900 dark:text-white">{resultado.enviadas} enviada(s) · {resultado.falhas} com falha</p>
              {resultado.falhas > 0 && <p className="mt-1 text-gray-600 dark:text-gray-400">As que falharam continuam pendentes; tente de novo mais tarde.</p>}
            </div>
          )}

          {info.itens.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700">Nenhuma credencial pendente.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-white/[0.03] dark:text-gray-400">
                  <tr><th className="px-4 py-3">Conta</th><th className="px-4 py-3">Código</th><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Cadastro</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {info.itens.map((i) => (
                    <tr key={i.id}>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{i.tipo === "encarregado" ? "Encarregado" : "Estudante"}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{i.codigo}</td>
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">{i.nome}</td>
                      <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{formatarDataHora(i.criado_em)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
