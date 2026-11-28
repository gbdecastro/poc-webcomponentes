# Registro de decisões

## ADR-001 — Contratação orientada por SDUI

Aceita para a PoC. A rota Angular inicia e acompanha a transação, enquanto o BFF
retorna a árvore visual. O cliente implementa um catálogo fechado de
componentes.

## ADR-002 — Polling pós-habilitação

Aceita para a PoC. A habilitação é a primeira etapa. Depois do evento
`CONCLUIDA`, o cliente registra o resultado e, enquanto a situação for
`PROCESSANDO_POS_HABILITACAO`, respeita `proximaConsultaEmMs`. O polling
termina ao receber `HABILITACAO_CONCLUIDA` ou uma situação terminal.

## ADR-003 — Adaptador específico para o MFE

Aceita. Um componente Angular representa o item SDUI e um serviço administra
DOM, parâmetros, eventos e correlação. O renderizador não acessa diretamente o
Web Component.

## ADR-004 — Contrato em português

Aceita para a PoC: `idTransacao`, `idJornada`, `pendencias`,
`situacao` e `habilitacao:resultado`. Termos dos frameworks e padrões web
permanecem com seus nomes técnicos.

## ADR-005 — BFF local simulado

Aceita apenas para desenvolvimento. O serviço Angular simula latência e estado;
em produção será substituído por `HttpClient`, mantendo os modelos e a
orquestração da página.

## ADR-006 — Reconciliação após a habilitação

Aceita e implementada na PoC. Como a habilitação é a primeira etapa, o evento
`CONCLUIDA` inicia uma reconciliação; ele não comprova
sozinho que o perfil já foi consolidado. A contratação registra o resultado e
faz polling enquanto o BFF responder `PROCESSANDO_POS_HABILITACAO`. A próxima
tela, inclusive mensagens como “Perfil criado”, vem do SDUI devolvido pelo BFF.

## ADR-007 — BFF decide se o MFE de habilitação será renderizado

Aceita e implementada. A resposta possui `necessitaHabilitacao`. Quando o
valor é `true`, o próprio SDUI contém `MFE_HABILITACAO`, parâmetros e evento.
Quando é `false`, o SDUI não contém o MFE. O cliente valida essa invariância e
não decide a necessidade a partir de regras locais.
