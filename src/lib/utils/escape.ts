/**
 * O `Escape` que fecha um menu do SearchableSelect ou o calendário do DatePicker não pode fechar
 * também a subtela ou o diálogo onde o campo está (perdia-se o formulário). Deve ser perguntado na
 * fase de captura, antes de o campo fechar o menu.
 */
export function escapeEhDeUmCampo(alvo: EventTarget | null): boolean {
  if (alvo instanceof Element && alvo.getAttribute('aria-expanded') === 'true') return true;
  return Boolean(document.querySelector('.k-animation-container .k-calendar'));
}
