"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";
import { useConfirmacao } from "@/hooks/useConfirmacao";
import { encarregadoService } from "@/lib/api";
import { feedbackDoReenvio, textoConfirmacaoReenvio, textoErroDoReenvio, type FeedbackReenvio } from "@/lib/contas/reenvio-credenciais";

/**
 * "Reenviar credenciais" do encarregado (Parte 15). Só é mostrado quando a API
 * diz `pode_reenviar_credenciais`; a confirmação abre em subtela.
 */
export default function ReenviarCredenciaisEncarregado({ id, nome, onFeito }: { id: string; nome: string; onFeito?: () => void }) {
  const { confirmar, dialogo } = useConfirmacao({ subtela: true });
  const [feedback, setFeedback] = useState<FeedbackReenvio | null>(null);
  const [enviando, setEnviando] = useState(false);

  const reenviar = async () => {
    setFeedback(null);
    if (!(await confirmar({ titulo: "Reenviar credenciais", mensagem: textoConfirmacaoReenvio(nome, "sms"), confirmar: "Reenviar" }))) return;
    setEnviando(true);
    try {
      setFeedback(feedbackDoReenvio(await encarregadoService.reenviarCredenciais(id), nome));
      onFeito?.();
    } catch (e) {
      setFeedback({ tipo: "erro", texto: textoErroDoReenvio(e) });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <Button size="sm" variant="outline" disabled={enviando} onClick={reenviar}>{enviando ? "A reenviar..." : "Reenviar credenciais"}</Button>
      {feedback && <p className={`max-w-sm text-xs ${feedback.tipo === "ok" ? "text-green-700 dark:text-green-400" : "text-amber-700 dark:text-amber-300"}`}>{feedback.texto}</p>}
      {dialogo}
    </div>
  );
}
