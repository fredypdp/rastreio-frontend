// src/app/(painel)/faltas/configuracoes/PageContent.tsx
"use client";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import Link from "next/link";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Icon from "@/components/ui/Icon";
import { useUserCookie } from "@/hooks/useUserCookie";
import { useUserType } from "@/hooks/useRoutePermission";
import UnauthorizedAccess from "@/components/guards/UnauthorizedAccess";
import ConfiguracaoFaltas from "@/components/faltas/ConfiguracaoFaltas";
import { tipoEnsinoDaAcademia } from "@/lib/periodo";

export default function PageContent() {
  const { user, loading } = useUserCookie();
  const { isAcademia } = useUserType();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-500" />
      </div>
    );
  }

  if (!user || !isAcademia) {
    return <UnauthorizedAccess requiredTypes={["academia"]} message="Esta página está disponível apenas para instituições." />;
  }

  return (
    <div>
      <PageBreadcrumb pageTitle="Configurações de Faltas" />

      <div className="max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <BotaoVoltar href="/faltas" destino="faltas" />
        </div>

        <ConfiguracaoFaltas tipoEnsino={tipoEnsinoDaAcademia(user.academia?.nivel)} />
      </div>
    </div>
  );
}
