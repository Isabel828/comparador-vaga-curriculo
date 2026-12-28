import { test } from "node:test";
import assert from "node:assert/strict";
import { sinaisDeGolpe, cnpjValido, extrairCnpj, resumirEmpresa } from "../confianca.js";

test("sinais de golpe", () => {
  const golpe = "Trabalhe de casa e ganhe R$ 5.000 por semana! Pague uma taxa de cadastro de R$ 50 via Pix. Chame no WhatsApp. Últimas vagas!";
  const niveis = sinaisDeGolpe(golpe).map((s) => s.nivel);
  assert.ok(niveis.filter((n) => n === "alto").length >= 2);
  assert.ok(niveis.includes("atencao"));
  assert.deepEqual(sinaisDeGolpe("Analista de Dados. Requisitos: SQL e Python. Benefícios: vale-refeição."), []);
});

test("CNPJ: dígitos verificadores e extração do texto", () => {
  assert.equal(cnpjValido("33.000.167/0001-01"), true);
  assert.equal(cnpjValido("33.000.167/0001-02"), false);
  assert.equal(cnpjValido("11111111111111"), false);
  assert.equal(extrairCnpj("Empresa X LTDA, CNPJ 33.000.167/0001-01, contrata"), "33000167000101");
  assert.equal(extrairCnpj("Telefone 98 98888-7777"), null);
});

test("resumo da empresa", () => {
  const e = resumirEmpresa({ razao_social: "EMPRESA EXEMPLO LTDA", nome_fantasia: "", descricao_situacao_cadastral: "ATIVA", data_inicio_atividade: "2015-03-02", municipio: "SAO LUIS", uf: "MA", cnae_fiscal_descricao: "Desenvolvimento de software", porte: "ME" });
  assert.deepEqual([e.nome, e.ativa, e.cidade], ["EMPRESA EXEMPLO LTDA", true, "SAO LUIS / MA"]);
  assert.equal(resumirEmpresa({ descricao_situacao_cadastral: "BAIXADA" }).ativa, false);
});
