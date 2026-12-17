// src/lib/regras-em-revisao.ts
//
// Tarefa 53 — anulação, cancelamento e afins de cobrança pela academia e pelo secretário:
// estamos REVENDO as melhores regras para esses recursos (Parte 12 do Plano de Atualizações 2,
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
