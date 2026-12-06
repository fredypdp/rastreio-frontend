import React from "react";
import Link from "next/link";
import Badge from "@/components/ui/badge/Badge";
import TrilhaAnimation from "./TrilhaAnimation";
import LandingHeader from "./LandingHeader";
import LandingJsonLd from "./LandingJsonLd";
import Reveal from "./Reveal";
import {
  GraduationCapIcon,
  WalletIcon,
  CoinsDownIcon,
  BellIcon,
  RocketIcon,
  LinkGlobeIcon,
  LockChainIcon,
  ChevronDownSmallIcon,
  ReceiptIcon,
  BusIcon,
  UsersIcon,
  BriefcaseIcon,
  MailIcon,
} from "./LandingIcons";
import {
  destaques,
  modulos,
  diferenciais,
  perguntas,
  ESTADO_ROTULO,
  DEMONSTRACAO_HREF,
  type DestaqueIcone,
  type ModuloIcone,
} from "@/data/landing";
import { CONTACTO_EMAIL, DEMONSTRACAO_DIAS, MORADA } from "@/lib/site";

type Icone = React.FC<{ className?: string }>;

const DESTAQUE_ICONE: Record<DestaqueIcone, Icone> = {
  custo: CoinsDownIcon,
  infraestrutura: RocketIcon,
  pagamentos: WalletIcon,
};

const MODULO_ICONE: Record<ModuloIcone, Icone> = {
  "gestao-academica": GraduationCapIcon,
  financas: WalletIcon,
  facturacao: ReceiptIcon,
  servicos: BusIcon,
  comunicacao: BellIcon,
  comunidade: UsersIcon,
  "labor-spurado": BriefcaseIcon,
};

const DIFERENCIAL_ICONE: Icone[] = [LinkGlobeIcon, LockChainIcon];

function SectionHeading({
  eyebrow,
  title,
  id,
  children,
}: {
  eyebrow?: string;
  title: string;
  id?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="text-center mb-10">
      {eyebrow && (
        <p className="mb-2 text-sm lg:text-base font-semibold uppercase tracking-wider text-brand-500">{eyebrow}</p>
      )}
      <h2 id={id} className="text-2xl sm:text-3xl font-semibold text-gray-800 dark:text-white/90">
        {title}
      </h2>
      {children && (
        <p className="mx-auto mt-3 max-w-3xl text-gray-600 dark:text-gray-300">{children}</p>
      )}
    </div>
  );
}

/** Botão do pedido de demonstração (abre o e-mail já preenchido). */
function BotaoDemonstracao({ className = "", inverso = false }: { className?: string; inverso?: boolean }) {
  const base = "inline-flex items-center justify-center gap-2 rounded-xl px-7 py-3.5 font-semibold shadow-theme-xs transition";
  const cores = inverso
    ? "bg-white text-brand-600 hover:bg-gray-100"
    : "bg-brand-500 text-white hover:bg-brand-600";
  return (
    <a href={DEMONSTRACAO_HREF} className={`${base} ${cores} ${className}`.trim()}>
      <MailIcon className="w-5 h-5" />
      Pedir demonstração gratuita
    </a>
  );
}

