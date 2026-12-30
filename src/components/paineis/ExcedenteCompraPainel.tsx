"use client";

import { useState } from "react";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import type { CotacaoExcedente, MetodoPagamentoModulo, PedidoModulo } from "@/types/modulos";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";
import LinhasDeCobranca from "@/components/paineis/LinhasDeCobranca";
import { CheckoutPagamento, ehPedidoPendente, pedidoAberto } from "@/components/paineis/modulosPagamento";

/**
 * Mais estudantes (Parte 10, e Partes 41 e 47 do Plano 2): o limite é o da
 * Gestão Acadêmica; os outros módulos pagos pagam só o que ainda não cobrem,
 * numa cobrança única. Na Gestão Acadêmica só se paga o que passa de 1.000; sem
 * nada a pagar, o limite sobe na hora. Só com a Gestão Acadêmica paga em curso
 * (a demonstração não conta).
 */
export default function ExcedenteCompraPainel({
  elegivel,
  pedidos,
  onPedido,
  onRecarregarPedidos,
  onLimiteAumentado,
}: {
  elegivel: boolean;
  pedidos: PedidoModulo[];
  onPedido: (p: PedidoModulo) => void;
  onRecarregarPedidos: () => Promise<void>;
  /** O limite subiu sem pagamento: a tela relê a assinatura. */
  onLimiteAumentado?: () => Promise<void>;
}) {
  const [quantidadeTexto, setQuantidadeTexto] = useState("");
  const [cotacao, setCotacao] = useState<CotacaoExcedente | null>(null);
  const [aumentando, setAumentando] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [comprando, setComprando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const quantidade = Number(quantidadeTexto);
  const quantidadeValida = Number.isInteger(quantidade) && quantidade > 0;
  const aberto = pedidos.some((p) => p.tipo === "excedente" && pedidoAberto(p));

  const cotar = async () => {
    setCalculando(true);
    setErro(null);
    setMensagem(null);
    try {
      setCotacao((await assinaturaService.cotarExcedente(quantidade)).data);
    } catch (e) {
      setCotacao(null);
      setErro(formatApiError(e, "Não foi possível calcular o excedente."));
    } finally {
      setCalculando(false);
    }
  };

  const comprar = async (metodo?: MetodoPagamentoModulo, telefone?: string) => {
    if (!cotacao) return;
    try {
      const r = await assinaturaService.comprarExcedente({ quantidade: cotacao.quantidade, limite_atual: cotacao.limite_atual, metodo, telefone });
      setComprando(false);
      setCotacao(null);
      setQuantidadeTexto("");
      if ("sem_pagamento" in r) {
        setMensagem(`Limite aumentado para ${r.data.limite_novo} estudantes, sem valor a pagar.`);
        await onLimiteAumentado?.();
        return;
      }
      onPedido(r.data);
      setMensagem("Pedido criado. Pague-o em \"Pagamentos em aberto\", no topo desta página: o limite só sobe depois do pagamento.");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (!ehPedidoPendente(e)) throw e;
      await onRecarregarPedidos();
      setComprando(false);
      setMensagem(formatApiError(e, "Há um pedido em aberto. Pague-o ou cancele-o antes de fazer outro."));
    }
  };

  const aumentarSemPagar = async () => {
    setAumentando(true);
    setErro(null);
    try {
      await comprar();
    } catch (e) {
      setCotacao(null);
      setErro(formatApiError(e, "Não foi possível aumentar o limite."));
    } finally {
      setAumentando(false);
    }
  };

  return (
    <section aria-label="Excedente de estudantes" className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <h2 className="font-semibold text-gray-800 dark:text-white/90">Mais estudantes (excedente)</h2>
      {!elegivel ? (
        <p className="text-sm text-gray-600 dark:text-gray-300">
          O excedente só pode ser comprado com a Gestão Acadêmica paga em curso. Contrate ou renove a Gestão Acadêmica primeiro.
        </p>
      ) : aberto ? (
        <p className="text-sm text-gray-600 dark:text-gray-300">Já existe um pedido de excedente em aberto. Pague-o ou cancele-o em &quot;Pagamentos em aberto&quot; para fazer outro.</p>
      ) : (
        <>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Precisa de mais vagas antes de renovar? Acrescente estudantes ao limite da Gestão Acadêmica. O novo limite vale também para as renovações já pagas, e os
            outros módulos pagos sobem juntos, pagando só o que ainda não cobrem.
          </p>
          {mensagem && <Alert variant="info" title="Excedente" message={mensagem} />}
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <Label>Estudantes a acrescentar</Label>
              <InputField
                type="number"
                min="1"
                step={1}
                value={quantidadeTexto}
                inputMode="numeric"
                onChange={(e) => {
                  setQuantidadeTexto(e.target.value);
                  setCotacao(null);
                  setComprando(false);
                }}
              />
            </div>
            <Button size="sm" variant="outline" type="button" disabled={!quantidadeValida || calculando} onClick={() => void cotar()}>
              {calculando ? "Calculando..." : "Calcular preço"}
            </Button>
          </div>
          {erro && <Alert variant="error" title="Não foi possível calcular" message={erro} />}

          {cotacao && (
            <div className="space-y-3">
              <LinhasDeCobranca linhas={cotacao.linhas} />
              <p className="text-lg font-semibold text-gray-800 dark:text-white/90">
                Novo limite: {cotacao.limite_novo} estudantes · total: {formatarKz(cotacao.total)}
              </p>
              {!cotacao.requer_pagamento ? (
                <Button acao size="sm" type="button" disabled={aumentando} onClick={() => void aumentarSemPagar()}>
                  {aumentando ? "Aumentando..." : "Aumentar o limite sem pagar"}
                </Button>
              ) : !comprando ? (
                <Button acao size="sm" type="button" onClick={() => setComprando(true)}>
                  Comprar excedente
                </Button>
              ) : (
                <CheckoutPagamento valor={cotacao.total} rotulo={`Excedente de ${cotacao.quantidade} estudante(s)`} onConfirmar={comprar} />
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
