import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Comparador } from "../motor.js";
import { agregarMercado } from "../textos.js";
import { somarDias, lembretesDe, quandoFalta, gerarICS, eventosDe, fonteDe, painelDaBusca, avaliarResposta, analisarLinkedin, montarFrase, numerosInventados, juntarListas } from "../extras.js";
import { validarAvaliacao, validarLinkedin, validarFrases } from "../ia.js";

const raiz = new URL("../../", import.meta.url);
const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));
const vaga = readFileSync(new URL("exemplos/vaga_analista_dados.txt", raiz), "utf8");
const cv = readFileSync(new URL("exemplos/curriculo_exemplo.txt", raiz), "utf8");

test("lembretes: prazo, entrevista e retorno vencido, do mais urgente ao menos", () => {
  const hist = [
    { id: 1, titulo: "A", status: "salva", prazo: "2026-12-30" },
    { id: 2, titulo: "B", status: "entrevista", entrevista: "2026-12-29T14:00" },
    { id: 3, titulo: "C", status: "candidatei", retorno: "2026-12-27" },
    { id: 4, titulo: "D", status: "candidatei", retorno: "2027-01-10" },
    { id: 5, titulo: "E", status: "recusada", retorno: "2026-12-01" },
    { id: 6, titulo: "F", status: "candidatei", prazo: "2026-12-30" },
  ];
  const l = lembretesDe(hist, "2026-12-28");
  assert.deepEqual(l.map((x) => `${x.titulo}:${x.tipo}`), ["C:retorno", "B:entrevista", "A:prazo"]);
  assert.equal(quandoFalta(l[0].faltam), "ontem");
  assert.equal(quandoFalta(1), "amanhã");
  assert.equal(somarDias("2026-12-28", 7), "2027-01-04");
});

test("agenda: arquivo .ics com dia inteiro e com hora, alarme e texto escapado", () => {
  const ev = eventosDe({ id: 9, titulo: "Analista; Dados, Jr", link: "https://x.gupy.io/jobs/1", prazo: "2026-12-30", entrevista: "2026-12-29T14:00" });
  const ics = gerarICS(ev, new Date("2026-12-28T12:00:00Z"));
  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /DTSTART;VALUE=DATE:20261230/);
  assert.match(ics, /DTEND;VALUE=DATE:20261231/);
  assert.match(ics, /DTSTART:20261229T140000/);
  assert.match(ics, /Analista\\; Dados\\, Jr/);
  assert.equal((ics.match(/BEGIN:VALARM/g) || []).length, 2);
  assert.ok(ics.split("\r\n").every((l) => l.length <= 75));
});

test("painel: funil, taxas, fontes e conclusões", () => {
  const r = (n) => ({ coberturaObrigatoria: n });
  const hist = [
    { id: 1, status: "entrevista", link: "https://empresa.gupy.io/jobs/1", cvNome: "Dados", candidatouEm: "2026-12-20", resultado: r(80), docs: { modelo: "moderno" } },
    { id: 2, status: "candidatei", link: "https://empresa.gupy.io/jobs/2", cvNome: "Dados", candidatouEm: "2026-12-01", resultado: r(80) },
    { id: 3, status: "recusada", link: "https://br.linkedin.com/jobs/view/3", cvNome: "Suporte", candidatouEm: "2026-12-22", resultado: r(30) },
    { id: 4, status: "proposta", fonte: "Jooble", cvNome: "Dados", candidatouEm: "2026-12-27", resultado: r(90) },
    { id: 5, status: "salva", link: "", resultado: r(50) },
    { id: 6, status: "entrevista", link: "https://empresa.gupy.io/jobs/3", cvNome: "Dados", candidatouEm: "2026-12-26", resultado: r(75) },
  ];
  const p = painelDaBusca(hist, "2026-12-28");
  assert.deepEqual(p.funil.map((f) => f.valor), [6, 5, 4, 3, 1]);
  assert.equal(p.taxaResposta, 80);
  assert.equal(p.taxaEntrevista, 60);
  assert.equal(p.porFonte[0].nome, "Gupy");
  assert.equal(p.porFonte[0].candidaturas, 3);
  assert.equal(p.semResposta, 1);
  assert.equal(p.ritmo.length, 6);
  assert.equal(p.ritmo.at(-1).valor, 3);
  assert.ok(p.conclusoes.some((c) => /Gupy/.test(c)));
  assert.equal(fonteDe({ link: "https://www.catho.com.br/vagas/x" }), "Catho");
  assert.equal(fonteDe({ fonte: "GitHub backend-br/vagas" }), "GitHub");
  assert.equal(painelDaBusca([], "2026-12-28").taxaResposta, null);
});

