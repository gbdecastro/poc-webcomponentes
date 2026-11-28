export type SituacaoHabilitacao = 'CONCLUIDA' | 'CANCELADA' | 'FALHOU';

export interface RequisicaoHabilitacao {
  versao: '1.0';
  idJornada: string;
  idTransacao: string;
  pendencias: string[];
}

export interface ResultadoHabilitacao {
  versao: '1.0';
  idJornada: string;
  idTransacao: string;
  situacao: SituacaoHabilitacao;
}
