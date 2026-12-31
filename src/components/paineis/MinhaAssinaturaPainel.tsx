"use client";

import Link from "next/link";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { NOME_DO_MODULO, ROTA_ASSINATURA, rotaAssinaturaDoModulo } from "@/lib/modulos/rotas";
import {
  DIAS_DA_DEMONSTRACAO,
  LIMITE_ESTUDANTES_DEMONSTRACAO,
  ehDemonstracaoIndisponivelComPlanoPago,
  mostrarAvisoDemonstracaoJaUsada,
} from "@/lib/modulos/demonstracao";
import type { ModuloCatalogo } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import Icon from "@/components/ui/Icon";
import { PagamentosEmAberto, useAssinaturaTela } from "@/components/paineis/assinatura/AssinaturaTela";
import { formatarData, resumoDoEstado } from "@/components/paineis/modulosShared";
import { useState } from "react";

/**
 * /assinatura — Minha assinatura (só a academia). Mostra o estado de cada módulo (cada cartão
 * abre a página do módulo), o limite de estudantes e a demonstração gratuita. O que é
 * secundário fica em subtelas, chegadas por botões: Como funciona a cobrança, Mais estudantes
 * (excedente), Histórico de períodos e Pedidos e pagamentos (Tarefa 53).
 */
export default function MinhaAssinaturaPainel() {
  const t = useAssinaturaTela();
  const { dados, carregando, erro, setErro, carregar, aposPagamento, recarregar } = t;
  const [ativando, setAtivando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const comecarDemonstracao = async () => {
    setAtivando(true);
    setErro(null);
    setMensagem(null);
    try {
      const r = await assinaturaService.ativarDemonstracao();
      setMensagem(r.message);
      await Promise.all([carregar(), recarregar()]);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível ativar a demonstração gratuita."));
      // Parte 30: a tela estava desatualizada (um pagamento foi confirmado depois de abri-la). O servidor recusa
      // com a mensagem dele; recarregar faz o botão sumir.
      if (ehDemonstracaoIndisponivelComPlanoPago(e)) await Promise.all([carregar(), recarregar()]);
    } finally {
      setAtivando(false);
    }
  };

  if (carregando) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando a assinatura...</p>;

  const modulos: ModuloCatalogo[] = dados?.modulos ?? [];
  const atalhos = [
    { href: `${ROTA_ASSINATURA}/regras-de-cobranca`, icon: "mdi:book-open-variant-outline", rotulo: "Como funciona a cobrança", descricao: "Limite, excedente, renovação e demonstração." },
    { href: `${ROTA_ASSINATURA}/excedente`, icon: "mdi:account-plus-outline", rotulo: "Mais estudantes (excedente)", descricao: "Compre vagas além do limite contratado." },
    { href: `${ROTA_ASSINATURA}/historico`, icon: "mdi:history", rotulo: "Histórico de períodos", descricao: "Todos os períodos de cada módulo." },
    { href: `${ROTA_ASSINATURA}/pedidos`, icon: "mdi:receipt-text-outline", rotulo: "Pedidos e pagamentos", descricao: "Seus pedidos e o resultado de cada pagamento." },
  ];

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Minha assinatura" />
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      {mensagem && <Alert variant="success" title="Demonstração ativada" message={mensagem} />}
      {t.erroPedidos && <Alert variant="error" title="Não foi possível carregar os pedidos" message={t.erroPedidos} />}

      <PagamentosEmAberto visiveis={t.visiveis} emAberto={t.emAberto} acompanhar={t.acompanhar} aposPagamento={aposPagamento} />

      {dados && (
        <>
          <section aria-label="Limite de estudantes" className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h2 className="mb-3 font-semibold text-gray-800 dark:text-white/90">Limite de estudantes</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Limite atual</dt>
                <dd className="text-lg font-semibold text-gray-800 dark:text-white/90">{dados.limite.vigente}</dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Estudantes ativos</dt>
                <dd className="text-lg font-semibold text-gray-800 dark:text-white/90">{dados.limite.estudantes_ativos}</dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Vagas restantes</dt>
                <dd className="text-lg font-semibold text-gray-800 dark:text-white/90">{dados.limite.vagas_restantes}</dd>
              </div>
              <div>
                <dt className="text-gray-500 dark:text-gray-400">Limite do contrato anterior</dt>
                <dd className="text-lg font-semibold text-gray-800 dark:text-white/90">{dados.limite.anterior > 0 ? dados.limite.anterior : "—"}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              Estudante finalizado, inativo ou desvinculado libera a vaga. O limite é o da Gestão Acadêmica.
            </p>
          </section>

          {dados.demonstracao.disponivel && (
            <section aria-label="Demonstração gratuita" className="flex flex-col gap-3 rounded-xl border border-brand-200 bg-brand-50/40 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-brand-500/30 dark:bg-brand-500/10">
              <div>
                <h2 className="font-semibold text-gray-800 dark:text-white/90">Experimente grátis por {DIAS_DA_DEMONSTRACAO} dias</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Gestão Acadêmica e Finanças ficam ativas, sem pagar. Na demonstração você pode cadastrar estudantes e encarregados (até {LIMITE_ESTUDANTES_DEMONSTRACAO} estudantes),
                  mas as credenciais deles não são enviadas por SMS: ficam pendentes até contratar a Gestão Acadêmica. As credenciais de secretários e professores são enviadas
                  por e-mail. Só pode ser usada uma vez.
                </p>
              </div>
              <Button acao onClick={comecarDemonstracao} disabled={ativando}>
                {ativando ? "Ativando..." : "Começar a demonstração"}
              </Button>
            </section>
          )}
          {mostrarAvisoDemonstracaoJaUsada(dados.demonstracao) && (
            <p className="text-sm text-gray-500 dark:text-gray-400">A demonstração gratuita desta instituição já foi usada.</p>
          )}

          <section aria-label="Módulos" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {modulos.map((m) => (
              // O cartão inteiro é o link para a página do módulo.
              <Link
                key={m.id}
                href={rotaAssinaturaDoModulo(m.id)}
                aria-label={`${m.nome}: abrir a página do módulo`}
                className="group flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 transition hover:border-brand-300 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:border-white/[0.05] dark:bg-white/[0.03] dark:hover:border-brand-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-gray-800 dark:text-white/90">{m.nome}</h2>
                  <Badge size="sm" color={m.estado.ativo ? "success" : "light"}>
                    {m.estado.ativo ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300">{resumoDoEstado(m.estado)}</p>
                {m.cobra_por_estudante && m.estado.ativo && m.estado.origem !== "demonstracao" && (
                  <p className="text-sm text-gray-600 dark:text-gray-300">Limite do período: {m.estado.limite} estudante(s)</p>
                )}
                {m.id !== "gestao_academica" && dados.gestao_academica_contratada === false && (
                  <p className="text-sm text-warning-600 dark:text-warning-400">Contrate primeiro a Gestão Acadêmica.</p>
                )}
                {m.estado.fim_contratado && m.estado.fim && m.estado.fim_contratado !== m.estado.fim && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">Já renovado até {formatarData(m.estado.fim_contratado)}.</p>
                )}
                <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium text-brand-600 group-hover:underline dark:text-brand-400">
                  {m.estado.ativo ? "Ver recursos, planos e renovar" : "Ver recursos, planos e preços"} <Icon icon="mdi:arrow-right" width={16} />
                </span>
              </Link>
            ))}
          </section>

          <section aria-label="Mais opções de assinatura" className="grid gap-3 sm:grid-cols-2">
            {atalhos.map((a) => (
              <Link
                key={a.href}
                href={a.href}
                className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-brand-300 hover:bg-brand-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:border-white/[0.05] dark:bg-white/[0.03] dark:hover:border-brand-700"
              >
                <Icon icon={a.icon} width={22} className="mt-0.5 shrink-0 text-brand-500" />
                <span>
                  <span className="block font-medium text-gray-800 dark:text-white/90">{a.rotulo}</span>
                  <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{a.descricao}</span>
                </span>
              </Link>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
