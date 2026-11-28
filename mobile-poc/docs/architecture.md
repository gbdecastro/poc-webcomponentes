# Arquitetura Mobile

## Decisão central

As WebViews são autocontidas. Não há bridge de negócio entre contratação,
chassi e habilitação.

O chassi apenas resolve um destino permitido a partir da URL e renderiza uma
WebView. Cada jornada persiste seu resultado no BFF e navega para o próximo
destino usando identificadores opacos.

## Retorno

Uma nova instância da contratação recebe idTransacao, recupera o estado no BFF
e continua a máquina de estados. A arquitetura não pressupõe que uma WebView ou
uma Promise sobreviva à navegação.

## PoC versus produção

Na PoC, localStorage simula persistência e iframes simulam WebViews. Em
produção, BFF e plataforma transacional mantêm o estado; a URL não transporta
dados de negócio sensíveis.
