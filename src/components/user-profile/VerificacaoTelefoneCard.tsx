"use client";

import React, { useCallback, useEffect, useState } from "react";
import Button from "@/components/ui/button/Button";
import InputField from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import { perfilService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";
import type { PedidoVerificacaoTelefone, VerificacaoTelefone } from "@/types/api";

/**
 * Verificação do telefone da própria conta por código SMS (uma vez por número).
 * Não aparece quando o servidor diz que a conta não verifica o próprio telefone
 * (nível escolar) ou não tem telefone; com `explicarIndisponivel`, em vez de
 * sumir, diz porquê.
 */
export default function VerificacaoTelefoneCard({ telefone, explicarIndisponivel = false }: { telefone: string; explicarIndisponivel?: boolean }) {
  const [estado, setEstado] = useState<VerificacaoTelefone | null>(null);
  const [pedido, setPedido] = useState<PedidoVerificacaoTelefone | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [falhouConsulta, setFalhouConsulta] = useState(false);

  const carregar = useCallback(async () => {
    setFalhouConsulta(false);
    try {
      setEstado(await perfilService.verificacaoTelefone());
    } catch {
      setEstado(null); // servidor sem a rota ou indisponível
      setFalhouConsulta(true);
    }
  }, []);

  useEffect(() => {
    setPedido(null);
    setCodigo("");
    setErro("");
    void carregar();
  }, [carregar, telefone]);

  if (!estado?.disponivel || !estado.telefone_mascarado) {
    if (!explicarIndisponivel || (!estado && !falhouConsulta)) return null;
    return (
      <div className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
        <p className="text-sm font-medium text-gray-800 dark:text-white/90">Verificação do telefone indisponível</p>
        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          {!estado
            ? "Não foi possível consultar a verificação agora."
            : !estado.disponivel
              ? "Nesta conta o telefone usado é o do encarregado, que o verifica na própria conta."
              : "Salve no campo acima um telefone móvel de 9 dígitos para o poder verificar."}
        </p>
        {!estado && (
          <Button size="sm" type="button" variant="outline" className="mt-2" onClick={() => void carregar()}>
            Tentar novamente
          </Button>
        )}
      </div>
    );
  }

  const executar = async (acao: () => Promise<void>, padrao: string) => {
    setOcupado(true);
    setErro("");
    try {
      await acao();
    } catch (err) {
      setErro(formatApiError(err, padrao));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
      <p className="text-sm font-medium text-gray-800 dark:text-white/90">
        Telefone {estado.telefone_mascarado}: {estado.verificado ? "verificado" : "por verificar"}
      </p>
      {!estado.verificado && !pedido && (
        <div className="mt-2">
          <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">
            Verifique o número para poder recuperar a senha por SMS.
          </p>
          <Button size="sm" type="button" disabled={ocupado}
            onClick={() => executar(async () => setPedido(await perfilService.solicitarVerificacaoTelefone()), "Não foi possível enviar o código.")}>
            {ocupado ? "A enviar..." : "Enviar código por SMS"}
          </Button>
        </div>
      )}
      {!estado.verificado && pedido && (
        <form className="mt-2 space-y-2" onSubmit={(event) => {
          event.preventDefault();
          void executar(async () => {
            await perfilService.confirmarVerificacaoTelefone(pedido.desafio_id, codigo);
            setPedido(null);
            await carregar();
          }, "Não foi possível confirmar o código.");
        }}>
          <Label>Código recebido por SMS</Label>
          <InputField value={codigo} inputMode="numeric" onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" disabled={ocupado} onClick={() => { setPedido(null); setCodigo(""); setErro(""); }}>
              ← Passo anterior
            </Button>
            <Button size="sm" disabled={ocupado || codigo.length !== 6}>{ocupado ? "A confirmar..." : "Confirmar"}</Button>
          </div>
        </form>
      )}
      {erro && <p role="alert" className="mt-2 text-sm text-red-600">{erro}</p>}
    </div>
  );
}
