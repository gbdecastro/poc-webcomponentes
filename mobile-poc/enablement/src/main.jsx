import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';

const rotulos = {
  CADASTRO: 'Atualização cadastral',
  PERFIL: 'Perfil de investidor',
  QUALIFICACAO: 'Qualificação do investidor',
  TERMOS: 'Termos e condições',
};

function JornadaHabilitacao({ requisicao, finalizar }) {
  const [indice, definirIndice] = useState(0);
  const pendenciaAtual = requisicao.pendencias[indice];

  function avancar() {
    localStorage.setItem('mobile:plataforma:resolvida:' + pendenciaAtual, 'true');

    if (indice + 1 === requisicao.pendencias.length) {
      finalizar('CONCLUIDA');
    } else {
      definirIndice(indice + 1);
    }
  }

  return (
    <section>
      <small>React · MFE de habilitação</small>
      <h2>{rotulos[pendenciaAtual] || pendenciaAtual}</h2>
      <p>
        Etapa {indice + 1} de {requisicao.pendencias.length}
      </p>
      <p>Confirmação fictícia para demonstrar a integração.</p>

      <button onClick={avancar}>Resolver pendência</button>
      <button onClick={() => finalizar('CANCELADA')}>Cancelar</button>
      <button onClick={() => finalizar('FALHOU')}>Simular falha</button>
      <button onClick={() => finalizar('CONCLUIDA')}>
        Simular conclusão prematura
      </button>
    </section>
  );
}

class MfeHabilitacao extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' });
    }

    const estilo = document.createElement('style');
    estilo.textContent = [
      'section {',
      '  padding: 22px;',
      '  background: #ecfdf5;',
      '  border: 1px solid #86b9a7;',
      '  border-radius: 8px;',
      '}',
      'button {',
      '  margin: 4px;',
      '  padding: 9px;',
      '  cursor: pointer;',
      '}',
    ].join('\\n');

    const pontoMontagem = document.createElement('div');
    this.shadowRoot.replaceChildren(estilo, pontoMontagem);
    this.raizReact = createRoot(pontoMontagem);

    const requisicao = this.requisicao;
    let encerrada = false;

    const finalizar = (situacao) => {
      if (encerrada) {
        return;
      }

      encerrada = true;
      this.dispatchEvent(
        new CustomEvent('habilitacao:resultado', {
          detail: {
            versao: '1.0',
            idJornada: requisicao.idJornada,
            idTransacao: requisicao.idTransacao,
            situacao,
          },
          bubbles: true,
          composed: true,
        }),
      );
    };

    this.raizReact.render(
      <JornadaHabilitacao
        requisicao={requisicao}
        finalizar={finalizar}
      />,
    );
  }

  disconnectedCallback() {
    const raizReact = this.raizReact;
    this.raizReact = null;
    queueMicrotask(() => raizReact?.unmount());
  }
}

customElements.define('mfe-habilitacao', MfeHabilitacao);
