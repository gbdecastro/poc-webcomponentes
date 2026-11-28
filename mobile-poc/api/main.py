from dataclasses import dataclass
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

PENDENCIAS = ["CADASTRO", "PERFIL", "QUALIFICACAO", "TERMOS"]


class ContratacaoInicial(BaseModel):
    model_config = ConfigDict(extra="forbid")

    agencia: str
    conta: str
    codigoProduto: str
    valorAplicacao: float


class ResultadoHabilitacao(BaseModel):
    model_config = ConfigDict(extra="forbid")

    versao: Literal["1.0"]
    idJornada: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9-]+$")
    idTransacao: str = Field(
        min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9-]+$"
    )
    situacao: Literal["CONCLUIDA", "CANCELADA", "FALHOU"]


@dataclass
class Transacao:
    dados: dict
    consultas: int
    situacao: str


class EstadoApi:
    def __init__(self) -> None:
        self.transacoes: dict[str, Transacao] = {}
        self.jornadas: dict[str, dict] = {}
        self.pendencias_resolvidas: set[str] = set()

    def iniciar(self, dados: ContratacaoInicial) -> dict:
        id_transacao = str(uuid4())
        dados_dict = dados.model_dump()
        pendencias = self.obter_pendencias()
        transacao = Transacao(
            dados=dados_dict,
            consultas=0,
            situacao=(
                "AGUARDANDO_HABILITACAO"
                if pendencias
                else "HABILITACAO_DISPENSADA"
            ),
        )
        self.transacoes[id_transacao] = transacao
        tela = (
            self.criar_tela_habilitacao(transacao, id_transacao)
            if pendencias
            else self.criar_tela_habilitacao_dispensada(transacao)
        )
        return {
            "idTransacao": id_transacao,
            "situacao": transacao.situacao,
            "necessitaHabilitacao": bool(pendencias),
            "tela": tela,
        }

    def consultar(self, id_transacao: str) -> dict:
        transacao = self.obter_transacao(id_transacao)
        if transacao.situacao == "PROCESSANDO_POS_HABILITACAO":
            transacao.consultas += 1
            if transacao.consultas < 2:
                return {
                    "idTransacao": id_transacao,
                    "situacao": transacao.situacao,
                    "necessitaHabilitacao": False,
                    "proximaConsultaEmMs": 600,
                }
            transacao.situacao = "HABILITACAO_CONCLUIDA"

        return self.resposta_atual(id_transacao, transacao)

    def registrar_resultado(
        self, id_transacao: str, resultado: ResultadoHabilitacao
    ) -> dict:
        transacao = self.obter_transacao(id_transacao)
        requisicao = self.obter_jornada(resultado.idJornada, id_transacao)
        if requisicao["idTransacao"] != resultado.idTransacao:
            raise HTTPException(status_code=409, detail="Transação não corresponde à jornada")

        if resultado.situacao == "FALHOU":
            transacao.situacao = "FALHOU"
            return {
                "idTransacao": id_transacao,
                "situacao": "FALHOU",
                "necessitaHabilitacao": False,
                "redirecionamento": {
                    "rota": "/erro",
                    "codigoErro": "FALHA_TECNICA_HABILITACAO",
                },
            }

        if resultado.situacao == "CANCELADA":
            transacao.situacao = "AGUARDANDO_HABILITACAO"
            return self.resposta_atual(id_transacao, transacao)

        pendencias = self.obter_pendencias()
        if pendencias:
            transacao.situacao = "AGUARDANDO_HABILITACAO"
            return self.criar_resposta_habilitacao(
                transacao,
                id_transacao,
                "O MFE encerrou, mas o BFF ainda encontrou pendências.",
            )

        transacao.consultas = 0
        transacao.situacao = "PROCESSANDO_POS_HABILITACAO"
        return {
            "idTransacao": id_transacao,
            "situacao": transacao.situacao,
            "necessitaHabilitacao": False,
            "proximaConsultaEmMs": 600,
        }

    def obter_requisicao(self, id_jornada: str, id_transacao: str) -> dict:
        return self.obter_jornada(id_jornada, id_transacao)

    def resolver_pendencia(self, id_jornada: str, pendencia: str) -> dict:
        requisicao = self.obter_jornada(id_jornada)
        if pendencia not in requisicao["pendencias"]:
            raise HTTPException(status_code=409, detail="Pendência não pertence à jornada")
        self.pendencias_resolvidas.add(pendencia)
        return {"resolvida": True, "pendencia": pendencia}

    def reiniciar(self) -> dict:
        self.transacoes.clear()
        self.jornadas.clear()
        self.pendencias_resolvidas.clear()
        return {"reiniciado": True}

    def obter_pendencias(self) -> list[str]:
        return [
            pendencia
            for pendencia in PENDENCIAS
            if pendencia not in self.pendencias_resolvidas
        ]

    def obter_transacao(self, id_transacao: str) -> Transacao:
        transacao = self.transacoes.get(id_transacao)
        if transacao is None:
            raise HTTPException(status_code=404, detail="Transação não encontrada")
        return transacao

    def obter_jornada(
        self, id_jornada: str, id_transacao: str | None = None
    ) -> dict:
        requisicao = self.jornadas.get(id_jornada)
        if requisicao is None or (
            id_transacao is not None
            and requisicao["idTransacao"] != id_transacao
        ):
            raise HTTPException(status_code=404, detail="Jornada não encontrada")
        return requisicao

    def resposta_atual(self, id_transacao: str, transacao: Transacao) -> dict:
        if transacao.situacao == "HABILITACAO_CONCLUIDA":
            return {
                "idTransacao": id_transacao,
                "situacao": transacao.situacao,
                "necessitaHabilitacao": False,
                "tela": self.criar_tela_habilitacao_concluida(transacao),
            }
        if transacao.situacao == "HABILITACAO_DISPENSADA":
            return {
                "idTransacao": id_transacao,
                "situacao": transacao.situacao,
                "necessitaHabilitacao": False,
                "tela": self.criar_tela_habilitacao_dispensada(transacao),
            }
        if transacao.situacao == "FALHOU":
            return {
                "idTransacao": id_transacao,
                "situacao": "FALHOU",
                "necessitaHabilitacao": False,
                "redirecionamento": {
                    "rota": "/erro",
                    "codigoErro": "FALHA_TECNICA_HABILITACAO",
                },
            }
        return self.criar_resposta_habilitacao(transacao, id_transacao)

    def criar_resposta_habilitacao(
        self, transacao: Transacao, id_transacao: str, aviso: str | None = None
    ) -> dict:
        return {
            "idTransacao": id_transacao,
            "situacao": transacao.situacao,
            "necessitaHabilitacao": True,
            "tela": self.criar_tela_habilitacao(transacao, id_transacao, aviso),
        }

    def criar_tela_habilitacao(
        self, transacao: Transacao, id_transacao: str, aviso: str | None = None
    ) -> dict:
        id_jornada = str(uuid4())
        pendencias = self.obter_pendencias()
        self.jornadas[id_jornada] = {
            "versao": "1.0",
            "idJornada": id_jornada,
            "idTransacao": id_transacao,
            "pendencias": pendencias,
        }
        corpo = self.criar_componentes_comuns(transacao, 0)
        if aviso:
            corpo.append(
                {
                    "id": "aviso-habilitacao",
                    "tipo": "ALERTA",
                    "variante": "ATENCAO",
                    "titulo": "Habilitação não confirmada",
                    "mensagem": aviso,
                }
            )
        corpo.extend(
            [
                {
                    "id": "pendencias",
                    "tipo": "ALERTA",
                    "variante": "INFORMACAO",
                    "titulo": "Primeira etapa: habilitação",
                    "mensagem": ", ".join(pendencias),
                },
                {
                    "id": f"habilitacao-{id_jornada}",
                    "tipo": "MFE_HABILITACAO",
                    "nomeElemento": "mfe-habilitacao",
                    "parametros": self.jornadas[id_jornada],
                    "eventos": ["habilitacao:resultado"],
                },
            ]
        )
        return self.criar_tela_base(transacao, corpo)

    def criar_tela_habilitacao_concluida(self, transacao: Transacao) -> dict:
        corpo = self.criar_componentes_comuns(transacao, 1)
        corpo.append(
            {
                "id": "perfil-criado",
                "tipo": "ALERTA",
                "variante": "SUCESSO",
                "titulo": "Perfil criado",
                "mensagem": (
                    "A habilitação foi consolidada pelo BFF. A contratação pode "
                    "seguir para os dados da operação."
                ),
            }
        )
        return self.criar_tela_base(transacao, corpo)

    def criar_tela_habilitacao_dispensada(self, transacao: Transacao) -> dict:
        corpo = self.criar_componentes_comuns(transacao, 1)
        corpo.append(
            {
                "id": "perfil-ja-existente",
                "tipo": "ALERTA",
                "variante": "INFORMACAO",
                "titulo": "Habilitação não necessária",
                "mensagem": (
                    "O BFF confirmou que o perfil já está habilitado. O MFE de "
                    "habilitação não foi incluído no SDUI."
                ),
            }
        )
        return self.criar_tela_base(transacao, corpo)

    def criar_componentes_comuns(
        self, transacao: Transacao, etapa_atual: int
    ) -> list[dict]:
        dados = transacao.dados
        return [
            {
                "id": "etapas-contratacao",
                "tipo": "ETAPAS",
                "etapaAtual": etapa_atual,
                "etapas": ["Habilitação", "Aplicar", "Resumo", "Confirmação"],
            },
            {
                "id": "resumo-operacao",
                "tipo": "DIV",
                "classe": "resumo",
                "filhos": [
                    {
                        "id": "produto",
                        "tipo": "TEXTO",
                        "conteudo": f"Produto: {dados['codigoProduto']}",
                    },
                    {
                        "id": "valor",
                        "tipo": "TEXTO",
                        "conteudo": (
                            "Valor: R$ "
                            + f"{dados['valorAplicacao']:,.2f}"
                            .replace(",", "X")
                            .replace(".", ",")
                            .replace("X", ".")
                        ),
                    },
                ],
            },
        ]

    def criar_tela_base(self, transacao: Transacao, corpo: list[dict]) -> dict:
        dados = transacao.dados
        return {
            "cabecalho": [
                {
                    "id": "cabecalho-principal",
                    "tipo": "CABECALHO",
                    "titulo": "Aplicação em fundos",
                    "subtitulo": f"Conta {dados['agencia']} / {dados['conta']}",
                }
            ],
            "corpo": corpo,
        }


