// src/components/paineis/ModulosGerenciamentoPainel.tsx
//
// Tarefa 53 — /modulos: o gerenciamento dos módulos do Spuri (preços e pagamentos manuais) saiu
// de Configurações e passou a viver aqui, no próprio escopo de módulos. Só administradores; as
// ações de cada subtela continuam exigindo o FPP (o servidor decide). A academia gerencia a sua
// assinatura em /assinatura.
"use client";

import Link from "next/link";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Icon from "@/components/ui/Icon";
import { useUserType } from "@/hooks/useRoutePermission";

const ITENS = [
  { href: "/modulos/precos", icon: "mdi:tag-multiple-outline", rotulo: "Preços dos módulos", descricao: "Consultar os preços de cada módulo e plano, e alterá-los (só o FPP)." },
  { href: "/modulos/pagamentos-manuais", icon: "mdi:cash-check", rotulo: "Pagamentos manuais", descricao: "Registrar o pagamento de um pedido de módulo feito fora da plataforma (só o FPP)." },
];

export default function ModulosGerenciamentoPainel() {
  const { isAdmin, loading } = useUserType();
  if (loading) return <p className="text-sm text-gray-500 dark:text-gray-400">Carregando...</p>;
  if (!isAdmin) {
    return (
      <p className="text-sm text-gray-600 dark:text-gray-300">
        Esta página é dos administradores do Spuri. A sua assinatura está em <Link href="/assinatura" className="font-medium text-brand-600 hover:underline dark:text-brand-400">Assinatura</Link>.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Módulos" />
      <p className="max-w-3xl text-sm text-gray-600 dark:text-gray-300">Gerenciamento dos módulos do Spuri.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {ITENS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-4 transition hover:border-brand-300 hover:bg-brand-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:border-white/[0.05] dark:bg-white/[0.03] dark:hover:border-brand-700"
          >
            <Icon icon={i.icon} width={22} className="mt-0.5 shrink-0 text-brand-500" />
            <span>
              <span className="block font-medium text-gray-800 dark:text-white/90">{i.rotulo}</span>
              <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">{i.descricao}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
