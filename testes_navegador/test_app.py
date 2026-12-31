"""Testes do aplicativo no navegador (Chromium sem janela), com os fluxos principais e a checagem de acessibilidade.

Rodam no GitHub Actions. Localmente: pip install pytest playwright && playwright install chromium,
depois python -m pytest testes_navegador -q. Sem o Playwright instalado, são pulados.
"""

from __future__ import annotations

import os
import functools
import http.server
import json
import threading
from pathlib import Path

import pytest

playwright = pytest.importorskip("playwright.sync_api")

RAIZ = Path(__file__).resolve().parent.parent
WEB = RAIZ / "web"
CV = (WEB / "exemplos" / "curriculo_exemplo.txt").read_text(encoding="utf-8")
VAGA = (WEB / "exemplos" / "vaga_analista_dados.txt").read_text(encoding="utf-8")
AXE = RAIZ / "node_modules" / "axe-core" / "axe.min.js"


@pytest.fixture(scope="module")
def endereco():
    manipulador = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(WEB))
    manipulador.log_message = lambda *a, **k: None
    servidor = http.server.ThreadingHTTPServer(("127.0.0.1", 0), manipulador)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{servidor.server_address[1]}/index.html"
    servidor.shutdown()


@pytest.fixture(params=["light", "dark"])
def pagina(request, endereco):
    with playwright.sync_playwright() as p:
        navegador = p.chromium.launch()
        contexto = navegador.new_context(viewport={"width": 420, "height": 900}, color_scheme=request.param, accept_downloads=True)
        # Sem internet nos testes: bibliotecas externas e APIs respondem erro, e o app precisa continuar funcionando.
        contexto.route("**/*", lambda rota: rota.continue_() if rota.request.url.startswith("http://127.0.0.1") else rota.abort())
        # Os fluxos principais começam depois do primeiro acesso (que tem um teste só dele).
        contexto.add_init_script("if (!localStorage.getItem('vxc.ajustes')) localStorage.setItem('vxc.ajustes', JSON.stringify({ perfil: { pulou: true } }))")
        pg = contexto.new_page()
        erros: list[str] = []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.goto(endereco)
        pg.wait_for_timeout(500)
        yield pg, erros
        navegador.close()


def comparar(pg):
    pg.fill("#curriculo", CV)
    pg.fill("#vaga", VAGA)
    pg.click("#analisar")
    pg.wait_for_selector("#tela-resultado:not([hidden])")


def violacoes(pg) -> list[str]:
    if not AXE.exists():
        return []
    pg.add_script_tag(path=str(AXE))
    achadas = pg.evaluate("async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map(v => v.id + ': ' + v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', '))")
    if achadas and os.environ.get("AXE_DEBUG"): print(pg.evaluate("async () => JSON.stringify((await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map(v => v.nodes.map(n => n.failureSummary)))"))
    return achadas


def test_comparar_e_resultado(pagina):
    pg, erros = pagina
    comparar(pg)
    assert "%" in pg.inner_text("#pct-obr")
    assert pg.locator("#lista-obr .item").count() > 0 or pg.inner_text("#lista-obr")
    assert violacoes(pg) == []
    assert erros == []


