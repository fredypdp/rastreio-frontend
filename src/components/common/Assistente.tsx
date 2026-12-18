"use client";
// src/components/common/Assistente.tsx
//
// Parte 14 do Plano de Atualizações 2 — o ÚNICO assistente por etapas do painel (formulário longo
// dividido em passos). Mostra o passo atual e os demais, e os botões Voltar/Continuar; na última
// etapa mostra o botão final (ex.: Salvar).
//
// Regras:
// - Quem usa guarda os DADOS (estado do formulário); o assistente só controla QUAL etapa é a atual.
// - A etapa pode viver na URL (`?etapa=`, ver `useEtapaNaUrl`) para o "voltar" do navegador voltar
//   uma etapa. Segredos (senhas, chaves) NUNCA vão para a URL nem para o armazenamento do navegador.
// - `podeAvancar(indice)` valida a etapa antes de seguir; devolver false mantém o usuário nela.
// - Ao tentar avançar sem poder, a etapa mostra os próprios erros (quem usa decide como).

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/button/Button";

export interface EtapaDoAssistente {
  id: string;
  titulo: string;
}

interface AssistenteProps {
  etapas: EtapaDoAssistente[];
  /** Índice (0..n-1) da etapa atual. */
  etapa: number;
  onMudarEtapa: (indice: number) => void;
  /** Valida a etapa atual antes de avançar. Padrão: sempre pode. */
  podeAvancar?: (indice: number) => boolean;
  /** Botão da última etapa (ex.: "Salvar"). */
  acaoFinal: React.ReactNode;
  /** Botão de cancelar, à esquerda dos botões de navegação. */
  cancelar?: React.ReactNode;
  desabilitado?: boolean;
  children: React.ReactNode;
}

export default function Assistente({ etapas, etapa, onMudarEtapa, podeAvancar, acaoFinal, cancelar, desabilitado, children }: AssistenteProps) {
  const ultima = etapa === etapas.length - 1;
  const atual = etapas[etapa];

  const avancar = () => {
    if (podeAvancar && !podeAvancar(etapa)) return;
    onMudarEtapa(Math.min(etapa + 1, etapas.length - 1));
  };

  return (
    <div className="space-y-5">
      <nav aria-label="Etapas">
        <ol className="flex flex-wrap items-center gap-2 text-sm">
          {etapas.map((e, i) => {
            const estado = i === etapa ? "atual" : i < etapa ? "feita" : "pendente";
            return (
              <li key={e.id} className="flex items-center gap-2" aria-current={i === etapa ? "step" : undefined} data-estado={estado}>
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    estado === "atual"
                      ? "bg-brand-500 text-white"
                      : estado === "feita"
                        ? "bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300"
                        : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                  }`}
                >
                  {i + 1}
                </span>
                <span className={estado === "atual" ? "font-medium text-gray-800 dark:text-white/90" : "text-gray-500 dark:text-gray-400"}>{e.titulo}</span>
                {i < etapas.length - 1 && <span aria-hidden className="mx-1 text-gray-300 dark:text-gray-600">/</span>}
              </li>
            );
          })}
        </ol>
      </nav>

      <section aria-label={atual?.titulo}>{children}</section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>{cancelar}</div>
        <div className="flex gap-3">
          {etapa > 0 && (
            <Button type="button" variant="outline" size="sm" disabled={desabilitado} onClick={() => onMudarEtapa(etapa - 1)}>
              Voltar
            </Button>
          )}
          {ultima ? (
            acaoFinal
          ) : (
            <Button type="button" size="sm" disabled={desabilitado} onClick={avancar}>
              Continuar
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Índice da etapa pedida na URL (`?etapa=id`); 0 se ausente ou desconhecida. */
export function indiceDaEtapa(param: string | null | undefined, ids: string[]): number {
  const i = param ? ids.indexOf(param) : -1;
  return i < 0 ? 0 : i;
}

/**
 * Mantém a etapa na URL (`?etapa=id`). Avançar ADICIONA uma entrada ao histórico (o "voltar" do
 * navegador volta uma etapa); `reiniciar` tira o parâmetro. Só vale enquanto `ativo` (formulário aberto).
 * Quem recarrega a página perde o formulário (os dados ficam só em memória) e o parâmetro é limpo.
 */
export function useEtapaNaUrl(ids: string[], ativo: boolean) {
  const router = useRouter();
  const pathname = usePathname();
  const busca = useSearchParams();
  const chaveIds = ids.join("|");
  const etapa = ativo ? indiceDaEtapa(busca.get("etapa"), ids) : 0;

  const montar = useCallback(
    (id: string | null) => {
      const p = new URLSearchParams(busca.toString());
      if (id) p.set("etapa", id);
      else p.delete("etapa");
      const q = p.toString();
      return q ? `${pathname}?${q}` : pathname;
    },
    [busca, pathname],
  );

  const mudar = useCallback((indice: number) => router.push(montar(ids[indice] ?? null), { scroll: false }), [router, montar, ids]);

  const reiniciar = useCallback(() => {
    if (busca.get("etapa")) router.replace(montar(null), { scroll: false });
  }, [router, montar, busca]);

  // Formulário fechado com `?etapa=` sobrando na URL (recarregou a página): limpa.
  const limpou = useRef(false);
  useEffect(() => {
    if (!ativo && busca.get("etapa") && !limpou.current) {
      limpou.current = true;
      router.replace(montar(null), { scroll: false });
    }
    if (ativo) limpou.current = false;
  }, [ativo, busca, router, montar, chaveIds]);

  return { etapa, mudar, reiniciar };
}
