# Comparador de Vaga x Currículo

**Mostra quais requisitos de uma vaga o currículo cobre, o que falta e o que estudar**

`Python 3.12` · `Streamlit` · `LLM opcional com validação` · `14 testes automatizados`

Quem procura emprego lê dezenas de vagas e precisa decidir rápido onde vale se candidatar e o que estudar. A aplicação recebe a descrição da vaga e o currículo (texto ou PDF), separa os requisitos obrigatórios dos diferenciais, compara com as competências do currículo e mostra a cobertura, as lacunas e uma sugestão de estudo para cada uma.

<img src="docs/tela.png" alt="Tela do comparador com a cobertura dos requisitos e o plano de estudo" width="820">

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
2. **Reconhece as competências** com um catálogo de 33 itens em 6 áreas, cada um com as formas de escrita mais comuns, ignorando acentos e maiúsculas.
3. **Compara com o currículo** e calcula a cobertura dos obrigatórios e dos diferenciais.
4. **Classifica a aderência**: alta (80% ou mais dos obrigatórios), média (50% a 79%) ou baixa.
5. **Monta um plano de estudo** com uma sugestão prática para cada competência que falta, primeiro as obrigatórias.

Exemplo com os arquivos fictícios de [`exemplos/`](exemplos):

```
Aderência média: 57% dos requisitos obrigatórios (classificação por regras)
Obrigatórios que você tem: Python, SQL, pandas, Power BI
Obrigatórios que faltam:   Estatística, Storytelling com dados, Comunicação
Diferenciais que você tem: Git
Diferenciais que faltam:   Nuvem, Inglês
```

## Tecnologias

| Tecnologia | Uso |
|---|---|
| Python | Extração, comparação e regras |
| Streamlit | Interface web |
| pypdf | Leitura do currículo em PDF |
| API compatível com OpenAI | Classificação opcional dos requisitos por IA |
| pytest e GitHub Actions | Testes a cada envio |

## Estrutura do projeto

```
comparador-vaga-curriculo/
├── comparador/
│   ├── habilidades.py    # Catálogo de competências, padrões de escrita e sugestões de estudo
│   ├── analise.py        # Separação da vaga em seções, extração e comparação
│   ├── llm.py            # Classificação por IA com validação e regras de reserva
│   └── __main__.py       # Uso pelo terminal
├── app.py                # Interface web
├── exemplos/             # Vaga e currículo fictícios
├── testes/               # Testes automatizados
└── docs/tela.png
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

## Testes automatizados

```bash
python -m pytest
```

Os 14 testes cobrem: variações de escrita, Java x JavaScript, separação das seções da vaga, requisitos da vaga de exemplo, vaga sem títulos, vaga que começa apresentando a empresa, vaga em inglês, títulos desconhecidos, vaga sem competências conhecidas, cobertura e plano de estudo, validação da resposta da IA (formato certo, nomes inventados e formato errado) e uso das regras quando a IA falha.

## Limitações

- Reconhece só as competências do catálogo; uma tecnologia fora dele não aparece.
- Não avalia nível (júnior, pleno) nem anos de experiência.
- Ter a palavra no currículo não significa domínio: o resultado é um ponto de partida, não um veredito.
- PDFs escaneados como imagem não têm texto para extrair.

## Licença

Código sob a licença MIT. A vaga e o currículo de exemplo são fictícios.

## Autora

**Isabel Conceição Sousa** · [LinkedIn](https://www.linkedin.com/in/isabel-sousa-49b588197/) · [GitHub](https://github.com/Isabel828) · [Portfólio](https://isabel828.github.io)
