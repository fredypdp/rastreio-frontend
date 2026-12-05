"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useModulos } from "@/context/ModulosContext";
import { NOME_DO_MODULO, rotaAssinaturaDoModulo } from "@/lib/modulos/rotas";
import type { AssinaturaResponse, ModuloCatalogo, PedidoModulo } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Alert from "@/components/ui/alert/Alert";
import Badge from "@/components/ui/badge/Badge";
import Button from "@/components/ui/button/Button";
import { formatarKz } from "@/components/paineis/ServicosShared";
import ExcedenteCompraPainel from "@/components/paineis/ExcedenteCompraPainel";
import PedidosModulosPainel from "@/components/paineis/PedidosModulosPainel";
import { PagamentoDoPedido, pedidoAberto, usePedidosModulos } from "@/components/paineis/modulosPagamento";
import {
  NOME_DA_ORIGEM,
  NOME_DO_PLANO,
  ROTULO_DA_SITUACAO,
  formatarData,
  resumoDoEstado,
  situacaoDoPeriodo,
} from "@/components/paineis/modulosShared";

/**
 * /assinatura — Minha assinatura / Módulos (só a academia). Mostra o estado de
 * cada módulo, o limite de estudantes, a demonstração gratuita, o histórico de
 * períodos, os pagamentos em aberto, a compra de excedente (Parte 10) e o
 * histórico de pedidos. A contratação de cada módulo está na página do módulo.
 */
export default function MinhaAssinaturaPainel() {
  const { recarregar } = useModulos();
  const { pedidos, total: totalPedidos, erro: erroPedidos, carregar: carregarPedidos, atualizar: atualizarPedido } = usePedidosModulos();
  const [dados, setDados] = useState<AssinaturaResponse["data"] | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [ativando, setAtivando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  // Pedidos que a pessoa acompanhou nesta visita: o resultado (pago, cancelado...) fica visível em vez de sumir.
  const [acompanhados, setAcompanhados] = useState<string[]>([]);

  const carregar = useCallback(async () => {
    try {
      setDados((await assinaturaService.minha()).data);
      setErro(null);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível carregar a sua assinatura."));
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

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
    } finally {
      setAtivando(false);
    }
  };

  /** Pagamento confirmado: o limite, os módulos e os avisos de módulo inativo mudam. */
  const aposPagamento = async () => {
    await Promise.all([carregar(), recarregar()]);
  };

  if (carregando) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando a assinatura...</p>;

  const modulos: ModuloCatalogo[] = dados?.modulos ?? [];
  const nomeDe = (id: string) => NOME_DO_MODULO[id as keyof typeof NOME_DO_MODULO] ?? id;
  const emAberto = pedidos.filter(pedidoAberto);
  const visiveis = pedidos.filter((p) => pedidoAberto(p) || acompanhados.includes(p.id));
  const acompanhar = (p: PedidoModulo) => {
    atualizarPedido(p);
    setAcompanhados((ids) => (ids.includes(p.id) ? ids : [...ids, p.id]));
  };
  // Excedente só com a Gestão Académica paga em curso (a demonstração não conta).
  const gestao = dados?.estados.find((e) => e.modulo === "gestao_academica");
  const podeExcedente = !!gestao?.ativo && gestao.origem !== "demonstracao";

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Minha assinatura" />
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      {mensagem && <Alert variant="success" title="Demonstração ativada" message={mensagem} />}
      {erroPedidos && <Alert variant="error" title="Não foi possível carregar os pedidos" message={erroPedidos} />}

      {visiveis.length > 0 && (
        <section aria-label="Pagamentos em aberto" className="space-y-3">
          <h2 className="font-semibold text-gray-800 dark:text-white/90">{emAberto.length > 0 ? "Pagamentos em aberto" : "Resultado do pagamento"}</h2>
          {visiveis.map((p) => (
            <PagamentoDoPedido key={p.id} pedido={p} onAtualizado={acompanhar} onPago={() => void aposPagamento()} />
          ))}
        </section>
      )}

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
              Estudante finalizado, inativo ou desvinculado libera a vaga. O limite é o da Gestão Académica.
            </p>
          </section>

          {dados.demonstracao.disponivel && (
            <section aria-label="Demonstração gratuita" className="flex flex-col gap-3 rounded-xl border border-brand-200 bg-brand-50/40 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-brand-500/30 dark:bg-brand-500/10">
              <div>
                <h2 className="font-semibold text-gray-800 dark:text-white/90">Experimente grátis por 15 dias</h2>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  Gestão Académica e Finanças ficam ativas, sem pagar. Na demonstração não é possível cadastrar estudantes nem encarregados, e as credenciais de
                  secretários e professores são enviadas por e-mail. Só pode ser usada uma vez.
                </p>
              </div>
              <Button acao onClick={comecarDemonstracao} disabled={ativando}>
                {ativando ? "Ativando..." : "Começar a demonstração"}
              </Button>
            </section>
          )}
          {!dados.demonstracao.disponivel && dados.demonstracao.usada && !dados.demonstracao.em_curso && (
            <p className="text-sm text-gray-500 dark:text-gray-400">A demonstração gratuita desta academia já foi usada.</p>
          )}

          <section aria-label="Módulos" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {modulos.map((m) => (
              <article key={m.id} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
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
                {m.estado.fim_contratado && m.estado.fim && m.estado.fim_contratado !== m.estado.fim && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">Já renovado até {formatarData(m.estado.fim_contratado)}.</p>
                )}
                <div className="mt-auto pt-1">
                  <Link href={rotaAssinaturaDoModulo(m.id)} className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
                    {m.estado.ativo ? "Ver planos e renovar" : "Ver planos e preços"}
                  </Link>
                </div>
              </article>
            ))}
          </section>

          <ExcedenteCompraPainel elegivel={podeExcedente} pedidos={pedidos} onPedido={acompanhar} onRecarregarPedidos={carregarPedidos} />

          <section aria-label="Histórico de períodos" className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
            <h2 className="mb-3 font-semibold text-gray-800 dark:text-white/90">Histórico de períodos</h2>
            {dados.periodos.length === 0 ? (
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
                        <td className="py-2 pr-4">{p.limite > 0 ? p.limite : "—"}</td>
                        <td className="py-2 pr-4">{p.origem === "demonstracao" ? "Grátis" : formatarKz(p.valor)}</td>
                        <td className="py-2">{ROTULO_DA_SITUACAO[situacaoDoPeriodo(p)]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <PedidosModulosPainel pedidos={pedidos} total={totalPedidos} />
        </>
      )}
    </div>
  );
}
