import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { padronizarTitulos, limparFormatacao, inserirResumo, linhaDeExperiencia, adicionarCompetencia, buscaDoPerfil, AREAS } from "../candidatura.js";
import { verificarCurriculoATS, SIMBOLOS } from "../ats.js";
import { Comparador } from "../motor.js";

const raiz = new URL("../../", import.meta.url);
const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));
const CV = `Ana Souza
ana@email.com | (98) 98888-7777 | linkedin.com/in/ana

HISTÓRICO PROFISSIONAL
Loja Centro, vendedora, 2023 a 2025
- Atendi clientes e organizei o estoque

ESCOLARIDADE
Ensino médio completo, 2022

HABILIDADES
Excel, atendimento ao cliente`;

const achou = (texto, titulo) => verificarCurriculoATS(texto).itens.find((i) => i.titulo === titulo);

test("títulos parecidos contam e o detalhe mostra os títulos que o app leu", () => {
  assert.equal(achou(CV, "Títulos das seções").ok, true);
  const semExp = "Ana\nana@email.com\n\nATUAÇÃO NA LOJA\n- vendas\n\nFormação\nMédio";
  const item = achou(semExp, "Títulos das seções");
  assert.equal(item.ok, false);
  assert.equal(item.id, "secoes");
  assert.match(item.detalhe, /Títulos que o app leu: ATUAÇÃO NA LOJA, Formação/);
});

test("corrigir títulos troca por nomes que os sistemas reconhecem e cria Competências se faltar", () => {
  const r = padronizarTitulos(CV, comp);
  assert.match(r.texto, /^Experiência profissional$/m);
  assert.match(r.texto, /^Formação$/m);
  assert.match(r.texto, /^Competências$/m);
  assert.deepEqual(r.trocas.map(([, para]) => para), ["Experiência profissional", "Formação", "Competências"]);
  const semComp = padronizarTitulos("Ana\n\nExperiência\n- Atendi clientes no caixa com Excel", comp);
  assert.match(semComp.texto, /\nCompetências\n.*Excel/);
  // Linha de texto comum não vira título.
  assert.equal(padronizarTitulos("Ana\nTenho habilidades em vendas.", comp).texto.split("\n")[1], "Tenho habilidades em vendas.");
});

test("limpar formatação tira ícones e troca barras por pontos", () => {
  const t = limparFormatacao("✔ Ana Souza\n📧 ana@email.com | (98) 98888-7777 | São Luís", SIMBOLOS);
  assert.equal(t, "Ana Souza\nana@email.com · (98) 98888-7777 · São Luís");
});

test("resumo entra depois do nome e dos contatos", () => {
  const t = inserirResumo(CV, "Vendedora com experiência em atendimento.");
  const linhas = t.split("\n");
  assert.equal(linhas.indexOf("Resumo profissional"), 3);
  assert.equal(linhas[4], "Vendedora com experiência em atendimento.");
  assert.ok(linhas.indexOf("HISTÓRICO PROFISSIONAL") > 4);
});

test("experiência contada vira linha com a palavra da vaga e entra nas competências", () => {
  assert.equal(linhaDeExperiencia({ termo: "Django", oQueFez: "desenvolvi o cadastro de alunos", onde: "projeto da faculdade" }), "Desenvolvi o cadastro de alunos, com Django (projeto da faculdade).");
  assert.equal(linhaDeExperiencia({ termo: "Django", oQueFez: "criei APIs em Django." }), "Criei APIs em Django.");
  assert.equal(linhaDeExperiencia({ termo: "Django", oQueFez: "  " }), "");
  assert.match(adicionarCompetencia(CV, "Django"), /^Excel, atendimento ao cliente, Django$/m);
  assert.match(adicionarCompetencia("Ana\n\nCompetências\nPython · SQL\n\nFormação\nUFMA", "Django"), /^Python · SQL · Django$/m);
  assert.match(adicionarCompetencia("Ana\n\nExperiência\n- vendas", "Django"), /\n\nCompetências\nDjango$/);
  const antes = comp.comparar("Requisitos:\n- Django", "Ana\nPython").coberturaObrigatoria;
  const depois = comp.comparar("Requisitos:\n- Django", adicionarCompetencia("Ana\nPython", "Django")).coberturaObrigatoria;
  assert.ok(depois > antes);
});

