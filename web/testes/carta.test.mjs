import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crc32, zipar, curriculoDocx, cartaDocx } from "../docx.js";
import { conferirCarta, escreverComIA } from "../ia.js";
import { pedeCarta } from "../candidatura.js";
import { montarCarta, montarCurriculoAjustado } from "../textos.js";
import { Comparador } from "../motor.js";

const raiz = new URL("../../", import.meta.url);
const comp = new Comparador(JSON.parse(readFileSync(new URL("comparador/catalogo.json", raiz), "utf8")));
const cvTexto = readFileSync(new URL("exemplos/curriculo_exemplo.txt", raiz), "utf8");
const vaga = readFileSync(new URL("exemplos/vaga_analista_dados.txt", raiz), "utf8");
const texto = (bytes) => new TextDecoder().decode(bytes);

/** Lê um zip sem compressão e devolve { nome: conteúdo }. */
function abrirZip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const arquivos = {};
  let i = 0;
  while (v.getUint32(i, true) === 0x04034b50) {
    const tam = v.getUint32(i + 18, true);
    const n = v.getUint16(i + 26, true);
    const nome = texto(bytes.subarray(i + 30, i + 30 + n));
    const dados = bytes.subarray(i + 30 + n, i + 30 + n + tam);
    assert.equal(v.getUint32(i + 14, true), crc32(dados), `CRC de ${nome}`);
    arquivos[nome] = texto(dados);
    i += 30 + n + tam;
  }
  return arquivos;
}

test("crc32 confere com o valor de referência", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("zip guarda os arquivos com nome em UTF-8 e diretório central no fim", () => {
  const z = zipar([{ nome: "a.txt", texto: "olá" }, { nome: "pasta/b.xml", texto: "<x/>" }]);
  assert.deepEqual(abrirZip(z), { "a.txt": "olá", "pasta/b.xml": "<x/>" });
  const v = new DataView(z.buffer);
  assert.equal(v.getUint32(z.length - 22, true), 0x06054b50);
  assert.equal(v.getUint16(z.length - 22 + 10, true), 2);
});

test("currículo em Word tem as partes do .docx, as seções e o texto escapado", () => {
  const r = comp.comparar(vaga, cvTexto);
  const cv = montarCurriculoAjustado({ texto: cvTexto, resumo: "Dados & análise <com cuidado>.", resultado: r, comparador: comp });
  const z = abrirZip(curriculoDocx(cv, { cor: "#8f1d2c" }));
  for (const parte of ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml", "word/numbering.xml", "word/_rels/document.xml.rels"]) assert.ok(z[parte], parte);
  const doc = z["word/document.xml"];
  assert.match(doc, /Maria Exemplo/);
  assert.match(doc, /Dados &amp; análise &lt;com cuidado&gt;\./);
  assert.match(doc, /w:pStyle w:val="Heading1"/);
  assert.match(doc, /w:pStyle w:val="ListBullet"/);
  assert.match(doc, /<w:tab\/>/, "a data da experiência vai alinhada à direita");
  assert.match(z["word/styles.xml"], /8F1D2C/);
});

test("carta em Word: um parágrafo por bloco e o nome no topo", () => {
  const z = abrirZip(cartaDocx("Prezada equipe,\n\nTenho interesse na vaga.\n\nAtenciosamente,\nMaria", { nome: "Maria Exemplo" }));
  const doc = z["word/document.xml"];
  assert.equal((doc.match(/<w:p>/g) || []).length, 4);
  assert.match(doc, /Maria Exemplo/);
  assert.match(doc, /<w:br\/>/);
});

test("carta do app cita a empresa quando ela é conhecida", () => {
  const r = comp.comparar(vaga, cvTexto);
  const carta = montarCarta({ titulo: "Analista de Dados", nome: "Maria", resultado: r, comparador: comp, empresa: "Empresa X" });
  assert.match(carta, /^Prezada equipe de recrutamento da Empresa X,/);
  assert.match(carta, /vaga de Analista de Dados na Empresa X\./);
  assert.match(montarCarta({ titulo: "Analista", nome: "", resultado: r, comparador: comp }), /^Prezada equipe de recrutamento,/);
});

test("conferência da carta: competência fora do currículo e colchetes a completar", () => {
  const c = conferirCarta("Tenho experiência com Python e Docker. Atuei por [anos] na área.", "Desenvolvi análises em Python.", comp);
  assert.deepEqual(c.citadas, ["Docker"]);
  assert.deepEqual(c.colchetes, ["[anos]"]);
  assert.deepEqual(conferirCarta("Trabalhei com Python.", "Python e SQL", comp), { citadas: [], colchetes: [] });
  assert.deepEqual(conferirCarta("Trabalhei com Python. Estou estudando Docker para crescer na função.", "Python e SQL", comp).citadas, []);
});

test("vaga que pede carta de apresentação", () => {
  assert.ok(pedeCarta("Envie currículo e carta de apresentação para rh@empresa.com"));
  assert.ok(pedeCarta("Please send your CV and cover letter"));
  assert.ok(!pedeCarta("Envie o currículo para rh@empresa.com"));
});

test("carta da IA com número que não está no currículo é recusada", async () => {
  const original = globalThis.fetch;
  const resposta = (t) => ({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: t }] } }] }) });
  try {
    globalThis.fetch = async () => resposta("Prezada equipe, aumentei as vendas em 35% no último ano trabalhando com Python e SQL. Atenciosamente, Maria");
    await assert.rejects(escreverComIA({ tipo: "carta", provedor: "gemini", chave: "x", vaga: "Analista", curriculo: "Fiz análises em Python e SQL em 2025." }), /números que não estão/);
    globalThis.fetch = async () => resposta("Prezada equipe, desde 2025 faço análises em Python e SQL e quero contribuir com a equipe. Atenciosamente, Maria");
    const ok = await escreverComIA({ tipo: "carta", provedor: "gemini", chave: "x", vaga: "Analista", curriculo: "Fiz análises em Python e SQL em 2025." });
    assert.match(ok, /desde 2025/);
  } finally {
    globalThis.fetch = original;
  }
});

