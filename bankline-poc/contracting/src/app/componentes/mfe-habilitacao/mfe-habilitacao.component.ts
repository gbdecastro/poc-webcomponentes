import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';

import { ResultadoHabilitacao } from '../../modelos/habilitacao.model';
import { MfeHabilitacaoSdui } from '../../modelos/sdui.model';
import { IntegracaoHabilitacaoService } from '../../servicos/integracao-habilitacao.service';

@Component({
  selector: 'app-mfe-habilitacao',
  standalone: true,
  template: '<div #hospedeiro></div>',
})
export class MfeHabilitacaoComponent implements OnInit, OnDestroy {
  @Input({ required: true }) configuracao!: MfeHabilitacaoSdui;
  @Output() concluido = new EventEmitter<ResultadoHabilitacao>();

  @ViewChild('hospedeiro', { static: true })
  private hospedeiro!: ElementRef<HTMLElement>;

  private readonly controlador = new AbortController();

  constructor(
    private readonly integracao: IntegracaoHabilitacaoService,
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      const resultado = await this.integracao.montar(
        this.hospedeiro.nativeElement,
        this.configuracao.nomeElemento,
        this.configuracao.parametros,
        this.configuracao.eventos[0],
        this.controlador.signal,
      );
      this.concluido.emit(resultado);
    } catch {
      if (!this.controlador.signal.aborted) {
        throw new Error('Não foi possível carregar o MFE de habilitação');
      }
    }
  }

  ngOnDestroy(): void {
    this.controlador.abort();
  }
}
