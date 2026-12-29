"use client";
// src/components/paineis/AdesaoAoProvedor.tsx
//
// Plano 2, Parte 36 — o passo a passo de adesão em cartões numerados, com os
// requisitos num cartão de conferência, igual para os três provedores.
// O TEXTO DA INTELIZE NÃO MUDA EM NADA (nem pontuação nem espaços): é copiado do
// plano, linha a linha, e o teste compara-o caractere a caractere. Os títulos dos
// cartões são nossos e não substituem nem resumem o texto.

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import { PROVEDOR_INTELIZE } from "@/lib/provedores";

type Cartao = { titulo: string; linhas: string[]; conferir?: string[] };
type Seccao = { rotulo?: string; cartoes: Cartao[] };

const INTELIZE: Seccao[] = [
  {
    rotulo: "Texto da Intelize: como aderir",
    cartoes: [
      { titulo: "Serviços e custo", linhas: [
        "1- Para esses dois meios de pagamento, os serviços seriam os pagamentos por sector(Referências) e o GPO(express).",
        "2-Ambas soluções têm um custo de 0,004 pelo valor transacionado mensalmente.",
      ] },
      { titulo: "Conferir os requisitos", linhas: ["3-Requisitos necessários:"], conferir: [
        "Alvará comercial",
        "Certidão comercial",
        "BI do proprietário/representante legal.",
        "NIF da empresa.",
        "*Conta bancária empresa e não particular.",
      ] },
      { titulo: "Enviar a documentação", linhas: [
        "4-O passo a passo:",
        "4.1 O cliente envia a documentação solicitada para a Intelize e nós mandamos os contratos para que vocês assinem e mandem de volta para nós.",
      ] },
      { titulo: "Ir ao banco", linhas: [
        "4.2 O cliente vai ao banco e informa que quer passar a utilizar os serviços referidos anteriormente e lá mesmo no banco vai preencher 2 formulários(1 para cada serviço),conforme a orientação do gestor de conta e vai informar ao banco que o Facilitador tecnológico para pagamentos ou o PST, será a Intelize.",
      ] },
      { titulo: "Aguardar as credenciais", linhas: [
        "4.3 Uma vez preenchidos os formulários, o banco dará seguimento ao processo, enviando uma carta à Emis solicitando estes serviços pela empresa sua cliente.",
        "Depois disso, o cliente só vai aguardar que lhe sejam disponibilizadas as credenciais (o que leva em média de 1-3 meses).",
      ] },
    ],
  },
  {
    rotulo: "Texto da Intelize: quem envia as credenciais",
    cartoes: [
      { titulo: "Quem envia as credenciais", linhas: [
        "As credenciais são sempre enviadas pela Emis, o nosso trabalho é apenas pegar as credenciais fazer a devida parametrização para que vcs estejam cadastrados no multicaixa express ou que apareçam como entidade.",
      ] },
    ],
  },
];

const CONTA_EMPRESARIAL = "É necessário ter uma conta bancária empresarial em um dos bancos angolanos.";
const PEDIR_ADESAO = "O processo de adesão começa junto ao provedor de pagamento escolhido e/ou ao seu banco comercial: solicite a adesão aos métodos de pagamento que deseja utilizar (Multicaixa Express e/ou Referência).";

const CARTOES_GERAIS: Cartao[] = [
  { titulo: "Conferir os requisitos", linhas: [], conferir: [CONTA_EMPRESARIAL] },
  { titulo: "Pedir a adesão", linhas: [PEDIR_ADESAO] },
];

const APPYPAY: Seccao[] = [{ cartoes: [
  ...CARTOES_GERAIS,
  { titulo: "Indicar a AppyPay ao banco", linhas: ["Informe ao banco que vai trabalhar com a AppyPay como seu facilitador tecnológico."] },
  { titulo: "Bancos parceiros da AppyPay", linhas: ["A AppyPay tem parceria com o BAI (GPO), BCS e Standard Bank (GPO e REF) — se selecionar um destes bancos, não terá de pagar as comissões da AppyPay (0,4% por cobrança, com comissão mínima de 50 Kz por cobrança), nem assinar o contrato com a AppyPay."] },
] }];

/** PayPay (e qualquer provedor sem texto próprio): os passos gerais. */
const GERAL: Seccao[] = [{ cartoes: [
  ...CARTOES_GERAIS,
  { titulo: "Receber as credenciais", linhas: ["Depois da adesão, o provedor entrega as credenciais de acesso à API dele: informe-as aqui para habilitar as cobranças."] },
] }];

export default function AdesaoAoProvedor({ provedorId, nome }: { provedorId?: string; nome?: string }) {
  const intelize = provedorId === PROVEDOR_INTELIZE;
  const seccoes = intelize ? INTELIZE : provedorId === "APPYPAY" ? APPYPAY : GERAL;
  // A conferência é só um apoio visual de quem está a ler: não é guardada.
  const [conferidos, setConferidos] = useState<Record<string, boolean>>({});
  // Numeração contínua entre as secções.
  const antes = (s: number) => seccoes.slice(0, s).reduce((n, x) => n + x.cartoes.length, 0);

  return (
    <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
      {!intelize && (
        <p>
          Para ter acesso ao módulo de finanças e fazer cobranças e receber pagamentos dos estudantes, é necessário aderir aos serviços de {nome ? `${nome}, o provedor de pagamento (PSP) que escolheu` : "um provedor de pagamento (PSP)"}. Os estudantes pagam pelos métodos de pagamento que o provedor suporta e que a sua instituição habilitou.
        </p>
      )}
      {seccoes.map((seccao, s) => (
        <div key={seccao.rotulo ?? s} className="space-y-3">
          {seccao.rotulo && <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{seccao.rotulo}</p>}
          <ol className="space-y-3">
            {seccao.cartoes.map((cartao, i) => {
              const numero = antes(s) + i + 1;
              const conferencia = !!cartao.conferir;
              return (
                <li
                  key={cartao.titulo}
                  data-cartao={conferencia ? "conferencia" : "passo"}
                  className={`flex gap-3 rounded-xl border p-4 ${conferencia ? "border-brand-200 bg-brand-50/50 dark:border-brand-500/30 dark:bg-brand-500/10" : "border-gray-200 bg-white dark:border-white/[0.08] dark:bg-white/[0.02]"}`}
                >
                  <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                    {numero}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h4 className="flex items-center gap-2 pt-1 text-sm font-semibold text-gray-800 dark:text-white/90">
                      {conferencia && <Icon icon="mdi:clipboard-check-outline" width={18} className="text-brand-500" />}
                      {cartao.titulo}
                    </h4>
                    {cartao.linhas.map((linha) => (
                      <p key={linha} data-texto={intelize ? "intelize" : undefined} className="whitespace-pre-wrap break-words">{linha}</p>
                    ))}
                    {cartao.conferir && (
                      <ul className="space-y-1.5">
                        {cartao.conferir.map((item) => (
                          <li key={item}>
                            <label className="flex cursor-pointer items-start gap-3">
                              <input type="checkbox" className="mt-1" checked={!!conferidos[item]} onChange={(e) => setConferidos((c) => ({ ...c, [item]: e.target.checked }))} />
                              <span data-texto={intelize ? "intelize" : undefined} className="whitespace-pre-wrap break-words">{item}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
