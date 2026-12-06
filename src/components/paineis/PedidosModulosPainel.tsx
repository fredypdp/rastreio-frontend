"use client";

import type { PedidoModulo } from "@/types/modulos";
import Badge from "@/components/ui/badge/Badge";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { formatarData } from "@/components/paineis/modulosShared";
import { COR_DO_ESTADO_PEDIDO, NOME_DO_ESTADO_PEDIDO, descricaoDoPedido } from "@/components/paineis/modulosPagamento";

const NOME_DO_METODO: Record<PedidoModulo["metodo"], string> = { REF: "Referência", GPO: "Multicaixa Express", GPO_QR: "QR Code", MANUAL: "Pago fora da plataforma" };

/** Histórico de pedidos de contratação e de excedente (mais recentes primeiro). O pagamento dos abertos fica em "Pagamentos em aberto". */
export default function PedidosModulosPainel({ pedidos, total }: { pedidos: PedidoModulo[]; total: number }) {
  return (
    <section aria-label="Pedidos e pagamentos" className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <h2 className="mb-3 font-semibold text-gray-800 dark:text-white/90">Pedidos e pagamentos</h2>
      {pedidos.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">Ainda não fez nenhum pedido. Escolha um módulo e contrate o plano que precisa.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="py-2 pr-4 font-medium">Data</th>
                  <th className="py-2 pr-4 font-medium">Pedido</th>
                  <th className="py-2 pr-4 font-medium">Valor</th>
                  <th className="py-2 pr-4 font-medium">Pagamento</th>
                  <th className="py-2 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="text-gray-700 dark:text-gray-300">
                {pedidos.map((p) => (
                  <tr key={p.id} className="border-t border-gray-100 dark:border-white/[0.05]">
                    <td className="py-2 pr-4">{formatarData(p.criado_em)}</td>
                    <td className="py-2 pr-4">{descricaoDoPedido(p)}</td>
                    <td className="py-2 pr-4">{formatarKz(p.valor)}</td>
                    <td className="py-2 pr-4">{NOME_DO_METODO[p.metodo] ?? p.metodo}</td>
                    <td className="py-2">
                      <Badge size="sm" color={COR_DO_ESTADO_PEDIDO[p.estado]}>
                        {NOME_DO_ESTADO_PEDIDO[p.estado]}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {total > pedidos.length && <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">A mostrar os {pedidos.length} pedidos mais recentes de {total}.</p>}
        </>
      )}
    </section>
  );
}
