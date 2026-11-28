# Android real

A POC inclui um [chassi Android Kotlin](../android/README.md) e geração de APK
debug via Docker Compose. Contratação e habilitação compartilham a origem
`localhost:8081`, servidas em `/contratacao/` e `/habilitacao/`; o estado comum
fica na API mock FastAPI em Docker.

## Fluxo nativo

1. O MFE solicita navegação por URL com destino e identificadores.
2. O chassi valida origem, caminho e identificadores.
3. Navegação interna no mesmo MFE continua na WebView atual; trocar de MFE abre
   uma nova WebView e mantém a anterior oculta. Com `limparPilha: true`, destrói
   as anteriores.
4. A habilitação registra pendências e resultado na API e solicita navegação para contratação.
5. A nova WebView de contratação usa `idTransacao` para consultar a API e fazer polling.

O Android não interpreta CONCLUIDA, FALHOU ou pendências. Voltar remove o topo
da pilha, sem produzir evento de conclusão de negócio. Ambas WebViews usam a
mesma origem e contexto de armazenamento; o estado de negócio compartilhado
fica na API.

## Executar

Na raiz do projeto:

```sh
docker compose --profile android run --build --rm apk
docker compose up --build -d
```

Instale `android/artefatos/mobile-poc-debug.apk` no emulador. O app abre
`http://localhost:8081/contratacao/`. Para USB, execute
`adb reverse tcp:8081 tcp:8081`. O Nginx encaminha `/api/` à API dentro do
Compose. O APK depende dos serviços web e API ativos.
O [README Android](../android/README.md) descreve o SDK, os testes manuais,
o uso em dispositivo físico e a limitação de restauração da pilha.