test("perfil: presencial em outra cidade, no estado ou no Brasil, e tipo de contrato", () => {
  assert.deepEqual(buscaDoPerfil({ area: "Saúde", nivel: "", modalidade: "presencial", ondePresencial: "cidade", uf: "PI", cidade: "Teresina", contrato: "CLT" }),
    { termo: "técnico de enfermagem", onde: "local", uf: "PI", cidade: "Teresina", contrato: "CLT" });
  assert.deepEqual(buscaDoPerfil({ area: "Comércio", modalidade: "presencial", ondePresencial: "estado", uf: "MA", cidade: "São Luís" }),
    { termo: "vendedor", onde: "local", uf: "MA", cidade: "", contrato: "" });
  assert.equal(buscaDoPerfil({ area: "Logística", modalidade: "os-dois", ondePresencial: "brasil", uf: "MA" }).onde, "brasil");
  assert.equal(buscaDoPerfil({ area: "Desenvolvimento", contrato: "Freelance" }).contrato, "Freelance");
  assert.equal(buscaDoPerfil({ area: "Desenvolvimento", contrato: "Qualquer" }).contrato, "");
  assert.equal(buscaDoPerfil({ area: "Comércio", nivel: "Primeiro emprego" }).termo, "vendedor sem experiência");
  assert.ok(Object.keys(AREAS).length >= 18, "áreas além de tecnologia");
});

import { contaDaPlataforma } from "../ats.js";
test("InHire: inscrição pela vaga, sem conta de candidato", () => {
  const c = contaDaPlataforma("InHire");
  assert.equal(c.entrar, null);
  assert.match(c.passo, /não precisa criar conta/);
  assert.match(c.passo, /WhatsApp/);
});

import { montarCurriculoDeCampos, retornosPendentes, textoParaPerfil } from "../candidatura.js";
test("currículo montado por partes sai com títulos reconhecidos e passa na checagem de seções", () => {
  const t = montarCurriculoDeCampos({
    nome: "Joana Lima", cidade: "São Luís-MA", telefone: "(98) 98888-1111", email: "joana@email.com",
    objetivo: "Técnica de enfermagem em busca do primeiro emprego.",
    experiencias: [{ cargo: "Estágio em enfermagem", empresa: "Hospital Exemplo", inicio: "02/2025", fim: "12/2025", atividades: "aferi sinais vitais\n- fiz coleta de sangue" }, { cargo: "", empresa: "" }],
    formacoes: [{ curso: "Técnico em Enfermagem", instituicao: "IEMA", conclusao: "2025" }],
    cursos: "Primeiros socorros (20h)", competencias: "atendimento humanizado, sinais vitais; coleta de sangue", idiomas: "Português nativo",
  });
  assert.match(t, /^Joana Lima\nSão Luís-MA · \(98\) 98888-1111 · joana@email.com\n\nResumo profissional\n/);
  assert.match(t, /Experiência profissional\nEstágio em enfermagem · Hospital Exemplo \(02\/2025 a 12\/2025\)\n- Aferi sinais vitais\n- Fiz coleta de sangue/);
  assert.match(t, /Competências\natendimento humanizado · sinais vitais · coleta de sangue/);
  const ats = verificarCurriculoATS(t);
  assert.equal(ats.itens.find((i) => i.id === "secoes").ok, true);
  assert.ok(comp.encontrar(t).has("Coleta de exames"));
  assert.equal(montarCurriculoDeCampos({ nome: "Ana", experiencias: [{ cargo: "Vendedora", inicio: "2024" }] }), "Ana\n\nExperiência profissional\nVendedora (2024 a atual)");
});

