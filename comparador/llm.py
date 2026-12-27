"""Classificação dos requisitos da vaga com um LLM, opcional e sempre validada.

Sem chave de API, ou se a resposta do modelo vier fora do formato, o sistema usa as regras.
"""

import json
import os
import urllib.request

from comparador.analise import Requisitos, requisitos_por_regras
from comparador.habilidades import POR_NOME

INSTRUCAO = (
    "Você recebe a descrição de uma vaga. Classifique cada competência da lista permitida que aparece "
    "na vaga como obrigatória ou desejável (diferencial). Use apenas nomes exatos da lista. "
    'Responda só com JSON no formato {"obrigatorios": [...], "desejaveis": [...]}.\n'
    "Lista permitida: " + ", ".join(POR_NOME)
)


def validar(resposta: str) -> Requisitos | None:
    """Aceita só JSON com as duas listas e nomes que existem no catálogo."""
    try:
        dados = json.loads(resposta)
    except (json.JSONDecodeError, TypeError):
        return None
    if not isinstance(dados, dict):
        return None
    listas = dados.get("obrigatorios"), dados.get("desejaveis")
    if not all(isinstance(lista, list) for lista in listas):
        return None
    obrigatorios = {n for n in listas[0] if isinstance(n, str) and n in POR_NOME}
    desejaveis = {n for n in listas[1] if isinstance(n, str) and n in POR_NOME} - obrigatorios
    if not obrigatorios and not desejaveis:
        return None
    return Requisitos(obrigatorios, desejaveis)


def _chamar_api(texto_vaga: str) -> str:
    url = os.environ.get("LLM_URL", "https://api.openai.com/v1/chat/completions")
    corpo = {
        "model": os.environ.get("LLM_MODELO", "gpt-4o-mini"),
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [{"role": "system", "content": INSTRUCAO}, {"role": "user", "content": texto_vaga[:12000]}],
    }
    pedido = urllib.request.Request(
        url,
        data=json.dumps(corpo).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {os.environ['LLM_CHAVE']}"},
    )
    with urllib.request.urlopen(pedido, timeout=30) as resposta:
        return json.load(resposta)["choices"][0]["message"]["content"]


def extrair_requisitos(texto_vaga: str, chamar=None) -> tuple[Requisitos, str]:
    """Devolve os requisitos e a origem ("IA" ou "regras")."""
    if chamar is None:
        if not os.environ.get("LLM_CHAVE"):
            return requisitos_por_regras(texto_vaga), "regras"
        chamar = _chamar_api
    try:
        validado = validar(chamar(texto_vaga))
    except Exception:  # falha de rede, cota ou formato: segue com as regras
        validado = None
    if validado is None:
        return requisitos_por_regras(texto_vaga), "regras"
    return validado, "IA"
