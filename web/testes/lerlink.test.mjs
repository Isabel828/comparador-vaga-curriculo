import { test } from "node:test";
import assert from "node:assert/strict";
import { limparTextoDaPagina, pareceBloqueada, lerVagaDoLink, LEITOR } from "../lerlink.js";

const PAGINA = `Title: Analista de Dados Júnior - Acme
URL Source: https://acme.gupy.io/jobs/1
Markdown Content:
![logo](https://x/logo.png)
Aceitar cookies
# Analista de Dados Júnior
**Acme** · São Luís, MA
## Requisitos
* SQL e [Power BI](https://powerbi.com)
* Python
## Diferenciais
* Inglês intermediário
${"Texto da vaga com responsabilidades e detalhes. ".repeat(8)}`;

test("limpa a marcação e o ruído da página", () => {
  const { titulo, texto } = limparTextoDaPagina(PAGINA);
  assert.equal(titulo, "Analista de Dados Júnior - Acme");
  assert.ok(texto.startsWith("Analista de Dados Júnior\nAcme · São Luís, MA"));
  assert.match(texto, /- SQL e Power BI/);
  assert.ok(!/cookies|!\[|\]\(/i.test(texto));
});

test("reconhece página de login ou vazia", () => {
  assert.ok(pareceBloqueada("Entrar"));
  assert.ok(pareceBloqueada(`Join LinkedIn to see this job. ${"x ".repeat(200)}`));
  assert.equal(pareceBloqueada(limparTextoDaPagina(PAGINA).texto), false);
});

test("lê a vaga pelo leitor e explica quando não dá", async () => {
  let pedido = "";
  const ok = await lerVagaDoLink("https://acme.gupy.io/jobs/1", { buscar: async (u) => { pedido = u; return { ok: true, status: 200, text: async () => PAGINA }; } });
  assert.equal(pedido, `${LEITOR}https://acme.gupy.io/jobs/1`);
  assert.match(ok.texto, /Requisitos/);
  await assert.rejects(lerVagaDoLink("https://www.linkedin.com/jobs/view/1", { buscar: async () => ({ ok: true, status: 200, text: async () => "Title: LinkedIn\nMarkdown Content:\nSign in to view" }) }), /pede login/);
  await assert.rejects(lerVagaDoLink("https://x.com/1", { buscar: async () => ({ ok: false, status: 429, text: async () => "" }) }), /Espere um minuto/);
  await assert.rejects(lerVagaDoLink("ftp://x"), /não parece válido/);
  await assert.rejects(lerVagaDoLink("https://x.com/1", { buscar: async () => { throw new TypeError("offline"); } }), /Sem conexão/);
});
