// src/app/(painel)/professor/lancar-faltas/PageContent.tsx
"use client";
import BotaoVoltar from "@/components/common/BotaoVoltar";
import Link from 'next/link';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import Icon from '@/components/ui/Icon';
import { useUserCookie } from '@/hooks/useUserCookie';
import { useUserType } from '@/hooks/useRoutePermission';
import UnauthorizedAccess from '@/components/guards/UnauthorizedAccess';
import LancamentoFaltasForm from './LancamentoFaltasForm';

export default function PageContent() {
  const { user, loading } = useUserCookie();
  const { isProfessor } = useUserType();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-500" />
      </div>
    );
  }

  if (!user || !isProfessor) {
    return <UnauthorizedAccess requiredTypes={['professor']} message="Esta página está disponível apenas para professores." />;
  }

  return (
    <div>
      <PageBreadcrumb pageTitle="Lançar Faltas" />

      <div className="max-w-3xl">
        <div className="flex items-center gap-3 mb-6">
          <BotaoVoltar href="/professor" destino="minhas turmas" />
        </div>

        <LancamentoFaltasForm />
      </div>
    </div>
  );
}
