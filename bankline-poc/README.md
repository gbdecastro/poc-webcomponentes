# Bankline — contratação SDUI com MFE de habilitação

PoC local de uma contratação de fundos orientada por SDUI. A aplicação de
contratação é um Web Component Angular 17 e a habilitação é um Web Component
React. Um JSP funciona como chassi e carrega os dois bundles independentes.

Nenhuma operação financeira real é executada.

## Objetivo

Demonstrar:

- decisão do BFF sobre a necessidade de habilitação;
- habilitação como primeira etapa quando necessária;
- tela da contratação definida pelo BFF por meio de SDUI;
- MFE React representado como um componente da árvore SDUI;
- comunicação entre aplicações por propriedade e `CustomEvent`;
- validação de versão e IDs de correlação;
- reconciliação com o BFF após o evento do MFE;
- polling até o BFF confirmar a habilitação;
- atualização da tela por um novo SDUI, como o aviso “Perfil criado”;
- redirecionamento para uma tela genérica em falhas técnicas.

## Executar

Requisitos:

- Docker com Compose v2;
- porta 8080 livre;
- internet durante o primeiro build.

```sh
docker compose up --build
```

Abra http://localhost:8080.

Para encerrar:

```sh
docker compose down
```

## Aplicações

### Chassi JSP

Local: `chassis/index.jsp`.

Responsabilidades:

- fornecer header, área principal e footer;
- declarar o elemento `<contratacao-fundos>`;
- carregar `assets/enablement/enablement.js`;
- carregar `assets/contracting/main.js`.

O chassi não conhece estados de negócio nem o contrato da habilitação.

### Contratação Angular 17

Local: `contracting/`.

É registrada como:

```html
<contratacao-fundos></contratacao-fundos>
```

Responsabilidades:

- iniciar a transação no BFF;
- renderizar a árvore SDUI;
- montar o MFE de habilitação;
- validar o evento terminal;
- registrar o resultado no BFF;
- fazer polling depois da habilitação;
- renderizar a tela atualizada;
- navegar para a rota genérica de erro quando solicitado.

### Habilitação React

Local: `enablement/`.

É registrada como:

```html
<mfe-habilitacao></mfe-habilitacao>
```

Responsabilidades:

- receber a propriedade `requisicao`;
- apresentar as pendências;
- registrar as resoluções no mock local;
- emitir exatamente um evento terminal;
- não decidir o próximo estado da contratação.

## Fluxo principal

```mermaid
sequenceDiagram
 participant J as Chassi JSP
 participant C as Contratação Angular
 participant B as BFF simulado
 participant H as MFE Habilitação
 participant P as Plataforma simulada
 J->>C: carrega contratacao-fundos
 C->>B: iniciar(dados)
 B->>B: decide se necessita habilitação
 alt necessitaHabilitacao = true
  B-->>C: AGUARDANDO_HABILITACAO + SDUI com MFE
  C->>H: requisicao vinda do SDUI
  H->>P: resolve pendências
  H-->>C: habilitacao:resultado
  alt CONCLUIDA
   C->>B: registrarResultadoHabilitacao
   B-->>C: PROCESSANDO_POS_HABILITACAO
   loop polling
    C->>B: consultar(idTransacao)
    B-->>C: situação
   end
   B-->>C: HABILITACAO_CONCLUIDA + SDUI
  else FALHOU
   C->>B: registrarResultadoHabilitacao
   B-->>C: FALHOU + redirecionamento /erro
  end
 else necessitaHabilitacao = false
  B-->>C: HABILITACAO_DISPENSADA + SDUI sem MFE
 end
```

### Passo a passo

1. `PaginaContratacao.iniciar()` monta os dados da operação.
2. `BffContratacaoService.iniciar()` cria `idTransacao`.
3. O BFF determina `necessitaHabilitacao` consultando as pendências simuladas.
4. Se for `false`, devolve `HABILITACAO_DISPENSADA` e um SDUI sem MFE.
5. Se for `true`, devolve `AGUARDANDO_HABILITACAO` e um SDUI que contém
   `MFE_HABILITACAO`.
6. `MfeHabilitacaoComponent` delega a integração ao serviço.
7. O serviço cria `mfe-habilitacao`, registra o listener, atribui a
   requisição e só então monta o elemento.
8. O MFE resolve as pendências e emite `habilitacao:resultado`.
9. A contratação valida o evento e desmonta o MFE.
10. A página registra o resultado no BFF.
11. Se tudo estiver resolvido, o BFF responde
    `PROCESSANDO_POS_HABILITACAO`.
12. A página consulta o BFF respeitando `proximaConsultaEmMs`.
13. O BFF responde `HABILITACAO_CONCLUIDA` e uma nova tela SDUI.
14. A tela passa para a etapa “Dados” e mostra o alerta “Perfil criado”.

O evento do MFE não é a fonte de verdade. Ele apenas inicia a reconciliação.

