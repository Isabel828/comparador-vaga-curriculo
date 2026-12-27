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
    assert encontrar("JavaScript e React") == {"JavaScript", "React"}
    assert "Java" in encontrar("Java e Spring")


def test_separa_requisitos_e_diferenciais():
    obrigatoria, desejavel = separar_vaga(VAGA)
    assert "sql intermediario" in obrigatoria
    assert "bigquery" in desejavel
    assert "vale-alimentacao" not in obrigatoria + desejavel


def test_requisitos_da_vaga_exemplo():
    r = requisitos_por_regras(VAGA)
    # "Apresentar resultados" vem das responsabilidades
    assert r.obrigatorios == {"SQL", "Python", "pandas", "Power BI", "Estatística", "Comunicação",
                              "Storytelling com dados", "Indicadores de negócio"}
    assert r.desejaveis == {"Nuvem", "Inglês", "Git"}


def test_vaga_sem_titulos_vale_tudo_como_obrigatorio():
    r = requisitos_por_regras("Procuramos alguém com SQL e Excel.")
    assert r.obrigatorios == {"SQL", "Excel"}
    assert r.desejaveis == set()


def test_comparacao_e_plano_de_estudo():
    r = comparar(requisitos_por_regras(VAGA), CURRICULO)
    assert r.obrigatorios_faltando == ['Estatística', 'Storytelling com dados', 'Comunicação', 'Indicadores de negócio']
    assert r.cobertura_obrigatoria == 50.0
    assert r.nivel == "Aderência média"
    assert [nome for nome, _ in r.plano_de_estudo()] == ['Estatística', 'Storytelling com dados', 'Comunicação', 'Indicadores de negócio', 'Nuvem', 'Inglês']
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


def test_vaga_que_comeca_falando_da_empresa():
    vaga = """Sobre a empresa
Somos uma fintech com mais de 10 anos de mercado.

Requisitos e qualificações
- Experiência com SQL e Power BI

Informações adicionais
- Vale-refeição"""
    r = requisitos_por_regras(vaga)
    assert r.obrigatorios == {"SQL", "Power BI"}


def test_vaga_em_ingles():
    vaga = """About the team
We build data products.

Minimum Qualifications
- Proficiency in SQL and Python

Preferred Qualifications
- Experience with Tableau"""
    r = requisitos_por_regras(vaga)
    assert r.obrigatorios == {"SQL", "Python"}
    assert r.desejaveis == {"Tableau"}


def test_vaga_com_titulos_desconhecidos_usa_o_texto_todo():
    vaga = """Sobre nós
Buscamos alguém com Python e Excel para o time."""
    assert requisitos_por_regras(vaga).obrigatorios == {"Python", "Excel"}


def test_vaga_sem_competencias_conhecidas_nao_da_100():
    r = comparar(requisitos_por_regras("Vaga para atendente com boa simpatia."), CURRICULO)
    assert r.sem_requisitos
    assert r.cobertura_obrigatoria is None
    assert r.nivel == "Sem requisitos reconhecidos"


def test_titulo_e_requisitos_na_mesma_linha():
    texto = "Desenvolvedor Java\nRequisitos: Java, Docker e Kubernetes\nDiferenciais: Git"
    r = requisitos_por_regras(texto)
    assert r.obrigatorios == {"Java", "Docker", "Kubernetes"}
    assert r.desejaveis == {"Git"}


def test_vagas_de_outras_areas():
    enfermagem = "Técnico de Enfermagem\nRequisitos\n- Curso técnico em enfermagem\n- COREN ativo\n- Biossegurança e prontuário eletrônico"
    assert requisitos_por_regras(enfermagem).obrigatorios == {"Enfermagem", "Registro em conselho profissional", "Biossegurança", "Prontuário eletrônico"}
    adm = "Assistente Administrativo\nRequisitos: contas a pagar e a receber, emissão de notas fiscais e Excel\nDiferenciais: TOTVS"
    r = requisitos_por_regras(adm)
    assert {"Rotinas administrativas", "Contas a pagar e a receber", "Notas fiscais", "Excel"} <= r.obrigatorios
    assert r.desejaveis == {"ERP (SAP, TOTVS)"}
    mestrado = "Seleção de Mestrado\nRequisitos: pré-projeto de pesquisa, currículo Lattes e proficiência em inglês"
    assert requisitos_por_regras(mestrado).obrigatorios == {"Projeto de pesquisa", "Currículo Lattes", "Inglês"}
