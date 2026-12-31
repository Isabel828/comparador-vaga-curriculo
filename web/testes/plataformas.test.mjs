import { test } from "node:test";
import assert from "node:assert/strict";
import { linhaDoTempo } from "../candidatura.js";
import { preparoEntrevista } from "../textos.js";

test("linha do tempo com o que aconteceu e o próximo passo", () => {
  const reg = { data: "2026-12-01T10:00:00Z", docs: { curriculo: "2026-12-02", modelo: "Destaque" }, candidatouEm: "2026-12-02", status: "entrevista",
    etapas: [{ status: "salva", data: "2026-12-01" }, { status: "candidatei", data: "2026-12-02" }, { status: "entrevista", data: "2026-12-10" }], entrevista: "2026-12-30", retorno: "2026-12-09" };
  const l = linhaDoTempo(reg, "2026-12-29");
  assert.deepEqual(l.map((i) => i.texto), ["Vaga salva no app", "Currículo ajustado gerado (Destaque)", "Candidatura enviada", "Chamada para entrevista", "Entrevista marcada"]);
  assert.equal(l.at(-1).feito, false);
  const nova = linhaDoTempo({ data: "2026-12-29T09:00:00Z", status: "salva" }, "2026-12-29");
  assert.equal(nova.at(-1).texto, "Próximo passo: enviar a candidatura");
});

test("antes da entrevista: pesquisa da empresa, checklist e perguntas", () => {
  const p = preparoEntrevista({ empresa: "V360", cargo: "Analista de Projetos" });
  assert.deepEqual(p.links.map((l) => l.site), ["Site da empresa", "LinkedIn da empresa", "Glassdoor", "Reclame Aqui", "Notícias recentes"]);
  assert.match(decodeURIComponent(p.links[2].url), /site:glassdoor\.com\.br V360 entrevista/);
  assert.ok(p.checklist.some((c) => /a V360 faz/.test(c)));
  assert.match(p.perguntas[0], /Analista de Projetos/);
  assert.equal(preparoEntrevista({}).links.length, 0);
});

import { dadosDeContato } from "../candidatura.js";
import { resultadoPerfil, PERGUNTAS_PERFIL } from "../perfilteste.js";
import { culturaDaVaga, linksBusca } from "../textos.js";
import { aceitaBrasil, salarioDaVaga, detectarATS } from "../ats.js";
import { Comparador } from "../motor.js";
import { readFileSync } from "node:fs";

test("dados de contato para copiar no formulário", () => {
  const d = dadosDeContato("Ana Souza\nana@email.com · (98) 98888-7777 · São Luís, MA\nlinkedin.com/in/ana-souza · github.com/anasouza");
  assert.deepEqual(d.map((x) => x.rotulo), ["Nome", "E-mail", "Telefone", "Cidade", "LinkedIn", "GitHub"]);
  assert.equal(d.find((x) => x.rotulo === "Cidade").valor, "São Luís, MA");
});

test("teste rápido de perfil devolve três traços e uma frase", () => {
  const r = resultadoPerfil(PERGUNTAS_PERFIL.map(() => "a"));
  assert.equal(r.tracos.length, 3);
  assert.match(r.frase, /^Sou uma pessoa .+ e .+\.$/);
  assert.deepEqual(resultadoPerfil([]).tracos, []);
});

test("cultura e benefícios saem do texto da vaga", () => {
  const c = culturaDaVaga("Vaga\nSobre nós\nSomos uma loja de bairro.\nRequisitos\n- Excel\nO que oferecemos\n- Vale-transporte");
  assert.deepEqual(c.cultura, ["Somos uma loja de bairro."]);
  assert.deepEqual(c.beneficios, ["Vale-transporte"]);
});

test("remotas que aceitam o Brasil e salário da vaga", () => {
  assert.ok(aceitaBrasil({ remoto: true, local: "Remoto (Anywhere in the World)" }));
  assert.equal(aceitaBrasil({ remoto: true, local: "Remoto (USA Only)" }), false);
  assert.equal(aceitaBrasil({ remoto: true, local: "Remoto", aceitaBrasil: false }), false);
  assert.deepEqual(salarioDaVaga({ salario: { minimo: 3000, maximo: 4000.4 } }), { minimo: 3000, maximo: 4000, estimado: false });
  assert.equal(salarioDaVaga({ titulo: "Auxiliar", descricao: "Salário: R$ 1.800,00" }).minimo, 1800);
});

test("portais de carreira e trainee", () => {
  assert.equal(detectarATS("https://acme.teamtailor.com/jobs/1").nome, "Teamtailor");
  assert.equal(detectarATS("https://carreiras.acme.com.br/vaga/9").nome, "página de carreiras da empresa");
  assert.equal(detectarATS("https://www.vagas.com.br/vagas/v1").nome, "Vagas.com");
  assert.ok(linksBusca("administração", { contrato: "Trainee" }).some((l) => l.site === "Cia de Estágios"));
});

test("catálogo reconhece design e marketing", () => {
  const comparador = new Comparador(JSON.parse(readFileSync(new URL("../catalogo.json", import.meta.url))));
  const achou = comparador.encontrar("Designer UX/UI com Figma, testes de usabilidade, identidade visual, e-mail marketing e Google Analytics");
  for (const n of ["UX/UI design", "Pesquisa com usuários", "Identidade visual e branding", "E-mail marketing", "Métricas de marketing"]) assert.ok(achou.has(n), n);
});
