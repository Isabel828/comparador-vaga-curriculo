import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Comparador, extrairDados, compararSalario, montarResumo, anonimizar } from "../motor.js";
import { validarRespostaIA } from "../ia.js";

const raiz = new URL("../../", import.meta.url);
const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));

test("modalidade: remoto, híbrido, presencial e texto contraditório", () => {
  assert.equal(extrairDados("Modelo de trabalho: 100% remoto").modalidade, "Remoto");
  assert.equal(extrairDados("Trabalho híbrido, 2 dias remoto").modalidade, "Híbrido");
  assert.equal(extrairDados("Atuação presencial em São Luís").modalidade, "Presencial");
  const d = extrairDados("Vaga remota\nModelo de trabalho: Presencial");
  assert.equal(d.modalidade, "Confira");
  assert.ok(d.alerta);
  assert.equal(extrairDados("Analista de dados").modalidade, null);
});

test("nível da vaga", () => {
  assert.deepEqual(extrairDados("Estágio em Dados").niveis, ["Estágio"]);
  assert.deepEqual(extrairDados("Analista de Dados Jr").niveis, ["Júnior"]);
  assert.deepEqual(extrairDados("Desenvolvedor Pleno ou Sênior").niveis, ["Pleno", "Sênior"]);
});

test("salário ignora benefícios e lê faixa", () => {
  const d = extrairDados("Salário: R$ 2.500,00 a R$ 3.200,00\nVale-refeição de R$ 800,00\nAuxílio home office R$ 150");
  assert.deepEqual(d.salario, { minimo: 2500, maximo: 3200 });
  assert.deepEqual(extrairDados("Bolsa-auxílio de R$ 1.200 + vale-transporte").salario, { minimo: 1200, maximo: 1200 });
  assert.equal(extrairDados("Vale-alimentação R$ 600").salario, null);
});

test("carga horária", () => {
  assert.equal(extrairDados("Jornada de 30 horas semanais").cargaHoraria, "30h semanais");
  assert.equal(extrairDados("6h por dia").cargaHoraria, null);
});

test("compara salário com a referência", () => {
  assert.deepEqual(compararSalario({ minimo: 2000, maximo: 2000 }, 1430), { diferenca: 39.9, maior: true, igual: false });
  assert.equal(compararSalario(null, 1430), null);
});

test("resumo usa só o que está no currículo e a vaga pede", () => {
  const vaga = "Analista de Dados\nRequisitos\n- SQL, Python e Power BI\n- Comunicação\nDiferenciais\n- Git e Docker";
  const cv = "Desenvolvi análises em Python e SQL. Versiono no Git. Boa comunicação com a equipe.";
  const r = comp.comparar(vaga, cv);
  const resumo = montarResumo(r, comp, "Analista de Dados");
  assert.equal(resumo, "Atuo com Python e SQL. Também tenho conhecimento em Git. No trabalho, destaco comunicação. Busco uma oportunidade como Analista de Dados.");
  assert.ok(!resumo.includes("Power BI") && !resumo.includes("Docker"));
});

test("anonimiza contatos antes de enviar para a IA", () => {
  const t = anonimizar("Isabel · isabel@gmail.com · (98) 98127-0000 · linkedin.com/in/isabel · 123.456.789-00");
  assert.equal(t, "Isabel · [e-mail] · [telefone] · [link] · [cpf]");
});

test("resposta da IA: trecho inventado não conta como atendido", () => {
  const cv = "Desenvolvi um chatbot em Python com n8n.";
  const r = validarRespostaIA(JSON.stringify({
    resumo: "Atuo com automação.",
    requisitos_extras: [
      { requisito: "n8n", atendido: true, trecho: "chatbot em Python com n8n" },
      { requisito: "Salesforce", atendido: true, trecho: "Implantei Salesforce" },
    ],
    dicas: ["Cite o resultado do chatbot."],
  }), cv);
  assert.deepEqual(r.extras, [
    { requisito: "n8n", atendido: true, trecho: "chatbot em Python com n8n" },
    { requisito: "Salesforce", atendido: false, trecho: "" },
  ]);
  assert.equal(validarRespostaIA("isso não é json", cv), null);
  assert.equal(validarRespostaIA("```json\n{\"resumo\":\"ok\"}\n```", cv).resumo, "ok");
});

test("tipo de contrato da vaga", () => {
  assert.deepEqual(extrairDados("Contratação: CLT\nBenefícios").contratos, ["CLT"]);
  assert.deepEqual(extrairDados("Vaga PJ ou freelancer por projeto").contratos, ["PJ", "Freelance"]);
  assert.deepEqual(extrairDados("Programa Jovem Aprendiz").contratos, ["Jovem aprendiz"]);
  assert.deepEqual(extrairDados("Estágio em dados, 30 horas semanais").contratos, ["Estágio"]);
});

test("escolaridade pedida pela vaga", () => {
  assert.deepEqual(extrairDados("Requisitos: ensino médio completo").escolaridade, ["Ensino médio"]);
  assert.deepEqual(extrairDados("Curso técnico em enfermagem completo e COREN ativo").escolaridade, ["Técnico"]);
  assert.deepEqual(extrairDados("Estar cursando a partir do 3º semestre de Administração").escolaridade, ["Superior em andamento"]);
  assert.deepEqual(extrairDados("Superior completo em Contabilidade; desejável pós-graduação").escolaridade, ["Superior completo", "Especialização"]);
  assert.deepEqual(extrairDados("Exige título de mestre ou doutor").escolaridade, ["Mestrado", "Doutorado"]);
});

test("tipo de oportunidade: concurso, seletivo, mestrado, bolsa e emprego", () => {
  assert.equal(extrairDados("Prefeitura abre concurso público com 200 vagas. Edital publicado.").tipo, "Concurso público");
  assert.equal(extrairDados("Processo Seletivo Simplificado para professores temporários").tipo, "Processo seletivo simplificado");
  assert.equal(extrairDados("Programa de Pós-Graduação em Ciência da Computação abre seleção de mestrado").tipo, "Mestrado ou doutorado");
  assert.equal(extrairDados("Bolsa de pesquisa DTI-C do CNPq").tipo, "Bolsa");
  assert.equal(extrairDados("Programa Jovem Aprendiz 2027").tipo, "Jovem aprendiz");
  assert.equal(extrairDados("Analista financeiro CLT").tipo, "Emprego");
  assert.equal(extrairDados("Curso 100% online, aulas EAD").modalidade, "Remoto");
});

test("inscrição online não vira vaga remota", () => {
  assert.equal(extrairDados("Vaga presencial em São Luís. Inscrições online até sexta.").modalidade, "Presencial");
});