estado = EstadoApi()
app = FastAPI(title="API mock da PoC Mobile", version="1.0.0")
rotas = APIRouter(prefix="/api")


@rotas.get("/health")
def health() -> dict:
    return {"status": "ok"}


@rotas.post("/contratacoes")
def iniciar_contratacao(dados: ContratacaoInicial) -> dict:
    return estado.iniciar(dados)


@rotas.get("/contratacoes/{id_transacao}")
def consultar_contratacao(id_transacao: str) -> dict:
    return estado.consultar(id_transacao)


@rotas.post("/contratacoes/{id_transacao}/resultados")
def registrar_resultado(
    id_transacao: str, resultado: ResultadoHabilitacao
) -> dict:
    return estado.registrar_resultado(id_transacao, resultado)


@rotas.get("/habilitacoes/jornadas/{id_jornada}")
def obter_requisicao_habilitacao(
    id_jornada: str, id_transacao: str
) -> dict:
    return estado.obter_requisicao(id_jornada, id_transacao)


@rotas.post("/habilitacoes/jornadas/{id_jornada}/pendencias/{pendencia}")
def resolver_pendencia(id_jornada: str, pendencia: str) -> dict:
    return estado.resolver_pendencia(id_jornada, pendencia)


@rotas.post("/reset")
def reiniciar_demo() -> dict:
    return estado.reiniciar()


app.include_router(rotas)
