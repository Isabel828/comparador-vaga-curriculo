import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { respostasModelo, preencherResposta, empresaDaVaga, faixaSalarial, textoPretensao, mensagemAcompanhamento, mensagemAgradecimento, revisarTexto, idiomaDaVaga, PERGUNTAS_FORMULARIO } from "../candidatura.js";
import { tituloNoIdioma, lerLinhas } from "../pdf.js";

const raiz = new URL("../../", import.meta.url);
const cv = readFileSync(new URL("exemplos/curriculo_exemplo.txt", raiz), "utf8");
const vaga = readFileSync(new URL("exemplos/vaga_analista_dados.txt", raiz), "utf8");

test("respostas prontas: um modelo para cada pergunta, com cargo e empresa trocados", () => {
  const m = respostasModelo({ cvTexto: cv, competencias: ["Python", "SQL", "Power BI"] });
  for (const q of PERGUNTAS_FORMULARIO) assert.ok(m[q.id], q.id);
  assert.match(m.sobre, /Python, SQL e Power BI/);
  const p = preencherResposta(m.porque, { cargo: "Analista de Dados", empresa: "Equatorial" });
  assert.match(p, /trabalhar na Equatorial/);
  assert.match(p, /vaga de Analista de Dados/);
  assert.equal(preencherResposta("{pretensao}", { pretensao: "" }), "[sua pretensão salarial]");
  assert.equal(empresaDaVaga("Analista de Dados\nEquatorial · São Luís\nRemoto"), "Equatorial");
  assert.equal(empresaDaVaga("Vaga X\nEmpresa: Vale S.A."), "Vale S.A");
});

test("pretensão: faixa das vagas parecidas e texto pronto", () => {
  const vagas = [
    { titulo: "Analista de Dados Júnior", salario: { minimo: 3000, maximo: 3500 } },
    { titulo: "Analista de Dados", salario: { minimo: 3500, maximo: 4000 } },
    { titulo: "Analista de Dados Pleno", salario: { minimo: 5000, maximo: 6000 } },
    { titulo: "Recepcionista", salario: { minimo: 1500, maximo: 1500 } },
    { titulo: "Estágio em Dados", salario: null },
  ];
  const f = faixaSalarial("Analista de Dados Jr", vagas);
  assert.equal(f.parecidas, true);
  assert.equal(f.n, 3);
  assert.ok(f.minimo < f.mediana && f.mediana < f.maximo);
  assert.equal(faixaSalarial("Qualquer", [vagas[0]]), null);
  const real = (v) => `R$ ${v}`;
  assert.match(textoPretensao(f, null, real), /de R\$ \d+ a R\$ \d+/);
  assert.match(textoPretensao(null, 1430, real), /a partir de R\$ 1430/);
});

test("mensagens de acompanhamento e de agradecimento", () => {
  assert.match(mensagemAcompanhamento({ titulo: "Analista", nome: "Maria", dias: 8 }), /há 8 dias[\s\S]*Maria$/);
  assert.match(mensagemAgradecimento({ titulo: "Analista" }), /Obrigada pela conversa sobre a vaga de Analista/);
});

test("revisor: aponta frases fracas e falta de números", () => {
  const texto = "Maria\nExperiência\nAssistente | Empresa (2024 – 2025)\n- Responsável pelo controle de estoque\n- Auxiliei no atendimento ao cliente\n- Participei de reuniões, etc.\nFormação\nSou proativa e comunicativa";
  const a = revisarTexto(texto);
  assert.ok(a.some((x) => /Responsável por/.test(x.problema) && x.linha === 4));
  assert.ok(a.some((x) => /Auxiliei/.test(x.problema)));
  assert.ok(a.some((x) => /Etc/.test(x.problema)));
  assert.ok(a.some((x) => /Adjetivo/.test(x.problema)));
  assert.ok(a.some((x) => /Nenhum item da experiência tem número/.test(x.problema)));
  assert.equal(revisarTexto("Experiência\n- Reduzi em 30% o tempo do relatório com Python").length, 0);
  assert.equal(revisarTexto("Competências\nPython, SQL, Excel, Power BI, trabalho em equipe").length, 0);
});

test("idioma da vaga e títulos do PDF em espanhol", () => {
  assert.equal(idiomaDaVaga(vaga), "pt");
  assert.equal(idiomaDaVaga("We are looking for a data analyst with strong SQL skills and experience working with the team. You will work with our product team for the business."), "en");
  assert.equal(idiomaDaVaga("Buscamos un analista de datos con conocimientos de SQL y Python para nuestro equipo. Ofrecemos trabajo remoto y desarrollo profesional. Los candidatos deben tener experiencia con el análisis de datos y las herramientas del equipo."), "es");
  assert.equal(tituloNoIdioma("Experiência", "es"), "Experiencia");
  assert.equal(tituloNoIdioma("Formação Acadêmica", "es"), "Formación");
  assert.equal(lerLinhas({ titulo: "Experiência", linhas: ["Analista · Empresa (01/2025 – Actualidad)"] })[0].tipo, "entrada");
});

