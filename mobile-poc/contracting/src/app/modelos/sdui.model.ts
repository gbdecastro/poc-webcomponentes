import {
  RequisicaoHabilitacao,
  ResultadoHabilitacao,
} from './habilitacao.model';

export type SituacaoTransacao =
  | 'AGUARDANDO_HABILITACAO'
  | 'HABILITACAO_DISPENSADA'
  | 'PROCESSANDO_POS_HABILITACAO'
  | 'HABILITACAO_CONCLUIDA'
  | 'CONCLUIDA'
  | 'FALHOU';

export interface DadosInicioContratacao {
  agencia: string;
  conta: string;
  codigoProduto: string;
  valorAplicacao: number;
}

interface ComponenteBase {
  id: string;
}

export interface CabecalhoSdui extends ComponenteBase {
  tipo: 'CABECALHO';
  titulo: string;
  subtitulo?: string;
}

export interface TextoSdui extends ComponenteBase {
  tipo: 'TEXTO';
  conteudo: string;
}

export interface AlertaSdui extends ComponenteBase {
  tipo: 'ALERTA';
  variante: 'INFORMACAO' | 'SUCESSO' | 'ATENCAO' | 'ERRO';
  titulo: string;
  mensagem: string;
}

export interface EtapasSdui extends ComponenteBase {
  tipo: 'ETAPAS';
  etapaAtual: number;
  etapas: string[];
}

export interface DivSdui extends ComponenteBase {
  tipo: 'DIV';
  classe?: string;
  filhos: ComponenteSdui[];
}

export interface MfeHabilitacaoSdui extends ComponenteBase {
  tipo: 'MFE_HABILITACAO';
  nomeElemento: 'mfe-habilitacao';
  parametros: RequisicaoHabilitacao;
  eventos: ['habilitacao:resultado'];
}

export interface BotaoSdui extends ComponenteBase {
  tipo: 'BOTAO';
  rotulo: string;
  acao: 'VOLTAR_INICIO';
  variante: 'PRIMARIO' | 'SECUNDARIO';
}

export type ComponenteSdui =
  | CabecalhoSdui
  | TextoSdui
  | AlertaSdui
  | EtapasSdui
  | DivSdui
  | MfeHabilitacaoSdui
  | BotaoSdui;

export interface TelaSdui {
  cabecalho: ComponenteSdui[];
  corpo: ComponenteSdui[];
}

export interface RespostaContratacao {
  idTransacao: string;
  situacao: SituacaoTransacao;
  necessitaHabilitacao: boolean;
  proximaConsultaEmMs?: number;
  tela?: TelaSdui;
  redirecionamento?: {
    rota: '/erro';
    codigoErro: string;
  };
}

export interface RegistroResultadoHabilitacao {
  idTransacao: string;
  resultado: ResultadoHabilitacao;
}
