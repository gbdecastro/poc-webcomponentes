import { Injectable } from '@angular/core';

import {
  ComponenteSdui,
  DadosInicioContratacao,
  RegistroResultadoHabilitacao,
  RespostaContratacao,
  SituacaoTransacao,
  TelaSdui,
} from '../modelos/sdui.model';

interface TransacaoSimulada {
  dados: DadosInicioContratacao;
  consultas: number;
  situacao: SituacaoTransacao;
}

const PENDENCIAS = ['CADASTRO', 'PERFIL', 'QUALIFICACAO', 'TERMOS'];

@Injectable({ providedIn: 'root' })
export class BffContratacaoService {
  private readonly transacoes = new Map<string, TransacaoSimulada>();

  async iniciar(
    dados: DadosInicioContratacao,
  ): Promise<RespostaContratacao> {
    await this.simularRede();

    const idTransacao = crypto.randomUUID();
    const necessitaHabilitacao = this.obterPendencias().length > 0;
    const transacao: TransacaoSimulada = {
      dados,
      consultas: 0,
      situacao: necessitaHabilitacao
        ? 'AGUARDANDO_HABILITACAO'
        : 'HABILITACAO_DISPENSADA',
    };

    this.transacoes.set(idTransacao, transacao);
    this.salvarTransacao(idTransacao, transacao);

    return {
      idTransacao,
      situacao: transacao.situacao,
      necessitaHabilitacao,
      tela: necessitaHabilitacao
        ? this.criarTelaHabilitacao(transacao, idTransacao)
        : this.criarTelaHabilitacaoDispensada(transacao),
    };
  }

  async registrarResultadoHabilitacao(
    registro: RegistroResultadoHabilitacao,
  ): Promise<RespostaContratacao> {
    await this.simularRede();

    const transacao = this.obterTransacao(registro.idTransacao);

    if (registro.resultado.situacao === 'FALHOU') {
      transacao.situacao = 'FALHOU';
      this.salvarTransacao(registro.idTransacao, transacao);
      return {
        idTransacao: registro.idTransacao,
        situacao: 'FALHOU',
        necessitaHabilitacao: false,
        redirecionamento: {
          rota: '/erro',
          codigoErro: 'FALHA_TECNICA_HABILITACAO',
        },
      };
    }

    if (registro.resultado.situacao === 'CANCELADA') {
      transacao.situacao = 'AGUARDANDO_HABILITACAO';
      this.salvarTransacao(registro.idTransacao, transacao);
      return {
        idTransacao: registro.idTransacao,
        situacao: transacao.situacao,
        necessitaHabilitacao: true,
        tela: this.criarTelaHabilitacao(
          transacao,
          registro.idTransacao,
          'A habilitação foi cancelada. Você pode tentar novamente.',
        ),
      };
    }

    const pendencias = this.obterPendencias();
    if (pendencias.length > 0) {
      transacao.situacao = 'AGUARDANDO_HABILITACAO';
      this.salvarTransacao(registro.idTransacao, transacao);
      return {
        idTransacao: registro.idTransacao,
        situacao: transacao.situacao,
        necessitaHabilitacao: true,
        tela: this.criarTelaHabilitacao(
          transacao,
          registro.idTransacao,
          'O MFE encerrou, mas o BFF ainda encontrou pendências.',
        ),
      };
    }

    transacao.consultas = 0;
    transacao.situacao = 'PROCESSANDO_POS_HABILITACAO';
    this.salvarTransacao(registro.idTransacao, transacao);

    return {
      idTransacao: registro.idTransacao,
      situacao: transacao.situacao,
      necessitaHabilitacao: false,
      proximaConsultaEmMs: 600,
    };
  }

