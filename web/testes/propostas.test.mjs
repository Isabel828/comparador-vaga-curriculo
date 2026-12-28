import { test } from "node:test";
import assert from "node:assert/strict";
import { inssClt, irrf, impostoTabela, calcularClt, calcularPj, faturamentoParaEmpatar } from "../propostas.js";

test("INSS 2026 por faixa e no teto", () => {
  assert.equal(inssClt(1621), 121.58);
  assert.equal(inssClt(8475.55), 988.09);
  assert.equal(inssClt(15000), 988.09);
});

test("IR 2026: isento até R$ 5 mil e redutor até R$ 7.350", () => {
  assert.equal(impostoTabela(4392.81), 312.89);
  assert.equal(irrf(5000, { inss: inssClt(5000) }), 0);
  assert.equal(irrf(6000, { inss: inssClt(6000) }), 385.1);
  assert.ok(irrf(10000, { inss: inssClt(10000) }) > 1500);
});

test("CLT soma férias, 13º, FGTS e benefícios", () => {
  const c = calcularClt({ bruto: 3000, beneficios: 500 });
  assert.equal(c.fgts, 3200);
  assert.ok(c.anual > c.mensal.liquido * 13);
});

test("PJ desconta imposto, contador e INSS do pró-labore", () => {
  const p = calcularPj({ faturamento: 10000 });
  assert.equal(p.imposto, 600);
  assert.equal(p.inss, 308);
  assert.equal(p.liquidoMes, 10000 - 600 - 250 - 308 - p.ir);
});

test("faturamento para empatar com a CLT", () => {
  const clt = calcularClt({ bruto: 5000, beneficios: 600 });
  const f = faturamentoParaEmpatar(clt, {});
  assert.ok(Math.abs(calcularPj({ faturamento: f }).anual - clt.anual) < 30);
  assert.ok(f > 5000);
});
