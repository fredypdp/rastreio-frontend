"use client";
// src/components/paineis/AdesaoAoProvedor.tsx
//
// Plano 2, Parte 36 — o passo a passo de adesão aos provedores.
// INTELIZE: os cartões são os PRÓPRIOS passos do texto dela, na ordem e com a numeração dele
// (1, 2, 3, 4.1, 4.2, 4.3), sem passos, títulos nem numeração nossos. O restante do texto continua
// presente, fora dos cartões. O texto é o do plano, caractere a caractere (o teste compara).
// Os requisitos são uma lista simples, em todos os provedores.

import { PROVEDOR_INTELIZE } from "@/lib/provedores";

type Bloco = { passo: boolean; linhas: string[]; requisitos?: string[] };

const INTELIZE: Bloco[] = [
  { passo: true, linhas: ["1- Para esses dois meios de pagamento, os serviços seriam os pagamentos por sector(Referências) e o GPO(express)."] },
  { passo: true, linhas: ["2-Ambas soluções têm um custo de 0,4% pelo valor transacionado mensalmente."] },
  {
    passo: true,
    linhas: ["3-Requisitos necessários:"],
    requisitos: [
      "Alvará comercial",
      "Certidão comercial",
      "BI do proprietário/representante legal.",
      "NIF da empresa.",
      "*Conta bancária empresa e não particular.",
    ],
  },
  { passo: false, linhas: ["4-O passo a passo:"] },
  { passo: true, linhas: ["4.1 O cliente envia a documentação solicitada para a Intelize e nós mandamos os contratos para que vocês assinem e mandem de volta para nós."] },
  { passo: true, linhas: ["4.2 O cliente vai ao banco e informa que quer passar a utilizar os serviços referidos anteriormente e lá mesmo no banco vai preencher 2 formulários(1 para cada serviço),conforme a orientação do gestor de conta e vai informar ao banco que o Facilitador tecnológico para pagamentos ou o PST, será a Intelize."] },
  {
    passo: true,
    linhas: [
      "4.3 Uma vez preenchidos os formulários, o banco dará seguimento ao processo, enviando uma carta à Emis solicitando estes serviços pela empresa sua cliente.",
      "Depois disso, o cliente só vai aguardar que lhe sejam disponibilizadas as credenciais (o que leva em média de 1-3 meses).",
    ],
  },
  { passo: false, linhas: ["As credenciais são sempre enviadas pela Emis, o nosso trabalho é apenas pegar as credenciais fazer a devida parametrização para que vcs estejam cadastrados no multicaixa express ou que apareçam como entidade."] },
];

/** O número que abre o passo, tal como está no texto ("1-", "2-", "4.1"): só ganha destaque. */
const NUMERO_DO_PASSO = /^(\d+-|\d+\.\d+)/;

type Cartao = { titulo: string; linhas: string[]; requisitos?: string[] };

const CONTA_EMPRESARIAL = "É necessário ter uma conta bancária empresarial em um dos bancos angolanos.";
const PEDIR_ADESAO = "O processo de adesão começa junto ao provedor de pagamento escolhido e/ou ao seu banco comercial: solicite a adesão aos métodos de pagamento que deseja utilizar (Multicaixa Express e/ou Referência).";

const CARTOES_GERAIS: Cartao[] = [
  { titulo: "Conferir os requisitos", linhas: [], requisitos: [CONTA_EMPRESARIAL] },
  { titulo: "Pedir a adesão", linhas: [PEDIR_ADESAO] },
];

const APPYPAY: Cartao[] = [
  ...CARTOES_GERAIS,
  { titulo: "Indicar a AppyPay ao banco", linhas: ["Informe ao banco que vai trabalhar com a AppyPay como seu facilitador tecnológico."] },
  { titulo: "Bancos parceiros da AppyPay", linhas: ["A AppyPay tem parceria com o BAI (GPO), BCS e Standard Bank (GPO e REF) — se selecionar um destes bancos, não terá de pagar as comissões da AppyPay (0,4% por cobrança, com comissão mínima de 50 Kz por cobrança), nem assinar o contrato com a AppyPay."] },
];

/** PayPay (e qualquer provedor sem texto próprio): os passos gerais. */
const GERAL: Cartao[] = [
  ...CARTOES_GERAIS,
  { titulo: "Receber as credenciais", linhas: ["Depois da adesão, o provedor entrega as credenciais de acesso à API dele: informe-as aqui para habilitar as cobranças."] },
];

const CARTAO = "rounded-xl border border-gray-200 bg-white p-4 dark:border-white/[0.08] dark:bg-white/[0.02]";

function Requisitos({ itens, intelize }: { itens: string[]; intelize?: boolean }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5">
      {itens.map((item) => (
        <li key={item} data-texto={intelize ? "intelize" : undefined} className="whitespace-pre-wrap break-words">{item}</li>
      ))}
    </ul>
  );
}

function PassosDaIntelize() {
  return (
    <div className="space-y-3">
      {INTELIZE.map((bloco) => (
        <div key={bloco.linhas[0]} data-cartao={bloco.passo ? "passo" : undefined} className={bloco.passo ? `${CARTAO} space-y-2` : "space-y-2 px-1"}>
          {bloco.linhas.map((linha) => {
            const numero = bloco.passo ? NUMERO_DO_PASSO.exec(linha)?.[0] : undefined;
            return (
              <p key={linha} data-texto="intelize" className="whitespace-pre-wrap break-words">
                {numero ? <><strong className="font-semibold text-brand-700 dark:text-brand-300">{numero}</strong>{linha.slice(numero.length)}</> : linha}
              </p>
            );
          })}
          {bloco.requisitos && <Requisitos itens={bloco.requisitos} intelize />}
        </div>
      ))}
    </div>
  );
}

export default function AdesaoAoProvedor({ provedorId, nome }: { provedorId?: string; nome?: string }) {
  const intelize = provedorId === PROVEDOR_INTELIZE;
  const cartoes = provedorId === "APPYPAY" ? APPYPAY : GERAL;

  return (
    <div className="space-y-4 text-sm text-gray-600 dark:text-gray-300">
      {intelize ? <PassosDaIntelize /> : (
        <>
          <p>
            Para ter acesso ao módulo de finanças e fazer cobranças e receber pagamentos dos estudantes, é necessário aderir aos serviços de {nome ? `${nome}, o provedor de pagamento (PSP) que escolheu` : "um provedor de pagamento (PSP)"}. Os estudantes pagam pelos métodos de pagamento que o provedor suporta e que a sua instituição habilitou.
          </p>
          <ol className="space-y-3">
            {cartoes.map((cartao, i) => (
              <li key={cartao.titulo} data-cartao="passo" className={`flex gap-3 ${CARTAO}`}>
                <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <h4 className="pt-1 text-sm font-semibold text-gray-800 dark:text-white/90">{cartao.titulo}</h4>
                  {cartao.linhas.map((linha) => (
                    <p key={linha} className="whitespace-pre-wrap break-words">{linha}</p>
                  ))}
                  {cartao.requisitos && <Requisitos itens={cartao.requisitos} />}
                </div>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
