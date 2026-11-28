# Diagnóstico

## Tela branca ao voltar

Verifique, nesta ordem:

1. URL contém `idTransacao`;
2. os serviços Docker estão ativos (`docker compose ps`);
3. API responde em `http://localhost:8081/api/health` ou `localhost:8001/api/health`;
4. resultado foi registrado em `POST /api/contratacoes/{idTransacao}/resultados`;
5. API respondeu `PROCESSANDO_POS_HABILITACAO`;
6. polling terminou em `HABILITACAO_CONCLUIDA` ou `FALHOU`.

A arquitetura atual não depende de mensagem para uma WebView antiga. A
contratação é criada novamente; portanto, falha de retomada deve aparecer como
mensagem de erro e não como espera infinita.

## Habilitação não abre

Confira se o SDUI contém MFE_HABILITACAO, se necessitaHabilitacao é true e se
a API retorna a requisição correspondente a `idJornada`.

## Jornada não encontrada

O host de habilitação exige `idJornada` e `idTransacao` na URL. Confirme se a
API está rodando e se os identificadores correspondem à mesma requisição.

## Limpar a demonstração

Use “Reiniciar demonstração” ou `POST /api/reset`. O estado da API também é
apagado ao reiniciar o container.
