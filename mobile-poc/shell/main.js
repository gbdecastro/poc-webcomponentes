const destinos = {
  contratacao: '/contratacao/',
  habilitacao: '/habilitacao/',
};

const parametros = new URLSearchParams(window.location.search);
const nome = parametros.get('webview') || 'contratacao';
const destinoBase = destinos[nome] || destinos.contratacao;

parametros.delete('webview');
const consulta = parametros.toString();
const destino = consulta ? destinoBase + '?' + consulta : destinoBase;

const frame = document.createElement('iframe');
frame.className = 'webview ativa';
frame.title = nome === 'habilitacao' ? 'Habilitação' : 'Contratação';
frame.src = destino;

document.querySelector('#pilha').replaceChildren(frame);
document.querySelector('#destino').textContent = frame.title;
