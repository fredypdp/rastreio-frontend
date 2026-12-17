// src/layout/AppSidebar.tsx
"use client";
import { secretarioPodeAbrir } from "@/lib/perfil-efetivo-regras";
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

// Tarefa 53 — a barra lateral é dividida em SEÇÕES por módulo (o que cada módulo contratado
// libera), para a navegação ser contextualizada. "Geral" e "Administração" não são de módulo.
type Secao = "Geral" | "Gestão Académica" | "Finanças" | "Facturação" | "Serviços" | "Comunicação" | "Administração";

const ORDEM_DAS_SECOES: Secao[] = ["Geral", "Gestão Académica", "Finanças", "Facturação", "Serviços", "Comunicação", "Administração"];

// Seção de cada item (por nome). O que não está aqui fica em "Geral".
const SECAO_DO_ITEM: Record<string, Secao> = {
  Gerenciamento: "Gestão Académica",
  Estudantes: "Gestão Académica",
  Professores: "Gestão Académica",
  "Notas & Faltas": "Gestão Académica",
  Avaliações: "Gestão Académica",
  Solicitações: "Gestão Académica",
  Finanças: "Finanças",
  Pagamentos: "Finanças",
  Facturação: "Facturação",
  Serviços: "Serviços",
  Comunicação: "Comunicação",
  Secretários: "Administração",
  Academias: "Administração",
  Módulos: "Administração",
  Administradores: "Administração",
  Auditoria: "Administração",
  Armazenamento: "Administração",
  Configurações: "Administração",
  Testes: "Administração",
};

const secaoDe = (item: { name: string }): Secao => SECAO_DO_ITEM[item.name] ?? "Geral";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
};

