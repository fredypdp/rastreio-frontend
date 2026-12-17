"use client";

import Alert from "@/components/ui/alert/Alert";
import PedidosModulosPainel from "@/components/paineis/PedidosModulosPainel";
import { AssinaturaSubtela, PagamentosEmAberto, useAssinaturaTela } from "@/components/paineis/assinatura/AssinaturaTela";

/** /assinatura/pedidos — pedidos e pagamentos dos módulos. */
export default function AssinaturaPedidosPainel() {
  const t = useAssinaturaTela();
  return (
    <AssinaturaSubtela titulo="Pedidos e pagamentos" descricao="Os pedidos que fez para contratar ou renovar módulos e o resultado de cada pagamento." erro={t.erro}>
      {t.erroPedidos && <Alert variant="error" title="Não foi possível carregar os pedidos" message={t.erroPedidos} />}
      <PagamentosEmAberto visiveis={t.visiveis} emAberto={t.emAberto} acompanhar={t.acompanhar} aposPagamento={t.aposPagamento} />
      <PedidosModulosPainel pedidos={t.pedidos} total={t.totalPedidos} />
    </AssinaturaSubtela>
  );
}
