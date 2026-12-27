"""Catálogo de competências: nome, área, formas de escrita reconhecidas e sugestão de estudo."""

from dataclasses import dataclass


@dataclass(frozen=True)
class Habilidade:
    nome: str
    area: str
    padroes: tuple[str, ...]
    estudo: str


# Os padrões são expressões regulares aplicadas ao texto em minúsculas e sem acentos.
CATALOGO: tuple[Habilidade, ...] = (
    # Linguagens
    Habilidade("Python", "Linguagens", (r"python",), "Exercícios de pandas e um projeto pequeno de análise publicado no GitHub."),
    Habilidade("R", "Linguagens", (r"\blinguagem r\b", r"\bem r\b", r"\br\s*(?:,|/|e)\s*python", r"python\s*(?:,|/|e|ou)\s*r\b", r"\brstudio\b"), "Curso introdutório de R com tidyverse e ggplot2."),
    Habilidade("SQL", "Linguagens", (r"\bsql\b", r"consultas? em banco", r"\bqueries\b"), "Praticar JOIN, GROUP BY, CTEs e funções de janela com uma base real."),
    Habilidade("JavaScript", "Linguagens", (r"javascript", r"\bjs\b"), "Fundamentos de JavaScript e manipulação de dados no navegador."),
    Habilidade("TypeScript", "Linguagens", (r"typescript",), "Tipos básicos e um projeto Node.js em TypeScript."),
    Habilidade("Java", "Linguagens", (r"\bjava\b(?!script)",), "Orientação a objetos e coleções em Java."),
    Habilidade("C", "Linguagens", (r"\blinguagem c\b", r"\bc/c\+\+", r"\bem c\b"), "Ponteiros, structs e um projeto embarcado em C."),
    # Dados
    Habilidade("pandas", "Dados", (r"pandas",), "Limpeza, junção e agregação de tabelas com pandas."),
    Habilidade("NumPy", "Dados", (r"numpy",), "Operações vetorizadas e estatística básica com NumPy."),
    Habilidade("Excel", "Dados", (r"excel", r"planilhas?"), "Tabela dinâmica, PROCX e gráficos no Excel."),
    Habilidade("ETL", "Dados", (r"\betl\b", r"\belt\b", r"pipelines? de dados"), "Montar um pipeline que extrai, trata e carrega dados com Python e SQL."),
    Habilidade("Estatística", "Dados", (r"estatistica", r"testes? de hipotese", r"teste a/b", r"\ba/b\b"), "Estatística descritiva, intervalos de confiança e teste A/B."),
    Habilidade("Bancos relacionais", "Dados", (r"postgres", r"mysql", r"sql server", r"oracle", r"bancos? de dados relaciona"), "Modelagem relacional e prática em PostgreSQL."),
    Habilidade("NoSQL", "Dados", (r"nosql", r"mongodb", r"dynamodb", r"cassandra"), "Documentos e consultas básicas no MongoDB."),
    Habilidade("Spark", "Dados", (r"\bspark\b", r"pyspark", r"databricks"), "PySpark no Databricks Community Edition."),
    # Visualização
    Habilidade("Power BI", "Visualização", (r"power ?bi", r"\bdax\b"), "Modelo estrela, medidas DAX e um painel publicado."),
    Habilidade("Tableau", "Visualização", (r"tableau",), "Tableau Public com um painel de vendas."),
    Habilidade("Looker", "Visualização", (r"looker", r"data studio"), "Looker Studio conectado a uma planilha."),
    Habilidade("Storytelling com dados", "Visualização", (r"storytelling", r"apresentar (?:os )?resultados", r"comunicar (?:os )?insights"), "Transformar uma análise em uma apresentação de 5 slides com recomendação."),
    # Machine learning e IA
    Habilidade("Machine learning", "IA", (r"machine learning", r"aprendizado de maquina", r"modelos? preditivos?", r"scikit", r"sklearn"), "Classificação e regressão com scikit-learn, com validação cruzada."),
    Habilidade("Deep learning", "IA", (r"deep learning", r"redes neurais", r"tensorflow", r"pytorch", r"keras"), "Rede neural simples com PyTorch ou Keras."),
    Habilidade("LLMs e IA generativa", "IA", (r"\bllms?\b", r"ia generativa", r"genai", r"openai", r"gemini", r"prompt", r"\brag\b", r"langchain"), "Chamar uma API de LLM com saída em JSON validada."),
    Habilidade("NLP", "IA", (r"\bnlp\b", r"processamento de linguagem natural"), "Classificação de texto com TF-IDF e regressão logística."),
    Habilidade("Séries temporais", "IA", (r"series? temporais?", r"forecast", r"previsao de demanda"), "Previsão com média móvel, sazonalidade e validação no tempo."),
    # Engenharia e ferramentas
    Habilidade("Git", "Ferramentas", (r"\bgit\b", r"github", r"gitlab", r"versionamento"), "Fluxo com branches e pull requests no GitHub."),
    Habilidade("APIs REST", "Ferramentas", (r"\bapis?\b", r"\brest\b"), "Consumir e criar uma API REST com FastAPI."),
    Habilidade("Docker", "Ferramentas", (r"docker", r"conteineres?", r"containers?"), "Empacotar uma aplicação Python em um contêiner."),
    Habilidade("Nuvem", "Ferramentas", (r"\baws\b", r"azure", r"\bgcp\b", r"google cloud", r"bigquery", r"cloud"), "Fundamentos de uma nuvem (AWS, Azure ou GCP) com um serviço de dados."),
    Habilidade("Testes automatizados", "Ferramentas", (r"testes? automatizados?", r"pytest", r"testes unitarios"), "Escrever testes com pytest para funções de tratamento de dados."),
    Habilidade("Automação", "Ferramentas", (r"automac", r"\bn8n\b", r"\brpa\b", r"power automate"), "Automatizar um fluxo repetitivo com Python ou n8n."),
    # Comportamentais
    Habilidade("Comunicação", "Comportamentais", (r"comunicac",), "Explicar um projeto em 2 minutos para quem não é da área."),
    Habilidade("Trabalho em equipe", "Comportamentais", (r"trabalho em equipe", r"colaborac"), "Contar um caso de projeto em equipe com a sua parte clara."),
    Habilidade("Inglês", "Comportamentais", (r"ingles", r"\benglish\b"), "Ler documentação técnica e praticar conversação sobre os seus projetos."),
)

POR_NOME = {h.nome: h for h in CATALOGO}
