import { test } from "node:test";
import assert from "node:assert/strict";
import { comVerboDeAcao, revisarLinhas, aplicarNaLinha } from "../revisao.js";

test("troca substantivo por verbo no passado", () => {
  assert.equal(comVerboDeAcao("- Desenvolvimento de sistemas web"), "Desenvolvi sistemas web");
  assert.equal(comVerboDeAcao("- Participação no projeto X"), "Participei do projeto X");
  assert.equal(comVerboDeAcao("- Suporte a usuários"), "Dei suporte a usuários");
  assert.equal(comVerboDeAcao("- Verificar notas fiscais"), "Verifiquei notas fiscais");
  assert.equal(comVerboDeAcao("- Realizando análises"), "Realizei análises");
});

test("não mexe no que já está bom", () => {
  assert.equal(comVerboDeAcao("- Atendi clientes"), null);
  assert.equal(comVerboDeAcao("- Familiar com Excel"), null);
});

test("revisa só itens de experiência e projetos", () => {
  const cv = "Resumo\nGosto de dados\nExperiência\n- Desenvolvimento de painéis em Power BI\n- Atendi 40 clientes por dia no balcão\nCompetências\n- Organização de arquivos";
  const r = revisarLinhas(cv);
  assert.equal(r.length, 1);
  assert.equal(r[0].indice, 3);
  assert.equal(r[0].sugerida, "- Desenvolvi painéis em Power BI");
  assert.ok(r[0].pedeNumero);
});

test("aplica a troca e o resultado na mesma linha", () => {
  const cv = "Experiência\n- Desenvolvimento de painéis";
  const novo = aplicarNaLinha(cv, 1, { nova: "- Desenvolvi painéis", resultado: "Reduzi o tempo do relatório em 2 horas" });
  assert.equal(novo, "Experiência\n- Desenvolvi painéis. Resultado: reduzi o tempo do relatório em 2 horas.");
});
