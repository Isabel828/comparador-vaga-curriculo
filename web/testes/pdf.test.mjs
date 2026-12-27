import { test } from "node:test";
import assert from "node:assert/strict";
import { lerLinhas, MODELOS } from "../pdf.js";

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

test("cinco modelos, cada um com nível de leitura por ATS", () => {
  assert.deepEqual(MODELOS.map((m) => m.id), ["executivo", "elegante", "moderno", "minimalista", "ats"]);
  assert.ok(MODELOS.every((m) => m.ats));
});