export default function LandingContent() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 dark:bg-gray-950 dark:text-gray-100">
      <LandingJsonLd />

      {/* Sem JavaScript os blocos animados ficam visíveis na mesma. */}
      <noscript>
        <style>{"[data-reveal]{opacity:1!important;transform:none!important}"}</style>
      </noscript>

      <LandingHeader />

      <main>
        {/* Hero universal */}
        <section id="sobre" aria-labelledby="titulo-principal" className="mx-auto max-w-7xl px-4 pb-6 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <Reveal quando="montagem" y={20} duration={0.6} delay={0.1} className="mx-auto max-w-3xl text-center">
            <p className="mb-4 text-sm lg:text-base font-bold uppercase tracking-[0.25em] text-brand-500">
              Spuri · Plataforma de Gestão Acadêmica
            </p>
            <h1
              id="titulo-principal"
              className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl lg:text-6xl"
            >
              Sistema de gestão acadêmica para escolas e universidades em Angola.
            </h1>
            <p className="mt-6 text-lg leading-8 text-gray-600 dark:text-gray-300">
              O Spuri é um sistema de gestão acadêmica angolano que conecta escolas e universidades num único
              ecossistema digital: estudantes, turmas, matrículas, notas, faltas e o recebimento de propinas, com
              mecanismos de auditoria e rastreabilidade que reforçam a confiança, a integridade e a segurança dos
              registos acadêmicos.
            </p>
          </Reveal>

          <Reveal
            quando="montagem"
            y={0}
            escala={0.97}
            duration={0.7}
            delay={0.3}
            className="mx-auto mt-12 max-w-4xl rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] sm:p-10"
          >
            <TrilhaAnimation />
          </Reveal>

          <ul className="mx-auto mt-8 grid max-w-4xl gap-4 sm:grid-cols-3">
            {destaques.map((item, i) => {
              const Icon = DESTAQUE_ICONE[item.icone];
              return (
                <li key={item.texto} className="contents">
                  <Reveal
                    amount={0.5}
                    duration={0.45}
                    delay={i * 0.1}
                    elevar
                    className="flex h-full items-center gap-4 rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-theme-xs transition-shadow hover:shadow-theme-sm dark:border-gray-800 dark:bg-white/[0.03] sm:flex-col sm:items-start"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                      <Icon className="w-5 h-5" />
                    </span>
                    <p className="text-sm lg:text-base font-semibold text-gray-800 dark:text-white/90">{item.texto}</p>
                  </Reveal>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Módulos e recursos */}
        <section id="modulos" aria-labelledby="titulo-modulos" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHeading
            id="titulo-modulos"
            eyebrow="O que o Spuri faz"
            title="Módulos e recursos do Spuri"
          >
            Sete módulos que cobrem a gestão acadêmica, financeira e administrativa de escolas e universidades. Cada
            instituição contrata os módulos de que precisa.
          </SectionHeading>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {modulos.map((modulo) => {
              const Icon = MODULO_ICONE[modulo.id];
              return (
                <Reveal
                  key={modulo.id}
                  amount={0.3}
                  className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]"
                >
                  <article>
                    <div className="mb-3 flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
                        <Icon className="w-5 h-5" />
                      </span>
                      <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">{modulo.nome}</h3>
                      {modulo.estado && (
                        <Badge size="sm" color="warning">
                          {ESTADO_ROTULO[modulo.estado]}
                        </Badge>
                      )}
                    </div>

                    <p className="text-sm lg:text-base text-gray-600 dark:text-gray-300">{modulo.resumo}</p>

                    {modulo.descricao && (
                      <p className="mt-4 text-sm lg:text-base text-gray-500 dark:text-gray-400">{modulo.descricao}</p>
                    )}

                    {modulo.recursos.length > 0 && (
                      <ul className="mt-4 space-y-3">
                        {modulo.recursos.map((recurso) => (
                          <li
                            key={recurso.texto}
                            className="flex gap-2.5 text-sm lg:text-base text-gray-500 dark:text-gray-400"
                          >
                            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                            <span>
                              {recurso.texto}
                              {recurso.estado && (
                                <>
                                  {" "}
                                  <Badge size="sm" color="warning">
                                    {ESTADO_ROTULO[recurso.estado]}
                                  </Badge>
                                </>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Diferenciais */}
        <section id="porque-spuri" aria-labelledby="titulo-diferenciais" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHeading id="titulo-diferenciais" eyebrow="Porquê o Spuri" title="O que nos torna únicos" />
          <div className="grid gap-6 sm:grid-cols-2">
            {diferenciais.map((diff, i) => {
              const Icon = DIFERENCIAL_ICONE[i] ?? LinkGlobeIcon;
              return (
                <Reveal
                  key={diff.title}
                  amount={0.4}
                  delay={i * 0.1}
                  className="rounded-3xl border border-gray-200 bg-white p-7 dark:border-gray-800 dark:bg-white/[0.03]"
                >
                  <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-500 text-white">
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="text-xl font-semibold text-gray-800 dark:text-white/90">{diff.title}</h3>
                  <p className="mt-3 text-gray-600 dark:text-gray-300">{diff.description}</p>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Perguntas frequentes */}
        <section
          id="perguntas-frequentes"
          aria-labelledby="titulo-perguntas"
          className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <SectionHeading id="titulo-perguntas" eyebrow="Perguntas frequentes" title="Tire as suas dúvidas sobre o Spuri" />
          <div className="space-y-3">
            {perguntas.map((item) => (
              <details
                key={item.pergunta}
                className="group rounded-2xl border border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-white/[0.03]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-gray-800 dark:text-white/90 [&::-webkit-details-marker]:hidden">
                  <h3 className="text-base lg:text-lg font-semibold">{item.pergunta}</h3>
                  <ChevronDownSmallIcon className="w-5 h-5 shrink-0 text-brand-500 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm lg:text-base text-gray-600 dark:text-gray-300">{item.resposta}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Pedido de demonstração gratuita */}
        <section
          id="demonstracao"
          aria-labelledby="titulo-demonstracao"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
        >
          <div className="rounded-3xl bg-brand-500 px-8 py-12 text-center text-white sm:px-14">
            <h2 id="titulo-demonstracao" className="text-2xl font-bold sm:text-3xl">
              Peça a sua demonstração gratuita de {DEMONSTRACAO_DIAS} dias
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-white/90">
              Envie-nos um e-mail com o nome da instituição e o número aproximado de estudantes. Respondemos para
              combinar o início da demonstração, sem compromisso.
            </p>
            <div className="mt-7">
              <BotaoDemonstracao inverso />
            </div>
            <p className="mt-4 text-sm lg:text-base text-white/80">
              Ou escreva diretamente para{" "}
              <a href={`mailto:${CONTACTO_EMAIL}`} className="font-semibold underline underline-offset-2">
                {CONTACTO_EMAIL}
              </a>
              .
            </p>
          </div>
        </section>
      </main>

      {/* CTA fixo no mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 backdrop-blur dark:border-gray-800 dark:bg-gray-950/95 md:hidden">
        <BotaoDemonstracao className="w-full" />
      </div>

      <footer id="contacto" className="border-t border-gray-200 bg-white px-4 py-10 pb-24 dark:border-gray-800 dark:bg-gray-950 md:pb-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-lg font-bold text-gray-800 dark:text-white/90">Spuri</p>
            <p className="text-sm lg:text-base text-gray-600 dark:text-gray-300">
              Confiança e eficiência na gestão acadêmica.
            </p>
            <address className="text-sm lg:text-base not-italic text-gray-600 dark:text-gray-300">
              {MORADA.bairro}, {MORADA.cidade}, {MORADA.pais}
            </address>
            <a href={`mailto:${CONTACTO_EMAIL}`} className="text-sm lg:text-base text-brand-500">
              {CONTACTO_EMAIL}
            </a>
          </div>
          <nav aria-label="Rodapé" className="flex gap-4 text-sm lg:text-base text-gray-600 dark:text-gray-300">
            <a href="#sobre">Sobre</a>
            <a href="#modulos">Módulos</a>
            <a href="#perguntas-frequentes">Perguntas</a>
            <Link href="/instituicoes/cadastrar">Cadastrar instituição</Link>
          </nav>
          <p className="text-sm lg:text-base text-gray-500 dark:text-gray-400">© 2026 Spuri. Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}
