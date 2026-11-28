import unittest

from main import PENDENCIAS, ContratacaoInicial, EstadoApi, ResultadoHabilitacao


class EstadoApiTests(unittest.TestCase):
    def setUp(self) -> None:
        self.estado = EstadoApi()

    def test_jornada_completa_persiste_resultado_no_bff(self) -> None:
        inicio = self.estado.iniciar(
            ContratacaoInicial(
                agencia="0001",
                conta="123456-7",
                codigoProduto="FUNDO-DEMO",
                valorAplicacao=1000,
            )
        )
        componente = inicio["tela"]["corpo"][-1]
        requisicao = self.estado.obter_requisicao(
            componente["parametros"]["idJornada"], inicio["idTransacao"]
        )

        for pendencia in requisicao["pendencias"]:
            self.estado.resolver_pendencia(requisicao["idJornada"], pendencia)

        resposta_resultado = self.estado.registrar_resultado(
            inicio["idTransacao"],
            ResultadoHabilitacao(
                versao="1.0",
                idJornada=requisicao["idJornada"],
                idTransacao=inicio["idTransacao"],
                situacao="CONCLUIDA",
            ),
        )
        self.assertEqual(
            resposta_resultado["situacao"], "PROCESSANDO_POS_HABILITACAO"
        )
        self.estado.consultar(inicio["idTransacao"])
        resposta_final = self.estado.consultar(inicio["idTransacao"])

        self.assertEqual(resposta_final["situacao"], "HABILITACAO_CONCLUIDA")
        self.assertFalse(resposta_final["necessitaHabilitacao"])
        self.assertEqual(
            resposta_final["tela"]["corpo"][-1]["titulo"], "Perfil criado"
        )

    def test_conclusao_sem_resolver_pendencias_nao_consolida(self) -> None:
        inicio = self.estado.iniciar(
            ContratacaoInicial(
                agencia="0001",
                conta="123456-7",
                codigoProduto="FUNDO-DEMO",
                valorAplicacao=1000,
            )
        )
        requisicao = inicio["tela"]["corpo"][-1]["parametros"]

        resposta = self.estado.registrar_resultado(
            inicio["idTransacao"],
            ResultadoHabilitacao(
                versao="1.0",
                idJornada=requisicao["idJornada"],
                idTransacao=inicio["idTransacao"],
                situacao="CONCLUIDA",
            ),
        )

        self.assertEqual(resposta["situacao"], "AGUARDANDO_HABILITACAO")
        self.assertTrue(resposta["necessitaHabilitacao"])

    def test_reiniciar_limpa_transacoes_e_pendencias(self) -> None:
        self.estado.iniciar(
            ContratacaoInicial(
                agencia="0001",
                conta="123456-7",
                codigoProduto="FUNDO-DEMO",
                valorAplicacao=1000,
            )
        )
        self.estado.resolver_pendencia(
            next(iter(self.estado.jornadas)), "CADASTRO"
        )

        self.estado.reiniciar()

        self.assertFalse(self.estado.transacoes)
        self.assertFalse(self.estado.jornadas)
        self.assertEqual(self.estado.obter_pendencias(), PENDENCIAS)


if __name__ == "__main__":
    unittest.main()
