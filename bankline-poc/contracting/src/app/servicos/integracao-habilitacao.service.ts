import { Injectable } from '@angular/core';

import {
  RequisicaoHabilitacao,
  ResultadoHabilitacao,
} from '../modelos/habilitacao.model';

interface ElementoHabilitacao extends HTMLElement {
  requisicao: RequisicaoHabilitacao;
}

@Injectable({ providedIn: 'root' })
export class IntegracaoHabilitacaoService {
  async montar(
    hospedeiro: HTMLElement,
    nomeElemento: string,
    requisicao: RequisicaoHabilitacao,
    nomeEvento: string,
    sinalCancelamento: AbortSignal,
  ): Promise<ResultadoHabilitacao> {
    await customElements.whenDefined(nomeElemento);

    if (sinalCancelamento.aborted) {
      throw new Error('Integração com habilitação cancelada');
    }

    return new Promise((resolver, rejeitar) => {
      const elemento = document.createElement(
        nomeElemento,
      ) as ElementoHabilitacao;

      const desmontar = (): void => {
        elemento.removeEventListener(nomeEvento, receber);
        sinalCancelamento.removeEventListener('abort', cancelar);
        elemento.remove();
      };

      const cancelar = (): void => {
        desmontar();
        rejeitar(new Error('Integração com habilitação cancelada'));
      };

      const receber = (evento: Event): void => {
        const resultado = (evento as CustomEvent<ResultadoHabilitacao>).detail;

        if (!this.resultadoValido(resultado, requisicao)) {
          return;
        }

        desmontar();
        resolver(resultado);
      };

      elemento.addEventListener(nomeEvento, receber);
      sinalCancelamento.addEventListener('abort', cancelar, { once: true });
      elemento.requisicao = requisicao;
      hospedeiro.appendChild(elemento);
    });
  }

  private resultadoValido(
    resultado: ResultadoHabilitacao | undefined,
    requisicao: RequisicaoHabilitacao,
  ): resultado is ResultadoHabilitacao {
    return Boolean(
      resultado &&
        resultado.versao === '1.0' &&
        resultado.idJornada === requisicao.idJornada &&
        resultado.idTransacao === requisicao.idTransacao &&
        ['CONCLUIDA', 'CANCELADA', 'FALHOU'].includes(resultado.situacao),
    );
  }
}
