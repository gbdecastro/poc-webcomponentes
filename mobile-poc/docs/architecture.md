# Arquitetura Mobile

## Decisão central

As WebViews são autocontidas. Não há bridge de negócio entre contratação,
chassi e habilitação; ambas MFEs usam a mesma origem, em caminhos distintos.

O chassi Android abre `/contratacao/` e só cria outra WebView ao trocar de MFE
para `/habilitacao/` (ou no retorno). Navegação de rota dentro do MFE atual
permanece na WebView atual. Cada jornada acessa a API mock por HTTP e navega
usando identificadores opacos.

## Retorno

Uma nova instância da contratação recebe `idTransacao`, consulta a API e
continua a máquina de estados. A arquitetura não pressupõe que uma WebView ou
uma Promise sobreviva à navegação.

## PoC versus produção

Na PoC, a aplicação é executada pelo chassi Android; não há shell web. Uma API
FastAPI central em Docker mantém transações, jornadas e pendências em memória.
O container reiniciado perde esse estado. Em produção, BFF e plataforma
transacional mantêm o estado durável; a URL não transporta dados de negócio
sensíveis.
