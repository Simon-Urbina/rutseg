"""Mide la recuperación de Uchi sin llamar al modelo.

Para cada pregunta revisa si alguno de los documentos esperados sale entre los que
se le pasan al modelo (los TOP_K del recuperador). Hay dos sets:
  - casos_recuperacion.json: el que se usó para ajustar el recuperador;
  - casos_recuperacion_control.json: preguntas nuevas que NO se usaron para ajustar,
    para saber si lo ajustado generaliza. Al agregar casos, agrégalos aquí.

    python evals/eval_recuperacion.py         # resumen y fallos
    python evals/eval_recuperacion.py -v      # además, lo que salió en cada caso
"""
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(AQUI))

from retriever import retriever  # noqa: E402

META = 0.90


def evaluar(archivo: str, verbose: bool = False) -> float:
    with open(os.path.join(AQUI, archivo), encoding="utf-8") as f:
        casos = json.load(f)
    print(f"== {archivo}")
    aciertos = 0
    for caso in casos:
        ids = [d["id"] for d in retriever.retrieve(caso["pregunta"])]
        ok = any(e in ids for e in caso["esperados"])
        aciertos += ok
        if not ok or verbose:
            print(("ok   " if ok else "FALLA"), caso["pregunta"])
            print("      salió:", ", ".join(ids) or "(nada)")
            if not ok:
                print("      esperaba:", ", ".join(caso["esperados"]))
    tasa = aciertos / len(casos)
    print(f"{aciertos}/{len(casos)} casos encuentran un documento esperado ({tasa:.0%}); meta {META:.0%}.\n")
    return tasa


if __name__ == "__main__":
    v = "-v" in sys.argv
    tasas = [evaluar(a, v) for a in ("casos_recuperacion.json", "casos_recuperacion_control.json")]
    sys.exit(0 if min(tasas) >= META else 1)
