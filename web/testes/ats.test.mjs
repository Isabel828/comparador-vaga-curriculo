import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Comparador, tituloDaVaga } from "../motor.js";
import { detectarATS, verificarCurriculoATS, semelhanca, vagasSemelhantes, resumoReaproveitado, separarVagas } from "../ats.js";

const raiz = new URL("../../", import.meta.url);
const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));
const cv = readFileSync(new URL("exemplos/curriculo_exemplo.txt", raiz), "utf8");
const reg = (id, vaga) => ({ id, vaga, titulo: tituloDaVaga(vaga), resultado: comp.comparar(vaga, cv) });

test("detecta o sistema pelo link e pelo texto", () => {
  assert.equal(detectarATS("https://empresa.gupy.io/jobs/123").nome, "Gupy");
  assert.equal(detectarATS("https://www.linkedin.com/jobs/view/1").nome, "LinkedIn");
  assert.equal(detectarATS("https://acme.wd5.myworkdayjobs.com/x").nome, "Workday");
  assert.equal(detectarATS("https://v360.inhire.app/vagas/8cf1fe6b/estagio-em-suporte").nome, "InHire");
  assert.equal(detectarATS("https://carreira.inhire.com.br/carreiras/carreiras-v360/").nome, "InHire");
  assert.equal(detectarATS("", "Processo seletivo pela InHire, com entrevista por WhatsApp").nome, "InHire");
  const t = detectarATS("", "Inscreva-se pela Gupy até sexta");
  assert.deepEqual([t.nome, t.fonte], ["Gupy", "texto"]);
  const nada = detectarATS("", "Analista de dados");
  assert.equal(nada.nome, null);
  assert.ok(nada.dicas.length >= 4);
});

test("checagem ATS aponta o que falta", () => {
  const r = verificarCurriculoATS(cv);
  const porTitulo = Object.fromEntries(r.itens.map((i) => [i.titulo, i.ok]));
  assert.equal(porTitulo["E-mail e telefone"], false);
  assert.equal(porTitulo["Resumo profissional"], true);
  assert.equal(porTitulo["Títulos das seções"], false); // falta Formação
  assert.ok(r.nota > 0 && r.nota < 100);
  const completo = `Isabel Teste\nisabel@email.com · (98) 98888-7777 · linkedin.com/in/isabel\n\nResumo\n${"Atuo com dados. ".repeat(20)}\n\nExperiência\nEstágio · 01/2026 a 07/2026\n- Treinei 40 mulheres em Python\n- Reduzi em 30% o tempo dos relatórios\n${"Analisei dados de vendas com SQL. ".repeat(30)}\n\nFormação\nEngenharia da Computação · 2028\n\nCompetências\nPython, SQL, Power BI`;
  assert.equal(verificarCurriculoATS(completo).nota, 100);
});

test("vagas parecidas e resumo reaproveitado", () => {
  const a = reg(1, "Analista de Dados\nRequisitos\n- SQL, Python e Power BI\n- Estatística");
  const b = reg(2, "Analista de Dados Júnior\nRequisitos\n- SQL e Python\n- Power BI e Estatística\n- Excel");
  const c = reg(3, "Desenvolvedor Java\nRequisitos\n- Java, Docker e Kubernetes");
  assert.ok(semelhanca(a, b) >= 0.7);
  assert.ok(semelhanca(a, c) < 0.2);
  b.textos = { resumoPdf: "Resumo que ajustei para analista de dados." };
  assert.deepEqual(vagasSemelhantes(a, [a, b, c]).map((x) => x.registro.id), [2]);
  assert.equal(resumoReaproveitado(a, [b, c]).texto, "Resumo que ajustei para analista de dados.");
  assert.equal(resumoReaproveitado(c, [a, b]), null);
});

test("separa várias vagas coladas juntas", () => {
  const texto = "Analista de Dados\nRequisitos: SQL e Python e Power BI\n---\nCientista de Dados\nRequisitos: Python e machine learning\n===\ncurta";
  assert.equal(separarVagas(texto).length, 2);
});

test("vagas do dia ordenadas pelo currículo mais aderente", async () => {
  const { ranquearVagas } = await import("../ats.js");
  const vagas = [
    { id: "a", titulo: "Desenvolvedor Java", descricao: "Requisitos: Java, Docker e Kubernetes", link: "https://x/a" },
    { id: "b", titulo: "Analista de Dados", descricao: "Requisitos: SQL, Python e Power BI", link: "https://x/b" },
    { id: "c", titulo: "Escondida", descricao: "Requisitos: SQL", link: "https://x/c" },
  ];
  const cvs = [{ id: "cv1", nome: "Dados", texto: cv }, { id: "cv2", nome: "Java", texto: "Experiência com Java e Docker." }];
  const r = ranquearVagas(vagas, cvs, comp, { ocultas: ["c"], jaComparadas: ["https://x/a"] });
  assert.deepEqual(r.map((v) => v.id), ["b", "a"]);
  assert.equal(r[0].cvNome, "Dados");
  assert.equal(r[0].nota, 100);
  assert.equal(r[1].cvNome, "Java");
  assert.equal(r[1].comparada, true);
});

test("requisitos listados pela IA do robô entram na comparação", async () => {
  const { ranquearVagas } = await import("../ats.js");
  const vagas = [{ id: "x", titulo: "Analista", descricao: "Descrição cortada...", link: "https://x", ia: { requisitos: ["SQL", "Power BI"] } }];
  const [v] = ranquearVagas(vagas, [{ id: "cv1", nome: "Dados", texto: cv }], comp);
  assert.equal(v.nota, 100);
});

test("vaga de outra área não aparece com 100% por uma competência genérica", async () => {
  const { ranquearVagas } = await import("../ats.js");
  const vagas = [
    { id: "m", titulo: "Dermatology Physician", descricao: "Work with a team of dermatologists. Good communication.", link: "https://x/m", ia: { requisitos: ["Medical license", "Board certification", "Comunicação"] } },
    { id: "u", titulo: "Analista", descricao: "Requisitos: SQL", link: "https://x/u" },
  ];
  const r = ranquearVagas(vagas, [{ id: "cv1", nome: "Dados", texto: cv }], comp);
  for (const v of r) assert.ok(v.nota === null || v.nota < 70, `${v.titulo}: ${v.nota}`);
});
