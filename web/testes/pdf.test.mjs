import { test } from "node:test";
import assert from "node:assert/strict";
import { lerLinhas, MODELOS, hexParaRgb, luminancia, tituloNoIdioma, calcularEstilo } from "../pdf.js";

test("lê cargo, empresa e data das experiências", () => {
  const linhas = lerLinhas({ titulo: "Experiência", linhas: [
    "Estagiária de Dados · Empresa Fictícia (01/2026 - atual)",
    "- Construí 6 dashboards em Power BI",
    "Assistente Administrativa | Escritório (2024 – 2025)",
    "Bolsista · Projeto de Pesquisa · mar/2025 a dez/2025",
  ] });
  assert.deepEqual(linhas[0], { tipo: "entrada", titulo: "Estagiária de Dados", detalhe: "Empresa Fictícia", data: "01/2026 – atual" });
  assert.deepEqual(linhas[1], { tipo: "item", texto: "Construí 6 dashboards em Power BI" });
  assert.equal(linhas[2].data, "2024 – 2025");
  assert.equal(linhas[2].detalhe, "Escritório");
  assert.equal(linhas[3].titulo, "Bolsista");
  assert.equal(linhas[3].data, "mar/2025 a dez/2025");
});

test("no resumo, uma frase com ano não vira cabeçalho", () => {
  const linhas = lerLinhas({ titulo: "Resumo", linhas: ["Atuo com dados desde 2024."] });
  assert.equal(linhas[0].tipo, "texto");
});

test("sete modelos, cada um com nível de leitura por ATS", () => {
  assert.deepEqual(MODELOS.map((m) => m.id), ["executivo", "lateral-clara", "elegante", "moderno", "minimalista", "destaque", "ats"]);
  assert.ok(MODELOS.every((m) => m.ats));
});

test("cor livre, texto legível sobre a cor e limites do estilo", () => {
  assert.deepEqual(hexParaRgb("#1f4e63"), [31, 78, 99]);
  assert.deepEqual(hexParaRgb("errado"), [31, 78, 99]);
  assert.ok(luminancia([255, 255, 255]) > 0.9 && luminancia([0, 0, 0]) < 0.01);
  assert.deepEqual(calcularEstilo({ cor: "#f5f5dc" }).textoSobreCor, [25, 30, 36]);
  assert.deepEqual(calcularEstilo({ cor: "#1c2b4a" }).textoSobreCor, [255, 255, 255]);
  const e = calcularEstilo({ tamanho: 3, margem: 0.1 });
  assert.equal(e.tamanho, 1.15);
  assert.equal(e.margem, 0.7);
});

test("títulos em inglês sem mexer no texto", () => {
  assert.equal(tituloNoIdioma("Experiência", "en"), "Experience");
  assert.equal(tituloNoIdioma("Formação acadêmica", "en"), "Education");
  assert.equal(tituloNoIdioma("Competências", "en"), "Skills");
  assert.equal(tituloNoIdioma("Experiência", "pt"), "Experiência");
  assert.equal(tituloNoIdioma("Seção própria", "en"), "Seção própria");
});
