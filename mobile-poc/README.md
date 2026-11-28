# Mobile PoC — WebViews autocontidas

PoC Mobile do fluxo de contratação de fundos e habilitação de investimentos.
A contratação usa Angular 17 e a habilitação usa React, mas nenhuma conhece o
framework ou a implementação interna da outra.

O chassi Android abre os projetos pela mesma origem e portas, em caminhos
separados: `/contratacao/` e `/habilitacao/`. Ele só cria uma WebView ao mudar
de MFE; navegação interna permanece na WebView atual. O chassi não conhece
jornadas, eventos, pendências ou resultados.

## Executar

```sh
docker compose up --build
```

O app acessa http://localhost:8081/contratacao/. No navegador, abrir
http://localhost:8081/ também leva à contratação, preservando a porta do host.
A API mock FastAPI está em http://localhost:8001/docs.

## Arquitetura

```text
URL http://localhost:8081/contratacao/
        ↓
Chassi abre a WebView de contratação
        ↓
Contratação consulta a API e recebe SDUI
        ↓
Se precisar habilitação:
contratação navega com IDs opacos
        ↓
URL http://localhost:8081/habilitacao/?idTransacao=...&idJornada=...
        ↓
Chassi abre uma nova WebView de habilitação
        ↓
Habilitação registra o resultado na API + navega URL
        ↓
URL http://localhost:8081/contratacao/?idTransacao=...
        ↓
Nova WebView de contratação retoma pela API
```

Não existe troca direta de mensagens entre WebViews e não existe código de
negócio no chassi.

## Responsabilidades

### Chassi

- aceitar apenas destinos de uma lista fechada;
- permitir apenas as origens de contratação e habilitação configuradas;
- encaminhar parâmetros opacos da URL;
- renderizar exatamente uma WebView.

### Contratação

- iniciar a transação no BFF;
- interpretar o SDUI;
- navegar para habilitação quando o SDUI solicitar;
- retomar uma nova instância por `idTransacao`;
- registrar o resultado pela API;
- fazer polling depois de sucesso;
- mostrar erro genérico depois de falha.

### Habilitação

- recuperar sua requisição pelo `idJornada`;
- executar cadastro, perfil, qualificação e termos;
- resolver pendências e registrar o resultado pela API;
- navegar de volta para contratação com `idTransacao`.

### API mock (FastAPI)

- decidir se habilitação é necessária;
- fornecer o componente de habilitação no SDUI;
- guardar transações e jornadas em memória;
- fornecer a requisição de habilitação por `idJornada`;
- guardar pendências resolvidas e resultados;
- reconciliar o resultado;
- devolver a próxima tela.

O estado é compartilhado pela API. Reiniciar o container apaga transações,
jornadas e pendências simuladas.

## Navegações

### Contratação → habilitação

```text
http://localhost:8081/habilitacao/?idTransacao=<uuid>
  &idJornada=<uuid>
```

### Habilitação → contratação

```text
http://localhost:8081/contratacao/?idTransacao=<uuid>
```

A contratação abre em uma nova WebView, consulta o estado na API e inicia o
polling. Em produção:

- URL transporta somente identificadores opacos;
- BFF persiste transação e retorno em armazenamento durável;
- plataforma transacional persiste habilitação;
- nenhuma elegibilidade depende do armazenamento da WebView.

## Retomada

Ao carregar com `idTransacao`, a contratação consulta a API, que responde com o
estado persistido em memória. Depois da consolidação, a contratação faz
polling até receber `HABILITACAO_CONCLUIDA` e renderiza “Perfil criado”.

## Falha

Quando a habilitação termina com `FALHOU`, ela navega de volta da mesma
forma. A contratação consulta o resultado, recebe o redirecionamento da API e
mostra a rota interna `/erro`.

## Estrutura

```text
mobile-poc/
├── hosts/
│   ├── contratacao/        # documento Angular
│   └── habilitacao/        # documento React
├── contracting/            # MFE Angular 17
├── enablement/             # MFE React
├── api/                    # API mock FastAPI em memória
├── contracts/
├── docs/
├── Dockerfile
├── nginx.conf
└── compose.yaml
```

## Android real

O projeto [android](android/README.md) implementa o chassi nativo Kotlin. Ao
navegar dentro do mesmo projeto, a WebView atual continua ativa; a troca entre
contratação e habilitação cria uma nova instância. `limparPilha: true` destrói
as anteriores. O botão Voltar remove o topo da pilha.

Para gerar o APK debug via Docker Compose:

```sh
docker compose --profile android run --build --rm apk
```

O arquivo é exportado para `android/artefatos/mobile-poc-debug.apk`.
Consulte [as instruções de execução e limitações](android/README.md).

A retomada não depende de a WebView anterior continuar viva. A nova WebView de
contratação usa `idTransacao` para consultar a API.

## Cenários

### Sucesso

1. Contratação inicia.
2. BFF solicita habilitação no SDUI.
3. Contratação navega para habilitação.
4. Cliente resolve as pendências.
5. Habilitação navega de volta.
6. Nova contratação retoma e faz polling.
7. “Perfil criado” aparece.

### Falha

1. Habilitação termina com `FALHOU`.
2. Ela navega de volta com a referência da transação.
3. Contratação recupera o resultado.
4. BFF orienta a tela genérica de erro.

### Habilitação dispensada

O BFF devolve `necessitaHabilitacao: false` e o SDUI não inclui a peça de
habilitação. Nenhuma navegação ocorre.

## Limites

- o APK depende dos serviços Docker e não embute os bundles web;
- estado da API FastAPI existe somente em memória;
- Module Federation real não está configurado;
- não existe autenticação, telemetria ou timeout;
- nenhuma operação financeira é executada.

## Documentação complementar

- [Arquitetura](docs/architecture.md)
- [Decisões](docs/adr.md)
- [Contratos](docs/contratos.md)
- [Adaptação Android](docs/android.md)
- [Diagnóstico](docs/troubleshooting.md)
- [Mapa de arquivos](docs/mapa-arquivos.md)

## Critérios de pronto da PoC

- chassi não possui regras de contratação ou habilitação;
- somente uma WebView é renderizada por vez;
- contratação e habilitação navegam por identificadores;
- retorno recria a contratação;
- sucesso executa polling e mostra “Perfil criado”;
- falha mostra erro genérico;
- habilitação dispensada não navega;
- build Docker de Angular e React passa;
- limitações da simulação e caminho para Android estão documentados.
