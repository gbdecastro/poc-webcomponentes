const parametros = new URLSearchParams(window.location.search);
const idJornada = parametros.get('idJornada');
const idTransacao = parametros.get('idTransacao');
const chaveRequisicao = `mobile:requisicao:${idJornada}`;
const requisicao = JSON.parse(localStorage.getItem(chaveRequisicao) || 'null');
const raiz = document.querySelector('#raiz');

function voltarParaContratacao(resultado) {
  localStorage.setItem(
    `mobile:resultado:${resultado.idTransacao}`,
    JSON.stringify(resultado),
  );
  localStorage.removeItem(chaveRequisicao);

  const retorno = new URLSearchParams({
    webview: 'contratacao',
    idTransacao: resultado.idTransacao,
  });
  window.top?.location.assign('/?' + retorno.toString());
}

if (!requisicao || requisicao.idTransacao !== idTransacao) {
  raiz.textContent = 'Não foi possível recuperar a jornada de habilitação.';
} else {
  const mfe = document.createElement('mfe-habilitacao');
  mfe.requisicao = requisicao;
  mfe.addEventListener(
    'habilitacao:resultado',
    (evento) => voltarParaContratacao(evento.detail),
    { once: true },
  );
  raiz.replaceChildren(mfe);
}
