# Navegação Android e APK

O SDK Angular aceita `navegarNoCanal(destino, parametros, { limparPilha: true })`.
Navegação interna no MFE atual permanece na mesma WebView. A troca entre
contratação e habilitação cria uma nova WebView e mantém a anterior oculta.
Com `limparPilha: true`, as anteriores são destruídas antes de abrir o destino.
O botão voltar remove o topo. As duas WebViews compartilham a origem; o estado
de negócio da demonstração fica na API FastAPI em memória.
A recriação da Activity atualmente recupera somente a URL superior; não restaura
a pilha inteira após destruição do processo.

Na pasta mobile-poc:

```sh
docker compose --profile android run --build --rm apk
```

O APK debug é exportado para android/artefatos/mobile-poc-debug.apk.
O build baixa SDK Android e dependências Gradle e aceita as licenças do SDK.
Para usar o app no emulador, mantenha o serviço web ativo:

```sh
docker compose up --build -d
```

O app abre `localhost:8081/contratacao/`; habilitação fica em
`localhost:8081/habilitacao/`. Para emulador ou dispositivo conectado por USB,
encaminhe a porta:

```sh
adb reverse tcp:8081 tcp:8081
```

O Nginx encaminha as chamadas `/api/` para o container FastAPI. A porta 8001
é exposta para consultar a documentação interativa, mas não precisa ser
encaminhada ao app. O APK não é de produção e não inclui os bundles web.
