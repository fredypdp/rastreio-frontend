"use client";
// src/components/modulos/AvisoModuloInativo.tsx
//
// Parte 9 — aviso (CTA) mostrado no topo de toda tela de um módulo inativo, ou
// de uma tela cujo recurso o plano ativo exclui (ex.: cadastro de estudantes na
// demonstração). A academia vê o botão que leva à página de assinatura do
// módulo; secretário, professor, estudante e encarregado veem só o texto
// genérico, sem botão (regra 10).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useModulos } from "@/context/ModulosContext";
import {
  MENSAGEM_SERVICO_INDISPONIVEL,
  NOME_DO_MODULO,
  NOME_DO_RECURSO,
  moduloDaRota,
  recursoDaRota,
  rotaAssinaturaDoModulo,
} from "@/lib/modulos/rotas";

const CAIXA =
  "mb-4 flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between";
const BOTAO =
  "inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600";

export default function AvisoModuloInativo() {
  const pathname = usePathname();
  const { aplicavel, carregando, inativo, estado, podeContratar, situacaoDoModulo } = useModulos();
  const modulo = moduloDaRota(pathname);
  if (!aplicavel || carregando || !modulo) return null;
  // Módulo nunca usado: a página inteira é substituída pelo bloqueio genérico (BloqueioDeAcoes).
  if (situacaoDoModulo(modulo) === "oculto") return null;

  const nome = NOME_DO_MODULO[modulo];
  if (inativo(modulo)) {
    return (
      <div role="alert" className={`${CAIXA} border-warning-500 bg-warning-50 dark:border-warning-500/30 dark:bg-warning-500/15`}>
        <div>
          <p className="font-semibold text-gray-800 dark:text-white/90">
            {podeContratar ? `O módulo ${nome} não está ativo` : MENSAGEM_SERVICO_INDISPONIVEL}
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {podeContratar
              ? "Pode consultar as informações, mas as ações deste módulo ficam bloqueadas até ele ser contratado."
              : "Pode consultar as informações, mas as ações desta área não estão disponíveis."}
          </p>
        </div>
        {podeContratar && (
          <Link href={rotaAssinaturaDoModulo(modulo)} className={BOTAO}>
            Ver planos e contratar
          </Link>
        )}
      </div>
    );
  }

  const recurso = recursoDaRota(pathname);
  const e = estado(modulo);
  if (recurso && e?.ativo && e.recursos_excluidos.includes(recurso)) {
    return (
      <div role="status" className={`${CAIXA} border-blue-light-500 bg-blue-light-50 dark:border-blue-light-500/30 dark:bg-blue-light-500/15`}>
        <div>
          <p className="font-semibold text-gray-800 dark:text-white/90">
            {podeContratar ? `${NOME_DO_RECURSO[recurso]} não está disponível na demonstração gratuita` : MENSAGEM_SERVICO_INDISPONIVEL}
          </p>
          {podeContratar && (
            <p className="text-sm text-gray-600 dark:text-gray-300">Contrate um plano do módulo {nome} para usar este recurso.</p>
          )}
        </div>
        {podeContratar && (
          <Link href={rotaAssinaturaDoModulo(modulo)} className={BOTAO}>
            Ver planos e contratar
          </Link>
        )}
      </div>
    );
  }
  return null;
}
