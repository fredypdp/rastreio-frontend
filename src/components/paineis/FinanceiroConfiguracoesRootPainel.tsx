"use client";

import Link from "next/link";
import { SubtelasMenu } from "@/components/paineis/financeiroShared";
import { FinanceiroAcessoGuard, ManualDeFuncionamento, useFinanceiroNivelContext } from "@/components/paineis/financeiroNivelShared";

/**
 * Página raiz de /financas/configuracoes (Tarefas 11 e 30). Áreas de configuração,
 * cada uma a sua própria página: Provedor de pagamento (Tarefa 30, antes em
 * /financas/credenciais) e Mensalidade. O "Início de cobrança"
 * vive só dentro de Mensalidade, já que só faz sentido para mensalidade.
 *
 * O provedor de pagamento é a única área que existe também para o admin FPP (o
 * provedor do contexto "Spuri (Global)"); Mensalidade
 * pertence a cada academia.
 *
 * "Anular ou reativar obrigações" saiu daqui de vez — mudou-se para a nova
 * página /financas/gestao-cobrancas.
 */
/**
 * Regras do provedor de pagamento. O manual de funcionamento do provedor vive só aqui, em
 * /financas/configuracoes (a página do provedor não tem manual: o passo a passo já dá as instruções).
 */
function RegrasDoProvedor() {
  return (
    <>
      <li>Cada contexto (cada instituição, e o Spuri) usa <b>um único provedor de pagamento</b> de cada vez — não há provedor padrão nem reserva. As <b>cobranças novas</b> são sempre geradas pelo provedor definido.</li>
      <li>Configure as <b>credenciais</b> do provedor e depois use <b>Definir como provedor</b>. Se o contexto ainda não tem nenhum provedor, o primeiro que você configurar passa a ser o ativo.</li>
      <li>Os estudantes só veem, ao pagar, os <b>métodos de pagamento</b> que a sua instituição habilitou <b>e</b> que o provedor ativo suporta.</li>
      <li>Ao <b>trocar de provedor</b>, as cobranças já criadas continuam a ser acompanhadas no provedor que as emitiu; as credenciais do provedor anterior são mantidas. Uma cobrança <b>pendente</b> (sem pagamento) é <b>substituída</b> quando o pagador gerar uma nova referência, qualquer que seja o provedor, e ele é avisado para não pagar pela referência antiga. Se já houver um <b>pagamento em andamento</b>, nada é substituído: a nova referência só pode ser gerada depois da confirmação.</li>
      <li>Ao <b>editar credenciais</b> (inclusive para <b>trocar de conta</b> no mesmo provedor) com cobranças pendentes, não é preciso remover antes: as credenciais anteriores ficam <b>arquivadas</b> só para concluir essas cobranças, e as novas valem para as cobranças novas. Se nada mudou, ou não há pendentes, nada é arquivado.</li>
      <li>Ao <b>remover credenciais</b> de um provedor com cobranças pendentes, a remoção é feita e as credenciais ficam <b>arquivadas</b>, só para concluir essas cobranças — são descartadas quando a última for resolvida.</li>
    </>
  );
}

const CARD_PROVEDOR = { id: "provedor", icon: "mdi:bank-outline", label: "Provedor de pagamento", descricao: "Escolher o provedor de pagamento e configurar as suas credenciais.", href: "/financas/configuracoes/provedor" };

export default function FinanceiroConfiguracoesRootPainel() {
  const ctx = useFinanceiroNivelContext();

  if (!ctx.loading && ctx.isFpp) {
    return (
      <div className="space-y-6">
        <ManualDeFuncionamento>
          <ul className="list-disc space-y-2 pl-5 text-sm text-gray-600 dark:text-gray-300">
            <li>Aqui você define o <b>provedor de pagamento do Spuri</b> (contexto global) e as suas credenciais.</li>
            <li>A Mensalidade é configurada por <b>cada instituição</b>, no seu próprio painel — não existem configurações próprias do Spuri para ela.</li>
            <RegrasDoProvedor />
          </ul>
        </ManualDeFuncionamento>
        <SubtelasMenu opcoes={[CARD_PROVEDOR]} />
      </div>
    );
  }

  return (
    <FinanceiroAcessoGuard ctx={ctx}>
      <div className="space-y-6">
        <ManualDeFuncionamento>
          <ul className="list-disc space-y-2 pl-5 text-sm text-gray-600 dark:text-gray-300">
            <li>Aqui você escolhe o <b>provedor de pagamento</b> e define quanto cobrar de <b>Mensalidade</b>, por nível de ensino e, quando aplicável, por curso e ano.</li>
            <li>Cada configuração vale <b>a partir do momento em que é salva</b> — o que já foi cobrado antes não muda.</li>
            <li>É preciso <b>aderir ao Gateway de Pagamento Online</b> e definir o <b>provedor de pagamento</b> antes de conseguir configurar qualquer valor — veja <Link href="/financas/configuracoes/provedor" className="font-medium underline">Provedor de pagamento</Link>.</li>
            <li>Os métodos de pagamento que você pode habilitar são os que o provedor escolhido suporta.</li>
            <RegrasDoProvedor />
          </ul>
        </ManualDeFuncionamento>
        <SubtelasMenu
          opcoes={[
            CARD_PROVEDOR,
            { id: "mensalidade", icon: "mdi:calendar-month-outline", label: "Mensalidade", descricao: "Definir o valor e os métodos aceites por ano/curso.", href: "/financas/configuracoes/mensalidade" },
          ]}
        />
      </div>
    </FinanceiroAcessoGuard>
  );
}
