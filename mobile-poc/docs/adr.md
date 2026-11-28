# Decisões

## ADR-001 — WebViews autocontidas

Aceita. Contratação e habilitação iniciam e encerram seus próprios fluxos.

## ADR-002 — Chassi genérico

Aceita. O chassi Android valida os caminhos dos MFEs e mantém a mesma WebView
durante a navegação interna. Só troca de MFE cria outra WebView. Ele não
encaminha eventos de negócio.

## ADR-003 — Navegação por identificadores

Aceita. A transição entre MFEs usa caminhos na mesma origem e URL/deep link com
idTransacao e idJornada. Payloads completos ficam na API mock na PoC e em BFFs
na produção.

## ADR-004 — Retomada por BFF

Aceita. A contratação é recriada no retorno e retoma consultando a fonte de
verdade. Não depende da memória da instância anterior.

## ADR-005 — Frameworks não fazem parte do protocolo

Aceita. Angular e React são detalhes internos; navegação, SDUI e estados usam
contratos independentes.
