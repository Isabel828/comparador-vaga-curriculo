"""Uso: python -m comparador vaga.txt curriculo.txt"""

import sys
from pathlib import Path

from comparador.analise import comparar
from comparador.llm import extrair_requisitos


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 1
    vaga, curriculo = (Path(a).read_text(encoding="utf-8") for a in sys.argv[1:])
    requisitos, origem = extrair_requisitos(vaga)
    r = comparar(requisitos, curriculo)
    if r.sem_requisitos:
        print("Não encontrei na vaga nenhuma competência do catálogo.")
        return 0
    cobertura = "sem obrigatórios" if r.cobertura_obrigatoria is None else f"{r.cobertura_obrigatoria:.0f}%"
    print(f"{r.nivel}: {cobertura} dos requisitos obrigatórios (classificação por {origem})")
    print(f"Obrigatórios que você tem: {', '.join(r.obrigatorios_atendidos) or '-'}")
    print(f"Obrigatórios que faltam:   {', '.join(r.obrigatorios_faltando) or '-'}")
    print(f"Diferenciais que você tem: {', '.join(r.desejaveis_atendidos) or '-'}")
    print(f"Diferenciais que faltam:   {', '.join(r.desejaveis_faltando) or '-'}")
    if r.plano_de_estudo():
        print("\nO que estudar:")
        for nome, dica in r.plano_de_estudo():
            print(f"- {nome}: {dica}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
