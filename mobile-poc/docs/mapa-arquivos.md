# Mapa de arquivos

- api/main.py: API mock FastAPI e estado compartilhado em memória.
- compose.yaml: serviços web, API e build do APK.
- android/app/src/main/java/br/demo/mobile/MainActivity.kt: chassi nativo e pilha de WebViews.
- hosts/contratacao/index.html: documento da WebView Angular.
- hosts/habilitacao/host.js: carrega a jornada pela API e navega de volta.
- contracting/src/main.ts: registra contratacao-fundos.
- app/paginas/contratacao: início, retomada, polling e renderização.
- app/paginas/erro-generico: erro definido por SDUI.
- app/servicos/bff-contratacao.service.ts: cliente HTTP da API de contratação.
- app/servicos/integracao-habilitacao.service.ts: adaptador de navegação.
- app/componentes/renderizador-sdui: catálogo de componentes.
- app/componentes/mfe-habilitacao: interpreta a peça SDUI no Mobile.
- enablement/src/main.jsx: jornada React independente.
- contracts: schemas da requisição e do resultado.
- nginx.conf: rotas e fallback das páginas.
- Dockerfile: builds Angular/React e imagem Nginx.