## Dados enviados ao iniciar

Mock atual em `contratacao.page.ts`:

```json
{
  "agencia": "0001",
  "conta": "123456-7",
  "codigoProduto": "FUNDO-RENDA-FIXA-DEMO",
  "valorAplicacao": 1000
}
```

## Contrato do MFE

### Propriedade de entrada

Nome: `requisicao`.

```json
{
  "versao": "1.0",
  "idJornada": "uuid",
  "idTransacao": "uuid",
  "pendencias": ["CADASTRO", "PERFIL", "QUALIFICACAO", "TERMOS"]
}
```

### Evento de saída

Nome: `habilitacao:resultado`.

Configuração:

- `bubbles: true`;
- `composed: true`;
- emitido uma única vez por montagem.

```json
{
  "versao": "1.0",
  "idJornada": "uuid",
  "idTransacao": "uuid",
  "situacao": "CONCLUIDA"
}
```

Situações:

| Situação | Comportamento |
| --- | --- |
| `CONCLUIDA` | BFF verifica pendências; se não houver, inicia o polling pós-habilitação |
| `CANCELADA` | BFF devolve novamente a tela de habilitação com um aviso |
| `FALHOU` | BFF devolve redirecionamento para `/erro` |

O evento é aceito somente quando `versao`, `idJornada` e
`idTransacao` correspondem à requisição original.

## Estados da transação

| Estado | Significado | Possui tela? |
| --- | --- | --- |
| `AGUARDANDO_HABILITACAO` | MFE está disponível para o cliente | Sim |
| `HABILITACAO_DISPENSADA` | BFF informou que o MFE não é necessário | Sim, sem MFE |
| `PROCESSANDO_POS_HABILITACAO` | BFF ainda consolida o resultado | Não |
| `HABILITACAO_CONCLUIDA` | BFF confirmou a habilitação | Sim |
| `FALHOU` | Falha técnica terminal | Não; possui redirecionamento |

O tipo também reserva `CONCLUIDA` para uma futura conclusão completa da
contratação. A PoC atual termina a demonstração em
`HABILITACAO_CONCLUIDA`.

## Decisão de renderizar a habilitação

A resposta do BFF possui `necessitaHabilitacao`.

- `true`: a árvore SDUI deve conter exatamente a integração
  `MFE_HABILITACAO` necessária para a jornada;
- `false`: a árvore não deve conter `MFE_HABILITACAO`.

O MFE de contratação valida essa consistência antes de renderizar. O renderer
não inventa parâmetros: `nomeElemento`, `parametros` e `eventos` vêm do SDUI.

Exemplo com habilitação:

```json
{
  "situacao": "AGUARDANDO_HABILITACAO",
  "necessitaHabilitacao": true,
  "tela": {
    "corpo": [
      {
        "tipo": "MFE_HABILITACAO",
        "nomeElemento": "mfe-habilitacao",
        "parametros": {},
        "eventos": ["habilitacao:resultado"]
      }
    ]
  }
}
```

Exemplo sem habilitação:

```json
{
  "situacao": "HABILITACAO_DISPENSADA",
  "necessitaHabilitacao": false,
  "tela": {
    "corpo": []
  }
}
```

## Polling pós-habilitação

O polling começa somente quando
`registrarResultadoHabilitacao()` responde:

```json
{
  "idTransacao": "uuid",
  "situacao": "PROCESSANDO_POS_HABILITACAO",
  "proximaConsultaEmMs": 600
}
```

A página chama `consultar(idTransacao)` enquanto essa situação permanecer.
Na PoC, a segunda consulta retorna:

```json
{
  "idTransacao": "uuid",
  "situacao": "HABILITACAO_CONCLUIDA",
  "tela": {
    "cabecalho": [],
    "corpo": []
  }
}
```

A implementação real deve definir timeout, backoff, retomada e observabilidade.

## Catálogo SDUI

O cliente aceita somente tipos conhecidos:

| Tipo | Finalidade | Propriedades específicas |
| --- | --- | --- |
| `CABECALHO` | Título da página | `titulo`, `subtitulo` |
| `TEXTO` | Texto simples | `conteudo` |
| `ALERTA` | Informação visual | `variante`, `titulo`, `mensagem` |
| `ETAPAS` | Stepper da contratação | `etapaAtual`, `etapas` |
| `DIV` | Agrupamento recursivo | `classe`, `filhos` |
| `MFE_HABILITACAO` | Ponto de integração React | `nomeElemento`, `parametros`, `eventos` |
| `BOTAO` | Ação conhecida pelo cliente | `rotulo`, `acao`, `variante` |

O BFF não envia HTML ou JavaScript arbitrário.

Variantes de alerta:

- `INFORMACAO`;
- `SUCESSO`;
- `ATENCAO`;
- `ERRO`.

## Falha genérica

Quando o MFE emite `FALHOU`, o BFF responde:

