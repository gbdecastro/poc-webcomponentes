import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

import {
  DadosInicioContratacao,
  RegistroResultadoHabilitacao,
  RespostaContratacao,
  TelaSdui,
} from '../modelos/sdui.model';

@Injectable({ providedIn: 'root' })
export class BffContratacaoService {
  constructor(private readonly http: HttpClient) {}

  iniciar(dados: DadosInicioContratacao): Promise<RespostaContratacao> {
    return firstValueFrom(
      this.http.post<RespostaContratacao>('/api/contratacoes', dados),
    );
  }

  registrarResultadoHabilitacao(
    registro: RegistroResultadoHabilitacao,
  ): Promise<RespostaContratacao> {
    return firstValueFrom(
      this.http.post<RespostaContratacao>(
        `/api/contratacoes/${encodeURIComponent(registro.idTransacao)}/resultados`,
        registro.resultado,
      ),
    );
  }

  consultar(idTransacao: string): Promise<RespostaContratacao> {
    return firstValueFrom(
      this.http.get<RespostaContratacao>(
        `/api/contratacoes/${encodeURIComponent(idTransacao)}`,
      ),
    );
  }

  async reiniciar(): Promise<void> {
    await firstValueFrom(this.http.post('/api/reset', {}));
  }

  obterTelaErroGenerico(codigoErro: string): TelaSdui {
    return {
      cabecalho: [
        {
          id: 'cabecalho-erro',
          tipo: 'CABECALHO',
          titulo: 'Não foi possível continuar',
          subtitulo: 'Contratação de fundos',
        },
      ],
      corpo: [
        {
          id: 'alerta-erro-generico',
          tipo: 'ALERTA',
          variante: 'ERRO',
          titulo: 'Ocorreu um erro inesperado',
          mensagem:
            'Tente novamente em alguns instantes. Se o problema continuar, procure atendimento.',
        },
        {
          id: 'codigo-erro',
          tipo: 'TEXTO',
          conteudo: `Código de referência: ${codigoErro}`,
        },
        {
          id: 'voltar-inicio',
          tipo: 'BOTAO',
          rotulo: 'Voltar ao início',
          acao: 'VOLTAR_INICIO',
          variante: 'PRIMARIO',
        },
      ],
    };
  }
}