test("pergunta do retorno: só candidaturas com 15 dias ou mais, sem resposta e sem pergunta recente", () => {
  const hoje = new Date("2026-12-28T12:00:00");
  const h = [
    { id: 1, status: "candidatei", candidatouEm: "2026-12-10" },
    { id: 2, status: "candidatei", candidatouEm: "2026-12-20" },
    { id: 3, status: "entrevista", candidatouEm: "2026-12-01" },
    { id: 4, status: "candidatei", candidatouEm: "2026-11-01", perguntouRetorno: "2026-12-20" },
    { id: 5, status: "candidatei", candidatouEm: "2026-11-01", perguntouRetorno: "2026-12-01" },
  ];
  assert.deepEqual(retornosPendentes(h, hoje).map((x) => x.id), [1, 5]);
});

test("texto para o perfil das plataformas", () => {
  assert.equal(textoParaPerfil({ resumo: "Analista de dados.", pedidas: ["SQL", "Python"], outras: ["Python", "Excel"] }), "Analista de dados.\n\nCompetências: SQL, Python, Excel");
  assert.equal(textoParaPerfil({ pedidas: [] }), "");
});

import { tirarCompetencias, agruparFaltando } from "../candidatura.js";
import { ajustarCurriculoComIA } from "../ia.js";
test("tira só as competências que a pessoa não tem: item da lista ou a linha da frase", () => {
  const t = "Ana\n\nCompetências\nPython · Séries temporais · SQL\nFerramentas: Excel, Docker, Git\n\nExperiência\n- Previ vendas com séries temporais em Python\n- Fiz consultas em SQL";
  const r = tirarCompetencias(t, ["Séries temporais", "Docker"], comp);
  assert.match(r, /^Python · SQL$/m);
  assert.match(r, /^Ferramentas: Excel, Git$/m);
  assert.doesNotMatch(r, /séries temporais/i);
  assert.match(r, /- Fiz consultas em SQL/);
  assert.equal(tirarCompetencias(t, [], comp), t);
});

test("faltando agrupado por área, com as comportamentais por último", () => {
  const g = agruparFaltando(["Comunicação", "Django e FastAPI", "Docker", "Estatística"], comp);
  assert.equal(g.at(-1).area, "Comportamentais");
  assert.deepEqual(g.find((x) => x.area === "Ferramentas").itens.sort(), ["Django e FastAPI", "Docker"].sort());
});

test("linha de experiência com o resultado contado pela pessoa", () => {
  assert.equal(linhaDeExperiencia({ termo: "Power BI", oQueFez: "criei o painel de matrículas em Power BI", onde: "UFMA", resultado: "Reduziu de 3 dias para 2 horas o relatório" }),
    "Criei o painel de matrículas em Power BI (UFMA). Resultado: reduziu de 3 dias para 2 horas o relatório.");
});

test("ajuste com IA aceita números e competências que a pessoa confirmou", async () => {
  const original = globalThis.fetch;
  const cv = "Ana Souza\nana@email.com\n\nResumo\nAnalista de dados com Python e SQL.\n\nExperiência\nEstágio em Dados (2025 a 2026)\n- Fiz consultas em SQL e análises em Python para a área comercial";
  let pedido = "";
  globalThis.fetch = async (_u, op) => {
    pedido = JSON.parse(op.body).contents[0].parts[0].text;
    const curriculo = `${cv}\n- Construí painel em Power BI que reduziu de 3 dias para 2 horas o relatório\n\nCompetências\nPython · SQL · Power BI`;
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ resumo: "Analista de dados.", curriculo, mudancas: ["x"] }) }] } }] }) };
  };
  try {
    const r = await ajustarCurriculoComIA({ provedor: "gemini", chave: "x", curriculo: cv, vaga: "Power BI", atendidos: ["Python"], faltando: ["Power BI", "Docker"],
      confirmadas: [{ nome: "Power BI", termo: "Power BI", onde: "estágio", fez: "construí painel", resultado: "reduziu de 3 dias para 2 horas o relatório" }] });
    assert.match(r.texto, /2 horas/);
    assert.match(pedido, /confirmou que também tem/);
    assert.match(pedido, /NÃO coloque o que falta e a pessoa não confirmou \(Docker\)/);
  } finally {
    globalThis.fetch = original;
  }
});