test("entrevista: resposta STAR completa ganha nota alta, resposta vaga ganha dicas", () => {
  const boa = "No estágio na secretaria, o problema era que os relatórios mensais eram feitos à mão e atrasavam. Eu analisei as planilhas, criei um script em Python que juntava os dados e montei um painel no Power BI para a coordenação acompanhar. Também documentei o processo e treinei duas colegas para usar o painel. O resultado foi que o relatório que levava 3 dias passou a ficar pronto em 2 horas, e a coordenação passou a decidir com os números da semana.";
  const a = avaliarResposta(boa);
  assert.equal(a.nota, 100);
  const ruim = avaliarResposta("Sou dedicada e gosto de trabalhar em equipe.");
  assert.ok(ruim.nota <= 20);
  assert.ok(ruim.itens.some((i) => !i.ok && /Resultado/.test(i.texto)));
});

test("LinkedIn: compara o perfil com o que as vagas pedem e aponta problemas", () => {
  const h = [{ vaga, resultado: comp.comparar(vaga, cv) }, { vaga: `${vaga}\nOutra`, resultado: comp.comparar(`${vaga}\nOutra`, cv) }];
  const mercado = agregarMercado(h);
  const a = analisarLinkedin({ titulo: "Estudante de computação", sobre: "Gosto de tecnologia.", competencias: "Python, SQL" }, mercado, comp);
  assert.ok(a.presentes.includes("Python"));
  assert.ok(a.faltando.length > 0);
  assert.ok(a.alertas.some((x) => /cargo que você quer/.test(x)));
  assert.ok(a.alertas.some((x) => /número/.test(x)));
  assert.ok(a.nota > 0 && a.nota < 100);
});

test("frase de conquista: verbo no passado, ferramenta, contexto e resultado", () => {
  assert.equal(
    montarFrase({ acao: "criar um painel de vendas", ferramentas: "Power BI", contexto: "a equipe comercial", resultado: "reduziu em 30% o tempo do relatório" }),
    "Criei um painel de vendas usando Power BI para a equipe comercial, o que reduziu em 30% o tempo do relatório.",
  );
  assert.equal(montarFrase({ acao: "Eu automatizei o envio de e-mails com Python", ferramentas: "Python" }), "Automatizei o envio de e-mails com Python.");
  assert.equal(montarFrase({ acao: "" }), "");
  assert.deepEqual(numerosInventados("Reduzi 40% em 2 meses", "reduzi o tempo em 40%"), ["2"]);
});

test("IA: validações recusam número inventado e formato errado", () => {
  const origem = "Eu montei um painel e o relatório passou de 3 dias para 2 horas";
  const v = validarAvaliacao(JSON.stringify({ pontos_fortes: ["Clara"], melhorar: ["Cite a ferramenta"], versao_sugerida: "Reduzi de 3 dias para 2 horas, 50% mais rápido" }), origem);
  assert.equal(v.sugestao, "");
  assert.deepEqual(v.fortes, ["Clara"]);
  assert.equal(validarAvaliacao("texto solto", origem), null);
  const l = validarLinkedin(JSON.stringify({ titulo: "Analista de Dados Júnior | Python | SQL", sobre: "Fiz 10 painéis", competencias: ["Python"] }), "Python SQL painéis");
  assert.equal(l.sobre, "");
  assert.equal(l.titulo, "Analista de Dados Júnior | Python | SQL");
  assert.deepEqual(validarFrases('{"frases": ["Reduzi em 30% o tempo", "Reduzi em 50% o tempo"]}', "reduzi 30%"), ["Reduzi em 30% o tempo"]);
});

test("cópia: junta dois aparelhos ficando com a versão mais nova", () => {
  const celular = [{ id: 1, titulo: "A", atualizado: "2026-12-28T10:00" }, { id: 2, titulo: "B", atualizado: "2026-12-20T10:00" }];
  const computador = [{ id: 2, titulo: "B nova", atualizado: "2026-12-27T10:00" }, { id: 3, titulo: "C", atualizado: "2026-12-26T10:00" }, { id: 1, titulo: "A velha", atualizado: "2026-12-01T10:00" }];
  const j = juntarListas(celular, computador);
  assert.equal(j.novos, 1);
  assert.equal(j.atualizados, 1);
  assert.deepEqual(j.lista.map((x) => x.titulo).sort(), ["A", "B nova", "C"]);
});

