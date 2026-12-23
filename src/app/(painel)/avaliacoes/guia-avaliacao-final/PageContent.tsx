// Página própria do guia de avaliação final (Plano 2, Parte 3): antes vivia em
// Avaliações Finais e era um passo do Guia de Configuração.
"use client";

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import GuiaAvaliacaoFinalAcademia from "@/components/avaliacoes/GuiaAvaliacaoFinalAcademia";
import { useUserType } from "@/hooks/useRoutePermission";

export default function GuiaAvaliacaoFinalPageContent() {
  const { user, isAcademia, loading } = useUserType();
  if (loading) return <div className="py-16 text-center text-sm text-gray-500">Carregando…</div>;
  return (
    <div>
      <PageBreadcrumb pageTitle="Guia de avaliação final" />
      {isAcademia && user?.academia?.nivel === "superior" ? (
        <GuiaAvaliacaoFinalAcademia />
      ) : (
        <p className="text-sm text-gray-500 dark:text-gray-400">Esta página é só para instituições de ensino superior.</p>
      )}
    </div>
  );
}
