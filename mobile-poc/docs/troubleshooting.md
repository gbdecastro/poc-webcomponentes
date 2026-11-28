# Diagnóstico

## Tela branca ao voltar

Verifique, nesta ordem:

1. URL contém webview=contratacao e idTransacao;
2. existe mobile:resultado:<idTransacao> no mock local;
3. existe mobile:bff:transacao:<idTransacao>;
4. contratação removeu o resultado depois de consumi-lo;
5. BFF respondeu PROCESSANDO_POS_HABILITACAO;
6. polling terminou em HABILITACAO_CONCLUIDA ou FALHOU.

A arquitetura atual não depende de mensagem para uma WebView antiga. A
contratação é criada novamente; portanto, falha de retomada deve aparecer como
mensagem de erro e não como espera infinita.

## Habilitação não abre

Confira se o SDUI contém MFE_HABILITACAO, se necessitaHabilitacao é true e se
mobile:requisicao:<idJornada> foi criado antes da navegação.

## Jornada não encontrada

O host de habilitação exige idJornada, idTransacao e uma requisição persistida
com os mesmos identificadores.

## Limpar a demonstração

Use “Reiniciar demonstração”. Ele remove transações, resultados, requisições e
pendências fictícias.
