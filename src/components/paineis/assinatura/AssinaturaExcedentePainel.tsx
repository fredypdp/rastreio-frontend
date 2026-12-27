"use client";

import Alert from "@/components/ui/alert/Alert";
import ExcedenteCompraPainel from "@/components/paineis/ExcedenteCompraPainel";
import { AssinaturaSubtela, PagamentosEmAberto, useAssinaturaTela } from "@/components/paineis/assinatura/AssinaturaTela";

/** /assinatura/excedente — comprar mais estudantes (excedente) para o período em curso. */
export default function AssinaturaExcedentePainel() {
  const t = useAssinaturaTela();
  if (t.carregando) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando...</p>;
  return (
    <AssinaturaSubtela
      titulo="Mais estudantes (excedente)"
      descricao="Precisa cadastrar mais estudantes do que o limite contratado? Compre o excedente para o período em curso."
      erro={t.erro}
    >
      {t.erroPedidos && <Alert variant="error" title="Não foi possível carregar os pedidos" message={t.erroPedidos} />}
      <PagamentosEmAberto visiveis={t.visiveis} emAberto={t.emAberto} acompanhar={t.acompanhar} aposPagamento={t.aposPagamento} />
      <ExcedenteCompraPainel elegivel={t.podeExcedente} pedidos={t.pedidos} onPedido={t.acompanhar} onRecarregarPedidos={t.carregarPedidos} onLimiteAumentado={t.aposPagamento} />
    </AssinaturaSubtela>
  );
}
