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