// A ordem deste array é a ordem exibida na barra lateral. Cada tipo de usuário
// vê um subconjunto (filtrado em `filteredNavItems`), sempre nesta mesma ordem
// relativa — por isso uma única sequência serve admin, academia e estudante.
const navItemsBase: NavItem[] = [
  {
    icon: <Icon width="24px" icon="flowbite:grid-outline" />,
    name: "Painel",
    path: "/painel",
  },
  {
    icon: <Icon width="24px" icon="ix:user-profile" />,
    name: "Perfil",
    path: "/perfil",
  },
  {
    icon: <Icon width="24px" icon="mdi:cube-outline" />,
    name: "Assinatura",
    path: "/assinatura",
  },
  {
    icon: <Icon width="24px" icon="mdi:credit-card-outline" />,
    name: "Finanças",
    subItems: [
      { name: "Configurações", path: "/financas/configuracoes" },
      { name: "Gestão de Cobranças", path: "/financas/gestao-cobrancas" },
      { name: "Pagamentos", path: "/financas/pagamentos" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:file-document-outline" />,
    name: "Facturação",
    path: "/facturacao",
  },
  {
    icon: <Icon width="24px" icon="mdi:cash-clock" />,
    name: "Pagamentos",
    path: "/pagamentos",
  },
  {
    name: "Gerenciamento",
    icon: <Icon width="24px" icon="eos-icons:cluster-management-outlined" />,
    subItems: [
      { name: "Cursos",               path: "/gerenciamento/cursos"               },
      { name: "Matérias Disciplinares", path: "/gerenciamento/materias-disciplinares" },
      { name: "Sumários",              path: "/gerenciamento/sumarios"              },
      { name: "Turmas",               path: "/gerenciamento/turmas"               },
    ],
  },
  {
    icon: <Icon width="24px" icon="fluent-emoji-high-contrast:school" />,
    name: "Academias",
    subItems: [
      { name: "Listar",    path: "/academias"           },
      { name: "Cadastrar", path: "/academias/cadastrar" },
      { name: "Solicitações de NIF", path: "/solicitacoes-nif" },
      { name: "Solicitações de cadastro", path: "/academias/solicitacoes-cadastro" },
    ],
  },
  {
    // Tarefa 53: o gerenciamento dos módulos saiu de Configurações.
    icon: <Icon width="24px" icon="mdi:cube-outline" />,
    name: "Módulos",
    subItems: [
      { name: "Visão geral", path: "/modulos" },
      { name: "Preços dos módulos", path: "/modulos/precos" },
      { name: "Pagamentos manuais", path: "/modulos/pagamentos-manuais" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:account-school" />,
    name: "Estudantes",
    subItems: [
      { name: "Listar",    path: "/estudantes"           },
      { name: "Cadastrar", path: "/estudantes/cadastrar" },
      { name: "Credenciais", path: "/estudantes/credenciais" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:account-key-outline" />,
    name: "Secretários",
    path: "/secretarios",
  },
  {
    icon: <Icon width="24px" icon="mdi:human-male-board" />,
    name: "Professores",
    path: "/professores",
  },
  {
    icon: <Icon width="24px" icon="mdi:google-classroom" />,
    name: "Minhas turmas",
    path: "/professor",
  },
  {
    icon: <Icon width="24px" icon="mdi:account-child-outline" />,
    name: "Meus educandos",
    path: "/encarregado",
  },
  {
    name: "Notas & Faltas",
    icon: <Icon width="24px" icon="vaadin:records" />,
    subItems: [
      { name: "Notas",  path: "/notas"  },
      { name: "Faltas", path: "/faltas" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:file-document-edit-outline" />,
    name: "Solicitações",
    path: "/solicitacoes",
  },
  {
    name: "Serviços",
    icon: <Icon width="24px" icon="mdi:package-variant-closed-plus" />,
    subItems: [
      { name: "Catálogo", path: "/servicos-extras/catalogo" },
      { name: "Minhas Inscrições", path: "/servicos-extras/minhas-inscricoes" },
      { name: "Transporte", path: "/servicos-extras/transporte" },
      { name: "Atividades", path: "/servicos-extras/atividades" },
      { name: "Inscrições", path: "/servicos-extras/inscricoes" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:message-text-outline" />,
    name: "Comunicação",
    path: "/comunicacao",
  },
  {
    name: "Avaliações",
    icon: <Icon width="24px" icon="mdi:clipboard-check-outline" />,
    subItems: [
      { name: "Avaliações Finais", path: "/avaliacoes/avaliacoes-finais" },
      { name: "Guias de avaliação final", path: "/avaliacoes/guias-avaliacao-final" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:account-tie-outline" />,
    name: "Administradores",
    path: "/administradores",
  },
  {
    icon: <Icon width="24px" icon="mdi:clipboard-search-outline" />,
    name: "Auditoria",
    path: "/auditoria",
  },
  {
    icon: <Icon width="24px" icon="mdi:cloud-outline" />,
    name: "Armazenamento",
    path: "/armazenamento",
  },
  {
    icon: <Icon width="24px" icon="mdi:cog-outline" />,
    name: "Configurações",
    subItems: [
      { name: "Personalizar", path: "/configuracoes/personalizar" },
      { name: "Ano Letivo", path: "/configuracoes/ano-letivo" },
      { name: "Anos acadêmicos", path: "/configuracoes/anos-academicos" },
      { name: "Categorias de nota", path: "/configuracoes/categorias-nota" },
      { name: "Matrícula", path: "/configuracoes/matricula" },
      { name: "Regras de avaliação", path: "/configuracoes/regras-avaliacao-final" },
      { name: "Segurança", path: "/configuracoes/seguranca" },
      { name: "Sistema", path: "/configuracoes/sistema" },
    ],
  },
  {
    icon: <Icon width="24px" icon="mdi:flask-outline" />,
    name: "Testes",
    path: "/testes",
  },
];

// A ordem de exibição é a das seções; dentro de cada seção vale a ordem de `navItemsBase`.
const navItems: NavItem[] = [...navItemsBase].sort(
  (a, b) => ORDEM_DAS_SECOES.indexOf(secaoDe(a)) - ORDEM_DAS_SECOES.indexOf(secaoDe(b)),
);

export default function AppSidebar() {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered, closeMobileSidebar } = useSidebar();
  const pathname = usePathname();
  const { user, loading: loadingUser } = useUserCookie();

  useEffect(() => {
    // Fecha a sidebar mobile sempre que a rota mudar (clique em qualquer
    // item de navegação, inclusive subitens, ou navegação programática).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    closeMobileSidebar();
  }, [pathname]);

  // A partir daqui: posicionamento real (não estimado) da sidebar no mobile.
  // Em vez de supor que o header sempre mede 4rem, medimos a posição real
  // do header (#app-header) e o tamanho real da área visível através da
  // Visual Viewport API, que reflete o espaço restante depois de descontar
  // barras de navegador dinâmicas (topo/rodapé). Assim a sidebar sempre
  // começa logo abaixo do header e nunca invade a área coberta pelo
  // navegador, independente de aparelho, navegador ou altura real do header.
  const [isDesktop, setIsDesktop] = useState(false);
  const [mobileBounds, setMobileBounds] = useState<{ top: number; height: number } | null>(null);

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
    if (isDesktop) {
      setMobileBounds(null);
      return;
    }

    const updateBounds = () => {
      const header = document.getElementById("app-header");
      // Fallback de 64px caso o header não seja encontrado por algum motivo.
      const top = header ? header.getBoundingClientRect().bottom : 64;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;

      setMobileBounds({ top, height: Math.max(viewportHeight - top, 0) });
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

  // Filtrar navItems baseado no tipo de usuário e no ambiente atual
  const filteredNavItems = useMemo(() => {
    const environmentNavItems = isTestesPageEnabled()
      ? navItems
      : navItems.filter((item) => item.path !== "/testes");

    // Enquanto o perfil do usuário ainda está carregando, não exibe
    // nenhum item — evita mostrar por um instante opções que o tipo
    // de usuário não deveria ver, antes de sabermos qual tipo é.
    if (loadingUser) return [];

    /*
     * user?.academia?.nivel distingue o tipo de instituição: 'escola' | 'superior'
     * user?.academia?.type indica a natureza: 'public' | 'private'
     */
    const isFundamentalOrMixed =
      user?.academia?.nivel === "escola" &&
      ["fundamental", "misto"].includes(user?.academia?.nivel_escolar ?? "");
    const isFundamental =
      user?.academia?.nivel === "escola" &&
      user?.academia?.nivel_escolar === "fundamental";

    const isAdmin = user?.tipo === "admin";
    const isFpp = isAdmin && user?.admin?.role === "fpp";
    // Configurações do sistema: leitura para adm e fpp (só o fpp altera, dentro da página).
    const canSeeSystemSettings = isAdmin && ["fpp", "adm"].includes(user?.admin?.role ?? "");

    return environmentNavItems
      .filter((item) => {
        // Parte 4: professor e encarregado (sem educando) só têm a sua área, o perfil e a segurança.
        if (user?.tipo === "professor" || user?.tipo === "encarregado") {
          return (
            item.path === (user.tipo === "professor" ? "/professor" : "/encarregado") ||
            item.path === "/perfil" ||
            item.name === "Configurações"
          );
        }
        // Secretários: só a conta da academia os gere; professores: academia (ou secretário com permissão).
        if (item.path === "/secretarios") return user?.tipo === "academia" && user?.tipo_real !== "secretario";
        if (item.path === "/professores") return user?.tipo === "academia";
        if (item.path === "/professor") return false;
        // Parte 9: Assinatura só para a conta da academia (o secretário não contrata).
        if (item.path === "/assinatura") return user?.tipo === "academia" && user?.tipo_real !== "secretario";
        // "Meus educandos": o encarregado com educando escolhido continua a vê-lo, para trocar.
        if (item.path === "/encarregado") return user?.tipo_real === "encarregado";
        if (user?.tipo) {
          // Academias: apenas admin
          if (item.name === "Academias") {
            return user.tipo === "admin";
          }
          // Estudantes: admin ou academia
          if (item.name === "Estudantes") {
            return user.tipo === "admin" || user.tipo === "academia";
          }
          // Módulos (gerenciamento do Spuri): apenas admin
          if (item.name === "Módulos") {
            return user.tipo === "admin";
          }
          // Gerenciamento: apenas academia
          if (item.name === "Gerenciamento") {
            return user.tipo === "academia";
          }
          // Configurações: admin FPP, academia ou estudante (segurança)
          if (item.name === "Configurações") {
            return user.tipo === "admin" || user.tipo === "academia" || user.tipo === "estudante";
          }
          // Administradores: apenas admin
          if (item.path === "/administradores") {
            return user.tipo === "admin";
          }
          // Auditoria: admin FPP ou ADM
          if (item.path === "/auditoria") {
            return user.tipo === "admin" && ["fpp", "adm"].includes(user?.admin?.role ?? "");
          }
          // Armazenamento: apenas admin
          if (item.path === "/armazenamento") {
            return user.tipo === "admin";
          }
          // Finanças: qualquer admin ou academia; páginas internas bloqueiam admin não-FPP.
          if (item.name === "Finanças") {
            return user.tipo === "admin" || user.tipo === "academia";
          }
          if (item.path === "/pagamentos") {
            return user.tipo === "estudante";
          }
          // Facturação (Parte 12): a academia (o secretário só com financeiro.ver, pelo guard de rota) e o FPP.
          if (item.path === "/facturacao") {
            return user.tipo === "academia" || (user.tipo === "admin" && user?.admin?.role === "fpp");
          }
          // Testes: apenas academia
          if (item.path === "/testes") {
            return user.tipo === "academia";
          }
          // Comunicação: qualquer administrador ou academia (a própria
          // página decide o que mostrar a cada tipo — aviso de
          // indisponibilidade para academia, gestão completa para admin)
          if (item.path === "/comunicacao") {
            return user.tipo === "admin" || user.tipo === "academia";
          }
        }
        return true;
      })
      .map((item) => {
        // Para academias do ensino fundamental, remover "Cursos" do submenu
        if (item.name === "Gerenciamento" && item.subItems && isFundamental) {
          return {
            ...item,
            subItems: item.subItems.filter(
              (sub) => sub.path !== "/gerenciamento/cursos",
            ),
          };
        }

        // Academias: "Cadastrar" só para admin
        if (item.name === "Academias" && item.subItems) {
          return {
            ...item,
            subItems: item.subItems.filter(
              (sub) => sub.path !== "/academias/cadastrar" || isAdmin,
            ),
          };
        }

        // Configurações: mostrar apenas páginas aplicáveis ao tipo de usuário
        if (item.name === "Configurações" && item.subItems) {
          const academiaSettingsPaths = [
            "/configuracoes/personalizar",
            "/configuracoes/ano-letivo",
            ...(isFundamentalOrMixed ? ["/configuracoes/anos-academicos"] : []),
            "/configuracoes/categorias-nota",
            "/configuracoes/matricula",
            "/configuracoes/regras-avaliacao-final",
            "/configuracoes/seguranca",
          ];
          const visiblePaths = new Set(
            user?.tipo === "professor" || user?.tipo === "encarregado"
              ? ["/configuracoes/seguranca"]
              : user?.tipo === "academia"
              ? academiaSettingsPaths
              : user?.tipo === "admin"
                ? isFpp
                  ? ["/configuracoes/personalizar", "/configuracoes/ano-letivo", "/configuracoes/regras-avaliacao-final", "/configuracoes/seguranca", "/configuracoes/sistema", "/configuracoes/modulos-precos", "/configuracoes/pagamentos-manuais"]
                  : canSeeSystemSettings
                    ? ["/configuracoes/personalizar", "/configuracoes/sistema"]
                    : ["/configuracoes/personalizar"]
                : ["/configuracoes/personalizar", "/configuracoes/regras-avaliacao-final", "/configuracoes/seguranca"],
          );
          return {
            ...item,
            subItems: item.subItems.filter((sub) => visiblePaths.has(sub.path)),
          };
        }

        // Estudantes: "Cadastrar" e "Credenciais" só para academia
        if (item.name === "Estudantes" && item.subItems) {
          return {
            ...item,
            subItems: item.subItems.filter(
              (sub) =>
                (sub.path !== "/estudantes/cadastrar" && sub.path !== "/estudantes/credenciais") || user?.tipo === "academia",
            ),
          };
        }

        // Avaliações: "Guias de avaliação final" só para administradores do Spuri (Tarefa 52)
        if (item.name === "Avaliações" && item.subItems) {
          return {
            ...item,
            subItems: item.subItems.filter(
              (sub) => sub.path !== "/avaliacoes/guias-avaliacao-final" || isAdmin,
            ),
          };
        }

        // Serviços: catálogo/minhas inscrições são do estudante;
        // Transporte, atividades e inscrições são da academia.
        if (item.name === "Serviços" && item.subItems) {
          const estudantePaths = ["/servicos-extras/catalogo", "/servicos-extras/minhas-inscricoes"];
          const academiaPaths = ["/servicos-extras/transporte", "/servicos-extras/atividades", "/servicos-extras/inscricoes"];
          return {
            ...item,
            subItems: item.subItems.filter((sub) => {
              if (estudantePaths.includes(sub.path)) return user?.tipo === "estudante";
              if (academiaPaths.includes(sub.path)) return user?.tipo === "academia";
              return true;
            }),
          };
        }

        return item;
      })
      // Secretário: só vê o que a academia lhe concedeu (o servidor continua a decidir).
      .map((item) => {
        if (user?.tipo_real !== "secretario" || !item.subItems) return item;
        return {
          ...item,
          subItems: item.subItems.filter((sub) => secretarioPodeAbrir(sub.path, user.permissoes)),
        };
      })
      .filter(
        (item) =>
          user?.tipo_real !== "secretario" ||
          !item.path ||
          secretarioPodeAbrir(item.path, user.permissoes),
      )
      // Grupo sem nenhum subitem visível para este tipo de usuário não aparece
      // (evita um botão que abre vazio, ex.: "Serviços" para admin).
      .filter((item) => !item.subItems || item.subItems.length > 0);
  }, [user, loadingUser]);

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
                <span className="menu-item-text">{nav.name}</span>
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
                  <span className="menu-item-text">{nav.name}</span>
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
                      {subItem.name}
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
