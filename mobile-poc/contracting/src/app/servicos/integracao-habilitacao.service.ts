import { Injectable } from '@angular/core';

import { RequisicaoHabilitacao } from '../modelos/habilitacao.model';

@Injectable({ providedIn: 'root' })
export class IntegracaoHabilitacaoService {
  navegar(requisicao: RequisicaoHabilitacao): void {
    localStorage.setItem(
      `mobile:requisicao:${requisicao.idJornada}`,
      JSON.stringify(requisicao),
    );

    const parametros = new URLSearchParams({
      webview: 'habilitacao',
      idTransacao: requisicao.idTransacao,
      idJornada: requisicao.idJornada,
    });

    window.top?.location.assign('/?' + parametros.toString());
  }
}