test("catálogo reconhece competências de vagas fora da tecnologia", () => {
  const achar = (t) => [...comp.encontrar(t)];
  assert.ok(achar("Vaga de repositor de mercadorias, com controle de validade").includes("Reposição de mercadorias"));
  assert.ok(achar("Auxiliar de cozinha com curso de manipulação de alimentos").includes("Boas práticas na manipulação de alimentos"));
  assert.ok(achar("Técnico de enfermagem para aferição de sinais vitais e coleta de sangue").includes("Coleta de exames"));
  assert.ok(achar("Recepcionista de clínica: agendamento de consultas e faturamento de guias TISS").includes("Faturamento hospitalar"));
  assert.ok(achar("Auxiliar de serviços gerais para limpeza e conservação").includes("Limpeza e conservação"));
  assert.ok(achar("Suporte técnico N1, atendimento de chamados (help desk)").includes("Suporte técnico"));
  assert.ok(achar("Disponibilidade para escala 12x36").includes("Flexibilidade de horário"));
  // Termos genéricos não viram competência: entrega de resultados, portaria ministerial, auxílio-creche.
  const geral = achar("Foco na entrega de resultados. Conforme a Portaria nº 10, oferecemos auxílio-creche.");
  for (const n of ["Roteirização e entregas", "Portaria e controle de acesso", "Educação infantil"]) assert.ok(!geral.includes(n), n);
});

test("pedido à IA pode ser cancelado e não tenta a reserva", async () => {
  const { ajustarCurriculoComIA } = await import("../ia.js");
  const original = globalThis.fetch;
  let chamadas = 0;
  globalThis.fetch = (_url, op) => { chamadas += 1; return new Promise((_ok, falha) => op.signal.addEventListener("abort", () => falha(new DOMException("parado", "AbortError")))); };
  try {
    const controle = new AbortController();
    setTimeout(() => controle.abort(), 20);
    await assert.rejects(
      ajustarCurriculoComIA({ provedor: "gemini", chave: "x", reserva: { provedor: "groq", chave: "y" }, curriculo: "Ana\nPython", vaga: "Python", atendidos: [], faltando: [], sinal: controle.signal }),
      (e) => e.name === "Cancelado",
    );
    assert.equal(chamadas, 1);
  } finally {
    globalThis.fetch = original;
  }
});
