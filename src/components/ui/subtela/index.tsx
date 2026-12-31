// src/components/ui/subtela/index.tsx
//
// Tarefa 53 — substitui o <Modal> para tudo o que é formulário (e confirmação com campo, como o
// motivo): em vez de um pop-up, abre uma SUBTELA no lugar do conteúdo da página, com o botão
// "Voltar" padrão. A API é a do Modal (isOpen, onClose, className, children) para a troca ser
// direta. Confirmações simples, sem nenhum campo, continuam a poder usar o <Modal>.
"use client";

import BotaoVoltar from "@/components/common/BotaoVoltar";
import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { useSubtelaContext } from "@/context/SubtelaContext";
import { escapeEhDeUmCampo } from "@/lib/utils/escape";

interface SubtelaProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Mantida por compatibilidade com o Modal; a subtela ocupa a largura da página. */
  className?: string;
  /** Título opcional da subtela (mostrado ao lado do botão Voltar). */
  titulo?: string;
  /** Texto depois de "Voltar para" (ex.: "professores"). */
  voltarPara?: string;
  /** Mantidas por compatibilidade com o Modal (não têm efeito). */
  showCloseButton?: boolean;
  isFullscreen?: boolean;
}

export const Subtela: React.FC<SubtelaProps> = ({ isOpen, onClose, children, titulo, voltarPara }) => {
  const ctx = useSubtelaContext();
  const registrar = ctx?.registrar;

  // Conta a subtela aberta (o layout esconde o conteúdo da página enquanto houver alguma).
  useEffect(() => {
    if (!isOpen || !registrar) return;
    const desfazer = registrar();
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
    return desfazer;
  }, [isOpen, registrar]);

  // Esc volta, como no Modal.
  useEffect(() => {
    if (!isOpen) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !escapeEhDeUmCampo(e.target)) onClose();
    };
    document.addEventListener("keydown", aoTeclar, true);
    return () => document.removeEventListener("keydown", aoTeclar, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const conteudo = (
    <section data-subtela="" className="space-y-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03] lg:p-8">
      <div className="flex flex-wrap items-center gap-3">
        <BotaoVoltar onClick={onClose} destino={voltarPara} />
        {titulo && <h2 className="text-lg font-semibold text-gray-800 dark:text-white/90">{titulo}</h2>}
      </div>
      <div>{children}</div>
    </section>
  );

  // Sem anfitrião (fora do layout do painel): aparece no próprio lugar.
  if (!ctx?.anfitriao) return conteudo;
  return createPortal(conteudo, ctx.anfitriao);
};

export default Subtela;
