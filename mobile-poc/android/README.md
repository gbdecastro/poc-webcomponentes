# Android nativo

O chassi Kotlin renderiza WebViews e oferece navegação por URL. Não interpreta
sucesso, erro ou pendências: essas decisões continuam nos MFEs e na API mock.

## Gerar e executar

Na pasta `mobile-poc`, execute:

```sh
docker compose --profile android run --build --rm apk
docker compose up --build -d
```

O primeiro comando gera `android/artefatos/mobile-poc-debug.apk` usando JDK 17,
Gradle 8.9 e SDK Android 35 em Docker. Requer internet no primeiro build e aceita
as licenças do SDK Android. O segundo inicia o servidor web e a API FastAPI
em containers. Contratação e habilitação ficam em `/contratacao/` e
`/habilitacao/` na origem `localhost:8081`; a documentação da API está em
`localhost:8001/docs`.

Instale o APK em um emulador Android API 26 ou superior pelo Android Studio
(arraste o arquivo para o emulador) ou via ADB. Antes de cada reinstalação,
desinstale a versão existente para evitar conflitos entre chaves de assinatura.
A desinstalação apaga os dados locais do app. Para instalar em um celular:

```sh
adb devices -l
adb -s <serial-do-device> uninstall br.demo.mobile
adb -s <serial-do-device> install android/artefatos/mobile-poc-debug.apk
adb -s <serial-do-device> reverse tcp:8081 tcp:8081
```

No celular, habilite as opções do desenvolvedor e a depuração USB, conecte o
cabo e autorize o computador. Mantenha `docker compose up --build -d` ativo
antes de abrir o app; ele inicia em `http://localhost:8081/contratacao/`.
Repita `adb reverse` após reconectar o aparelho.
HTTP é permitido apenas no manifest debug. O APK depende dos serviços Docker;
os bundles web não estão embutidos. A API é acessada pelos projetos via Nginx,
portanto o app não precisa abrir a porta 8001 diretamente.

Se o ADB responder `DELETE_FAILED_INTERNAL_ERROR` porque o pacote está no
Secure Folder, remova-o manualmente pelo Secure Folder e repita `adb install`.

## Contrato JavaScript

O SDK está em `contracting/src/app/servicos/sdk-navegacao.ts`:

```ts
navegarNoCanal('habilitacao', { idTransacao, idJornada });
navegarNoCanal('contratacao', { idTransacao }, { limparPilha: true });
```

Navegação para outra rota do mesmo MFE permanece na WebView atual. A troca entre
MFEs cria uma WebView nova e mantém a anterior oculta. Com
`limparPilha: true`, destrói as anteriores antes de trocar.
Voltar no Android destrói a WebView superior e revela a anterior; na raiz, fecha a Activity.
O SDK navega entre `/contratacao/` e `/habilitacao/` na mesma origem. O chassi
valida origem, caminho e identificadores alfanuméricos com hífen (até 80 caracteres).
Não existe interface JavaScript expondo métodos nativos arbitrários.
O comportamento da pilha é implementado pelo Android.

Cada WebView tem contexto JavaScript próprio. Ambas usam a mesma origem;
transações, jornadas e pendências ficam na API FastAPI em memória. Na recriação
da Activity, somente a URL superior é recuperada; a pilha inteira ainda não é
persistida.

## Validação manual no emulador

1. Abra contratação e navegue para habilitação: Voltar deve revelar a contratação anterior.
2. Conclua as pendências: a contratação deve consultar a API mock e exibir o resultado atualizado.
3. Navegue com `limparPilha: true`: Voltar deve sair da Activity, sem retornar às telas antigas.
4. Simule erro e cancelamento; confira a tela genérica e o retorno definido pelo MFE.
5. Gire o emulador: confirme a recuperação da URL superior (limitação de persistência descrita acima).

O build do APK não substitui esses testes. Module Federation permanece fora desta implementação.

Para acesso USB, execute `adb reverse tcp:8081 tcp:8081` antes de abrir o app.
