# Mapa de arquivos

- shell/main.js: lista permitida e resolução genérica de destino.
- shell/index.html: moldura visual do chassi.
- hosts/contratacao/index.html: documento da WebView Angular.
- hosts/habilitacao/host.js: inicia React, persiste resultado e navega de volta.
- contracting/src/main.ts: registra contratacao-fundos.
- app/paginas/contratacao: início, retomada, polling e renderização.
- app/paginas/erro-generico: erro definido por SDUI.
- app/servicos/bff-contratacao.service.ts: mock do BFF e persistência.
- app/servicos/integracao-habilitacao.service.ts: adaptador de navegação.
- app/componentes/renderizador-sdui: catálogo de componentes.
- app/componentes/mfe-habilitacao: interpreta a peça SDUI no Mobile.
- enablement/src/main.jsx: jornada React independente.
- contracts: schemas da requisição e do resultado.
- nginx.conf: rotas e fallback das páginas.
- Dockerfile: builds Angular/React e imagem Nginx.
