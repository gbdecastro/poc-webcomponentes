import { Component, EventEmitter, Input, Output } from '@angular/core';

import { ResultadoHabilitacao } from '../../modelos/habilitacao.model';
import {
  ComponenteSdui,
  MfeHabilitacaoSdui,
} from '../../modelos/sdui.model';
import { MfeHabilitacaoComponent } from '../mfe-habilitacao/mfe-habilitacao.component';

@Component({
  selector: 'app-renderizador-sdui',
  standalone: true,
  imports: [MfeHabilitacaoComponent],
  templateUrl: './renderizador-sdui.component.html',
  styleUrls: ['./renderizador-sdui.component.css'],
})
export class RenderizadorSduiComponent {
  @Input({ required: true }) componentes: ComponenteSdui[] = [];
  @Output() habilitacaoConcluida =
    new EventEmitter<ResultadoHabilitacao>();
  @Output() acaoExecutada = new EventEmitter<string>();

  comoMfe(componente: ComponenteSdui): MfeHabilitacaoSdui {
    return componente as MfeHabilitacaoSdui;
  }
}