  async consultar(idTransacao: string): Promise<RespostaContratacao> {
    await this.simularRede();

    const transacao = this.obterTransacao(idTransacao);
    if (transacao.situacao !== 'PROCESSANDO_POS_HABILITACAO') {
      return this.respostaAtual(idTransacao, transacao);
    }

    transacao.consultas += 1;
    this.salvarTransacao(idTransacao, transacao);
    if (transacao.consultas < 2) {
      return {
        idTransacao,
        situacao: 'PROCESSANDO_POS_HABILITACAO',
        necessitaHabilitacao: false,
        proximaConsultaEmMs: 600,
      };
    }

    transacao.situacao = 'HABILITACAO_CONCLUIDA';
    this.salvarTransacao(idTransacao, transacao);
    return {
      idTransacao,
      situacao: transacao.situacao,
      necessitaHabilitacao: false,
      tela: this.criarTelaHabilitacaoConcluida(transacao),
    };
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

  reiniciar(): void {
    for (const pendencia of PENDENCIAS) {
      localStorage.removeItem(`mobile:plataforma:resolvida:${pendencia}`);
    }
    this.transacoes.clear();
    for (let indice = localStorage.length - 1; indice >= 0; indice -= 1) {
      const chave = localStorage.key(indice);
      if (chave?.startsWith('mobile:bff:transacao:') ||
          chave?.startsWith('mobile:resultado:') ||
          chave?.startsWith('mobile:requisicao:')) {
        localStorage.removeItem(chave);
      }
    }
  }

  private respostaAtual(
    idTransacao: string,
    transacao: TransacaoSimulada,
  ): RespostaContratacao {
    if (transacao.situacao === 'HABILITACAO_CONCLUIDA') {
      return {
        idTransacao,
        situacao: transacao.situacao,
        necessitaHabilitacao: false,
        tela: this.criarTelaHabilitacaoConcluida(transacao),
      };
    }

    if (transacao.situacao === 'HABILITACAO_DISPENSADA') {
      return {
        idTransacao,
        situacao: transacao.situacao,
        necessitaHabilitacao: false,
        tela: this.criarTelaHabilitacaoDispensada(transacao),
      };
    }

    return {
      idTransacao,
      situacao: transacao.situacao,
      necessitaHabilitacao: true,
      tela: this.criarTelaHabilitacao(transacao, idTransacao),
    };
  }

  private criarTelaHabilitacao(
    transacao: TransacaoSimulada,
    idTransacao: string,
    aviso?: string,
  ): TelaSdui {
    const pendencias = this.obterPendencias();
    const corpo = this.criarComponentesComuns(transacao, 0);
    const idJornada = crypto.randomUUID();

    if (aviso) {
      corpo.push({
        id: 'aviso-habilitacao',
        tipo: 'ALERTA',
        variante: 'ATENCAO',
        titulo: 'Habilitação não confirmada',
        mensagem: aviso,
      });
    }

    corpo.push(
      {
        id: 'pendencias',
        tipo: 'ALERTA',
        variante: 'INFORMACAO',
        titulo: 'Primeira etapa: habilitação',
        mensagem: pendencias.join(', '),
      },
      {
        id: `habilitacao-${idJornada}`,
        tipo: 'MFE_HABILITACAO',
        nomeElemento: 'mfe-habilitacao',
        parametros: {
          versao: '1.0',
          idJornada,
          idTransacao,
          pendencias,
        },
        eventos: ['habilitacao:resultado'],
      },
    );

    return this.criarTelaBase(transacao, corpo);
  }

  private criarTelaHabilitacaoConcluida(
    transacao: TransacaoSimulada,
  ): TelaSdui {
    const corpo = this.criarComponentesComuns(transacao, 1);
    corpo.push({
      id: 'perfil-criado',
      tipo: 'ALERTA',
      variante: 'SUCESSO',
      titulo: 'Perfil criado',
      mensagem:
        'A habilitação foi consolidada pelo BFF. A contratação pode seguir para os dados da operação.',
    });
    return this.criarTelaBase(transacao, corpo);
  }

  private criarTelaHabilitacaoDispensada(
    transacao: TransacaoSimulada,
  ): TelaSdui {
    const corpo = this.criarComponentesComuns(transacao, 1);
    corpo.push({
      id: 'perfil-ja-existente',
      tipo: 'ALERTA',
      variante: 'INFORMACAO',
      titulo: 'Habilitação não necessária',
      mensagem:
        'O BFF confirmou que o perfil já está habilitado. O MFE de habilitação não foi incluído no SDUI.',
    });
    return this.criarTelaBase(transacao, corpo);
  }

  private criarComponentesComuns(
    transacao: TransacaoSimulada,
    etapaAtual: number,
  ): ComponenteSdui[] {
    return [
      {
        id: 'etapas-contratacao',
        tipo: 'ETAPAS',
        etapaAtual,
        etapas: ['Habilitação', 'Aplicar', 'Resumo', 'Confirmação'],
      },
      {
        id: 'resumo-operacao',
        tipo: 'DIV',
        classe: 'resumo',
        filhos: [
          {
            id: 'produto',
            tipo: 'TEXTO',
            conteudo: `Produto: ${transacao.dados.codigoProduto}`,
          },
          {
            id: 'valor',
            tipo: 'TEXTO',
            conteudo: `Valor: ${transacao.dados.valorAplicacao.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
          },
        ],
      },
    ];
  }

  private criarTelaBase(
    transacao: TransacaoSimulada,
    corpo: ComponenteSdui[],
  ): TelaSdui {
    return {
      cabecalho: [
        {
          id: 'cabecalho-principal',
          tipo: 'CABECALHO',
          titulo: 'Aplicação em fundos',
          subtitulo: `Conta ${transacao.dados.agencia} / ${transacao.dados.conta}`,
        },
      ],
      corpo,
    };
  }

  private obterPendencias(): string[] {
    return PENDENCIAS.filter(
      (pendencia) =>
        localStorage.getItem(`mobile:plataforma:resolvida:${pendencia}`) !== 'true',
    );
  }

  private obterTransacao(idTransacao: string): TransacaoSimulada {
    const transacaoEmMemoria = this.transacoes.get(idTransacao);
    if (transacaoEmMemoria) return transacaoEmMemoria;

    const serializada = localStorage.getItem(
      `mobile:bff:transacao:${idTransacao}`,
    );
    const transacao = serializada
      ? (JSON.parse(serializada) as TransacaoSimulada)
      : null;
    if (!transacao) {
      throw new Error('Transação não encontrada');
    }
    this.transacoes.set(idTransacao, transacao);
    return transacao;
  }

  private salvarTransacao(
    idTransacao: string,
    transacao: TransacaoSimulada,
  ): void {
    localStorage.setItem(
      `mobile:bff:transacao:${idTransacao}`,
      JSON.stringify(transacao),
    );
  }

  private simularRede(): Promise<void> {
    return new Promise((resolver) => setTimeout(resolver, 180));
  }
}
