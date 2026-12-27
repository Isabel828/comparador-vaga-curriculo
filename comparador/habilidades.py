"""Catálogo de competências: nome, área, formas de escrita reconhecidas, sugestão de estudo e exemplo de frase.

O catálogo fica em catalogo.json e é o mesmo usado pelo aplicativo web, para os dois darem o mesmo resultado.
"""

import json
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Habilidade:
    nome: str
    area: str
    padroes: tuple[str, ...]  # expressões regulares aplicadas ao texto em minúsculas e sem acentos
    estudo: str
    exemplo: str


def _carregar() -> tuple[Habilidade, ...]:
    dados = json.loads((Path(__file__).parent / "catalogo.json").read_text(encoding="utf-8"))
    return tuple(Habilidade(h["nome"], h["area"], tuple(h["padroes"]), h["estudo"], h["exemplo"]) for h in dados)


CATALOGO: tuple[Habilidade, ...] = _carregar()
POR_NOME = {h.nome: h for h in CATALOGO}
