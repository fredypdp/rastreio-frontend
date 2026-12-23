// src/lib/regras-em-revisao.ts
//
// Tarefa 53 — anulação, cancelamento e afins de cobrança pela academia e pelo secretário:
// estamos REVENDO as melhores regras para esses recursos (Parte 28 do Plano de Atualizações 2,
// no repositório do back-end). Enquanto isso os botões ficam DESATIVADOS (sem clique) e a tela
// mostra o aviso. Para reativar quando as regras estiverem decididas, troque a constante abaixo
// para `true` (e remova o aviso se não for mais preciso).
//
// Não inclui o cancelamento de um PEDIDO de módulo em "Assinatura" (é o pedido da própria
// academia, não uma cobrança de estudante).

/** `false` enquanto as regras estão em revisão. */
export const ACOES_DE_COBRANCA_ATIVAS = false;

export const AVISO_REGRAS_EM_REVISAO =
  "Estamos revendo as melhores regras para anular, cancelar e reativar cobranças. Por isso estas ações estão temporariamente desativadas.";

// Parte 33 do Plano de Atualizações 2 — interrupção, desvinculação e revinculação acadêmica:
// criar o pedido (estudante) e aprovar ou reprovar (academia e secretário) ficam DESATIVADOS até
// as regras serem montadas a partir das normas de cada instituição (Parte 38). A constante é
// separada da das cobranças: cada recurso reativa sozinho.

/** `false` enquanto as regras de situação acadêmica estão em revisão. */
export const ACOES_DE_SITUACAO_ACADEMICA_ATIVAS: boolean = false;

export const AVISO_SITUACAO_ACADEMICA_EM_REVISAO =
  "Estamos revendo as melhores regras para a interrupção, a desvinculação e a revinculação acadêmica. Esses recursos serão montados seguindo as normas e os processos da instituição. Por isso estas ações estão temporariamente desativadas.";
