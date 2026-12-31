"use client"

import { useSidebar } from "@/context/SidebarContext";
import AppHeader from "@/layout/AppHeader";
import AppSidebar from "@/layout/AppSidebar";
import Backdrop from "@/layout/Backdrop";
import React from "react";
import { ehEncarregado, temPermissao } from '@/lib/perfil-efetivo';
import BannerEducando from '@/components/encarregado/BannerEducando';
import { useUserCookie } from '@/hooks/useUserCookie';
import RouteGuard from "@/components/guards/RouteGuard";
import AvisoContaDesvinculada from "@/components/estudante/AvisoContaDesvinculada";
import { ModulosProvider } from "@/context/ModulosContext";
import AvisoAvaliacaoFinal from "@/components/avaliacoes/AvisoAvaliacaoFinal";
import AvisoModuloInativo from "@/components/modulos/AvisoModuloInativo";
import BloqueioDeAcoes from "@/components/modulos/BloqueioDeAcoes";
import { ConteudoDaPagina, SubtelaAnfitriao, SubtelaProvider } from "@/context/SubtelaContext";

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  const { isExpanded, isHovered } = useSidebar();
  const { user } = useUserCookie();

  const contentPadding = isExpanded || isHovered
    ? "lg:pl-[290px]"
    : "lg:pl-[90px]";

  // A moldura abre logo. Só o conteúdo espera (RouteGuard e BloqueioDeAcoes).
  return (
    <ModulosProvider>
      <div className="flex min-h-screen">
        <AppSidebar />
        <Backdrop />

        <div className={`flex flex-col flex-1 min-w-0 transition-all duration-300 ${contentPadding}`}>
          <AppHeader />

          <div className="p-4 mx-auto w-full max-w-(--breakpoint-2xl) md:p-6">
            <RouteGuard>
              {ehEncarregado(user) && user?.educando_ativo && <BannerEducando educando={user.educando_ativo} />}
              {user?.tipo === 'estudante' && user.estudante?.status === 'inativo' && <AvisoContaDesvinculada />}
              <AvisoModuloInativo />
              <AvisoAvaliacaoFinal tipo={temPermissao(user, 'avaliacoes.ver') ? user?.tipo : undefined} nivel={user?.academia?.nivel} />
              <SubtelaProvider>
                <SubtelaAnfitriao />
                <ConteudoDaPagina>
                  <BloqueioDeAcoes>{children}</BloqueioDeAcoes>
                </ConteudoDaPagina>
              </SubtelaProvider>
            </RouteGuard>
          </div>
        </div>
      </div>
    </ModulosProvider>
  );
}
