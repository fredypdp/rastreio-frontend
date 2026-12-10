// src/data/landing.ts
// Conteúdo da landing page pública (/), único para todos os públicos.
// Substitui src/data/landingProfiles.ts (que servia a vista por perfil).
//
// Regras do conteúdo (SEO / AEO / GEO):
// - cada afirmação tem de ser verdadeira e verificável: o que ainda não está
//   disponível vem marcado como "em breve" ou "em desenvolvimento";
// - as respostas das perguntas frequentes são texto simples, porque o mesmo
//   texto aparece na página e nos dados estruturados (FAQPage);
// - sem preços: o valor depende dos módulos, do número de estudantes e do plano;
// - nada de detalhe técnico da protecção dos registos (como funciona, em que se
//   apoia): só a mensagem de que há tecnologia criptográfica que protege contra
//   invasões e repõe a versão original e verdadeira se algo for alterado.

import { CONTACTO_EMAIL, DEMONSTRACAO_DIAS } from "@/lib/site";

export type EstadoItem = "em-breve" | "em-desenvolvimento";

export const ESTADO_ROTULO: Record<EstadoItem, string> = {
  "em-breve": "Em breve",
  "em-desenvolvimento": "Em desenvolvimento",
};

/* -------------------------------------------------------------------------- */
/* Cartões em destaque, por baixo da animação                                  */
/* -------------------------------------------------------------------------- */

export type DestaqueIcone = "custo" | "infraestrutura" | "pagamentos";

export interface Destaque {
  texto: string;
  icone: DestaqueIcone;
}

export const destaques: Destaque[] = [
  { texto: "Contrate só os módulos de que a sua instituição precisa", icone: "custo" },
  {
    texto: "Sem servidores nem equipa de TI: funciona em qualquer computador ou telemóvel com internet",
    icone: "infraestrutura",
  },
  { texto: "Propinas por Referência e MULTICAIXA Express, com reconciliação automática", icone: "pagamentos" },
];

/* -------------------------------------------------------------------------- */
/* Módulos e recursos (sem preços)                                             */
/* -------------------------------------------------------------------------- */

export type ModuloIcone =
  | "gestao-academica"
  | "financas"
  | "facturacao"
  | "servicos"
  | "comunicacao"
  | "auditoria"
  | "comunidade"
  | "labor-spurado";

export interface Recurso {
  texto: string;
  estado?: EstadoItem;
}

export interface Modulo {
  id: ModuloIcone;
  nome: string;
  resumo: string;
  /** Marca o módulo inteiro (ex.: Comunidade, ainda não lançada). */
  estado?: EstadoItem;
  /** Módulo incluído em todas as instituições, sem contratação à parte (ex.: Auditoria). */
  incluido?: boolean;
  recursos: Recurso[];
  /** Módulo descrito em texto corrido, sem lista de recursos. */
  descricao?: string;
}

