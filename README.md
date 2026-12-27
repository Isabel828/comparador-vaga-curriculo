# Comparador de Vaga x Currículo

**Mostra quais requisitos de uma vaga o currículo cobre, o que falta e o que estudar**

`Python 3.12` · `Streamlit` · `JavaScript (PWA)` · `LLM opcional com validação` · `22 testes automatizados`

**Usar no celular:** [isabel828.github.io/comparador](https://isabel828.github.io/comparador/)

Quem procura emprego lê dezenas de vagas e precisa decidir rápido onde vale se candidatar e o que estudar. A aplicação recebe a descrição da vaga e o currículo (texto ou PDF), separa os requisitos obrigatórios dos diferenciais, compara com as competências do currículo e mostra a cobertura, as lacunas e uma sugestão de estudo para cada uma.

<img src="docs/tela.png" alt="Tela do comparador com a cobertura dos requisitos e o plano de estudo" width="820">

## Aplicativo para celular

A pasta [`web/`](web) tem a mesma análise em JavaScript, como aplicativo web instalável (PWA). Ele roda no próprio aparelho: o texto da vaga e do currículo não é enviado para nenhum servidor.

<img src="docs/app-celular.png" alt="Resultado no celular: 50% dos requisitos obrigatórios, com o trecho do currículo onde cada competência foi encontrada" width="300" align="right">

- **Instalar:** abra [isabel828.github.io/comparador](https://isabel828.github.io/comparador/) no Chrome do Android e toque em "Instalar" (ou no menu, "Adicionar à tela inicial"). No iPhone, no Safari: Compartilhar, "Adicionar à Tela de Início".
- **Currículo em PDF** lido no aparelho com pdf.js, e guardado para as próximas vagas (pode desligar).
- **Evidência:** para cada requisito atendido, mostra a linha do currículo onde ele aparece.
- **Como melhorar:** para cada lacuna, uma sugestão de estudo e um exemplo de frase para o currículo, para quem já tem a experiência mas não escreveu com as palavras da vaga.
- **Palavras-chave** da vaga para copiar, e **histórico** das vagas comparadas.
- **Funciona sem internet** depois da primeira abertura.

<br clear="right">

## Sumário

- [Problema](#problema)
- [Como resolve](#como-resolve)
- [Tecnologias](#tecnologias)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Instalação e execução](#instalação-e-execução)
- [Regras de classificação](#regras-de-classificação)
- [Uso de IA](#uso-de-ia)
- [Decisões técnicas](#decisões-técnicas)
- [Testes automatizados](#testes-automatizados)
- [Limitações](#limitações)
- [Licença](#licença)

## Problema

- As vagas misturam requisitos obrigatórios, diferenciais, responsabilidades e benefícios no mesmo texto.
- A mesma competência aparece escrita de várias formas: "Power BI" e "PowerBI", "estatística" e "testes de hipótese", "machine learning" e "aprendizado de máquina".
- Plataformas de vagas dão uma nota de aderência sem explicar o que está faltando nem o que fazer a respeito.

## Como resolve

1. **Separa a vaga em seções** pelos títulos, em português ou inglês ("Requisitos", "Responsabilidades", "Diferenciais", "Minimum Qualifications", "Benefícios"...). Requisitos e responsabilidades viram obrigatórios, diferenciais viram desejáveis, e a apresentação da empresa e os benefícios são ignorados.
2. **Reconhece as competências** com um catálogo de 45 itens em 6 áreas, cada um com as formas de escrita mais comuns, ignorando acentos e maiúsculas.
3. **Compara com o currículo** e calcula a cobertura dos obrigatórios e dos diferenciais.
4. **Classifica a aderência**: alta (80% ou mais dos obrigatórios), média (50% a 79%) ou baixa.
5. **Monta um plano de estudo** com uma sugestão prática para cada competência que falta, primeiro as obrigatórias.

Exemplo com os arquivos fictícios de [`exemplos/`](exemplos):

```
Aderência média: 50% dos requisitos obrigatórios (classificação por regras)
Obrigatórios que você tem: Python, SQL, pandas, Power BI
Obrigatórios que faltam:   Estatística, Storytelling com dados, Comunicação, Indicadores de negócio
Diferenciais que você tem: Git
Diferenciais que faltam:   Nuvem, Inglês
```

## Tecnologias

| Tecnologia | Uso |
|---|---|
| Python | Extração, comparação e regras |
| Streamlit | Interface web em Python |
| JavaScript, HTML e CSS | Aplicativo para celular (PWA), sem servidor |
| pdf.js | Leitura do PDF no aparelho |
| pypdf | Leitura do currículo em PDF |
| API compatível com OpenAI | Classificação opcional dos requisitos por IA |
| pytest, node:test e GitHub Actions | Testes a cada envio |

## Estrutura do projeto

```
comparador-vaga-curriculo/
├── comparador/
│   ├── catalogo.json     # Competências, padrões de escrita, sugestão de estudo e exemplo de frase
│   ├── habilidades.py    # Carrega o catálogo
│   ├── analise.py        # Separação da vaga em seções, extração e comparação
│   ├── llm.py            # Classificação por IA com validação e regras de reserva
│   └── __main__.py       # Uso pelo terminal
├── app.py                # Interface web em Python
├── web/                  # Aplicativo para celular
│   ├── motor.js          # Mesma lógica de analise.py
│   ├── app.js            # Tela, leitura de PDF, histórico
│   ├── sw.js             # Funcionamento sem internet
│   └── testes/           # Testes do motor, comparando com a versão em Python
├── exemplos/             # Vaga e currículo fictícios
├── testes/               # Testes automatizados
└── docs/
```

## Instalação e execução

```bash
git clone https://github.com/Isabel828/comparador-vaga-curriculo.git
cd comparador-vaga-curriculo
pip install -r requirements.txt
```

Interface web:

```bash
streamlit run app.py
```

Terminal:

```bash
python -m comparador exemplos/vaga_analista_dados.txt exemplos/curriculo_exemplo.txt
```

Aplicativo para celular, no computador:

```bash
cd web
python -m http.server 8000
```

e abra http://localhost:8000.

## Regras de classificação

| Situação | Tratamento |
|---|---|
| Texto antes de qualquer título | Obrigatório |
| Seções "Requisitos", "Qualificações", "Responsabilidades", "O que buscamos", "Requirements", "Minimum Qualifications" | Obrigatório |
| Seções "Diferenciais", "Desejável", "Será um diferencial", "Nice to have", "Preferred Qualifications" | Desejável |
| Seções "Sobre a empresa", "Sobre nós", "About us" | Ignoradas, sem encerrar a leitura da vaga |
| Seções "Benefícios", "Remuneração", "Informações adicionais", "Etapas do processo" | Ignoradas |
| Competência citada como obrigatória e também como diferencial | Conta só como obrigatória |
| Vaga sem nenhum título, ou com títulos que não trouxeram competências | Todo o texto vale como obrigatório |
| Nenhuma competência do catálogo na vaga | A tela avisa, em vez de mostrar uma cobertura de 100% |

## Uso de IA

Com uma chave de API no ambiente (`LLM_CHAVE`, veja [`.env.example`](.env.example)), um modelo de linguagem classifica os requisitos da vaga. A resposta passa por validação antes de ser usada:

- precisa ser JSON com as listas `obrigatorios` e `desejaveis`;
- nomes fora do catálogo são descartados;
- se a resposta vier vazia, fora do formato, ou a API falhar, o sistema usa as regras.

A tela sempre informa se a classificação veio da IA ou das regras.

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| Catálogo fechado de competências | Resultado explicável e testável; a IA só escolhe entre nomes conhecidos |
| Regras como padrão e IA como opção | Funciona sem custo e sem internet; a IA melhora casos com texto ambíguo |
| Comparação sem acentos e em minúsculas | "Estatística" e "estatistica" contam como a mesma competência |
| Sugestão de estudo junto da lacuna | A saída responde "o que faço agora?", não só dá uma nota |
| Um catálogo em JSON para Python e JavaScript | As duas versões dão o mesmo resultado; um teste falha se os dois arquivos ficarem diferentes |
| Análise no aparelho, sem servidor | Currículo tem dados pessoais; nada sai do celular, e o app é publicado de graça |

## Testes automatizados

```bash
python -m pytest
node --test web/testes/motor.test.mjs
```

Os 14 testes em Python cobrem: variações de escrita, Java x JavaScript, separação das seções da vaga, requisitos da vaga de exemplo, vaga sem títulos, vaga que começa apresentando a empresa, vaga em inglês, títulos desconhecidos, vaga sem competências conhecidas, cobertura e plano de estudo, validação da resposta da IA (formato certo, nomes inventados e formato errado) e uso das regras quando a IA falha.

Os 8 testes do aplicativo conferem que o motor em JavaScript dá o mesmo resultado que o Python na vaga de exemplo, a evidência do currículo, o plano com exemplo de frase, vagas em português e inglês, vaga sem competências conhecidas e o catálogo igual nas duas versões.

## Limitações

- Reconhece só as competências do catálogo; uma tecnologia fora dele não aparece.
- Não avalia nível (júnior, pleno) nem anos de experiência.
- Ter a palavra no currículo não significa domínio: o resultado é um ponto de partida, não um veredito.
- PDFs escaneados como imagem não têm texto para extrair.
- O exemplo de frase é um modelo: só deve ir para o currículo o que a pessoa realmente fez.

## Licença

Código sob a licença MIT. A vaga e o currículo de exemplo são fictícios.

## Autora

**Isabel Conceição Sousa** · [LinkedIn](https://www.linkedin.com/in/isabel-sousa-49b588197/) · [GitHub](https://github.com/Isabel828) · [Portfólio](https://isabel828.github.io)
