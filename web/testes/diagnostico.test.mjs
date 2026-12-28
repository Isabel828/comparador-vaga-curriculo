import { test } from "node:test";
import assert from "node:assert/strict";
import { separarCandidaturas, diagnosticar, MINIMO } from "../diagnostico.js";

const HOJE = "2026-12-28";
const r = (nota, faltando = []) => ({ coberturaObrigatoria: nota, obrigatoriosFaltando: faltando });

/** 30 candidaturas: as ajustadas e de alta aderência são chamadas; as sem resposta pedem Inglês e são sênior. */
function historicoExemplo() {
  const h = [];
  let id = 1;
  for (let i = 0; i < 8; i += 1) h.push({ id: id++, status: "entrevista", candidatouEm: "2026-12-01", publicada: "2026-11-30", resultado: r(80, ["Git"]), docs: { curriculo: "x", modelo: "Moderno", mensagem: "x" }, dados: { niveis: ["Júnior"], modalidade: "Presencial" }, fonte: "Gupy" });
  for (let i = 0; i < 2; i += 1) h.push({ id: id++, status: "recusada", entrevista: "2026-12-10T10:00", candidatouEm: "2026-12-01", resultado: r(75), docs: { curriculo: "x", modelo: "Moderno" }, dados: { niveis: ["Júnior"], modalidade: "Presencial" }, fonte: "Gupy" });
  for (let i = 0; i < 14; i += 1) h.push({ id: id++, status: "candidatei", candidatouEm: "2026-12-01", publicada: "2026-11-20", resultado: r(35, ["Inglês", "AWS"]), docs: {}, dados: { niveis: ["Sênior"], modalidade: "Remoto" }, fonte: "LinkedIn" });
  for (let i = 0; i < 6; i += 1) h.push({ id: id++, status: "recusada", candidatouEm: "2026-12-05", resultado: r(45, ["Inglês"]), docs: { curriculo: "x", modelo: "Elegante" }, dados: { niveis: ["Pleno"], modalidade: "Remoto" }, fonte: "LinkedIn" });
  h.push({ id: id++, status: "candidatei", candidatouEm: "2026-12-26", resultado: r(60), dados: {} });
  h.push({ id: id++, status: "salva", resultado: r(90), dados: {} });
  return h;
}

test("separa chamadas, sem resposta e em análise", () => {
  const s = separarCandidaturas(historicoExemplo(), HOJE);
  assert.equal(s.chamadas.length, 10); // inclui as recusadas depois de entrevista
  assert.equal(s.semResposta.length, 20);
  assert.equal(s.emAnalise.length, 1); // candidatou há 2 dias
});

test("com poucas candidaturas, diz quantas faltam", () => {
  const d = diagnosticar(historicoExemplo().slice(0, 5), HOJE);
  assert.equal(d.pronto, false);
  assert.equal(d.faltam, MINIMO - 5);
});

test("acha os padrões que separam chamadas e sem resposta", () => {
  const d = diagnosticar(historicoExemplo(), HOJE, { fonte: (h) => h.fonte, idioma: () => "pt", notaATS: () => 85 });
  assert.equal(d.pronto, true);
  assert.equal(d.taxa, 33);
  assert.equal(d.notaChamadas, 79);
  assert.equal(d.notaSemResposta, 38);
  const ids = d.fatores.map((f) => f.id);
  for (const id of ["aderencia", "lacunas", "nivel", "ajustado", "contato", "rapidez", "site", "modalidade"]) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes("ats")); // todos com a mesma nota: não separa nada
  const lacunas = d.fatores.find((f) => f.id === "lacunas").lacunas;
  assert.equal(lacunas[0].nome, "Inglês");
  assert.equal(lacunas[0].semResposta, 20);
  assert.equal(d.conclusoes.length, 3);
  assert.ok(d.conclusoes.every((c) => c.texto.length > 20));
  const ajustado = d.fatores.find((f) => f.id === "ajustado").grupos;
  assert.deepEqual(ajustado.map((g) => g.nome), ["Com currículo ajustado no app", "Sem currículo ajustado"]);
});
