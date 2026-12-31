// src/layout/AppSidebar.tsx
"use client";
import { montarBarra, type Secao } from "@/lib/paginas";
import { useModulos } from "@/context/ModulosContext";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import {
  ChevronDownIcon,
  HorizontaLDots,
} from "../icons/index";
import Icon from "@/components/ui/Icon";
import SidebarWidget from "./SidebarWidget";
import { isTestesPageEnabled } from '@/lib/app-env';
import { useUserCookie } from '@/hooks/useUserCookie';

import { useAplicarTermos } from "@/hooks/useTermos";
// A barra lateral é DERIVADA do manifesto único de páginas (`lib/paginas.ts`, Parte 14 do Plano 2):
// quais itens existem, a ordem, a seção por módulo e quem vê cada um moram lá. Aqui só se desenha.
// Para criar ou restringir uma página, edite o manifesto; esta tela não repete regra nenhuma.
type NavItem = {
  name: string;
  secao: Secao;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

const secaoDe = (item: { secao: Secao }): Secao => item.secao;

export default function AppSidebar() {
  const aplicarTermos = useAplicarTermos();
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobileSidebar } = useSidebar();
  const pathname = usePathname();
  const { user, loading: loadingUser } = useUserCookie();
  const { situacaoDoModulo, carregando: carregandoModulos } = useModulos();

  useEffect(() => {
    // Fecha a sidebar mobile sempre que a rota mudar (clique em qualquer
    // item de navegação, inclusive subitens, ou navegação programática).
    closeMobileSidebar();
  }, [pathname, closeMobileSidebar]);

  // A partir daqui: posicionamento real (não estimado) da sidebar no mobile.
  // Em vez de supor que o header sempre mede 4rem, medimos a posição real
  // do header (#app-header) e o tamanho real da área visível através da
  // Visual Viewport API, que reflete o espaço restante depois de descontar
  // barras de navegador dinâmicas (topo/rodapé). Assim a sidebar sempre
  // começa logo abaixo do header e nunca invade a área coberta pelo
  // navegador, independente de aparelho, navegador ou altura real do header.
  const [isDesktop, setIsDesktop] = useState(false);
  const [medidaMobile, setMedidaMobile] = useState<{ top: number; height: number } | null>(null);
  // No desktop não há medição (as classes lg: cuidam do posicionamento): o valor é derivado, não guardado
  // por um setState dentro do efeito.
  const mobileBounds = isDesktop ? null : medidaMobile;

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const updateIsDesktop = () => setIsDesktop(desktopQuery.matches);

    updateIsDesktop();
    desktopQuery.addEventListener("change", updateIsDesktop);

    return () => {
      desktopQuery.removeEventListener("change", updateIsDesktop);
    };
  }, []);

  useEffect(() => {
    // No desktop a sidebar não é um overlay sobre o header; as classes
    // Tailwind (lg:) já cuidam do posicionamento e nenhuma medição é
    // necessária.
    if (isDesktop) return;

    const updateBounds = () => {
      const header = document.getElementById("app-header");
      // Fallback de 64px caso o header não seja encontrado por algum motivo.
      const top = header ? header.getBoundingClientRect().bottom : 64;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;

      setMedidaMobile({ top, height: Math.max(viewportHeight - top, 0) });
    };

    updateBounds();

    window.visualViewport?.addEventListener("resize", updateBounds);
    window.visualViewport?.addEventListener("scroll", updateBounds);
    window.addEventListener("resize", updateBounds);
    window.addEventListener("orientationchange", updateBounds);

    return () => {
      window.visualViewport?.removeEventListener("resize", updateBounds);
      window.visualViewport?.removeEventListener("scroll", updateBounds);
      window.removeEventListener("resize", updateBounds);
      window.removeEventListener("orientationchange", updateBounds);
    };
  }, [isDesktop]);

  // Itens da barra para este usuário: derivados do manifesto (tipo, papel, nível da academia,
  // permissões do secretário e situação do módulo para a academia).
  const filteredNavItems = useMemo<NavItem[]>(() => {
    // Enquanto o perfil do usuário ainda está carregando, não exibe nenhum item — evita mostrar por
    // um instante opções que o tipo de usuário não deveria ver.
    if (loadingUser) return [];
    return montarBarra({
      tipo: user?.tipo ?? null,
      tipoReal: user?.tipo_real ?? user?.tipo ?? null,
      papelAdmin: user?.admin?.role ?? null,
      nivel: user?.academia?.nivel ?? null,
      nivelEscolar: user?.academia?.nivel_escolar ?? null,
      permissoes: user?.permissoes,
      emTestes: isTestesPageEnabled(),
      // Enquanto o servidor não diz que módulos existem, os itens de módulo ainda não aparecem.
      situacaoDoModulo: carregandoModulos ? () => 'oculto' : situacaoDoModulo,
    }).map((item) => ({
      name: item.nome,
      secao: item.secao,
      icon: <Icon width="24px" icon={item.icone} />,
      path: item.path,
      subItems: item.subItems,
    }));
  }, [user, loadingUser, situacaoDoModulo, carregandoModulos]);

  // Derive which submenu should be open based on current pathname
  const derivedOpenSubmenu = useMemo(() => {
    let result: { type: "main" | "others"; index: number } | null = null;

    ["main", "others"].forEach((menuType) => {
      filteredNavItems.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (subItem.path === pathname || pathname.startsWith(`${subItem.path}/`)) {
              result = {
                type: menuType as "main" | "others",
                index,
              };
            }
          });
        }
      });
    });

    return result;
  }, [pathname, filteredNavItems]);

  const [manualToggle, setManualToggle] = useState<{
    type: "main" | "others";
    index: number;
    pathname: string;
  } | null>(null);

  const openSubmenu =
    (manualToggle?.pathname === pathname ? manualToggle : null) ?? derivedOpenSubmenu;

  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const isActive = useCallback((path: string) => path === pathname || pathname.startsWith(`${path}/`), [pathname]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setManualToggle((prevManualToggle) => {
      if (
        prevManualToggle &&
        prevManualToggle.type === menuType &&
        prevManualToggle.index === index &&
        prevManualToggle.pathname === pathname
      ) {
        return null;
      }
      return { type: menuType, index, pathname };
    });
  };

  // Itens agrupados por seção (a ordem de `filteredNavItems` já é a das seções); `deslocamento`
  // mantém o índice global de cada item.
  const secoesVisiveis = useMemo(() => {
    const grupos: { secao: Secao; itens: NavItem[]; deslocamento: number }[] = [];
    filteredNavItems.forEach((item, i) => {
      const secao = secaoDe(item);
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo.secao === secao) ultimo.itens.push(item);
      else grupos.push({ secao, itens: [item], deslocamento: i });
    });
    return grupos;
  }, [filteredNavItems]);

  const renderMenuItems = (
    navItems: NavItem[],
    menuType: "main" | "others",
    deslocamento = 0,
  ) => (
    <ul className="flex flex-col gap-4">
      {navItems.map((nav, posicao) => {
        // O índice é GLOBAL (entre todas as seções): o submenu aberto e as alturas dependem dele.
        const index = deslocamento + posicao;
        return (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group  ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"
              }`}
            >
              <span
                className={`${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text">{aplicarTermos(nav.name)}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? "rotate-180 text-brand-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                <span
                  className={`${
                    isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{aplicarTermos(nav.name)}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {aplicarTermos(subItem.name)}
                      <span className="flex items-center gap-1 ml-auto">
                        {subItem.new && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {/*
        Barra de rolagem fina e discreta para o conteúdo interno do sidebar.
        Escopo local via styled-jsx (não requer alterar CSS global).
      */}
      <style jsx>{`
        .sidebar-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(156, 163, 175, 0.4) transparent;
        }
        .sidebar-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .sidebar-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-scrollbar::-webkit-scrollbar-thumb {
          background-color: rgba(156, 163, 175, 0.4);
          border-radius: 9999px;
        }
        .sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: rgba(156, 163, 175, 0.6);
        }
      `}</style>

      <aside
        className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-[calc(100dvh-4rem)] lg:h-[100dvh] overflow-hidden transition-[width,transform] duration-300 ease-in-out z-50 border-r border-gray-200 
          ${
            isExpanded || isMobileOpen
              ? "w-[290px]"
              : isHovered
              ? "w-[290px]"
              : "w-[90px]"
          }
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0`}
        style={
          mobileBounds
            ? { top: `${mobileBounds.top}px`, height: `${mobileBounds.height}px`, marginTop: 0 }
            : undefined
        }
        onMouseEnter={() => !isExpanded && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div
          className={`hidden lg:flex py-8 shrink-0 ${
            !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
          }`}
        >
          <Link href="/painel">
            {isExpanded || isHovered || isMobileOpen ? (
              <>
                <Image
                  className="dark:hidden"
                  src="/images/logo/logo.svg"
                  alt="Logo"
                  width={154}
                  height={32}
                />
                <Image
                  className="hidden dark:block"
                  src="/images/logo/logo-dark.svg"
                  alt="Logo"
                  width={154}
                  height={32}
                />
              </>
            ) : (
              <Image
                src="/images/logo/logo-icon.svg"
                alt="Logo"
                width={32}
                height={32}
              />
            )}
          </Link>
        </div>
        <div className="flex flex-col flex-1 min-h-0 overflow-y-auto duration-300 ease-linear sidebar-scrollbar pt-4 lg:pt-0">
          <nav className="mb-6">
            <div className="flex flex-col gap-6">
              {secoesVisiveis.map(({ secao, itens, deslocamento }) => (
                <div key={secao} aria-label={`Seção ${secao}`}>
                  <h2
                    className={`mb-3 text-xs uppercase flex leading-[20px] text-gray-400 ${
                      !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
                    }`}
                  >
                    {isExpanded || isHovered || isMobileOpen ? (
                      secao
                    ) : (
                      <HorizontaLDots />
                    )}
                  </h2>
                  {renderMenuItems(itens, "main", deslocamento)}
                </div>
              ))}
            </div>
          </nav>
        </div>
      </aside>
    </>
  );
}
