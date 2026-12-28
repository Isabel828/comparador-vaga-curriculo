import { test } from "node:test";
import assert from "node:assert/strict";
import { modoIniciante, montarCurriculoAjustado, perguntasEntrevista, VAGA_INICIANTE } from "../textos.js";
import { Comparador } from "../motor.js";
import { readFileSync } from "node:fs";

const comparador = new Comparador(JSON.parse(readFileSync(new URL("../catalogo.json", import.meta.url))));
const resultado = { obrigatoriosAtendidos: [], desejaveisAtendidos: [], outrasDoCurriculo: [], obrigatoriosFaltando: [], desejaveisFaltando: [] };
const cv = "Ana Souza\nana@email.com\nExperiência\n- Atendi clientes\nFormação\nTécnico em Administração\nProjetos\n- Feira de ciências";

test("reconhece quem está começando", () => {
  assert.ok(modoIniciante({ nivel: "Estágio" }));
  assert.ok(modoIniciante({ texto: "Ana\nFormação\nEnsino médio\nCursos\nExcel básico" }));
  assert.ok(modoIniciante({ texto: cv, vaga: "Estágio em administração\nRequisitos..." }));
  assert.equal(modoIniciante({ nivel: "Pleno", texto: cv, vaga: "Analista financeiro" }), false);
});

test("põe Formação e Projetos antes da Experiência", () => {
  const normal = montarCurriculoAjustado({ texto: cv, resultado, comparador });
  const novo = montarCurriculoAjustado({ texto: cv, resultado, comparador, iniciante: true });
  assert.equal(normal.secoes[0].titulo, "Experiência");
  assert.deepEqual(novo.secoes.map((s) => s.titulo), ["Formação", "Projetos", "Experiência"]);
});

test("perguntas de entrevista para iniciantes", () => {
  const q = perguntasEntrevista({ titulo: "Estágio", resultado, comparador, iniciante: true });
  assert.ok(q.some((p) => /ainda não tem experiência/.test(p.pergunta)));
});

test("filtro de vagas sem experiência", () => {
  assert.ok(VAGA_INICIANTE.test("Auxiliar administrativo - primeiro emprego"));
  assert.ok(VAGA_INICIANTE.test("Vaga de Estagiária de RH"));
  assert.equal(VAGA_INICIANTE.test("Analista de dados pleno"), false);
});
