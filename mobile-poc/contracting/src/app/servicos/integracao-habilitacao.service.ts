import { Injectable } from '@angular/core';
import { navegarNoCanal } from './sdk-navegacao';

import { RequisicaoHabilitacao } from '../modelos/habilitacao.model';

@Injectable({ providedIn: 'root' })
export class IntegracaoHabilitacaoService {
  navegar(requisicao: RequisicaoHabilitacao): void {
    navegarNoCanal('habilitacao', {
      idTransacao: requisicao.idTransacao,
      idJornada: requisicao.idJornada,
    });

  }
}
