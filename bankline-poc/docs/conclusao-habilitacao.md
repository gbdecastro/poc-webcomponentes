# Conclusão da habilitação e atualização da contratação

## Objetivo

O BFF da contratação decide se a habilitação é necessária. Quando necessária,
ela é a primeira etapa da jornada e o próprio SDUI contém o MFE, seus
parâmetros e o evento esperado. O evento emitido pelo MFE informa que a jornada
terminou, mas não deve ser tratado como confirmação final do estado da
contratação.

O BFF da contratação continua sendo a fonte de verdade. Depois do evento, ele
deve consolidar a atualização feita pela habilitação e devolver o estado atual
da operação, junto com uma nova composição SDUI.

## Como a PoC funciona atualmente

1. O BFF responde `necessitaHabilitacao`.
2. Quando o valor é `true`, o SDUI retorna um item `MFE_HABILITACAO` com os
   parâmetros e o evento esperado. Quando é `false`, o item não existe.
3. `IntegracaoHabilitacaoService` cria o elemento `mfe-habilitacao`, atribui a
   propriedade `requisicao` e registra o listener antes de montar o elemento.
4. O MFE emite `habilitacao:resultado`.
5. O serviço valida `versao`, `idJornada`, `idTransacao` e `situacao`.
6. O elemento é desmontado e o resultado chega à página de contratação.
7. A página chama `registrarResultadoHabilitacao` no BFF simulado.
8. Para `CONCLUIDA` sem pendências, o BFF responde
   `PROCESSANDO_POS_HABILITACAO`.
9. A página faz polling respeitando `proximaConsultaEmMs`.
10. O BFF responde `HABILITACAO_CONCLUIDA` com uma nova tela SDUI.
11. A contratação renderiza o aviso “Perfil criado”.

## Contrato do evento

```json
{
  "versao": "1.0",
  "idJornada": "uuid-da-jornada",
  "idTransacao": "uuid-da-transacao",
  "situacao": "CONCLUIDA"
}
```

Situações aceitas:

| Situação | Significado | Ação da contratação |
| --- | --- | --- |
| `CONCLUIDA` | O MFE terminou o fluxo local | Informar o BFF e consultar a fonte de verdade |
| `CANCELADA` | O cliente saiu da habilitação | Informar o BFF e renderizar a decisão devolvida por ele |
| `FALHOU` | Houve falha técnica no MFE | Informar o BFF e seguir o redirecionamento de erro |

`CONCLUIDA` não significa, isoladamente, que o perfil já está disponível para
a contratação. O evento é uma notificação correlacionada, não uma autorização.

## Fluxo implementado com novo polling

```mermaid
sequenceDiagram
 participant C as Contratação Angular
 participant H as MFE Habilitação
 participant B as BFF Contratação
 participant P as Plataforma
 C->>H: requisicao(idTransacao, idJornada, pendencias)
 H->>P: conclui a habilitação
 H-->>C: habilitacao:resultado(CONCLUIDA)
 C->>B: registrarResultadoHabilitacao(resultado)
 B-->>C: PROCESSANDO_POS_HABILITACAO + proximaConsultaEmMs
 loop até situação estável
  C->>B: consultar(idTransacao)
  B->>P: consulta situação consolidada
  B-->>C: situação + proximaConsultaEmMs
 end
 B-->>C: HABILITACAO_CONCLUIDA + tela SDUI
 C->>C: renderiza alerta "Perfil criado"
```

### Resposta intermediária sugerida

```json
{
  "idTransacao": "uuid-da-transacao",
  "situacao": "PROCESSANDO_POS_HABILITACAO",
  "proximaConsultaEmMs": 1000
}
```

### Resposta estável sugerida

```json
{
  "idTransacao": "uuid-da-transacao",
  "situacao": "HABILITACAO_CONCLUIDA",
  "tela": {
    "cabecalho": [],
    "corpo": [
      {
        "id": "perfil-criado",
        "tipo": "ALERTA",
        "variante": "SUCESSO",
        "titulo": "Perfil criado",
        "mensagem": "Seu perfil foi criado e a contratação pode continuar."
      }
    ]
  }
}
```

O texto “Perfil criado” vem do BFF dentro do SDUI. A contratação não deve
deduzi-lo a partir do evento do MFE.

## Máquina de estados proposta

```text
AGUARDANDO_HABILITACAO
          |
          | evento CONCLUIDA + registro aceito pelo BFF
          v
PROCESSANDO_POS_HABILITACAO
          |
          | polling
          v
HABILITACAO_CONCLUIDA
          |
          v
COLETA_DADOS / PRE_VALIDACAO / próxima etapa definida pelo BFF
```

Saídas alternativas:

- `CANCELADA`: permanece ou encerra conforme decisão do BFF;
- `FALHOU`: redireciona para a tela genérica de erro;
- timeout: mostra ação de tentar novamente sem perder `idTransacao`;
- situação desconhecida: falha segura e registra observabilidade.

## Responsabilidades

### MFE de habilitação

- executar a jornada de habilitação;
- emitir um único evento terminal;
- enviar os IDs recebidos sem gerar outra transação;
- não decidir qual tela de contratação será mostrada.

### Contratação Angular

- escutar e validar o evento;
- impedir processamento duplicado do mesmo resultado;
- registrar o resultado no BFF;
- fazer polling quando o BFF indicar processamento assíncrono;
- renderizar somente a resposta SDUI consolidada;
- cancelar polling e listeners ao destruir a rota.

### BFF da contratação

- aplicar idempotência por `idTransacao` e `idJornada`;
- consultar a plataforma que é fonte de verdade;
- decidir se continua, repete, cancela ou redireciona;
- devolver intervalos de polling, situação e tela SDUI;
- produzir avisos atualizados, como “Perfil criado”.

## Decisões pendentes

1. O endpoint de registro responde `202 Accepted` ou `200` com estado
   intermediário?
2. Qual é o tempo máximo de polling e a política de backoff?
3. Uma recarga da página retoma a transação por `idTransacao`?
4. Como resultados duplicados e eventos atrasados serão auditados?
5. O aviso de sucesso desaparece automaticamente ou permanece na próxima
   etapa?

## Decisão implementada

O segundo polling evita que a contratação confie prematuramente no
evento do MFE e permite que o BFF atualize componentes SDUI conforme o estado
real da operação. O evento deve apenas iniciar a reconciliação.