def test_candidatura_lembretes_e_agenda(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click("#status button.status-candidatei")
    assert pg.input_value("#retorno")  # retorno marcado sozinho para 7 dias depois
    assert "acompanhamento" in pg.inner_text("#mensagens-candidatura")
    pg.fill("#entrevista", "2030-01-10T14:00")
    pg.dispatch_event("#entrevista", "change")
    with pg.expect_download() as baixado:
        pg.click("#agenda-vaga")
    ics = Path(baixado.value.path()).read_text(encoding="utf-8")
    assert "BEGIN:VEVENT" in ics and "DTSTART:20300110T140000" in ics
    assert erros == []


def test_ferramentas_de_candidatura(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click(".ferramenta[data-ferramenta=formulario]")
    assert pg.locator("#painel-ferramenta .pergunta").count() == 8
    pg.click(".ferramenta[data-ferramenta=mensagem]")
    assert len(pg.input_value("#painel-ferramenta textarea")) > 40
    pg.click(".ferramenta[data-ferramenta=entrevista]")
    pg.locator("#painel-ferramenta .pergunta summary").first.click()
    pg.locator("#painel-ferramenta .pergunta textarea").first.fill("No estágio, o problema era o atraso dos relatórios. Eu analisei as planilhas e criei um script em Python. O resultado foi que o relatório passou de 3 dias para 2 horas.")
    pg.locator("#painel-ferramenta .pergunta").first.get_by_text("Avaliar resposta").click()
    assert "Nota" in pg.inner_text("#painel-ferramenta .retorno-treino")
    pg.click("text=Começar simulado")
    assert pg.locator(".simulado").count() == 1
    pg.click(".simulado >> text=Agora não")
    assert pg.locator(".simulado").count() == 0
    assert erros == []


def test_vagas_painel_linkedin_e_frases(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click("#status button.status-entrevista")
    pg.click(".aba[data-tela=historico]")
    pg.wait_for_timeout(300)
    pg.click("#cartao-linkedin summary")
    pg.fill("#li-titulo", "Estudante")
    pg.dispatch_event("#li-titulo", "change")
    pg.click("#li-analisar")
    assert "competências mais pedidas" in pg.inner_text("#li-resultado")
    assert violacoes(pg) == []
    pg.click(".aba[data-tela=comparar]")
    pg.click("#cartao-frases summary")
    pg.fill("#frase-acao", "criar um painel de vendas")
    pg.fill("#frase-ferramentas", "Power BI")
    pg.click("#frase-montar")
    assert "Criei um painel de vendas usando Power BI" in pg.inner_text("#frase-saida")
    pg.click("#revisar-cv")
    assert pg.inner_text("#revisao-cv")
    assert erros == []


def test_ajustes_tema_e_copia(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click(".aba[data-tela=ajustes]")
    pg.select_option("#tema", "escuro")
    assert pg.evaluate("document.documentElement.dataset.tema") == "escuro"
    with pg.expect_download() as baixado:
        pg.click("#exportar")
    copia = json.loads(Path(baixado.value.path()).read_text(encoding="utf-8"))
    assert copia["app"] == "vaga-x-curriculo" and len(copia["historico"]) == 1
    assert "chaves" not in copia["ajustes"]
    assert violacoes(pg) == []
    assert erros == []


def test_por_que_nao_me_chamaram(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click("#status button.status-candidatei")
    # 12 candidaturas com resultado: 4 chamadas (alta aderência) e 8 sem resposta há mais de 14 dias.
    pg.evaluate("""() => {
      const h = JSON.parse(localStorage.getItem('vxc.historico')); const b = h[0]; const out = []; let id = b.id + 1;
      const add = (n, o) => { for (let i = 0; i < n; i++) out.push({ ...b, ...o, id: id++, vaga: b.vaga + ' ' + id, resultado: { ...b.resultado, ...o.resultado } }); };
      add(4, { status: 'entrevista', candidatouEm: '2026-01-05', resultado: { coberturaObrigatoria: 80, obrigatoriosFaltando: [] }, docs: { curriculo: '2026-01-05' } });
      add(8, { status: 'candidatei', candidatouEm: '2026-01-05', resultado: { coberturaObrigatoria: 30, obrigatoriosFaltando: ['Inglês', 'Nuvem'] }, docs: {} });
      localStorage.setItem('vxc.historico', JSON.stringify([...h, ...out]));
    }""")
    pg.click(".aba[data-tela=historico]")
    pg.wait_for_selector("#cartao-diagnostico:not([hidden])")
    texto = pg.inner_text("#diagnostico")
    assert "O que mais pesou" in texto
    assert "Inglês" in pg.inner_html("#diagnostico")
    assert violacoes(pg) == []
    assert erros == []


def test_candidatura_passo_a_passo(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click("#barra-candidatar")
    assert pg.locator(".folha .etapa").count() == 6
    pg.fill(".folha input[type=url]", "https://empresa.gupy.io/jobs/1")
    pg.dispatch_event(".folha input[type=url]", "change")
    assert "Entrar na Gupy" in pg.inner_text(".folha")
    assert violacoes(pg) == []
    pg.click(".folha >> text=Já enviei a candidatura")
    assert "6 de 6" in pg.inner_text(".progresso-candidatura") or "de 6 etapas" in pg.inner_text(".progresso-candidatura")
    pg.click(".folha-topo >> text=Fechar")
    assert pg.locator("#status button.status-candidatei[aria-checked=true]").count() == 1
    pg.click("#barra-ajustar")
    assert "Ligar a IA em Ajustes" in pg.inner_text(".folha")
    assert erros == []


def test_frase_entra_no_curriculo(pagina):
    pg, erros = pagina
    pg.fill("#curriculo", CV)
    pg.click("#cartao-frases summary")
    pg.fill("#frase-acao", "criar um painel de vendas")
    pg.click("#frase-montar")
    pg.click("#frase-saida >> text=Usar esta")
    assert "- Criei um painel de vendas." in pg.input_value("#curriculo")
    assert erros == []


def test_primeiro_acesso(endereco):
    with playwright.sync_playwright() as p:
        navegador = p.chromium.launch()
        contexto = navegador.new_context(viewport={"width": 390, "height": 844})
        contexto.route("**/*", lambda rota: rota.continue_() if rota.request.url.startswith("http://127.0.0.1") else rota.abort())
        pg = contexto.new_page()
        erros: list[str] = []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.goto(endereco)
        pg.wait_for_selector(".boas-vindas")
        assert violacoes(pg) == []
        pg.fill(".boas-vindas input", "Isabel")
        pg.click(".boas-vindas >> text=Continuar")
        pg.click(".escolha >> text=Dados e BI")
        pg.click(".escolha >> text=Júnior")
        pg.click(".boas-vindas >> text=Continuar")
        pg.click(".escolha >> text=Remoto")
        pg.click(".boas-vindas >> text=Continuar")
        pg.fill(".boas-vindas textarea", CV)
        pg.dispatch_event(".boas-vindas textarea", "change")
        pg.get_by_role("button", name="Começar", exact=True).click()
        assert pg.locator(".boas-vindas").count() == 0
        assert "Olá, Isabel" in pg.inner_text(".topo")
        assert pg.input_value("#curriculo").startswith(CV.splitlines()[0])
        pg.click(".aba[data-tela=historico]")
        assert pg.input_value("#busca-termo") == "analista de dados júnior"
        pg.reload()
        pg.wait_for_timeout(500)
        assert pg.locator(".boas-vindas").count() == 0
        assert erros == []
        navegador.close()


def test_candidatura_por_email_e_whatsapp(pagina):
    pg, erros = pagina
    pg.fill("#curriculo", CV)
    pg.fill("#vaga", VAGA + "\nInteressados enviar currículo para rh@lojaexemplo.com.br com o assunto: Analista de Dados.\nWhatsApp (98) 98123-4567")
    pg.click("#analisar")
    pg.wait_for_selector("#tela-resultado:not([hidden])")
    pg.click("#barra-candidatar")
    texto = pg.inner_text(".folha")
    assert "rh@lojaexemplo.com.br" in texto and "Enviar a candidatura" in texto
    escrito = pg.get_by_role("link", name="Abrir e-mail já escrito").get_attribute("href")
    assert escrito.startswith("mailto:rh@lojaexemplo.com.br?subject=Analista%20de%20Dados")
    zap = pg.get_by_role("link", name="Mandar mensagem no WhatsApp").get_attribute("href")
    assert zap.startswith("https://wa.me/5598981234567?text=")
    assert pg.locator(".folha .etapa").count() == 5  # sem link nem plataforma: não precisa de conta
    assert violacoes(pg) == []
    assert erros == []


def test_curriculo_e_carta_em_word(pagina, tmp_path):
    import zipfile

    pg, erros = pagina
    comparar(pg)
    pg.click("#barra-candidatar")
    with pg.expect_download() as baixado:
        pg.locator(".folha").get_by_role("button", name="Baixar em Word").click()
    cv = tmp_path / "cv.docx"
    baixado.value.save_as(cv)
    assert baixado.value.suggested_filename.endswith(".docx")
    with zipfile.ZipFile(cv) as z:
        assert z.testzip() is None
        assert "Maria Exemplo" in z.read("word/document.xml").decode("utf-8")
    with pg.expect_download() as baixado:
        pg.get_by_role("button", name="Baixar a carta em Word").click()
    carta = tmp_path / "carta.docx"
    baixado.value.save_as(carta)
    with zipfile.ZipFile(carta) as z:
        assert "Prezada equipe de recrutamento" in z.read("word/document.xml").decode("utf-8")
    assert erros == []


def test_carta_no_corpo_do_email_quando_a_vaga_pede(pagina):
    from urllib.parse import unquote

    pg, erros = pagina
    pg.fill("#curriculo", CV)
    pg.fill("#vaga", VAGA + "\nEnvie currículo e carta de apresentação para rh@lojaexemplo.com.br")
    pg.click("#analisar")
    pg.wait_for_selector("#tela-resultado:not([hidden])")
    pg.click("#barra-candidatar")
    caixa = pg.get_by_role("checkbox", name="Mandar a carta de apresentação no corpo do e-mail (a vaga pede carta)")
    assert caixa.is_checked()
    corpo = unquote(pg.get_by_role("link", name="Abrir e-mail já escrito").get_attribute("href"))
    assert "Prezada equipe de recrutamento" in corpo and "Atenciosamente" in corpo
    caixa.uncheck()
    corpo = unquote(pg.get_by_role("link", name="Abrir e-mail já escrito").get_attribute("href"))
    assert "Prezada equipe" not in corpo
    assert violacoes(pg) == []
    assert erros == []


def test_curriculo_por_foto_le_o_texto(pagina):
    pg, erros = pagina
    # Leitor de imagem simulado: nos testes não há internet para baixar o Tesseract.
    pg.evaluate("""() => { window.Tesseract = { createWorker: async (_l, _o, opcoes) => ({
        recognize: async () => { opcoes.logger({ status: 'recognizing text', progress: 0.5 });
          return { data: { text: 'Maria Exemplo\\n|\\nExperiência\\n- Atendi clientes no caixa e fiz a reposição de mercadorias\\nFormação\\nEnsino médio completo' } }; },
        terminate: async () => {} }) }; }""")
    png = bytes.fromhex("89504e470d0a1a0a0000000d4948445200000001000000010806000000" "1f15c4890000000d49444154789c6300010000050001" "0d0a2db40000000049454e44ae426082")
    pg.set_input_files("#arquivo", files=[{"name": "curriculo-foto.png", "mimeType": "image/png", "buffer": png}])
    pg.wait_for_function("document.querySelector('#curriculo').value.includes('reposição de mercadorias')")
    assert "\n|\n" not in pg.input_value("#curriculo")
    assert "era uma imagem" in pg.inner_text("#estado-arquivo")
    assert erros == []


def test_tenho_essa_experiencia_coloca_no_curriculo(pagina):
    pg, erros = pagina
    comparar(pg)
    antes = pg.inner_text("#pct-obr")
    linha = pg.locator("#lista-obr .item").filter(has=pg.locator(".item-nome", has_text="Estatística")).first
    linha.get_by_role("button", name="Tenho essa experiência").click()
    form = linha.locator(".form-tenho")
    assert form.get_by_label("Palavra que vai no currículo").input_value() == "Estatística"
    form.get_by_label("O que você fez").fill("calculei médias e testes de hipótese dos indicadores de vendas")
    form.get_by_label("Onde (empresa, projeto, curso ou trabalho voluntário)").fill("projeto da faculdade")
    assert violacoes(pg) == []
    form.get_by_role("button", name="Colocar no currículo").click()
    pg.wait_for_function(f"document.querySelector('#pct-obr').textContent !== {antes!r}")
    nome = pg.locator("#lista-obr .item-nome").filter(has_text="Estatística").first
    assert "✓" in nome.locator("xpath=ancestor::div[contains(@class,'item')][1]/span[contains(@class,'marcador')]").inner_text()
    cv = pg.input_value("#curriculo")
    assert "Calculei médias e testes de hipótese dos indicadores de vendas, com Estatística (projeto da faculdade)." in cv
    assert erros == []


def test_corrigir_titulos_e_formatacao_pelo_cartao_do_sistema(pagina):
    pg, erros = pagina
    # Sem seção de competências e com ícones no topo: dois pontos que os botões corrigem sozinhos.
    cv = CV.split("\nCompetências")[0] + "\n\nFormação\nBacharelado em Estatística, UFMA, 2024"
    cv = "✔ ★ ● ■ " + cv.replace("\n", " | ", 1)
    pg.fill("#curriculo", cv)
    pg.fill("#vaga", VAGA)
    pg.click("#analisar")
    pg.wait_for_selector("#tela-resultado:not([hidden])")
    cartao = pg.locator("#cartao-ats")
    assert "a aderência à vaga" in cartao.inner_text()
    nota = int(pg.inner_text("#ats-nota"))
    for botao in ["Corrigir os títulos", "Limpar a formatação"]:
        cartao.get_by_role("button", name=botao).click()
        pg.wait_for_timeout(200)
    assert int(pg.inner_text("#ats-nota")) > nota
    texto = pg.input_value("#curriculo")
    assert "✔" not in texto and " | " not in texto
    assert "\nCompetências\n" in texto
    assert erros == []


def test_primeiro_acesso_outra_cidade_e_contrato(endereco):
    with playwright.sync_playwright() as p:
        navegador = p.chromium.launch()
        contexto = navegador.new_context(viewport={"width": 390, "height": 844})
        contexto.route("**/*", lambda rota: rota.continue_() if rota.request.url.startswith("http://127.0.0.1") else rota.abort())
        pg = contexto.new_page()
        erros: list[str] = []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.goto(endereco)
        pg.wait_for_selector(".boas-vindas")
        pg.fill(".boas-vindas input", "Joana")
        pg.click(".boas-vindas >> text=Continuar")
        pg.click(".escolha >> text=Saúde")
        pg.click(".escolha >> text=Primeiro emprego")
        pg.click(".boas-vindas >> text=Continuar")
        pg.get_by_role("radio", name="Presencial ou híbrido").click()
        pg.get_by_role("radio", name="Em uma cidade").click()
        pg.select_option(".boas-vindas select", "PI")
        pg.get_by_label("Cidade onde quer trabalhar").fill("Teresina")
        pg.get_by_role("radio", name="CLT").click()
        assert violacoes(pg) == []
        pg.click(".boas-vindas >> text=Continuar")
        pg.get_by_role("button", name="Começar", exact=True).click()
        pg.click(".aba[data-tela=historico]")
        assert pg.input_value("#busca-termo") == "técnico de enfermagem sem experiência"
        assert pg.input_value("#busca-cidade") == "Teresina"
        pg.click(".aba[data-tela=ajustes]")
        assert "Teresina-PI" in pg.inner_text("#perfil-resumo") and "CLT" in pg.inner_text("#perfil-resumo")
        assert erros == []
        navegador.close()


def test_ajuste_com_ia_mostra_tempo_cancela_e_tenta_de_novo(pagina):
    pg, erros = pagina
    # Chave de teste e IA que nunca responde (como quando a conexão trava).
    pg.evaluate("""() => {
      localStorage.setItem('vxc.ajustes', JSON.stringify({ perfil: { pulou: true }, provedor: 'gemini', iaAtiva: true, chaves: { gemini: 'teste' } }));
      window.__ia = 'trava';
      const original = window.fetch;
      window.fetch = (url, op) => {
        if (!String(url).includes('googleapis')) return original(url, op);
        if (window.__ia === 'limite') return Promise.resolve(new Response('{}', { status: 429 }));
        return new Promise((_ok, falha) => op.signal.addEventListener('abort', () => falha(new DOMException('parado', 'AbortError'))));
      };
    }""")
    comparar(pg)
    pg.click("#barra-ajustar")
    folha = pg.locator(".folha")
    folha.get_by_role("button", name="Ajustar agora").click()
    pg.wait_for_function("document.querySelector('.ajustando [role=status]')?.textContent.match(/[1-9] s/)")
    assert folha.locator("progress").count() == 1
    folha.get_by_role("button", name="Cancelar").click()
    folha.get_by_role("button", name="Ajustar agora").wait_for()
    assert folha.get_by_role("button", name="Voltar para a candidatura").count() == 1
    pg.evaluate("window.__ia = 'limite'")
    folha.get_by_role("button", name="Ajustar agora").click()
    folha.get_by_role("button", name="Tentar de novo").wait_for()
    assert "Limite da IA atingido" in folha.inner_text()
    assert violacoes(pg) == []
    assert erros == []


def test_vaga_da_inhire_sem_conta(pagina):
    pg, erros = pagina
    pg.fill("#curriculo", CV)
    pg.fill("#vaga", VAGA)
    pg.fill("#link", "https://v360.inhire.app/vagas/8cf1fe6b-9f92-4ad6-ae82-d9fa12b5e70c/estagio-em-suporte")
    pg.click("#analisar")
    pg.wait_for_selector("#tela-resultado:not([hidden])")
    assert pg.inner_text("#ats-nome") == "InHire"
    pg.click("#barra-candidatar")
    folha = pg.locator(".folha")
    assert "Inscrição na InHire (sem conta)" in folha.inner_text()
    assert folha.get_by_role("link", name="Abrir a vaga para se candidatar").get_attribute("href").startswith("https://v360.inhire.app/vagas/")
    assert folha.get_by_role("link", name="Entrar na InHire").count() == 0
    assert erros == []


def test_montar_curriculo_por_partes(pagina):
    pg, erros = pagina
    pg.click("#cartao-montar summary")
    caixa = pg.locator("#montar-campos")
    caixa.get_by_label("Nome completo").fill("Joana Lima")
    caixa.get_by_label("Cidade e estado").fill("São Luís-MA")
    caixa.get_by_label("E-mail").fill("joana@email.com")
    caixa.get_by_label("Cargo ou função").fill("Vendedora")
    caixa.get_by_label("Empresa ou lugar").fill("Loja Centro")
    caixa.get_by_label("O que você fazia (uma coisa por linha)").fill("atendi clientes no caixa\norganizei o estoque")
    caixa.get_by_role("button", name="+ Outra experiência").click()
    assert caixa.get_by_label("Cargo ou função").count() == 2
    caixa.get_by_label("Curso ou escolaridade").fill("Ensino médio completo")
    caixa.get_by_label("Competências (separe por vírgula)").fill("atendimento ao cliente, Excel")
    assert violacoes(pg) == []
    caixa.get_by_role("button", name="Montar o currículo").click()
    texto = pg.input_value("#curriculo")
    assert texto.startswith("Joana Lima\nSão Luís-MA · joana@email.com")
    assert "Experiência profissional\nVendedora · Loja Centro\n- Atendi clientes no caixa" in texto
    assert pg.input_value("#cv-nome") == "Currículo de Joana"
    pg.reload()
    pg.wait_for_timeout(400)
    pg.click("#cartao-montar summary")
    assert pg.locator("#montar-campos").get_by_label("Nome completo").input_value() == "Joana Lima"
    assert erros == []


def test_pergunta_se_a_empresa_respondeu(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.evaluate("""() => { const h = JSON.parse(localStorage.getItem('vxc.historico'));
      h[0].status = 'candidatei'; h[0].candidatouEm = '2026-01-02'; localStorage.setItem('vxc.historico', JSON.stringify(h)); }""")
    pg.reload()
    pg.wait_for_timeout(400)
    pg.click(".aba[data-tela=historico]")
    caixa = pg.locator("#retornos")
    assert "A empresa respondeu?" in caixa.inner_text()
    assert violacoes(pg) == []
    caixa.get_by_role("button", name="Me chamaram para entrevista").click()
    assert caixa.is_hidden()
    status = pg.evaluate("JSON.parse(localStorage.getItem('vxc.historico'))[0].status")
    assert status == "entrevista"
    assert erros == []


def test_favorito_manda_a_vaga_para_o_app(pagina):
    pg, erros = pagina
    pg.click(".aba[data-tela=ajustes]")
    codigo = pg.get_attribute("#favorito", "href")
    assert codigo.startswith("javascript:") and "#text=" in codigo
    # O que o favorito abre: o app com a vaga depois do #.
    from urllib.parse import quote
    pg.evaluate(f"location.hash = 'text=' + {quote(VAGA)!r} + '&url=' + encodeURIComponent('https://empresa.gupy.io/jobs/1')")
    pg.wait_for_function("document.querySelector('#vaga').value.includes('Requisitos')")
    assert pg.input_value("#link") == "https://empresa.gupy.io/jobs/1"
    assert pg.locator("#tela-comparar").is_visible()
    assert pg.locator("#dica-iphone").is_hidden()
    assert erros == []


def test_texto_para_o_perfil_da_gupy(pagina):
    pg, erros = pagina
    pg.fill("#curriculo", CV)
    pg.fill("#vaga", VAGA)
    pg.fill("#link", "https://empresa.gupy.io/jobs/123")
    pg.click("#analisar")
    pg.wait_for_selector("#tela-resultado:not([hidden])")
    pg.click("#barra-candidatar")
    folha = pg.locator(".folha")
    assert "confira o seu perfil na Gupy" in folha.inner_text()
    folha.get_by_role("button", name="Copiar texto para o perfil").click()
    assert erros == []


def test_aviso_de_vagas_novas_pelo_ntfy(pagina):
    pg, erros = pagina
    pg.click(".aba[data-tela=ajustes]")
    assert pg.locator("#avisos-fora").is_hidden()
    pg.context.route("**/busca-vagas.json", lambda rota: rota.fulfill(status=200, content_type="application/json", body=json.dumps({"ntfy": {"ativo": True, "topico": "vagas-do-dia-vxc"}})))
    pg.reload()
    pg.wait_for_timeout(400)
    pg.click(".aba[data-tela=ajustes]")
    pg.wait_for_selector("#avisos-fora:not([hidden])")
    assert pg.inner_text("#ntfy-topico") == "vagas-do-dia-vxc"
    assert pg.get_attribute("#ntfy-abrir", "href") == "https://ntfy.sh/vagas-do-dia-vxc"
    assert violacoes(pg) == []
    assert erros == []


def test_adicionar_habilidades_sem_ia_com_sugestao(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click("#barra-ajustar")
    folha = pg.locator(".folha")
    assert "Adicionar habilidades" in folha.inner_text()
    item = folha.locator(".item-habilidade").filter(has_text="Estatística").first
    item.get_by_role("checkbox").check()
    item = folha.locator(".item-habilidade").filter(has_text="Estatística").first
    assert "Sugestão para o currículo" in item.inner_text()
    item.get_by_role("button", name="Usar esta frase").click()
    item = folha.locator(".item-habilidade").filter(has_text="Estatística").first
    assert item.get_by_label("O que você fez").input_value() != ""
    assert violacoes(pg) == []
    folha.get_by_role("button", name="Colocar no currículo").click()
    pg.wait_for_function("document.querySelector('#curriculo').value.includes('Estatística')")
    assert "✓" in pg.locator("#lista-obr .item-nome").filter(has_text="Estatística").first.locator("xpath=ancestor::div[contains(@class,'item')][1]/span[contains(@class,'marcador')]").inner_text()
    assert erros == []


def test_ia_pede_permissao_para_competencia_nova(pagina):
    pg, erros = pagina
    pg.evaluate("""() => {
      localStorage.setItem('vxc.ajustes', JSON.stringify({ perfil: { pulou: true }, provedor: 'gemini', chaves: { gemini: 'teste' } }));
    }""")
    comparar(pg)
    # IA ligada só agora, para a comparação não chamar a análise.
    pg.evaluate("""() => { const a = JSON.parse(localStorage.getItem('vxc.ajustes')); a.iaAtiva = true; localStorage.setItem('vxc.ajustes', JSON.stringify(a));
      const original = window.fetch;
      window.fetch = (url, op) => {
        if (!String(url).includes('googleapis')) return original(url, op);
        const cv = document.querySelector('#curriculo').value;
        const curriculo = cv.replace('Competências', 'Competências\\nSéries temporais, Docker');
        return Promise.resolve(new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ resumo: 'Analista de dados.', curriculo, mudancas: ['Ajustei'] }) }] } }] }), { status: 200 }));
      }; }""")
    pg.click("#barra-ajustar")
    folha = pg.locator(".folha")
    folha.get_by_role("button", name="Ajustar agora").click()
    folha.get_by_role("button", name="Confirmar e ver o currículo").wait_for()
    assert "Você tem?" in folha.inner_text()
    folha.get_by_role("checkbox", name="Tenho Docker").check()
    assert violacoes(pg) == []
    folha.get_by_role("button", name="Confirmar e ver o currículo").click()
    texto = folha.locator("textarea").input_value()
    assert "Docker" in texto and "Séries temporais" not in texto
    assert erros == []


def test_revisao_item_por_item_aceita_e_acrescenta_resultado(pagina):
    pg, erros = pagina
    cv = "Ana Souza\nana@email.com\nExperiência\n- Desenvolvimento de painéis de vendas em Power BI\n- Atendi 40 clientes por dia\nFormação\nAdministração"
    pg.fill("#curriculo", cv)
    pg.click("#revisar-cv")
    item = pg.locator(".item-revisao").first
    assert "Desenvolvi painéis de vendas em Power BI" in item.inner_text()
    item.locator("input").fill("reduzi o tempo do relatório semanal de 1 dia para 2 horas")
    item.get_by_role("button", name="Acrescentar resultado").click()
    texto = pg.input_value("#curriculo")
    assert "- Desenvolvi painéis de vendas em Power BI. Resultado: reduzi o tempo do relatório semanal de 1 dia para 2 horas." in texto
    assert "- Atendi 40 clientes por dia" in texto
    assert violacoes(pg) == []
    assert erros == []


def test_comparar_proposta_clt_e_pj(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click(".ferramenta[data-ferramenta=proposta]")
    painel = pg.locator("#painel-ferramenta")
    painel.get_by_label("Salário bruto por mês (R$)").fill("5000")
    painel.get_by_label("Valor da nota por mês (R$)").fill("5000")
    assert "A CLT rende" in painel.inner_text()
    painel.get_by_label("Valor da nota por mês (R$)").fill("12000")
    assert "A PJ rende" in painel.inner_text()
    assert "Para empatar com essa CLT" in painel.inner_text()
    assert violacoes(pg) == []
    assert erros == []


def test_filtro_sem_experiencia_e_curriculo_de_iniciante(pagina):
    pg, erros = pagina
    vagas = {"atualizado": "2026-12-28T09:00:00Z", "vagas": [
        {"id": "a", "titulo": "Estágio em Administração", "empresa": "Loja", "local": "São Luís", "descricao": "Excel e atendimento", "link": "https://exemplo.com/a"},
        {"id": "b", "titulo": "Analista de Dados Pleno", "empresa": "Banco", "local": "Remoto", "remoto": True, "descricao": "Python e SQL", "link": "https://exemplo.com/b"},
    ]}
    pg.context.route("**/vagas-do-dia.json", lambda rota: rota.fulfill(status=200, content_type="application/json", body=json.dumps(vagas)))
    pg.evaluate("localStorage.setItem('vxc.ajustes', JSON.stringify({ perfil: { nome: 'Ana', area: 'Administração', nivel: 'Primeiro emprego', modalidade: 'os-dois' } }))")
    pg.reload()
    pg.wait_for_timeout(400)
    comparar(pg)
    pg.click(".ferramenta[data-ferramenta=pdf]")
    assert "Modo estágio e primeiro emprego" in pg.inner_text("#painel-ferramenta")
    pg.click(".ferramenta[data-ferramenta=entrevista]")
    assert "ainda não tem experiência" in pg.inner_text("#painel-ferramenta")
    pg.click(".aba[data-tela=historico]")
    pg.wait_for_timeout(400)
    pg.locator("#dia-filtros").get_by_role("button", name="Sem experiência 1").click()
    lista = pg.inner_text("#dia-lista")
    assert "Estágio em Administração" in lista and "Analista de Dados Pleno" not in lista
    assert violacoes(pg) == []
    assert erros == []


def test_modo_so_testar_nao_salva_e_permite_salvar(pagina):
    pg, erros = pagina
    pg.check("#so-testar")
    comparar(pg)
    assert "Modo teste: nada foi salvo" in pg.inner_text("#aviso-teste")
    assert pg.evaluate("JSON.parse(localStorage.getItem('vxc.historico') || '[]').length") == 0
    assert pg.evaluate("JSON.parse(localStorage.getItem('vxc.curriculos') || '[]').length") == 0
    pg.get_by_role("button", name="Salvar esta vaga e o currículo").click()
    assert pg.evaluate("JSON.parse(localStorage.getItem('vxc.historico') || '[]').length") == 1
    assert pg.is_hidden("#aviso-teste")
    assert violacoes(pg) == []
    assert erros == []


def test_entrevista_preparo_teste_de_perfil_e_linha_do_tempo(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.locator("#status").get_by_role("radio", name="Me candidatei").click()
    linha = pg.inner_text("#linha-tempo")
    assert "Vaga salva no app" in linha and "Candidatura enviada" in linha
    pg.click(".ferramenta[data-ferramenta=entrevista]")
    painel = pg.locator("#painel-ferramenta")
    assert "Antes da entrevista" in painel.inner_text()
    assert "Preparei 2 perguntas para fazer no fim" in painel.inner_text()
    painel.locator("summary", has_text="Como você se descreve").click()
    for i in range(8):
        painel.locator(f"input[name=perfil-{i}][value=a]").check()
    assert "Sou uma pessoa" in painel.inner_text()
    assert violacoes(pg) == []
    assert erros == []


def test_formulario_copia_dados_rapidos(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click(".ferramenta[data-ferramenta=formulario]")
    chips = pg.locator(".chip-copiar")
    assert chips.count() >= 1
    rapidos = pg.inner_text(".dados-rapidos")
    assert "Nome" in rapidos and "Maria Exemplo" in rapidos and "Analista de Dados" not in rapidos
    assert pg.get_by_role("button", name="Copiar todas as respostas").is_visible()
    assert violacoes(pg) == []
    assert erros == []


def test_pdf_destaque_e_dicas_do_sistema(pagina):
    pg, erros = pagina
    pg.fill("#link", "https://acme.gupy.io/jobs/123")
    comparar(pg)
    pg.click(".ferramenta[data-ferramenta=pdf]")
    painel = pg.locator("#painel-ferramenta")
    painel.locator(".cartao-modelo", has_text="Executivo").click()
    assert "duas colunas" in pg.inner_text("#painel-ferramenta")
    assert "Como a Gupy lê o currículo" in pg.inner_text("#painel-ferramenta")
    pg.locator("#painel-ferramenta .cartao-modelo", has_text="Destaque").click()
    assert "ativo" in pg.locator("#painel-ferramenta .cartao-modelo", has_text="Destaque").get_attribute("class")
    assert "duas colunas" not in pg.inner_text("#painel-ferramenta")
    assert violacoes(pg) == []
    assert erros == []


def test_vagas_do_dia_aceita_brasil_salario_e_pedidas(pagina):
    pg, erros = pagina
    vagas = {"atualizado": "2026-12-29T09:00:00Z", "vagas": [
        {"id": "a", "titulo": "Data Analyst", "empresa": "Acme", "local": "Remoto (Anywhere in the World)", "remoto": True, "aceitaBrasil": True, "descricao": "SQL, Python and Power BI", "link": "https://exemplo.com/a", "fonte": "We Work Remotely"},
        {"id": "b", "titulo": "Data Engineer", "empresa": "Beta", "local": "Remoto (USA Only)", "remoto": True, "aceitaBrasil": False, "descricao": "Python and SQL", "link": "https://exemplo.com/b", "fonte": "We Work Remotely"},
        {"id": "c", "titulo": "Analista de Dados", "empresa": "Loja", "local": "São Luís", "descricao": "SQL e Excel. Salário: R$ 3.500,00", "link": "https://exemplo.com/c", "fonte": "Jooble"},
    ]}
    pg.context.route("**/vagas-do-dia.json", lambda rota: rota.fulfill(status=200, content_type="application/json", body=json.dumps(vagas)))
    pg.reload()
    pg.wait_for_timeout(400)
    comparar(pg)
    pg.click(".aba[data-tela=historico]")
    pg.wait_for_timeout(400)
    lista = pg.inner_text("#dia-lista").replace("\xa0", " ")
    assert "R$ 3.500" in lista
    assert "Aceita candidatos do Brasil" in lista
    pg.locator("#dia-filtros").get_by_role("button", name="Remotas que aceitam o Brasil 1").click()
    lista = pg.inner_text("#dia-lista")
    assert "Data Analyst" in lista and "Data Engineer" not in lista
    assert violacoes(pg) == []
    assert erros == []


def test_puxar_descricao_pelo_link(pagina):
    pg, erros = pagina
    texto = "Title: Auxiliar Administrativo\nURL Source: https://exemplo.com/vaga/1\nMarkdown Content:\n# Auxiliar Administrativo\n## Requisitos\n* Excel\n* Atendimento ao cliente\n" + "Rotinas de escritório, arquivo e organização de documentos. " * 8
    pg.context.route("https://r.jina.ai/**", lambda rota: rota.fulfill(status=200, content_type="text/plain", body=texto, headers={"Access-Control-Allow-Origin": "*"}))
    pg.fill("#link", "https://exemplo.com/vaga/1")
    pg.locator("#link").dispatch_event("change")
    pg.wait_for_function("document.querySelector('#vaga').value.includes('Requisitos')", timeout=5000)
    assert pg.input_value("#vaga").startswith("Auxiliar Administrativo")
    assert "Descrição puxada do link" in pg.inner_text("#puxar-status")
    pg.context.route("https://r.jina.ai/**", lambda rota: rota.fulfill(status=200, content_type="text/plain", body="Title: LinkedIn\nMarkdown Content:\nSign in to view", headers={"Access-Control-Allow-Origin": "*"}))
    pg.fill("#vaga", "")
    pg.fill("#link", "https://www.linkedin.com/jobs/view/2")
    pg.click("#puxar-link")
    pg.wait_for_function("document.querySelector('#puxar-status').textContent.includes('login')", timeout=5000)
    assert pg.input_value("#vaga") == ""
    assert violacoes(pg) == []
    assert erros == []


def test_botoes_de_tipo_mostram_onde_procurar_sem_termo(pagina):
    pg, erros = pagina
    pg.evaluate("localStorage.setItem('vxc.ajustes', JSON.stringify({ perfil: { nome: 'Ana', area: 'Administrativo', nivel: 'Júnior', modalidade: 'os-dois', cidade: 'São Luís', uf: 'MA' } }))")
    pg.reload()
    pg.wait_for_timeout(400)
    pg.click(".aba[data-tela=historico]")
    pg.locator("#busca-contrato").get_by_role("radio", name="Freelance").click()
    sites = pg.inner_text("#busca-sites")
    assert "assistente administrativo" in sites
    assert sites.index("99Freelas") < sites.index("Gupy")
    pg.locator("#busca-contrato").get_by_role("radio", name="Estágio").click()
    assert pg.inner_text("#busca-sites").index("CIEE") < pg.inner_text("#busca-sites").index("Gupy")
    assert violacoes(pg) == []
    assert erros == []


def test_aviso_abre_direto_na_vaga(pagina):
    pg, erros = pagina
    vagas = {"atualizado": "2026-12-29T09:00:00Z", "vagas": [
        {"id": f"v{i}", "titulo": f"Vaga número {i}", "empresa": "Empresa", "local": "São Luís", "descricao": "Excel e atendimento", "link": f"https://exemplo.com/{i}", "fonte": "Jooble"} for i in range(15)
    ]}
    pg.context.route("**/vagas-do-dia.json", lambda rota: rota.fulfill(status=200, content_type="application/json", body=json.dumps(vagas)))
    comparar(pg)
    pg.goto(pg.url.split("?")[0] + "?vaga=v13")
    pg.wait_for_selector(".vaga-dia.destacada", timeout=5000)
    assert "Vaga número 13" in pg.inner_text(".vaga-dia.destacada")
    assert "?vaga" not in pg.url
    assert violacoes(pg) == []
    assert erros == []


def test_enviar_no_whatsapp_aparece_no_candidatar(pagina):
    pg, erros = pagina
    comparar(pg)
    pg.click("#candidatar")
    assert pg.get_by_role("button", name="Enviar no WhatsApp").first.is_visible()
    assert violacoes(pg) == []
    assert erros == []
