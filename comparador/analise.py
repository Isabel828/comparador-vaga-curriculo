"""Extrai competências da vaga e do currículo e compara as duas listas."""

import re
import unicodedata
from dataclasses import dataclass, field

from comparador.habilidades import CATALOGO, POR_NOME

# Títulos que costumam abrir a parte de diferenciais de uma vaga.
TITULOS_DESEJAVEIS = (
    r"diferenciais?", r"desejaveis?", r"desejavel", r"sera um diferencial", r"seria um diferencial",
    r"nice to have", r"plus", r"bonus", r"conhecimentos? adicionais",
    r"preferred qualifications?", r"preferred", r"good to have",
)
# Títulos que voltam a parte obrigatória ou encerram a lista de requisitos.
TITULOS_OBRIGATORIOS = (
    r"requisitos?", r"obrigatorios?", r"exigencias", r"o que buscamos", r"qualificacoes",
    r"o que voce precisa ter", r"o que esperamos", r"requirements?", r"qualifications?",
    r"minimum qualifications?", r"what you(?:'ll)? need", r"responsabilidades", r"atribuicoes", r"responsibilities",
)
TITULOS_FIM = (
    r"beneficios", r"o que oferecemos", r"remuneracao", r"etapas do processo", r"benefits",
    r"informacoes adicionais", r"local de trabalho", r"jornada",
)
# Títulos de apresentação da empresa: o texto deles não é requisito, mas não encerra a vaga.
TITULOS_APRESENTACAO = (r"sobre (?:a|o|nos)(?: .*)?", r"about (?:us|the team|the company)", r"quem somos")


def normalizar(texto: str) -> str:
    """Minúsculas e sem acentos, para comparar 'Estatística' e 'estatistica'."""
    sem_acento = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    return sem_acento.lower()


def encontrar(texto: str) -> set[str]:
    """Devolve os nomes das competências do catálogo citadas no texto."""
    alvo = normalizar(texto)
    return {h.nome for h in CATALOGO if any(re.search(p, alvo) for p in h.padroes)}


def _eh_titulo(linha: str, titulos: tuple[str, ...]) -> bool:
    limpa = linha.strip(" :-•*#\t").strip()
    if not limpa or len(limpa) > 60:
        return False
    return any(re.fullmatch(rf"(?:.*\b)?{t}(?:\b.*)?", limpa) for t in titulos)


def separar_vaga(texto: str) -> tuple[str, str]:
    """Separa o texto da vaga em parte obrigatória e parte desejável, pelos títulos das seções."""
    obrigatoria, desejavel = [], []
    destino = obrigatoria
    for linha in normalizar(texto).splitlines():
        # "Requisitos: SQL e Python" na mesma linha: o título muda a seção e o resto vale como conteúdo.
        titulo, _, resto = linha.partition(":")
        resto = resto.strip() if _ else ""
        cabeca = titulo if resto else linha
        if _eh_titulo(cabeca, TITULOS_DESEJAVEIS):
            destino = desejavel
        elif _eh_titulo(cabeca, TITULOS_OBRIGATORIOS):
            destino = obrigatoria
        elif _eh_titulo(cabeca, TITULOS_FIM) or _eh_titulo(cabeca, TITULOS_APRESENTACAO):
            destino = None
        else:
            if destino is not None:
                destino.append(linha)
            continue
        if resto and destino is not None:
            destino.append(resto)
    return "\n".join(obrigatoria), "\n".join(desejavel)


@dataclass
class Requisitos:
    obrigatorios: set[str] = field(default_factory=set)
    desejaveis: set[str] = field(default_factory=set)


def requisitos_por_regras(texto_vaga: str) -> Requisitos:
    parte_obrigatoria, parte_desejavel = separar_vaga(texto_vaga)
    obrigatorios = encontrar(parte_obrigatoria)
    desejaveis = encontrar(parte_desejavel) - obrigatorios
    if not obrigatorios and not desejaveis:
        # nenhuma seção reconhecida trouxe competências: usa o texto todo como obrigatório
        obrigatorios = encontrar(texto_vaga)
    return Requisitos(obrigatorios, desejaveis)


@dataclass
class Resultado:
    obrigatorios_atendidos: list[str]
    obrigatorios_faltando: list[str]
    desejaveis_atendidos: list[str]
    desejaveis_faltando: list[str]
    outras_do_curriculo: list[str]
    cobertura_obrigatoria: float
    cobertura_desejavel: float

    @property
    def sem_requisitos(self) -> bool:
        return not (self.obrigatorios_atendidos or self.obrigatorios_faltando
                    or self.desejaveis_atendidos or self.desejaveis_faltando)

    @property
    def nivel(self) -> str:
        if self.sem_requisitos:
            return "Sem requisitos reconhecidos"
        if self.cobertura_obrigatoria is None:
            return "Vaga só com diferenciais"
        if self.cobertura_obrigatoria >= 80:
            return "Alta aderência"
        if self.cobertura_obrigatoria >= 50:
            return "Aderência média"
        return "Aderência baixa"

    def plano_de_estudo(self) -> list[tuple[str, str]]:
        """Sugestões para o que falta, primeiro os obrigatórios."""
        faltando = self.obrigatorios_faltando + self.desejaveis_faltando
        return [(nome, POR_NOME[nome].estudo) for nome in faltando]


def _ordenar(nomes: set[str]) -> list[str]:
    ordem = {h.nome: i for i, h in enumerate(CATALOGO)}
    return sorted(nomes, key=lambda n: ordem.get(n, len(ordem)))


def _cobertura(atendidos: set[str], total: set[str]) -> float | None:
    """Percentual coberto, ou None quando a vaga não pede nada naquela parte."""
    return round(100 * len(atendidos) / len(total), 1) if total else None


def comparar(requisitos: Requisitos, texto_curriculo: str) -> Resultado:
    do_curriculo = encontrar(texto_curriculo)
    obr_ok = requisitos.obrigatorios & do_curriculo
    des_ok = requisitos.desejaveis & do_curriculo
    return Resultado(
        obrigatorios_atendidos=_ordenar(obr_ok),
        obrigatorios_faltando=_ordenar(requisitos.obrigatorios - do_curriculo),
        desejaveis_atendidos=_ordenar(des_ok),
        desejaveis_faltando=_ordenar(requisitos.desejaveis - do_curriculo),
        outras_do_curriculo=_ordenar(do_curriculo - requisitos.obrigatorios - requisitos.desejaveis),
        cobertura_obrigatoria=_cobertura(obr_ok, requisitos.obrigatorios),
        cobertura_desejavel=_cobertura(des_ok, requisitos.desejaveis),
    )
