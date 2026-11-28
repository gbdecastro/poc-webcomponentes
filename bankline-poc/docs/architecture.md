# Arquitetura de referência

## Visão geral

A contratação é um cliente SDUI em Angular 17. Ela conhece o protocolo do BFF
e um conjunto fechado de componentes visuais, mas não contém uma tela de
negócio fixa. O BFF decide a composição retornada.

```mermaid
sequenceDiagram
 participant J as JSP
 participant A as Angular SDUI
 participant B as BFF simulado
 participant M as MFE React
 J->>A: Carrega o elemento contratacao-fundos
 A->>B: iniciar(dados da contratação)
 B->>B: Decide se necessita habilitação
 alt necessitaHabilitacao = true
  B-->>A: AGUARDANDO_HABILITACAO + SDUI com MFE
  A->>M: Monta parâmetros do item MFE_HABILITACAO
  M-->>A: habilitacao:resultado
  alt sucesso
   A->>B: registrarResultadoHabilitacao
   B-->>A: PROCESSANDO_POS_HABILITACAO
   loop polling pós-habilitação
    A->>B: consultar(idTransacao)
    B-->>A: situação
   end
   B-->>A: HABILITACAO_CONCLUIDA + tela SDUI
  else erro
   A->>B: registrarResultadoHabilitacao
   B-->>A: FALHOU + rota /erro
  end
 else necessitaHabilitacao = false
  B-->>A: HABILITACAO_DISPENSADA + SDUI sem MFE
 end
```

## Decisão para o MFE

O renderizador reconhece o tipo `MFE_HABILITACAO`, mas não manipula o DOM nem
conhece o protocolo detalhado. O `MfeHabilitacaoComponent` representa o item
de tela, enquanto o `IntegracaoHabilitacaoService` concentra:

- espera pelo registro do Web Component;
- atribuição dos parâmetros antes da montagem;
- listener do evento configurado pelo BFF;
- validação de versão, jornada e transação;
- cancelamento e desmontagem.

Essa separação é preferível a colocar toda a integração no renderizador:
preserva um renderer simples e permite testar ou substituir o transporte do
MFE sem alterar a página SDUI.

O tratamento detalhado do evento terminal, as alternativas de decisão e o
segundo polling estão descritos em
[Conclusão da habilitação](conclusao-habilitacao.md).

## Segurança do SDUI

O cliente aceita apenas uma união fechada de tipos conhecidos. O BFF não envia
HTML, JavaScript, seletores arbitrários nem nomes livres de eventos. Em
produção, a resposta também deve ser validada por schema, versionada e limitada
por uma lista permitida de componentes e propriedades.
