"use client";

import { useState } from "react";
import { assinaturaService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import type { CotacaoExcedenteResponse, MetodoPagamentoModulo, PedidoModulo } from "@/types/modulos";
import Alert from "@/components/ui/alert/Alert";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { NOME_DO_PLANO } from "@/components/paineis/modulosShared";
import { CheckoutPagamento, ehPedidoPendente, pedidoAberto } from "@/components/paineis/modulosPagamento";

/**
 * Compra de excedente de estudantes (Parte 10): mais vagas até ao fim do período
 * pago de cada módulo cobrado por estudante, numa cobrança única. O preço é por
 * estudante, pelos meses que faltam de cada módulo; o limite só sobe depois do
 * pagamento completo. Só com a Gestão Acadêmica paga em curso (a demonstração
 * não conta). O pagamento do pedido criado aparece em "Pagamentos em aberto".
 */
export default function ExcedenteCompraPainel({
  elegivel,
  pedidos,
  onPedido,
  onRecarregarPedidos,
}: {
  elegivel: boolean;
  pedidos: PedidoModulo[];
  onPedido: (p: PedidoModulo) => void;
  onRecarregarPedidos: () => Promise<void>;
}) {
  const [quantidadeTexto, setQuantidadeTexto] = useState("");
  const [cotacao, setCotacao] = useState<CotacaoExcedenteResponse["data"] | null>(null);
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

  const criarPedido = async (metodo: MetodoPagamentoModulo, telefone?: string) => {
    if (!cotacao) return;
    try {
      const r = await assinaturaService.comprarExcedente({ quantidade: cotacao.quantidade, metodo, telefone });
      onPedido(r.data);
      setComprando(false);
      setCotacao(null);
      setQuantidadeTexto("");
      setMensagem("Pedido criado. Pague-o em \"Pagamentos em aberto\", no topo desta página: o limite só sobe depois do pagamento.");
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (!ehPedidoPendente(e)) throw e;
      await onRecarregarPedidos();
      setComprando(false);
      setMensagem("Já existe um pedido de excedente em aberto. Pague-o ou cancele-o antes de fazer outro.");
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
            Precisa de mais vagas antes de renovar? Compre estudantes a mais: o limite sobe em todos os módulos cobrados por estudante que estão pagos, até ao fim do período de cada
            um, e só depois do pagamento completo.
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
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Módulo</th>
                      <th className="py-2 pr-4 font-medium">Plano</th>
                      <th className="py-2 pr-4 font-medium">Por estudante e mês</th>
                      <th className="py-2 pr-4 font-medium">Meses que faltam</th>
                      <th className="py-2 font-medium">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-700 dark:text-gray-300">
                    {cotacao.linhas.map((l) => (
                      <tr key={l.modulo} className="border-t border-gray-100 dark:border-white/[0.05]">
                        <td className="py-2 pr-4">{NOME_DO_MODULO[l.modulo] ?? l.modulo}</td>
                        <td className="py-2 pr-4">{NOME_DO_PLANO[l.plano] ?? l.plano}</td>
                        <td className="py-2 pr-4">{formatarKz(l.preco_unitario)}</td>
                        <td className="py-2 pr-4">{l.meses_restantes}</td>
                        <td className="py-2">{formatarKz(l.valor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-lg font-semibold text-gray-800 dark:text-white/90">
                Total para {cotacao.quantidade} estudante(s): {formatarKz(cotacao.total)}
              </p>
              {!comprando ? (
                <Button acao size="sm" type="button" onClick={() => setComprando(true)}>
                  Comprar excedente
                </Button>
              ) : (
                <CheckoutPagamento valor={cotacao.total} rotulo={`Excedente de ${cotacao.quantidade} estudante(s)`} onConfirmar={criarPedido} />
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