import { restaurarContatos, competenciasNovas, inserirNaSecao } from "../candidatura.js";
import { Comparador } from "../motor.js";

test("ajuste com IA: recoloca os contatos e acha competência inventada", () => {
  const original = "Maria Souza\nmaria@email.com | (98) 98888-7777 | linkedin.com/in/maria\nExperiência\n- Fiz relatórios em Excel";
  const ajustado = "Maria Souza\n[e-mail]\nExperiência\n- Montei relatórios em Excel para a gestão";
  const r = restaurarContatos(original, ajustado);
  assert.match(r, /^Maria Souza\nmaria@email.com/);
  assert.ok(!r.includes("[e-mail]"));
  const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));
  assert.deepEqual(competenciasNovas(original, ajustado, comp), []);
  assert.ok(competenciasNovas(original, `${ajustado}\n- Usei Python e SQL`, comp).includes("Python"));
});

test("frase de conquista vai para o fim da seção certa", () => {
  const cv = "Maria\n\nExperiência\nAnalista · Empresa (2024 – 2025)\n- Fiz relatórios\n\nFormação\nBacharel em Computação";
  const r = inserirNaSecao(cv, "Experiência", "Criei um painel em Power BI.");
  assert.equal(r, "Maria\n\nExperiência\nAnalista · Empresa (2024 – 2025)\n- Fiz relatórios\n- Criei um painel em Power BI.\n\nFormação\nBacharel em Computação");
  assert.match(inserirNaSecao(cv, "Projetos", "Fiz um app."), /Bacharel em Computação\n\nProjetos\n- Fiz um app\.$/);
});

import { buscaDoPerfil } from "../candidatura.js";

test("perfil do primeiro acesso vira a busca inicial", () => {
  assert.deepEqual(buscaDoPerfil({ area: "Dados e BI", nivel: "Júnior", modalidade: "remoto", uf: "MA", cidade: "São Luís" }),
    { termo: "analista de dados júnior", onde: "remoto", uf: "MA", cidade: "São Luís", contrato: "" });
  assert.equal(buscaDoPerfil({ area: "Dados e BI", nivel: "Estágio" }).termo, "estágio dados");
  assert.equal(buscaDoPerfil({ area: "Dados e BI", nivel: "Estágio" }).contrato, "Estágio");
  assert.equal(buscaDoPerfil({ area: "Administrativo", nivel: "Jovem aprendiz", modalidade: "presencial" }).termo, "jovem aprendiz administrativo");
  assert.equal(buscaDoPerfil({ area: "Outra", areaOutra: "Recepcionista", nivel: "" , modalidade: "os-dois"}).onde, "local");
  assert.equal(buscaDoPerfil({ area: "Outra", areaOutra: "Recepcionista" }).termo, "recepcionista");
});

import { comoSeCandidatar, textoDeEnvio } from "../candidatura.js";

test("lê como a vaga recebe candidaturas: e-mail, WhatsApp, link e assunto", () => {
  const vaga = `JOVEM APRENDIZ COMERCIAL - São Luís
Interessados enviar currículo para rh.vagas@lojaexemplo.com.br com o assunto: Jovem Aprendiz Comercial.
Dúvidas no WhatsApp (98) 98123-4567.
Ou se inscreva em https://forms.gle/abc123.
Logo: https://exemplo.com/logo.png`;
  const c = comoSeCandidatar(vaga);
  assert.deepEqual(c.emails, ["rh.vagas@lojaexemplo.com.br"]);
  assert.equal(c.assunto, "Jovem Aprendiz Comercial");
  assert.equal(c.whatsapps[0].numero, "5598981234567");
  assert.equal(c.whatsapps[0].exibir, "(98) 98123-4567");
  assert.deepEqual(c.links, ["https://forms.gle/abc123"]);
  const nada = comoSeCandidatar("Analista de dados. Requisitos: SQL.");
  assert.deepEqual([nada.emails, nada.links, nada.whatsapps, nada.assunto], [[], [], [], ""]);
  assert.match(textoDeEnvio({ titulo: "Analista", nome: "Isabel" }), /vaga de Analista e envio meu currículo em anexo[\s\S]*Isabel$/);
});
