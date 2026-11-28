# Adaptação para Android real

## O que a PoC simula

O iframe representa uma WebView e localStorage representa BFF/plataforma. A
PoC web não gera APK.

## Implementação nativa esperada

1. O shell recebe um deep link com destino e identificadores.
2. Uma lista permitida mapeia destino para Fragment/Activity.
3. A WebView abre a URL do MFE correspondente.
4. A própria jornada termina persistindo seu estado no BFF.
5. Ela navega para o deep link de retorno.
6. O Android recria a contratação com idTransacao.
7. A contratação retoma consultando o BFF.

O Android não interpreta CONCLUIDA, FALHOU ou pendências. Ele conhece somente
destinos de navegação permitidos.

## Testar no emulador

Com o Docker ativo, abra no Chrome do emulador:

    http://10.0.2.2:8081

Isso testa a versão web responsiva. Para WebView nativa ainda é necessário um
projeto Android Studio com o resolvedor de deep links.

## Segurança

- usar HTTPS;
- permitir somente hosts e destinos conhecidos;
- não colocar dados pessoais ou financeiros no deep link;
- validar idTransacao no backend;
- aplicar expiração e idempotência;
- não expor addJavascriptInterface desnecessariamente.
