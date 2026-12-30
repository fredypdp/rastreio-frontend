// Uma linha por módulo e período do que se paga por estudantes (excedente e
// diferença de cobertura). "Cobre" diz o intervalo que a linha paga.
import { NOME_DO_MODULO } from "@/lib/modulos/rotas";
import type { LinhaExcedente } from "@/types/modulos";
import { formatarKz } from "@/components/paineis/ServicosShared";
import { NOME_DO_PLANO, formatarData } from "@/components/paineis/modulosShared";

/** Intervalo coberto: o da linha e, sem datas próprias, o do período. */
export function intervaloDaLinha(l: LinhaExcedente): string {
  const desde = l.vale_desde ?? l.periodo_inicio;
  const ate = l.vale_ate ?? l.periodo_fim;
  if (!desde && !ate) return "—";
  const comecou = desde ? new Date(desde).getTime() <= Date.now() : true;
  const inicio = comecou ? "de hoje" : `de ${formatarData(desde)}`;
  return ate ? `${inicio} até ${formatarData(ate)}` : `a partir ${inicio}`;
}

export default function LinhasDeCobranca({ linhas }: { linhas: LinhaExcedente[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-gray-500 dark:text-gray-400">
          <tr>
            <th className="py-2 pr-4 font-medium">Módulo</th>
            <th className="py-2 pr-4 font-medium">Plano</th>
            <th className="py-2 pr-4 font-medium">Cobre</th>
            <th className="py-2 pr-4 font-medium">Estudantes a cobrar</th>
            <th className="py-2 pr-4 font-medium">Por estudante e mês</th>
            <th className="py-2 pr-4 font-medium">Meses a cobrar</th>
            <th className="py-2 font-medium">Valor</th>
          </tr>
        </thead>
        <tbody className="text-gray-700 dark:text-gray-300">
          {linhas.map((l) => (
            <tr key={`${l.modulo}-${l.periodo_id ?? "novo"}-${l.vale_desde ?? ""}`} className="border-t border-gray-100 dark:border-white/[0.05]">
              <td className="py-2 pr-4">{NOME_DO_MODULO[l.modulo] ?? l.modulo}</td>
              <td className="py-2 pr-4">{NOME_DO_PLANO[l.plano] ?? l.plano}</td>
              <td className="py-2 pr-4">{intervaloDaLinha(l)}</td>
              <td className="py-2 pr-4">{l.quantidade_cobrada}</td>
              <td className="py-2 pr-4">{formatarKz(l.preco_unitario)}</td>
              <td className="py-2 pr-4">{l.meses_restantes}</td>
              <td className="py-2">{formatarKz(l.valor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
