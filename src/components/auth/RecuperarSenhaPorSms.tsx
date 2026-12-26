"use client";

import React, { useState } from "react";
import Link from "next/link";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import Alert from "@/components/ui/alert/Alert";
import { recuperacaoSmsService } from "@/lib/api";
import { formatApiError } from "@/lib/api/client";

/**
 * Recuperação de senha por SMS: só para quem verificou o telefone no perfil. A
 * resposta do pedido é sempre a mesma, exista a conta ou não.
 */
export default function RecuperarSenhaPorSms() {
  const [etapa, setEtapa] = useState<"pedido" | "codigo" | "pronto">("pedido");
  const [identificador, setIdentificador] = useState("");
  const [codigo, setCodigo] = useState("");
  const [senha, setSenha] = useState("");
  const [repetida, setRepetida] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  const executar = async (acao: () => Promise<void>, padrao: string) => {
    setErro("");
    setOcupado(true);
    try {
      await acao();
    } catch (err) {
      setErro(formatApiError(err, padrao));
    } finally {
      setOcupado(false);
    }
  };

  const pedir = (event: React.FormEvent) => {
    event.preventDefault();
    if (!identificador.trim()) return setErro("Informe o código ou e-mail.");
    void executar(async () => {
      const resposta = await recuperacaoSmsService.solicitar(identificador.trim());
      setMensagem(resposta.message);
      setEtapa("codigo");
    }, "Não foi possível processar o pedido.");
  };

  const redefinir = (event: React.FormEvent) => {
    event.preventDefault();
    if (senha !== repetida) return setErro("As senhas não coincidem.");
    void executar(async () => {
      const resposta = await recuperacaoSmsService.confirmar(identificador.trim(), codigo, senha);
      setMensagem(resposta.message);
      setEtapa("pronto");
    }, "Não foi possível redefinir a senha.");
  };

  if (etapa === "pronto") {
    return (
      <div className="space-y-4">
        <Alert title="Senha redefinida" message={mensagem} variant="success" />
        <Link href="/login" className="text-sm text-brand-500 hover:text-brand-600 dark:text-brand-400">Fazer login</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {etapa === "pedido" ? (
        <form onSubmit={pedir} className="space-y-6">
          <div>
            <Label>Usuário</Label>
            <Input placeholder="Código ou e-mail" value={identificador} disabled={ocupado} onChange={(e) => setIdentificador(e.target.value)} />
          </div>
          <Button size="sm" className="w-full" disabled={ocupado}>{ocupado ? "A enviar..." : "Enviar código por SMS"}</Button>
        </form>
      ) : (
        <form onSubmit={redefinir} className="space-y-4">
          <Alert title="Pedido recebido" message={mensagem} variant="info" />
          <div>
            <Label>Código recebido por SMS</Label>
            <Input value={codigo} inputMode="numeric" onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))} />
          </div>
          <div>
            <Label>Nova senha</Label>
            <Input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
          </div>
          <div>
            <Label>Repita a nova senha</Label>
            <Input type="password" value={repetida} onChange={(e) => setRepetida(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" type="button" disabled={ocupado} onClick={() => { setEtapa("pedido"); setCodigo(""); setErro(""); }}>
              ← Passo anterior
            </Button>
            <Button size="sm" disabled={ocupado || codigo.length !== 6 || !senha}>{ocupado ? "A guardar..." : "Redefinir senha"}</Button>
          </div>
        </form>
      )}
      {erro && <Alert title="Não foi possível" message={erro} variant="error" />}
    </div>
  );
}
