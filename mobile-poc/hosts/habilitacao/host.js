const parametros = new URLSearchParams(window.location.search);
const idJornada = parametros.get('idJornada');
const idTransacao = parametros.get('idTransacao');
const raiz = document.querySelector('#raiz');

function exigirRespostaOk(resposta) {
  if (!resposta.ok) {
    throw new Error(`API respondeu ${resposta.status}`);
  }
  return resposta.json();
}

async function voltarParaContratacao(resultado) {
  try {
    const resposta = await fetch(
      `/api/contratacoes/${encodeURIComponent(resultado.idTransacao)}/resultados`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(resultado),
      },
    );
    await exigirRespostaOk(resposta);

    const retorno = new URL('/contratacao/', window.location.origin);
    retorno.searchParams.set('idTransacao', resultado.idTransacao);
    retorno.searchParams.set('limparPilha', 'true');
    window.top?.location.assign(retorno.toString());
  } catch (causa) {
    raiz.textContent = causa instanceof Error
      ? `Não foi possível registrar o resultado: ${causa.message}`
      : 'Não foi possível registrar o resultado.';
  }
}

async function iniciar() {
  if (!idJornada || !idTransacao) {
    throw new Error('A URL não contém os identificadores da jornada.');
  }

  const consulta = new URLSearchParams({ id_transacao: idTransacao });
  const resposta = await fetch(
    `/api/habilitacoes/jornadas/${encodeURIComponent(idJornada)}?${consulta}`,
  );
  const requisicao = await exigirRespostaOk(resposta);

  const mfe = document.createElement('mfe-habilitacao');
  mfe.requisicao = requisicao;
  mfe.addEventListener(
    'habilitacao:resultado',
    (evento) => voltarParaContratacao(evento.detail),
    { once: true },
  );
  raiz.replaceChildren(mfe);
}

iniciar().catch((causa) => {
  raiz.textContent = causa instanceof Error
    ? `Não foi possível recuperar a jornada de habilitação: ${causa.message}`
    : 'Não foi possível recuperar a jornada de habilitação.';
});
