import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';

import { RenderizadorSduiComponent } from '../../componentes/renderizador-sdui/renderizador-sdui.component';
import { TelaSdui } from '../../modelos/sdui.model';
import { BffContratacaoService } from '../../servicos/bff-contratacao.service';

@Component({
  selector: 'app-pagina-erro-generico',
  standalone: true,
  imports: [RenderizadorSduiComponent],
  templateUrl: './erro-generico.page.html',
  styleUrls: ['./erro-generico.page.css'],
})
export class PaginaErroGenerico {
  readonly tela: TelaSdui;
  readonly erro = signal<string | null>(null);

  constructor(
    private readonly bff: BffContratacaoService,
    private readonly roteador: Router,
  ) {
    const codigoErro =
      history.state?.codigoErro ?? 'ERRO_GENERICO_CONTRATACAO';
    this.tela = this.bff.obterTelaErroGenerico(codigoErro);
  }

  async executarAcao(acao: string): Promise<void> {
    if (acao === 'VOLTAR_INICIO') {
      this.erro.set(null);
      try {
        await this.bff.reiniciar();
        await this.roteador.navigate(['/']);
      } catch {
        this.erro.set('Não foi possível reiniciar a demonstração.');
      }
    }
  }
}
