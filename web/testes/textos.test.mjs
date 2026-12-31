import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Comparador } from "../motor.js";
import { nomeDoCurriculo, montarMensagem, montarCarta, perguntasEntrevista, agregarMercado, linksBusca, separarSecoes, montarCurriculoAjustado } from "../textos.js";

const raiz = new URL("../../", import.meta.url);
const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));
const vaga = readFileSync(new URL("exemplos/vaga_analista_dados.txt", raiz), "utf8");
const cv = readFileSync(new URL("exemplos/curriculo_exemplo.txt", raiz), "utf8");
const r = comp.comparar(vaga, cv);

test("nome vem da primeira linha do currículo", () => {
  assert.equal(nomeDoCurriculo(cv), "Maria Exemplo");
  assert.equal(nomeDoCurriculo("maria@email.com\nResumo"), "");
});

test("mensagem e carta citam só competências que o currículo tem", () => {
  const m = montarMensagem({ titulo: "Analista de Dados", nome: "Maria Exemplo", resultado: r, comparador: comp });
  assert.match(m, /Python, SQL, pandas e Power BI/);
  assert.ok(!m.includes("Estatística"));
  const c = montarCarta({ titulo: "Analista de Dados", nome: "Maria Exemplo", resumo: "", resultado: r, comparador: comp });
  assert.match(c, /Estou estudando Estatística e Storytelling com dados/);
  assert.ok(c.endsWith("Atenciosamente,\nMaria Exemplo"));
});

test("perguntas de entrevista saem dos requisitos", () => {
  const q = perguntasEntrevista({ titulo: "Analista de Dados", resultado: r, comparador: comp }).map((x) => x.pergunta);
  assert.ok(q.includes("Conte uma situação em que você usou Python."));
  assert.ok(q.includes("A vaga pede Estatística. Qual é a sua experiência com isso?"));
  assert.equal(q[q.length - 1], "Você tem alguma pergunta para nós?");
});

test("painel do mercado soma as vagas e prioriza o que mais falta", () => {
  const outra = comp.comparar("Requisitos\n- SQL\n- Estatística\n- Docker", cv);
  const m = agregarMercado([{ vaga, resultado: r }, { vaga: "x", resultado: outra }, { vaga, resultado: r }]);
  assert.equal(m.total, 2);
  const sql = m.itens.find((i) => i.nome === "SQL");
  assert.deepEqual([sql.vagas, sql.atendido, sql.pctVagas], [2, 2, 100]);
  assert.equal(m.prioridades[0].nome, "Estatística");
  assert.equal(m.prioridades[0].faltaEm, 2);
  assert.equal(m.media, Math.round((r.coberturaObrigatoria + outra.coberturaObrigatoria) / 2));
});

test("links de busca já preenchidos", () => {
  const l = linksBusca("analista de dados", { onde: "remoto" });
  assert.equal(l[0].url, "https://portal.gupy.io/job-search/term=analista%20de%20dados");
  assert.match(l[1].url, /f_WT=2/);
  assert.match(linksBusca("dados", { onde: "local", uf: "MA", cidade: "São Luís" })[2].url, /l=S%C3%A3o%20Lu%C3%ADs%2C%20MA/);
});

test("currículo ajustado: resumo novo, competências da vaga primeiro, resto igual", () => {
  const s = separarSecoes(cv);
  assert.deepEqual(s.secoes.map((x) => x.titulo), ["Resumo", "Experiência", "Projetos", "Competências"]);
  const a = montarCurriculoAjustado({ texto: cv, resumo: "Resumo novo.", resultado: r, comparador: comp });
  assert.equal(a.nome, "Maria Exemplo");
  assert.equal(a.subtitulo, "Analista de Dados");
  assert.deepEqual(a.secoes.map((x) => x.titulo), ["Resumo profissional", "Competências", "Experiência", "Projetos"]);
  assert.ok(a.secoes[1].linhas[0].startsWith("Python · SQL · pandas · Power BI · Git"));
  assert.deepEqual(a.secoes[2].linhas, s.secoes[1].linhas);
});

test("busca por tipo de contrato e localidade", () => {
  const est = linksBusca("dados", { onde: "local", uf: "MA", cidade: "São Luís", contrato: "Estágio" });
  // No estágio, os agentes de estágio vêm primeiro; depois as plataformas gerais.
  assert.equal(est[0].site, "CIEE");
  assert.equal(est.find((l) => l.site === "Gupy").url, "https://portal.gupy.io/job-search/term=dados%20est%C3%A1gio%20S%C3%A3o%20Lu%C3%ADs");
  assert.match(est.find((l) => l.site === "LinkedIn").url, /location=S%C3%A3o%20Lu%C3%ADs%2C%20MA&f_JT=I$/);
  const br = linksBusca("analista de dados", { onde: "brasil", contrato: "CLT" });
  assert.match(br[1].url, /location=Brasil&f_JT=F$/);
  assert.match(br[3].url, /analista%20de%20dados%20CLT%20Brasil/);
  const free = linksBusca("power bi", { contrato: "Freelance" });
  assert.deepEqual(free.slice(0, 2).map((l) => l.site), ["99Freelas", "Workana"]);
  assert.match(linksBusca("dados", { onde: "local", uf: "PI" })[2].url, /l=Piau%C3%AD$/);
});

test("busca de concursos, seletivos, mestrado e bolsas vai para editais", async () => {
  const { linksBusca } = await import("../textos.js");
  const c = linksBusca("administração", { contrato: "Concurso público", onde: "local", uf: "MA", escolaridade: "medio", ano: 2027 });
  assert.deepEqual(c.map((l) => l.site), ["Google", "Google Notícias", "PCI Concursos", "Radar Vagas SLZ (avisos)"]);
  assert.match(decodeURIComponent(c[0].url), /concurso público administração nível médio Maranhão inscrições abertas 2027/);
  const m = linksBusca("ciência da computação", { contrato: "Mestrado ou doutorado", onde: "remoto", ano: 2027 });
  assert.match(decodeURIComponent(m[1].url), /seleção mestrado ciência da computação online edital/);
  assert.equal(m[2].site, "Editais em PDF");
  const e = linksBusca("dados", { contrato: "Estágio", escolaridade: "tecnico" });
  assert.match(decodeURIComponent(e.find((l) => l.site === "Gupy").url), /dados nível técnico estágio/);
});

test("botões para InfoJobs, Vagas.com, Catho e Remotar", async () => {
  const { linksBusca } = await import("../textos.js");
  const remoto = linksBusca("analista de dados", { onde: "remoto" }).map((l) => l.site);
  assert.deepEqual(remoto.slice(4), ["InfoJobs", "Vagas.com", "Catho", "Empregare (Sicoob e outras)", "Remotar"]);
  const local = linksBusca("Analista de Dados Júnior", { onde: "local", uf: "MA", cidade: "São Luís" });
  assert.equal(local.find((l) => l.site === "Vagas.com").url, "https://www.vagas.com.br/vagas-de-analista-de-dados-junior");
  assert.match(decodeURIComponent(local.find((l) => l.site === "InfoJobs").url), /site:infojobs\.com\.br Analista de Dados Júnior São Luís, MA/);
  assert.ok(!local.some((l) => l.site === "Remotar"));
});