export const modulos: Modulo[] = [
  {
    id: "gestao-academica",
    nome: "Gestão Acadêmica",
    resumo: "Notas, faltas, turmas, cursos e sumários num só lugar, com a avaliação final calculada automaticamente.",
    recursos: [
      { texto: "Lançamento de notas e faltas." },
      { texto: "Gestão de turmas, cursos, estudantes, professores, disciplinas e sumários." },
      { texto: "Avaliação final: cálculo automático de aprovação e reprovação, incluindo a reprovação por falta." },
      { texto: "Gestão de cadeiras em atraso dos estudantes (ensino superior)." },
      { texto: "Armazenamento de material de apoio, organizado por nível, curso e disciplina." },
      { texto: "Estatísticas de desempenho acadêmico de estudantes, turmas e cursos." },
    ],
  },
  {
    id: "financas",
    nome: "Finanças",
    resumo: "Propinas e outros encargos cobrados na própria plataforma, com os pagamentos conciliados automaticamente.",
    recursos: [
      {
        texto:
          "Mensalidades, transporte, actividades extracurriculares e outros encargos, com reconciliação automática.",
      },
      { texto: "Métodos de pagamento: Referência e MULTICAIXA EXPRESS." },
      { texto: "Configuração e cobrança automática de multas aos estudantes." },
      { texto: "Integração com o software contábil Cegid Primavera.", estado: "em-desenvolvimento" },
    ],
  },
  {
    id: "facturacao",
    nome: "Facturação",
    resumo: "Documentos de facturação e recibos emitidos a partir dos pagamentos confirmados.",
    recursos: [
      { texto: "Emissão de factura, recibo e nota de crédito." },
      { texto: "Recibo automático após pagamento confirmado." },
      { texto: "Envio do recibo ao e-mail do encarregado ou do estudante, com consulta e download na plataforma." },
    ],
  },
  {
    id: "servicos",
    nome: "Serviços",
    resumo: "Transporte e actividades extracurriculares geridos e cobrados no mesmo sistema.",
    recursos: [
      { texto: "Transporte: rotas, veículos, horários de embarque e preço, gerais ou por rota." },
      { texto: "Actividades extracurriculares: horários, instrutor, individuais ou colectivas." },
      {
        texto:
          "Para cada serviço da instituição: cobrança mensal ou única, com taxa de inscrição opcional; pode ser gratuita.",
      },
    ],
  },
  {
    id: "comunicacao",
    nome: "Comunicação e Notificações",
    resumo: "SMS e mensagens automáticas para chegar à pessoa certa, no momento certo.",
    recursos: [
      { texto: "Envio de SMS individual e colectivo, por filtros." },
      { texto: "Pré-visualização antes do envio e agendamento." },
      { texto: "Mensagens automáticas." },
    ],
  },
  {
    id: "auditoria",
    nome: "Auditoria",
    resumo: "Um histórico acadêmico só vale se for verdadeiro. Notas, faltas e avaliações protegidas.",
    incluido: true,
    recursos: [
      { texto: "Tecnologia criptográfica que protege as notas, as faltas, as avaliações e os registos financeiros contra invasões." },
      { texto: "Alterações indevidas não passam despercebidas: se um dado for alterado, a inconsistência é identificada." },
      { texto: "A versão original e verdadeira dos registos é restaurada." },
      { texto: "Histórico das operações relevantes: quem fez, o quê e quando." },
      { texto: "Incluído em todas as instituições: faz parte da segurança do Spuri e não é cobrado à parte." },
    ],
  },
  {
    id: "comunidade",
    nome: "Comunidade",
    resumo: "Eventos e associação de estudantes na mesma plataforma.",
    estado: "em-breve",
    recursos: [
      { texto: "Gestão de eventos, com público-alvo por tipo de utilizador, nível, curso ou turma." },
      { texto: "Associação de estudantes: eleição de chapas, membros e tempo de mandato." },
    ],
  },
  {
    id: "labor-spurado",
    nome: "Labor Spurado",
    resumo: "A ligação entre o mérito acadêmico dos estudantes e o mercado de trabalho.",
    recursos: [],
    descricao:
      "O Labor Spurado conecta o Spuri ao mercado de trabalho: as empresas parceiras definem o perfil de estudante que procuram e o Spuri filtra, entre os estudantes das instituições integradas à plataforma, os que correspondem a esses critérios, apresentando-os num perfil resumido. O mérito acadêmico ganha visibilidade e a formação ministrada pela instituição ganha uma ligação concreta ao mercado de trabalho.",
  },
];

/* -------------------------------------------------------------------------- */
/* Perguntas frequentes (AEO) — o mesmo texto vai para o JSON-LD (FAQPage)      */
/* -------------------------------------------------------------------------- */

export interface Pergunta {
  pergunta: string;
  resposta: string;
}

