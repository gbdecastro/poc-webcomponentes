<%@ page contentType="text/html;charset=UTF-8" pageEncoding="UTF-8" %>
<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <base href="/">
    <title>Bankline | PoC</title>

    <style>
      body {
        margin: 0;
        background: #f1f5f9;
        font: 16px system-ui;
        color: #172b42;
      }

      header {
        padding: 20px 8%;
        background: #16324f;
        color: white;
      }

      main {
        max-width: 850px;
        margin: 40px auto;
        padding: 0 20px;
      }

      footer {
        padding: 20px;
        color: #526477;
        text-align: center;
      }
    </style>
  </head>

  <body>
    <header>Bankline demonstrativo | Investimentos</header>

    <main>
      <contratacao-fundos></contratacao-fundos>
    </main>

    <footer>Ambiente local · dados fictícios</footer>

    <script type="module" src="assets/enablement/enablement.js"></script>
    <script type="module" src="assets/contracting/main.js"></script>
  </body>
</html>
