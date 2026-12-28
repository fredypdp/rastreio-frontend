// src/components/paineis/assinatura/RegrasDeCobrancaPainel.tsx
//
// Tarefa 53 — /assinatura/regras-de-cobranca: como funcionam os módulos e a cobrança, em
// linguagem de quem contrata (limite, excedente, renovação, demonstração...). Sem valores
// fixos (os preços atuais estão na página de cada módulo) e sem detalhe de tecnologia.
"use client";

import Link from "next/link";
import { AssinaturaSubtela } from "@/components/paineis/assinatura/AssinaturaTela";
import { ROTA_ASSINATURA } from "@/lib/modulos/rotas";
import { LIMITE_ESTUDANTES_DEMONSTRACAO, DIAS_DA_DEMONSTRACAO } from "@/lib/modulos/demonstracao";

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 dark:border-white/[0.05] dark:bg-white/[0.03]">
      <h2 className="mb-2 font-semibold text-gray-800 dark:text-white/90">{titulo}</h2>
      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">{children}</div>
    </section>
  );
}

export default function RegrasDeCobrancaPainel() {
  return (
    <AssinaturaSubtela
      titulo="Como funciona a cobrança"
      descricao="Tudo o que muda o valor que você paga ou o que o seu módulo permite, explicado de forma simples. Os preços de hoje estão na página de cada módulo."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Secao titulo="Módulos">
          <p>Cada módulo tem o seu próprio prazo. A <b>Gestão Acadêmica é a base</b>: os outros módulos só se contratam ou renovam com ela paga em curso (a demonstração não conta). Se ela terminar, os módulos já pagos continuam a funcionar para os estudantes já cadastrados.</p>
          <p>Um módulo fica <b>ativo</b> enquanto o seu período estiver em curso. Quando o prazo termina, ele desativa sozinho, sem ninguém precisar fazer nada: as consultas continuam a funcionar, mas as ações do módulo ficam bloqueadas até renovar.</p>
        </Secao>

        <Secao titulo="Planos e prazos">
          <p>Os planos são mensal, semestral e anual (a Facturação também tem trimestral). Para a cobrança, <b>um mês tem 30 dias</b>: mensal = 30 dias, trimestral = 90, semestral = 180 e anual = 360.</p>
        </Secao>

        <Secao titulo="Como o valor é calculado">
          <ul className="list-disc space-y-1 pl-5">
            <li><b>Gestão Acadêmica:</b> valor mensal fixo até um certo número de estudantes; acima disso, paga-se por estudante.</li>
            <li><b>Finanças, Facturação e Serviços:</b> valor por estudante, por mês, vezes o limite da Gestão Acadêmica, pelos meses do plano de cada um.</li>
            <li><b>Comunicação:</b> pacotes de SMS, sem prazo: o módulo fica ativo enquanto houver SMS disponíveis. Exige a Gestão Acadêmica paga para comprar.</li>
          </ul>
        </Secao>

        <Secao titulo="Limite de estudantes">
          <p>O <b>limite</b> é o número de estudantes ativos que o contrato cobre. Conta como <b>ativo</b> o estudante com vínculo atual com a instituição e pelo menos um nível em andamento. Estudante finalizado, inativo ou desvinculado libera a vaga.</p>
          <p>Ao atingir o limite, o cadastro de um estudante novo é recusado e o sistema avisa para comprar o excedente. Reativar ou revincular um estudante que já existe não é barrado pelo limite.</p>
          <p>Ao renovar, o limite novo não pode ser menor que o número de estudantes ativos de hoje.</p>
          <p>O limite define-se só na Gestão Acadêmica. Quando ele sobe, os outros módulos pagos pagam a diferença no mesmo pedido. Quando desce numa renovação, não há devolução: cada módulo conserva o que pagou até ao fim.</p>
        </Secao>

        <Secao titulo="Mais estudantes (excedente)">
          <p>Se precisar de mais vagas antes do fim do período, compre o <b>excedente</b>. Numa só cobrança, para cada módulo pago:</p>
          <p className="rounded-lg bg-gray-50 p-3 text-gray-700 dark:bg-white/[0.04] dark:text-gray-200">preço por estudante do período × estudantes a cobrar × meses que faltam</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Os <b>meses que faltam</b> são os dias restantes divididos por 30, arredondados para cima.</li>
            <li>Só existe excedente para módulos com um <b>período pago em curso</b>. A demonstração gratuita e módulos que já acabaram não pagam excedente.</li>
            <li>Depois de confirmado o pagamento, o limite sobe na hora e vale até o fim do período.</li>
            <li>Na Gestão Acadêmica só se paga o que passar de 1.000 estudantes. Nos outros módulos paga-se cada estudante que ainda não esteja coberto.</li>
            <li>Quando não há nada a pagar, o limite sobe na hora, sem pedido.</li>
          </ul>
          <p><Link href={`${ROTA_ASSINATURA}/excedente`} className="font-medium text-brand-600 hover:underline dark:text-brand-400">Ir para Mais estudantes (excedente)</Link></p>
        </Secao>

        <Secao titulo="Renovação">
          <p>Renovar um módulo com período pago em curso <b>soma o prazo novo ao fim atual</b>: o período novo começa quando o atual acaba, e o limite novo vale a partir daí. Assim não se perde nenhum dia já pago.</p>
        </Secao>

        <Secao titulo="Demonstração gratuita">
          <ul className="list-disc space-y-1 pl-5">
            <li>Dura <b>{DIAS_DA_DEMONSTRACAO} dias</b>, pode ser usada <b>uma única vez</b> e ativa a Gestão Acadêmica e as Finanças sem pagar.</li>
            <li>É <b>só para quem ainda não paga</b>: com um plano ou módulo pago em curso, ela não é oferecida. Plano vencido ou cancelado não impede, se a demonstração ainda não foi usada.</li>
            <li>Dá para cadastrar estudantes e encarregados, até <b>{LIMITE_ESTUDANTES_DEMONSTRACAO} estudantes</b>.</li>
            <li>As credenciais de estudantes e encarregados <b>não são enviadas</b> durante a demonstração: ficam pendentes e só podem ser enviadas depois de contratar a Gestão Acadêmica (em Estudantes &gt; Credenciais). As de secretários e professores seguem por e-mail.</li>
            <li>Ao contratar um módulo pago, o plano pago substitui a demonstração desse módulo e começa já.</li>
          </ul>
        </Secao>

        <Secao titulo="Pagamento">
          <p>Contratar, renovar ou comprar excedente cria um <b>pedido</b> com o valor e o método de pagamento escolhidos. O módulo só muda quando o pagamento é confirmado.</p>
          <p>Enquanto houver um pedido em aberto para um módulo, não se cria outro para o mesmo módulo: pague o pedido ou cancele-o antes de escolher outro plano. Acompanhe tudo em <Link href={`${ROTA_ASSINATURA}/pedidos`} className="font-medium text-brand-600 hover:underline dark:text-brand-400">Pedidos e pagamentos</Link> e em <Link href={`${ROTA_ASSINATURA}/historico`} className="font-medium text-brand-600 hover:underline dark:text-brand-400">Histórico de períodos</Link>.</p>
        </Secao>
      </div>
    </AssinaturaSubtela>
  );
}
