"use client";

import React, { useState } from "react";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { perfilService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import type { ConfirmacaoDeTroca } from "@/types/api";

type Aviso = { ok: boolean; texto: string } | null;

/**
 * Troca de e-mail ou de telefone da própria conta. Quando o contato atual está
 * verificado, o servidor responde 202 e a troca só vale depois do código enviado
 * a esse contato; o formulário passa então para a etapa do código.
 */
export default function ContatoComConfirmacao({
  campo,
  valorAtual,
  onAtualizado,
}: {
  campo: "email" | "telefone";
  valorAtual: string;
  onAtualizado?: () => unknown;
}) {
  const [valor, setValor] = useState(valorAtual);
  const [pedido, setPedido] = useState<ConfirmacaoDeTroca | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const telefone = campo === "telefone";
  const rotulo = telefone ? "Telefone (móvel, 9 dígitos)" : "E-mail";

  const [anterior, setAnterior] = useState(valorAtual);
  if (anterior !== valorAtual) {
    setAnterior(valorAtual);
    setValor(valorAtual);
  }

  const concluir = async () => {
    setPedido(null);
    setCodigo("");
    setAviso({ ok: true, texto: telefone ? "Telefone atualizado." : "E-mail atualizado. Verifique-o para poder usá-lo no login." });
    await onAtualizado?.();
  };

  const pedirTroca = async (event: React.FormEvent) => {
    event.preventDefault();
    const novo = valor.trim();
    setAviso(null);
    if (telefone && !/^9\d{8}$/.test(novo)) return setAviso({ ok: false, texto: "O telefone deve ter 9 dígitos e começar por 9." });
    if (!telefone && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(novo)) return setAviso({ ok: false, texto: "Informe um e-mail válido." });
    if (novo === valorAtual.trim()) return setAviso({ ok: false, texto: "Altere o valor antes de salvar." });
    setOcupado(true);
    try {
      const resposta = telefone
        ? await perfilService.atualizarTelefone({ telefone: novo })
        : await perfilService.atualizarEmail({ email: novo });
      if (resposta.confirmacao_necessaria) setPedido(resposta);
      else await concluir();
    } catch (err) {
      setAviso({ ok: false, texto: formatApiError(err, "Não foi possível atualizar.") });
    } finally {
      setOcupado(false);
    }
  };

  const confirmar = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!pedido) return;
    setOcupado(true);
    setAviso(null);
    try {
      await perfilService.confirmarTrocaContato(pedido.desafio_id, codigo.trim());
      await concluir();
    } catch (err) {
      setAviso({ ok: false, texto: formatApiError(err, "Não foi possível confirmar o código.") });
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div>
      {pedido ? (
        <form onSubmit={confirmar} className="space-y-2">
          <Label>Código de confirmação</Label>
          <p className="text-sm text-gray-600 dark:text-gray-400">{pedido.message}</p>
          <InputField value={codigo} inputMode="numeric" onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" disabled={ocupado} onClick={() => { setPedido(null); setCodigo(""); setAviso(null); }}>
              ← Passo anterior
            </Button>
            <Button size="sm" disabled={ocupado || codigo.length !== 6}>{ocupado ? "A confirmar..." : "Confirmar troca"}</Button>
          </div>
        </form>
      ) : (
        <form onSubmit={pedirTroca} className="space-y-2">
          <Label>{rotulo}</Label>
          <InputField
            type={telefone ? "tel" : "email"}
            inputMode={telefone ? "numeric" : "email"}
            value={valor}
            onChange={(e) => setValor(telefone ? e.target.value.replace(/\D/g, "").slice(0, 9) : e.target.value)}
          />
          <Button size="sm" disabled={ocupado}>{ocupado ? "A guardar..." : telefone ? "Salvar telefone" : "Salvar e-mail"}</Button>
        </form>
      )}
      {aviso && <p role="status" className={`mt-2 text-sm ${aviso.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{aviso.texto}</p>}
    </div>
  );
}
