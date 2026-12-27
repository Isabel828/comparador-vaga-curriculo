import json
from pathlib import Path

from comparador.analise import comparar, encontrar, requisitos_por_regras, separar_vaga
from comparador.llm import extrair_requisitos, validar

EXEMPLOS = Path(__file__).resolve().parent.parent / "exemplos"
VAGA = (EXEMPLOS / "vaga_analista_dados.txt").read_text(encoding="utf-8")
CURRICULO = (EXEMPLOS / "curriculo_exemplo.txt").read_text(encoding="utf-8")


def test_reconhece_variacoes_de_escrita():
    texto = "Experiência com PowerBI, ESTATÍSTICA, banco PostgreSQL e aprendizado de máquina"
    assert encontrar(texto) == {"Power BI", "Estatística", "Bancos relacionais", "Machine learning"}


def test_nao_confunde_java_com_javascript():
    assert encontrar("JavaScript e React") == {"JavaScript"}
    assert "Java" in encontrar("Java e Spring")


def test_separa_requisitos_e_diferenciais():
    obrigatoria, desejavel = separar_vaga(VAGA)
    assert "sql intermediario" in obrigatoria
    assert "bigquery" in desejavel
    assert "vale-alimentacao" not in obrigatoria + desejavel


def test_requisitos_da_vaga_exemplo():
    r = requisitos_por_regras(VAGA)
    assert r.obrigatorios == {"SQL", "Python", "pandas", "Power BI", "Estatística", "Comunicação"}
    assert r.desejaveis == {"Nuvem", "Inglês", "Git"}


def test_vaga_sem_titulos_vale_tudo_como_obrigatorio():
    r = requisitos_por_regras("Procuramos alguém com SQL e Excel.")
    assert r.obrigatorios == {"SQL", "Excel"}
    assert r.desejaveis == set()


def test_comparacao_e_plano_de_estudo():
    r = comparar(requisitos_por_regras(VAGA), CURRICULO)
    assert r.obrigatorios_faltando == ["Estatística", "Comunicação"]
    assert r.cobertura_obrigatoria == 66.7
    assert r.nivel == "Aderência média"
    assert [nome for nome, _ in r.plano_de_estudo()] == ["Estatística", "Comunicação", "Nuvem", "Inglês"]
    assert "Machine learning" in r.outras_do_curriculo


def test_validacao_aceita_json_correto_e_descarta_nomes_inventados():
    resposta = json.dumps({"obrigatorios": ["SQL", "Kubernetes avançado"], "desejaveis": ["Git", "SQL"]})
    r = validar(resposta)
    assert r.obrigatorios == {"SQL"}
    assert r.desejaveis == {"Git"}


def test_validacao_recusa_formato_errado():
    assert validar("não é json") is None
    assert validar(json.dumps({"obrigatorios": "SQL"})) is None
    assert validar(json.dumps({"obrigatorios": [], "desejaveis": []})) is None


def test_usa_regras_quando_a_ia_falha():
    def falha(_):
        raise TimeoutError("sem resposta")

    requisitos, origem = extrair_requisitos(VAGA, chamar=falha)
    assert origem == "regras"
    assert "SQL" in requisitos.obrigatorios


def test_usa_ia_quando_a_resposta_e_valida():
    resposta = json.dumps({"obrigatorios": ["SQL", "Python"], "desejaveis": ["Inglês"]})
    requisitos, origem = extrair_requisitos(VAGA, chamar=lambda _: resposta)
    assert origem == "IA"
    assert requisitos.obrigatorios == {"SQL", "Python"}