import { linksBusca } from "../textos.js";
test("estágio e jovem aprendiz: CIEE, IEL, Super Estágios, Nube, Senac e Sistema S", () => {
  const sites = (contrato) => linksBusca("administração", { onde: "local", uf: "MA", cidade: "São Luís", contrato }).map((l) => l.site);
  assert.ok(["CIEE", "IEL Carreiras", "Super Estágios", "Nube"].every((s) => sites("Estágio").includes(s)));
  assert.ok(["CIEE", "Senac", "Senai e Sesc"].every((s) => sites("Jovem aprendiz").includes(s)));
  assert.ok(!sites("CLT").includes("IEL Carreiras"));
  const seletivo = linksBusca("administração", { onde: "local", uf: "MA", cidade: "São Luís", contrato: "Processo seletivo" });
  assert.match(decodeURIComponent(seletivo.find((l) => l.site === "Senac, Senai, Sesc e IEL").url), /Senac OR Senai OR Sesc OR Sesi OR IEL/);
  assert.equal(detectarATSlocal("https://www.ielcarreiras.com.br/vaga/123"), "IEL");
  assert.equal(detectarATSlocal("https://www.superestagios.com.br/index/vaga.php?id=1"), "Super Estágios");
  assert.equal(detectarATSlocal("https://www.ma.senac.br/processo-seletivo"), "Senac");
});
import { detectarATS as detectarATSlocal0 } from "../ats.js";
function detectarATSlocal(link) { return detectarATSlocal0(link).nome; }

test("Maranhão: SINE pela SETRES, FAPEMA e SECTI nas bolsas, Agiel no estágio", () => {
  const sites = (contrato, uf = "MA") => linksBusca("dados", { onde: "local", uf, cidade: "São Luís", contrato }).map((l) => l.site);
  assert.ok(sites("CLT").includes("SINE-MA (SETRES)"));
  assert.ok(!sites("CLT", "PI").includes("SINE-MA (SETRES)"));
  assert.ok(sites("Estágio").includes("Agiel"));
  assert.ok(["FAPEMA", "SECTI-MA"].every((s) => sites("Bolsa").includes(s)));
  assert.ok(!linksBusca("dados", { onde: "local", uf: "SP", cidade: "Campinas", contrato: "Bolsa" }).some((l) => l.site === "FAPEMA"));
  assert.equal(detectarATSlocal("https://patronage.fapema.br/edital/1"), "FAPEMA");
  assert.equal(detectarATSlocal("https://www.agiel.com.br/site/vagas/123"), "Agiel");
});

test("Radar Vagas SLZ nas buscas do Maranhão e na detecção da vaga", () => {
  const sites = (contrato, uf = "MA") => linksBusca("vendas", { onde: "local", uf, cidade: "São Luís", contrato }).map((l) => l.site);
  assert.ok(sites("CLT").includes("Radar Vagas SLZ"));
  assert.ok(!sites("CLT", "CE").includes("Radar Vagas SLZ"));
  assert.ok(sites("Concurso público").includes("Radar Vagas SLZ (avisos)"));
  assert.equal(detectarATSlocal("https://radarvagasslz.app/vagas/analista-de-projetos-v360-089425"), "Radar Vagas SLZ");
});

test("Empregare e Sicoob", () => {
  assert.ok(linksBusca("caixa", { onde: "local", uf: "MA", cidade: "São Luís" }).some((l) => l.site === "Empregare (Sicoob e outras)"));
  assert.equal(detectarATSlocal("https://sicoob.empregare.com/pt-br/vaga-caixa_192302"), "Empregare");
});
