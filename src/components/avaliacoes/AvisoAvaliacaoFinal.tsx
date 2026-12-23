// Plano 2, Parte 3 — aviso persistente enquanto houver instituição superior sem
// avaliação final. O admin vê quantas são; a instituição vê só um texto genérico.
// Calculado pelo servidor a cada visita: some sozinho quando deixa de se aplicar.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { disponibilidadeAvaliacaoFinalService } from "@/lib/api";

const PAGINAS_DA_ACADEMIA = ["/painel", "/notas", "/avaliacoes"];

export default function AvisoAvaliacaoFinal({ tipo, nivel }: { tipo?: string; nivel?: string }) {
  const caminho = usePathname() ?? "";
  const admin = tipo === "admin";
  const superior = tipo === "academia" && nivel === "superior" && PAGINAS_DA_ACADEMIA.some((p) => caminho.startsWith(p));
  // A resposta é guardada com o alvo que a pediu: ao mudar de tela ou de perfil, a antiga não aparece.
  const alvo = admin ? "admin" : superior ? "academia" : null;
  const [aviso, setAviso] = useState<{ alvo: string; texto: string | null } | null>(null);
  const texto = aviso && aviso.alvo === alvo ? aviso.texto : null;

  useEffect(() => {
    let ativo = true;
    const pedido = admin
      ? disponibilidadeAvaliacaoFinalService.semMecanismo().then((r) =>
          r.total > 0 ? `${r.total} instituição(ões) de ensino superior sem avaliação final.` : null,
        )
      : superior
        ? disponibilidadeAvaliacaoFinalService.daAcademia().then((r) => (r.disponivel ? null : r.mensagem ?? "Avaliação final indisponível no momento."))
        : null;
    // Sem permissão ou sem resposta não há aviso: quem decide é o servidor.
    pedido?.then((t) => { if (ativo && alvo) setAviso({ alvo, texto: t }); }).catch(() => undefined);
    return () => { ativo = false; };
  }, [admin, superior, alvo]);

  if (!texto) return null;
  return (
    <div role="alert" className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
      <Icon icon="mdi:alert-outline" width={18} />
      <span>{texto}</span>
      {admin && (
        <Link href="/avaliacoes/guias-avaliacao-final" className="font-medium underline">
          Ver a lista
        </Link>
      )}
    </div>
  );
}
