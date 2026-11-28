import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';

import { RenderizadorSduiComponent } from '../../componentes/renderizador-sdui/renderizador-sdui.component';
import { ResultadoHabilitacao } from '../../modelos/habilitacao.model';
import {
  ComponenteSdui,
  DadosInicioContratacao,
  RespostaContratacao,
  TelaSdui,
} from '../../modelos/sdui.model';
import { BffContratacaoService } from '../../servicos/bff-contratacao.service';

@Component({
  selector: 'app-pagina-contratacao',
  standalone: true,
  imports: [RenderizadorSduiComponent],
  templateUrl: './contratacao.page.html',
  styleUrls: ['./contratacao.page.css'],
})
export class PaginaContratacao implements OnInit, OnDestroy {
  readonly carregando = signal(true);
  readonly mensagemCarregamento = signal('Iniciando contratação...');
  readonly tela = signal<TelaSdui | null>(null);
  readonly erro = signal<string | null>(null);

  private readonly controlador = new AbortController();
  private idTransacao = '';

  constructor(
    private readonly bff: BffContratacaoService,
    private readonly roteador: Router,
  ) {}

  ngOnInit(): void {
    const idTransacao = new URLSearchParams(window.location.search).get(
      'idTransacao',
    );
    if (idTransacao) {
      void this.retomar(idTransacao);
    } else {
      void this.iniciar();
    }
  }

  async retomar(idTransacao: string): Promise<void> {
    this.idTransacao = idTransacao;
    this.carregando.set(true);
    this.mensagemCarregamento.set('Retomando a contratação...');

    try {
      const chaveResultado = `mobile:resultado:${idTransacao}`;
      const serializado = localStorage.getItem(chaveResultado);

      if (serializado) {
        const resultado = JSON.parse(serializado) as ResultadoHabilitacao;
        if (resultado.idTransacao !== idTransacao) {
          throw new Error('Resultado não corresponde à transação');
        }
        localStorage.removeItem(chaveResultado);
        const resposta = await this.bff.registrarResultadoHabilitacao({
          idTransacao,
          resultado,
        });
        await this.acompanharPosHabilitacao(resposta);
        return;
      }

      const resposta = await this.bff.consultar(idTransacao);
      await this.acompanharPosHabilitacao(resposta);
    } catch {
      this.erro.set('Não foi possível retomar a contratação.');
      this.carregando.set(false);
    }
  }

  async iniciar(): Promise<void> {
    this.carregando.set(true);
    this.erro.set(null);
    this.tela.set(null);

    const dados: DadosInicioContratacao = {
      agencia: '0001',
      conta: '123456-7',
      codigoProduto: 'FUNDO-RENDA-FIXA-DEMO',
      valorAplicacao: 1000,
    };

    try {
      const resposta = await this.bff.iniciar(dados);
      this.idTransacao = resposta.idTransacao;
      await this.processarResposta(resposta);
    } catch {
      this.erro.set('Não foi possível iniciar a contratação.');
      this.carregando.set(false);
    }
  }

  async receberResultado(
    resultado: ResultadoHabilitacao,
  ): Promise<void> {
    this.carregando.set(true);
    this.mensagemCarregamento.set('Atualizando a contratação...');

    try {
      const resposta = await this.bff.registrarResultadoHabilitacao({
        idTransacao: this.idTransacao,
        resultado,
      });
      await this.acompanharPosHabilitacao(resposta);
    } catch {
      this.erro.set('Não foi possível atualizar a contratação.');
      this.carregando.set(false);
    }
  }

  reiniciar(): void {
    this.bff.reiniciar();
    void this.iniciar();
  }

  ngOnDestroy(): void {
    this.controlador.abort();
  }

  private async acompanharPosHabilitacao(
    respostaInicial: RespostaContratacao,
  ): Promise<void> {
    let resposta = respostaInicial;

    while (
      resposta.situacao === 'PROCESSANDO_POS_HABILITACAO' &&
      !this.controlador.signal.aborted
    ) {
      this.mensagemCarregamento.set(
        'Confirmando a habilitação com o BFF...',
      );
      await this.aguardar(resposta.proximaConsultaEmMs ?? 600);
      resposta = await this.bff.consultar(resposta.idTransacao);
    }

    await this.processarResposta(resposta);
  }

  private async processarResposta(
    resposta: RespostaContratacao,
  ): Promise<void> {
    if (resposta.redirecionamento) {
      await this.roteador.navigate(
        [resposta.redirecionamento.rota],
        {
          state: {
            codigoErro: resposta.redirecionamento.codigoErro,
          },
        },
      );
      return;
    }

    this.aplicarResposta(resposta);
  }

  private aplicarResposta(resposta: RespostaContratacao): void {
    if (!resposta.tela) {
      throw new Error('O BFF não retornou uma tela SDUI');
    }

    const possuiMfe = this.possuiMfeHabilitacao(resposta.tela.corpo);
    if (resposta.necessitaHabilitacao !== possuiMfe) {
      throw new Error(
        'Resposta inconsistente: decisão de habilitação não corresponde ao SDUI',
      );
    }

    this.tela.set(resposta.tela);
    this.carregando.set(false);
  }

  private possuiMfeHabilitacao(
    componentes: ComponenteSdui[],
  ): boolean {
    return componentes.some((componente) => {
      if (componente.tipo === 'MFE_HABILITACAO') {
        return true;
      }
      if (componente.tipo === 'DIV') {
        return this.possuiMfeHabilitacao(componente.filhos);
      }
      return false;
    });
  }

  private aguardar(tempoEmMs: number): Promise<void> {
    return new Promise((resolver, rejeitar) => {
      const temporizador = setTimeout(resolver, tempoEmMs);
      this.controlador.signal.addEventListener(
        'abort',
        () => {
          clearTimeout(temporizador);
          rejeitar(new Error('Polling cancelado'));
        },
        { once: true },
      );
    });
  }
}
