"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";
import { emailAuthService } from "@/lib/api/services/email.service";
import { tokenStorage } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";

/**
 * Verificação do e-mail da própria conta por link (POST /email/verificar-email/solicitar).
 * Sem e-mail, ou se o envio falhar, a tela diz porquê em vez de esconder o quadro.
 */
export default function VerificacaoEmailCard({
  email,
  verificado,
  onAtualizado,
}: {
  email: string;
  verificado: boolean;
  onAtualizado?: () => unknown;
}) {
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");

  const [anterior, setAnterior] = useState(email);
  if (anterior !== email) {
    setAnterior(email);
    setEnviado(false);
    setErro("");
  }

  const enviar = async () => {
    setOcupado(true);
    setErro("");
    try {
      await emailAuthService.solicitarVerificacaoEmail(tokenStorage.get() ?? "");
      setEnviado(true);
    } catch (err) {
      setErro(formatApiError(err, "Não foi possível enviar o link de verificação."));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
      <p className="break-words text-sm font-medium text-gray-800 dark:text-white/90">
        {email ? `E-mail ${email}: ${verificado ? "verificado" : "por verificar"}` : "E-mail: nenhum registado"}
      </p>
      {!email && (
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">Salve um e-mail no campo acima para o poder verificar.</p>
      )}
      {email && !verificado && (
        <div className="mt-2">
          <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
            {enviado
              ? "Enviámos um link para este e-mail. Abra-o para confirmar."
              : "Verifique o e-mail para o usar no login, recuperar a senha e ativar a verificação em duas etapas."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" type="button" disabled={ocupado} onClick={enviar}>
              {ocupado ? "A enviar..." : enviado ? "Enviar outra vez" : "Enviar link de verificação"}
            </Button>
            {enviado && (
              <Button size="sm" type="button" variant="outline" onClick={() => void onAtualizado?.()}>
                Já confirmei
              </Button>
            )}
          </div>
        </div>
      )}
      {erro && <p role="alert" className="mt-2 text-sm text-red-600">{erro}</p>}
    </div>
  );
}
