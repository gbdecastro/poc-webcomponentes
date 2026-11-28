# Mobile PoC — WebViews autocontidas

PoC Mobile do fluxo de contratação de fundos e habilitação de investimentos.
A contratação usa Angular 17 e a habilitação usa React, mas nenhuma conhece o
framework ou a implementação interna da outra.

O chassi é genérico: recebe `?webview=`, resolve uma rota permitida e
renderiza uma única WebView. Ele não conhece jornadas, eventos, pendências ou
resultados.

## Executar

```sh
docker compose up --build
```

Abra http://localhost:8081.

## Arquitetura

```text
URL ?webview=contratacao
        ↓
Chassi renderiza /contratacao/
        ↓
Contratação consulta BFF e recebe SDUI
        ↓
Se precisar habilitação:
contratação persiste contexto + navega URL
        ↓
URL ?webview=habilitacao&idTransacao=...&idJornada=...
        ↓
Chassi renderiza /habilitacao/
        ↓
Habilitação conclui, persiste resultado + navega URL
        ↓
URL ?webview=contratacao&idTransacao=...
        ↓
Nova instância da contratação retoma pelo BFF
```

Não existe troca direta de mensagens entre WebViews e não existe código de
negócio no chassi.

## Responsabilidades

### Chassi

- aceitar apenas destinos de uma lista fechada;
- transformar `webview=contratacao` em `/contratacao/`;
- transformar `webview=habilitacao` em `/habilitacao/`;
- encaminhar parâmetros opacos da URL;
- renderizar exatamente uma WebView.

### Contratação

- iniciar a transação no BFF;
- interpretar o SDUI;
- persistir o contexto fictício necessário para a PoC;
- navegar para habilitação quando o SDUI solicitar;
- retomar uma nova instância por `idTransacao`;
- registrar o resultado no BFF;
- fazer polling depois de sucesso;
- mostrar erro genérico depois de falha.

### Habilitação

- recuperar sua requisição pelo `idJornada`;
- executar cadastro, perfil, qualificação e termos;
- persistir o resultado fictício;
- navegar de volta para contratação com `idTransacao`.

### BFF da contratação

- decidir se habilitação é necessária;
- fornecer o componente de habilitação no SDUI;
- persistir e recuperar a transação;
- reconciliar o resultado;
- devolver a próxima tela.

## Navegações

### Contratação → habilitação

```text
/?webview=habilitacao
  &idTransacao=<uuid>
  &idJornada=<uuid>
```

Antes de navegar, a PoC grava:

```text
mobile:requisicao:<idJornada>
```

### Habilitação → contratação

```text
/?webview=contratacao&idTransacao=<uuid>
```

Antes de navegar, a PoC grava:

```text
mobile:resultado:<idTransacao>
```

A contratação é recriada, recupera o resultado, registra no BFF e inicia o
polling.

## Estados persistidos na PoC

```text
mobile:bff:transacao:<idTransacao>
mobile:requisicao:<idJornada>
mobile:resultado:<idTransacao>
mobile:plataforma:resolvida:<pendencia>
```

O `localStorage` existe apenas porque esta demonstração não possui APIs reais.
Em produção:

- URL transporta somente identificadores opacos;
- BFF persiste transação e retorno;
- plataforma transacional persiste habilitação;
- nenhuma elegibilidade depende do armazenamento da WebView.

## Retomada

Ao carregar com `idTransacao`, a contratação:

1. procura um resultado fictício pendente;
2. valida se o resultado pertence à transação;
3. registra o resultado no BFF;
4. recebe `PROCESSANDO_POS_HABILITACAO`;
5. faz polling;
6. recebe `HABILITACAO_CONCLUIDA`;
7. renderiza “Perfil criado”.

Se não houver resultado pendente, ela consulta o BFF e retoma pelo estado
persistido.

## Falha

Quando a habilitação termina com `FALHOU`, ela navega de volta da mesma
forma. A contratação registra o resultado, recebe o redirecionamento do BFF e
mostra a rota interna `/erro`.

## Estrutura

```text
mobile-poc/
├── shell/                  # resolvedor genérico de WebView
├── hosts/
│   ├── contratacao/        # documento Angular
│   └── habilitacao/        # documento React
├── contracting/            # MFE Angular 17
├── enablement/             # MFE React
├── contracts/
├── docs/
├── Dockerfile
├── nginx.conf
└── compose.yaml
```

## Android real

No Android, o chassi pode mapear a mesma URL/deep link para um Fragment ou
Activity com WebView. Ele continua sem conhecer o payload de negócio.

A retomada não deve depender de a WebView anterior continuar viva. Uma nova
instância da contratação usa `idTransacao` para consultar o BFF.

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

- iframe simula WebView;
- localStorage simula BFF e plataforma;
- Module Federation real não está configurado;
- não existe API HTTP, autenticação, telemetria ou timeout;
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
