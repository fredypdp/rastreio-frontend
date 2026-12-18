"use client";
// src/components/modulos/ModuloOcultoBloqueio.tsx
//
// Parte 14 do Plano 2 — módulo NUNCA usado pela academia: as páginas dele não aparecem na barra e,
// quem abre o endereço direto, vê só este bloqueio genérico (regra 10: sem detalhe do módulo para
// quem não contrata) com o botão para a assinatura. O servidor também bloqueia a consulta.

import Link from "next/link";
import { useModulos } from "@/context/ModulosContext";
import { MENSAGEM_SERVICO_INDISPONIVEL, ROTA_ASSINATURA } from "@/lib/modulos/rotas";

export default function ModuloOcultoBloqueio() {
  const { podeContratar } = useModulos();
  return (
    <div role="alert" className="mx-auto mt-10 max-w-xl rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-800 dark:bg-white/[0.03]">
      <p className="text-lg font-semibold text-gray-800 dark:text-white/90">{MENSAGEM_SERVICO_INDISPONIVEL}</p>
      <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
        {podeContratar
          ? "Esta área ainda não foi contratada. Veja os planos disponíveis na assinatura."
          : "Esta área não está disponível no momento."}
      </p>
      {podeContratar && (
        <Link
          href={ROTA_ASSINATURA}
          className="mt-5 inline-flex items-center justify-center rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-brand-600"
        >
          Ir para a assinatura
        </Link>
      )}
    </div>
  );
}
