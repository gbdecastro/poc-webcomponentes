# Contratos da PoC Mobile

## Início da contratação

Entrada: agência, conta, produto e valor. Saída: idTransacao, situação,
necessitaHabilitacao e tela SDUI.

## Requisição da habilitação

Campos obrigatórios:

- versao: versão do contrato;
- idJornada: correlaciona uma tentativa de habilitação;
- idTransacao: correlaciona toda a contratação;
- pendencias: cadastro, perfil, qualificação e termos.

## Resultado da habilitação

Campos: versao, idJornada, idTransacao e situacao. Situações permitidas:
CONCLUIDA, CANCELADA e FALHOU.

O resultado não concede elegibilidade. A contratação sempre o registra no BFF
e usa a resposta consolidada.

## Invariantes

- necessitaHabilitacao=true exige MFE_HABILITACAO no SDUI;
- necessitaHabilitacao=false proíbe esse componente;
- retorno deve manter idTransacao e idJornada;
- apenas identificadores opacos vão na URL;
- payload completo nunca deve ser confiado ao cliente em produção.

## Endpoints da API mock

- `POST /api/contratacoes`: inicia uma transação;
- `GET /api/contratacoes/{idTransacao}`: consulta e retoma a transação;
- `GET /api/habilitacoes/jornadas/{idJornada}?id_transacao=...`: recupera a requisição;
- `POST /api/habilitacoes/jornadas/{idJornada}/pendencias/{pendencia}`: registra a conclusão de uma pendência;
- `POST /api/contratacoes/{idTransacao}/resultados`: registra o resultado da habilitação;
- `POST /api/reset`: reinicia a demonstração.

A API é servida pelo Nginx sob cada origem dos projetos e também fica
disponível em `http://localhost:8001` para inspeção local. O estado é mantido
em memória e não persiste após reiniciar o serviço.

## SDUI

Tipos aceitos: CABECALHO, TEXTO, ALERTA, ETAPAS, DIV,
MFE_HABILITACAO e BOTAO. O cliente não executa HTML ou JavaScript vindo do BFF.
