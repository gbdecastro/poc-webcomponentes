import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

import { ResultadoHabilitacao } from '../../modelos/habilitacao.model';
import { MfeHabilitacaoSdui } from '../../modelos/sdui.model';
import { IntegracaoHabilitacaoService } from '../../servicos/integracao-habilitacao.service';

@Component({
  selector: 'app-mfe-habilitacao',
  standalone: true,
  template: `
    <section>
      <strong>Redirecionando para habilitação...</strong>
      <p>A contratação será recriada quando a jornada terminar.</p>
    </section>
  `,
  styles: [`section{padding:16px;background:#eff6ff;border-radius:8px}`],
})
export class MfeHabilitacaoComponent implements OnInit {
  @Input({ required: true }) configuracao!: MfeHabilitacaoSdui;
  @Output() concluido = new EventEmitter<ResultadoHabilitacao>();

  constructor(
    private readonly integracao: IntegracaoHabilitacaoService,
  ) {}

  ngOnInit(): void {
    this.integracao.navegar(this.configuracao.parametros);
  }
}