import { pareceIngles, competenciasEmIngles } from "../extras.js";
import { validarTraducao } from "../ia.js";
import { montarCurriculoAjustado } from "../textos.js";
import { lerLinhas } from "../pdf.js";

test("PDF em inglês: lê a data com Present", () => {
  const l = lerLinhas({ titulo: "Experiência", linhas: ["Data Intern · Empresa X (01/2026 – Present)"] });
  assert.equal(l[0].tipo, "entrada");
  assert.equal(l[0].titulo, "Data Intern");
  assert.match(l[0].data, /Present/);
});

test("currículo em inglês: detecta vaga em inglês e troca as competências", () => {
  assert.equal(pareceIngles("We are looking for a data analyst with strong SQL skills and experience working with the team. You will work with our product team for the business."), true);
  assert.equal(pareceIngles(vaga), false);
  const r = comp.comparar(vaga, cv);
  const e = competenciasEmIngles(montarCurriculoAjustado({ texto: cv, resumo: "", resultado: r, comparador: comp }), { Estatística: "Statistics", Comunicação: "Communication" });
  const s = e.secoes.find((x) => x.destaque);
  assert.ok(!s.linhas[0].includes("Estatística"));
  assert.ok(s.linhas[0].includes("Statistics") || !r.outrasDoCurriculo.includes("Estatística"));
});

test("tradução: recusa número novo, aceita mês das datas e devolve o mapa", () => {
  const pt = "Maria\nExperiência\nAnalista na Empresa X (jan 2024 – atual)\nReduzi o relatório de 3 dias para 2 horas";
  const bom = JSON.stringify({ curriculo: "Maria\nExperiência\nAnalyst at Empresa X (01/2024 – Present)\nReduced the report from 3 days to 2 hours", resumo: "Analyst", competencias: { Comunicação: "Communication" } });
  const v = validarTraducao(bom, pt, "", ["Comunicação", "SQL"]);
  assert.equal(v.competencias.Comunicação, "Communication");
  assert.equal(v.competencias.SQL, undefined);
  const ruim = JSON.stringify({ curriculo: "Maria\nExperiência\nAnalyst at Empresa X (01/2024 – Present)\nReduced the report by 80% from 3 days to 2 hours" });
  assert.equal(validarTraducao(ruim, pt, "", []), null);
});

import { cargoDoTitulo, sugerirTermos, tendenciaMercado, diasSemAtualizar } from "../extras.js";

test("termos do robô: tirados das vagas que interessaram e que ele ainda não busca", () => {
  assert.equal(cargoDoTitulo("Analista de Dados Júnior - Remoto | Empresa X"), "analista de dados júnior");
  assert.equal(cargoDoTitulo("Estágio em BI (São Luís)"), "estágio em bi");
  const r = (n) => ({ coberturaObrigatoria: n });
  const h = [
    { titulo: "Analista de BI Júnior - Empresa A", status: "candidatei", resultado: r(50) },
    { titulo: "Analista de BI Júnior | Empresa B", status: "salva", resultado: r(80) },
    { titulo: "Suporte Técnico", status: "salva", resultado: r(30) },
    { titulo: "Desenvolvedor Python", status: "entrevista", resultado: r(60) },
  ];
  const s = sugerirTermos(h, ["desenvolvedor python"]);
  assert.deepEqual(s, [{ termo: "analista de bi júnior", vezes: 2 }]);
});

test("tendência do mercado: compara o mês com o anterior", () => {
  const m = { meses: {
    "2026-11": { total: 100, remotas: 50, requisitos: { SQL: 20, Python: 30 }, fontes: { Jooble: 100 } },
    "2026-12": { total: 50, remotas: 40, requisitos: { SQL: 20, Python: 10, AWS: 5 }, fontes: { Jooble: 30, Jobicy: 20 } },
  } };
  const t = tendenciaMercado(m);
  assert.equal(t.mes, "2026-12");
  assert.equal(t.remotas, 80);
  assert.deepEqual(t.requisitos[0], { nome: "SQL", vagas: 20, pct: 40, variacao: 20 });
  assert.equal(t.requisitos.find((x) => x.nome === "Python").variacao, -10);
  assert.equal(t.porMes.length, 2);
  assert.equal(tendenciaMercado({}), null);
  assert.equal(diasSemAtualizar("2026-12-25T09:00", new Date("2026-12-28T10:00")), 3);
});