export const perguntas: Pergunta[] = [
  {
    pergunta: "O que é o Spuri?",
    resposta:
      "O Spuri é uma plataforma de gestão acadêmica para escolas e universidades, desenvolvida em Luanda, Angola. Conecta num único ecossistema digital a gestão de estudantes, turmas, matrículas, notas, assiduidade e o recebimento de propinas. A plataforma está desenvolvida e em fase de lançamento em Luanda.",
  },
  {
    pergunta: "Porquê escolher o Spuri? O que o torna único?",
    resposta:
      "Duas coisas. Primeiro, o Spuri é um ecossistema interligado: ao contrário de soluções que funcionam como ilhas isoladas, reúne escolas e universidades numa única plataforma nacional. " +
      "Segundo, a segurança dos registos acadêmicos e financeiros está no centro da plataforma: o Spuri usa uma tecnologia criptográfica que protege as notas, as faltas, as matrículas e os pagamentos contra invasões. " +
      "E, mesmo que alguém consiga alterar um dado, a alteração é identificada e o registo volta à sua versão original e verdadeira, para que a informação em que a instituição, os estudantes e as famílias confiam seja sempre a verdadeira.",
  },
  {
    pergunta: "O que é um sistema de gestão acadêmica?",
    resposta:
      "Um sistema de gestão acadêmica, também chamado gestão académica, gestão escolar ou gestão universitária, é o software que reúne num só lugar os processos de uma instituição de ensino: matrículas, cadastro de estudantes e professores, turmas, notas, faltas, avaliação final, propinas e comunicação. Substitui o papel, as folhas de cálculo e as ferramentas separadas por um registo único e fácil de consultar.",
  },
  {
    pergunta: "Como escolher um sistema de gestão acadêmica em Angola?",
    resposta:
      "Compare quatro pontos: se cobre todo o ciclo (notas, faltas, propinas e comunicação) num só sistema; se aceita os meios de pagamento usados em Angola, como Referência e MULTICAIXA Express; se funciona pela internet, sem servidores próprios nem equipa de TI; e se permite experimentar antes de contratar. O Spuri foi pensado para estes critérios: é modular, cobra propinas por Referência e MULTICAIXA Express, funciona em qualquer computador ou telemóvel com internet e tem demonstração gratuita de " +
      `${DEMONSTRACAO_DIAS} dias.`,
  },
  {
    pergunta: "Para que instituições serve o Spuri?",
    resposta:
      "Para escolas, colégios e institutos médios, e para universidades e institutos superiores, em Luanda e no resto de Angola. A estrutura acompanha cada tipo de instituição: níveis, cursos e turmas nas escolas; cursos, disciplinas, regimes e cadeiras em atraso no ensino superior.",
  },
  {
    pergunta: "Que módulos tem o Spuri?",
    resposta:
      "Gestão Acadêmica, Finanças, Facturação, Serviços, Comunicação e Notificações, Auditoria (incluído em todas as instituições), Comunidade (em breve) e Labor Spurado. Cada instituição contrata os módulos de que precisa, exceto a Auditoria, que já vem incluída.",
  },
  {
    pergunta: "O Spuri permite cobrar propinas online em Angola?",
    resposta:
      "Sim. O módulo Finanças cobra mensalidades, transporte, actividades extracurriculares e outros encargos, com pagamento por Referência ou MULTICAIXA Express e reconciliação automática dos pagamentos.",
  },
  {
    pergunta: "O Spuri tem demonstração gratuita?",
    resposta:
      `Sim, de ${DEMONSTRACAO_DIAS} dias e sem compromisso. Para a pedir, basta enviar um e-mail para ${CONTACTO_EMAIL}. ` +
      "A demonstração gratuita da plataforma inclui os módulos Gestão Acadêmica e Finanças.",
  },
  {
    pergunta: "Quanto custa o Spuri?",
    resposta:
      `O valor depende dos módulos contratados, do número de estudantes e do plano escolhido (por exemplo, mensal, semestral ou anual). Como cada instituição contrata só os módulos de que precisa, paga apenas pelo que usa, e para os parceiros que contratam o Spuri desenvolvemos também soluções à medida na plataforma, sem custos adicionais. Peça a demonstração gratuita de ${DEMONSTRACAO_DIAS} dias por e-mail e receba a proposta para a sua instituição.`,
  },
  {
    pergunta: "O Spuri protege os registos acadêmicos?",
    resposta:
      "Sim. O Spuri usa uma tecnologia criptográfica que protege os registos acadêmicos e financeiros contra invasões e alterações indevidas. Se alguém conseguir alterar um dado, a alteração é identificada e o registo volta à sua versão original e verdadeira. O módulo Auditoria acrescenta o histórico das operações relevantes: quem fez, o quê e quando.",
  },
  {
    pergunta: "O Spuri funciona fora de Luanda?",
    resposta:
      "Sim. A plataforma funciona pela internet, a partir de qualquer computador ou telemóvel, em qualquer província de Angola. As instituições fora de Luanda podem pedir a apresentação e a demonstração por videochamada, sem necessidade de deslocação.",
  },
];

/* -------------------------------------------------------------------------- */
/* Pedido de demonstração por e-mail                                           */
/* -------------------------------------------------------------------------- */

export const DEMONSTRACAO_ASSUNTO = `Pedido de demonstração gratuita de ${DEMONSTRACAO_DIAS} dias do Spuri`;

export const DEMONSTRACAO_CORPO = [
  "Olá, equipa do Spuri,",
  "",
  `Gostaríamos de pedir a demonstração gratuita de ${DEMONSTRACAO_DIAS} dias do Spuri.`,
  "",
  "Instituição:",
  "Tipo (escola, colégio, instituto ou universidade):",
  "Cidade ou província:",
  "Número aproximado de estudantes:",
  "Nome e cargo de quem pede:",
  "Telefone de contacto:",
  "",
  "Obrigado.",
].join("\r\n");

export const DEMONSTRACAO_HREF = `mailto:${CONTACTO_EMAIL}?subject=${encodeURIComponent(
  DEMONSTRACAO_ASSUNTO
)}&body=${encodeURIComponent(DEMONSTRACAO_CORPO)}`;
