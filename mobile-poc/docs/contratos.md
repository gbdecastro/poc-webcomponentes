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

## SDUI

Tipos aceitos: CABECALHO, TEXTO, ALERTA, ETAPAS, DIV,
MFE_HABILITACAO e BOTAO. O cliente não executa HTML ou JavaScript vindo do BFF.
