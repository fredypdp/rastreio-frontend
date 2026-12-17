// src/components/paineis/assinatura/AssinaturaTela.tsx
//
// Tarefa 53 — peças comuns de /assinatura e das suas subtelas: o carregamento dos dados da
// assinatura e dos pedidos, a lista de pagamentos em aberto e o esqueleto de uma subtela
// (breadcrumb, botão "Voltar para assinatura" no modelo único e título).
"use client";

import { useCallback, useEffect, useState } from "react";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { useModulos } from "@/context/ModulosContext";
import { ROTA_ASSINATURA } from "@/lib/modulos/rotas";
import type { AssinaturaResponse, PedidoModulo } from "@/types/modulos";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import Alert from "@/components/ui/alert/Alert";
import { PagamentoDoPedido, pedidoAberto, usePedidosModulos } from "@/components/paineis/modulosPagamento";

export type DadosAssinatura = AssinaturaResponse["data"];

export function useAssinaturaTela() {
  const { recarregar } = useModulos();
  const pedidosHook = usePedidosModulos();
  const [dados, setDados] = useState<DadosAssinatura | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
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

  /** Pagamento confirmado: o limite, os módulos e os avisos de módulo inativo mudam. */
  const aposPagamento = useCallback(async () => {
    await Promise.all([carregar(), recarregar()]);
  }, [carregar, recarregar]);

  const acompanhar = (p: PedidoModulo) => {
    pedidosHook.atualizar(p);
    setAcompanhados((ids) => (ids.includes(p.id) ? ids : [...ids, p.id]));
  };

  const pedidos = pedidosHook.pedidos;
  const emAberto = pedidos.filter(pedidoAberto);
  const visiveis = pedidos.filter((p) => pedidoAberto(p) || acompanhados.includes(p.id));
  // Excedente só com a Gestão Académica paga em curso (a demonstração não conta).
  const gestao = dados?.estados.find((e) => e.modulo === "gestao_academica");
  const podeExcedente = !!gestao?.ativo && gestao.origem !== "demonstracao";

  return {
    dados, carregando, erro, setErro, carregar, aposPagamento, recarregar,
    pedidos, totalPedidos: pedidosHook.total, erroPedidos: pedidosHook.erro, carregarPedidos: pedidosHook.carregar,
    acompanhar, emAberto, visiveis, podeExcedente,
  };
}

/** Pagamentos em aberto (ou o resultado de um pagamento acompanhado nesta visita). */
export function PagamentosEmAberto({
  visiveis, emAberto, acompanhar, aposPagamento,
}: {
  visiveis: PedidoModulo[];
  emAberto: PedidoModulo[];
  acompanhar: (p: PedidoModulo) => void;
  aposPagamento: () => Promise<void>;
}) {
  if (visiveis.length === 0) return null;
  return (
    <section aria-label="Pagamentos em aberto" className="space-y-3">
      <h2 className="font-semibold text-gray-800 dark:text-white/90">{emAberto.length > 0 ? "Pagamentos em aberto" : "Resultado do pagamento"}</h2>
      {visiveis.map((p) => (
        <PagamentoDoPedido key={p.id} pedido={p} onAtualizado={acompanhar} onPago={() => void aposPagamento()} />
      ))}
    </section>
  );
}

/** Esqueleto de uma subtela de /assinatura: breadcrumb, "Voltar para assinatura" e título. */
export function AssinaturaSubtela({
  titulo, descricao, erro, children,
}: {
  titulo: string;
  descricao?: string;
  erro?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle={`Assinatura — ${titulo}`} />
      <BotaoVoltar href={ROTA_ASSINATURA} destino="assinatura" />
      <div>
        <h1 className="text-xl font-semibold text-gray-800 dark:text-white/90">{titulo}</h1>
        {descricao && <p className="mt-1 max-w-3xl text-sm text-gray-600 dark:text-gray-300">{descricao}</p>}
      </div>
      {erro && <Alert variant="error" title="Não foi possível concluir" message={erro} />}
      {children}
    </div>
  );
}
