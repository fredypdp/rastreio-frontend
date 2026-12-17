// src/app/(full-width-pages)/cadastro-academia/PageContent.tsx
//
// Tarefa 53 (back-end Tarefa 150) — cadastro independente de academia. Quem pede define a sua
// senha; o pedido NÃO cria a conta: fica pendente até um administrador do Spuri aprovar ou
// reprovar, e o resultado chega por e-mail.
"use client";

import { useState } from "react";
import AcademiaCadastroForm from "@/components/academia/AcademiaCadastroForm";
import type { AcademiaCadastroFormPayload } from "@/components/academia/AcademiaCadastroForm";
import { academiaPublicaService } from "@/lib/api/services";
import { formatApiError } from "@/lib/api/client";
import type { CadastroAcademiaPublicaRequest } from "@/types/api";

export default function CadastroAcademiaPageContent() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  const enviar = async (payload: AcademiaCadastroFormPayload) => {
    setErro(null);
    setEnviando(true);
    try {
      await academiaPublicaService.cadastrar(payload as CadastroAcademiaPublicaRequest);
      setEnviado(true);
    } catch (e) {
      setErro(formatApiError(e, "Não foi possível enviar o pedido de cadastro."));
      throw e;
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-1 text-2xl font-semibold text-gray-800 dark:text-white/90">Cadastro da instituição</h1>
      {enviado ? (
        <div role="status" className="mt-6 space-y-3 rounded-2xl border border-green-200 bg-green-50 p-6 dark:border-green-800 dark:bg-green-900/20">
          <h2 className="text-lg font-semibold text-green-800 dark:text-green-300">Pedido enviado</h2>
          <p className="text-sm text-green-700 dark:text-green-400">
            Recebemos o pedido de cadastro. A nossa equipa vai analisá-lo e você será avisado <b>por e-mail</b> quando for aprovado ou, se não for, com o motivo.
            Depois de aprovado, entre com o <b>código da instituição</b> (que vai no e-mail) e a senha que você definiu agora.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-6 text-sm text-gray-600 dark:text-gray-300">
            Preencha os dados da instituição e defina a senha de acesso. O cadastro passa por uma análise antes de ser ativado.
          </p>
          <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03] sm:p-6">
            <AcademiaCadastroForm
              onSubmit={enviar}
              submitting={enviando}
              apiError={erro}
              showSenhaField
              submitLabel="Enviar pedido de cadastro"
              submittingLabel="Enviando..."
            />
          </div>
        </>
      )}
    </main>
  );
}