```json
{
  "situacao": "FALHOU",
  "redirecionamento": {
    "rota": "/erro",
    "codigoErro": "FALHA_TECNICA_HABILITACAO"
  }
}
```

A contratação navega para `/erro`. A página usa o mesmo renderer SDUI e
mostra:

- título genérico;
- alerta de erro;
- código de referência;
- botão `VOLTAR_INICIO`.

## Rotas

| Rota | Página |
| --- | --- |
| `/` | Contratação e habilitação |
| `/erro` | Erro genérico SDUI |
| qualquer outra | Redireciona para `/` |

## Onde estão os mocks

### BFF

Arquivo:

`contracting/src/app/servicos/bff-contratacao.service.ts`

Métodos:

- `iniciar()`: cria a transação e retorna a habilitação;
- `registrarResultadoHabilitacao()`: toma a decisão conforme o evento;
- `consultar()`: simula o processamento assíncrono;
- `obterTelaErroGenerico()`: monta a tela de erro;
- `simularRede()`: adiciona latência de 180 ms.

As transações ficam em um `Map` em memória.

### Plataforma de habilitação

O MFE usa `sessionStorage` com chaves:

```text
demo:resolvida:CADASTRO
demo:resolvida:PERFIL
demo:resolvida:QUALIFICACAO
demo:resolvida:TERMOS
```

Isso existe apenas para permitir que BFF e MFE compartilhem o estado fictício.

## Estrutura dos arquivos

```text
bankline-poc/
├── chassis/
│   └── index.jsp
├── contracting/
│   └── src/
│       ├── main.ts
│       └── app/
│           ├── componentes/
│           │   ├── mfe-habilitacao/
│           │   └── renderizador-sdui/
│           ├── modelos/
│           │   ├── habilitacao.model.ts
│           │   └── sdui.model.ts
│           ├── paginas/
│           │   ├── contratacao/
│           │   └── erro-generico/
│           ├── servicos/
│           │   ├── bff-contratacao.service.ts
│           │   └── integracao-habilitacao.service.ts
│           ├── app.component.ts
│           ├── app.config.ts
│           └── app.routes.ts
├── enablement/
│   └── src/main.jsx
├── contracts/
│   ├── request.schema.json
│   └── result.schema.json
├── docs/
│   ├── architecture.md
│   ├── adr.md
│   └── conclusao-habilitacao.md
├── Dockerfile
└── compose.yaml
```

## Responsabilidade dos principais arquivos

- `main.ts`: cria a aplicação Angular e registra `contratacao-fundos`.
- `app.config.ts`: configura os providers e o Router.
- `app.routes.ts`: define contratação, erro e fallback.
- `contratacao.page.ts`: inicia, registra resultado e controla o polling.
- `renderizador-sdui.component.*`: converte o contrato SDUI em componentes.
- `mfe-habilitacao.component.ts`: adapta o item SDUI ao serviço de integração.
- `integracao-habilitacao.service.ts`: controla DOM, evento e correlação.
- `bff-contratacao.service.ts`: simula BFF, estados e telas.
- `erro-generico.page.*`: apresenta a tela SDUI de erro.
- `enablement/src/main.jsx`: implementa o MFE React.
- `contracts/*.schema.json`: documenta entrada e saída do MFE.

## Roteiro manual

### Sucesso

1. Abra `/`.
2. Resolva as quatro pendências.
3. Observe “Confirmando a habilitação com o BFF...”.
4. Aguarde o polling.
5. Confirme o alerta “Perfil criado”.

### Cancelamento

1. Clique em “Cancelar”.
2. Confirme o aviso de cancelamento.
3. O BFF deve devolver um novo MFE para tentar novamente.

### Falha

1. Clique em “Simular falha”.
2. Confirme a navegação para `/erro`.
3. Clique em “Voltar ao início”.

### Conclusão prematura

1. Clique em “Simular conclusão prematura” antes de resolver tudo.
2. O BFF deve encontrar pendências.
3. Uma nova tela de habilitação deve ser retornada.

## Build Docker

O Dockerfile possui três estágios:

1. Node 20 compila Angular;
2. Node 20 compila React/Vite;
3. Tomcat serve JSP e bundles estáticos.

Saídas:

- Angular: `/assets/contracting/`;
- React: `/assets/enablement/enablement.js`.

## Limites conhecidos

- BFF e plataforma são mocks no navegador;
- não existe API HTTP real;
- dados são perdidos ao recriar o serviço ou limpar a sessão;
- polling não possui timeout nem backoff;
- não existe retomada após recarregar a rota;
- schemas não são validados em runtime;
- não há autenticação ou autorização;
- não há testes automatizados;
- não existe observabilidade;
- dependências transitivas ainda não possuem lockfile;
- nenhuma operação financeira é efetuada.

## Documentos complementares

- [Arquitetura](docs/architecture.md)
- [Decisões](docs/adr.md)
- [Conclusão da habilitação](docs/conclusao-habilitacao.md)
