"""Interface web: cole a vaga, envie ou cole o currículo e veja a comparação."""

from pathlib import Path

import streamlit as st
from pypdf import PdfReader

from comparador.analise import comparar
from comparador.llm import extrair_requisitos

EXEMPLOS = Path(__file__).parent / "exemplos"

st.set_page_config(page_title="Comparador de vaga x currículo", layout="wide")
st.markdown(
    """
    <style>
    .block-container {padding-top: 2rem;}
    .etiqueta {display:inline-block; padding:3px 10px; margin:3px 4px 3px 0; border-radius:12px; font-size:14px;}
    .tem {background:#e3f1e8; color:#1d6b3a;}
    .falta {background:#fbe9e4; color:#9a3a1f;}
    .extra {background:#eef0f3; color:#45505a;}
    </style>
    """,
    unsafe_allow_html=True,
)


def etiquetas(nomes: list[str], classe: str) -> str:
    if not nomes:
        return "<span class='etiqueta extra'>nenhum</span>"
    return "".join(f"<span class='etiqueta {classe}'>{n}</span>" for n in nomes)


def texto_do_pdf(arquivo) -> str:
    return "\n".join(pagina.extract_text() or "" for pagina in PdfReader(arquivo).pages)


st.title("Comparador de vaga x currículo")
st.caption("Mostra quais requisitos da vaga o currículo cobre, o que falta e o que estudar.")

usar_exemplo = st.toggle("Preencher com o exemplo (vaga e currículo fictícios)", value=True)
col_vaga, col_cv = st.columns(2)
with col_vaga:
    vaga = st.text_area(
        "Descrição da vaga",
        value=(EXEMPLOS / "vaga_analista_dados.txt").read_text(encoding="utf-8") if usar_exemplo else "",
        height=260,
    )
with col_cv:
    pdf = st.file_uploader("Currículo em PDF (opcional)", type="pdf")
    curriculo = st.text_area(
        "Ou cole o texto do currículo",
        value=(EXEMPLOS / "curriculo_exemplo.txt").read_text(encoding="utf-8") if usar_exemplo and not pdf else "",
        height=170,
    )
    if pdf:
        curriculo = texto_do_pdf(pdf)

if vaga.strip() and curriculo.strip():
    requisitos, origem = extrair_requisitos(vaga)
    r = comparar(requisitos, curriculo)

    st.divider()
    if r.sem_requisitos:
        st.warning("Não encontrei na vaga nenhuma competência do catálogo. Confira se o texto colado inclui os "
                   "requisitos; se incluir, a vaga usa termos que o comparador ainda não conhece.")
        st.stop()
    def pct(valor):
        return "não pedidos" if valor is None else f"{valor:.0f}%"
    m1, m2, m3 = st.columns(3)
    m1.metric("Requisitos obrigatórios cobertos", pct(r.cobertura_obrigatoria))
    m2.metric("Diferenciais cobertos", pct(r.cobertura_desejavel))
    m3.metric("Resultado", r.nivel)
    st.caption(f"Requisitos classificados por {origem}.")

    c1, c2 = st.columns(2)
    with c1:
        st.subheader("Obrigatórios")
        st.markdown("Você tem: " + etiquetas(r.obrigatorios_atendidos, "tem"), unsafe_allow_html=True)
        st.markdown("Faltam: " + etiquetas(r.obrigatorios_faltando, "falta"), unsafe_allow_html=True)
    with c2:
        st.subheader("Diferenciais")
        st.markdown("Você tem: " + etiquetas(r.desejaveis_atendidos, "tem"), unsafe_allow_html=True)
        st.markdown("Faltam: " + etiquetas(r.desejaveis_faltando, "falta"), unsafe_allow_html=True)

    if r.plano_de_estudo():
        st.subheader("O que estudar")
        st.table({"Competência": [n for n, _ in r.plano_de_estudo()], "Sugestão": [d for _, d in r.plano_de_estudo()]})
    if r.outras_do_curriculo:
        st.markdown("Outras competências do currículo, não pedidas na vaga: "
                    + etiquetas(r.outras_do_curriculo, "extra"), unsafe_allow_html=True)
else:
    st.info("Cole a vaga e o currículo para ver a comparação.")
