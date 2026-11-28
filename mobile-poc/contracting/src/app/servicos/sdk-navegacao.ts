/** Navega entre MFEs; o chassi cria uma WebView somente ao trocar de MFE. */
export function navegarNoCanal(
  destino: 'contratacao' | 'habilitacao',
  parametros: Record<string, string>,
  opcoes: { limparPilha?: boolean } = {},
): void {
  const caminho =
    destino === 'contratacao' ? '/contratacao/' : '/habilitacao/';
  const url = new URL(caminho, window.location.origin);
  const consulta = new URLSearchParams(parametros);

  if (opcoes.limparPilha) {
    consulta.set('limparPilha', 'true');
  }

  url.search = consulta.toString();
  window.top?.location.assign(url.toString());
}
