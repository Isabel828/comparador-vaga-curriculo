// Garante que o motor web dá o mesmo resultado que a versão em Python.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { Comparador, normalizar, tituloDaVaga } from "../motor.js";

const raiz = new URL("../../", import.meta.url);
const catalogo = JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8"));
const vaga = readFileSync(new URL("exemplos/vaga_analista_dados.txt", raiz), "utf8");
const curriculo = readFileSync(new URL("exemplos/curriculo_exemplo.txt", raiz), "utf8");
const comp = new Comparador(catalogo);

function python(codigo) {
  return JSON.parse(execFileSync("python3", ["-c", codigo], { cwd: new URL(".", raiz).pathname, encoding: "utf8" }));
}

test("normaliza acentos e maiúsculas", () => {
  assert.equal(normalizar("ESTATÍSTICA Ação"), "estatistica acao");
});

test("mesmo resultado que a versão em Python", () => {
  const esperado = python(`
import json; from pathlib import Path
from comparador.analise import comparar, requisitos_por_regras
r = comparar(requisitos_por_regras(Path('exemplos/vaga_analista_dados.txt').read_text()), Path('exemplos/curriculo_exemplo.txt').read_text())
print(json.dumps({"oa": r.obrigatorios_atendidos, "of": r.obrigatorios_faltando, "da": r.desejaveis_atendidos,
  "df": r.desejaveis_faltando, "co": r.cobertura_obrigatoria, "cd": r.cobertura_desejavel, "nivel": r.nivel}))`);
  const r = comp.comparar(vaga, curriculo);
  assert.deepEqual(r.obrigatoriosAtendidos, esperado.oa);
  assert.deepEqual(r.obrigatoriosFaltando, esperado.of);
  assert.deepEqual(r.desejaveisAtendidos, esperado.da);
  assert.deepEqual(r.desejaveisFaltando, esperado.df);
  assert.equal(r.coberturaObrigatoria, esperado.co);
  assert.equal(r.coberturaDesejavel, esperado.cd);
  assert.equal(r.nivel, esperado.nivel);
});

test("mostra a linha do currículo como evidência", () => {
  const r = comp.comparar(vaga, curriculo);
  assert.equal(r.evidencias["Power BI"], "Atuo com análise de dados em Python e SQL, construindo painéis no Power BI para a gestão.");
});

test("plano traz sugestão de estudo e exemplo de frase", () => {
  const r = comp.comparar(vaga, curriculo);
  const item = r.plano.find((p) => p.nome === "Estatística");
  assert.equal(item.obrigatorio, true);
  assert.ok(item.estudo.length > 10 && item.exemplo.length > 10);
});

test("vaga que começa apresentando a empresa e vaga em inglês", () => {
  const pt = comp.requisitos("Sobre a empresa\nSomos uma fintech.\n\nRequisitos e qualificações\n- SQL e Power BI\n\nInformações adicionais\n- Vale-refeição");
  assert.deepEqual([...pt.obrigatorios].sort(), ["Power BI", "SQL"]);
  const en = comp.requisitos("About the team\nWe build data.\n\nMinimum Qualifications\n- SQL and Python\n\nPreferred Qualifications\n- Tableau");
  assert.deepEqual([...en.obrigatorios].sort(), ["Python", "SQL"]);
  assert.deepEqual([...en.desejaveis], ["Tableau"]);
});

test("vaga sem competências conhecidas não dá 100%", () => {
  const r = comp.comparar("Vaga para atendente com boa simpatia.", curriculo);
  assert.equal(r.semRequisitos, true);
  assert.equal(r.coberturaObrigatoria, null);
});

test("título da vaga para o histórico", () => {
  assert.equal(tituloDaVaga("\n  Analista de Dados Júnior\nRemoto"), "Analista de Dados Júnior");
});

test("catálogo do app igual ao da versão em Python", () => {
  const doApp = readFileSync(new URL("web/catalogo.json", raiz), "utf8");
  const doPython = readFileSync(new URL("comparador/catalogo.json", raiz), "utf8");
  assert.equal(doApp, doPython, "rode: cp comparador/catalogo.json web/catalogo.json");
});
