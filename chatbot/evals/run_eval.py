"""Corre los casos de evals/casos_tutor.json contra un Uchi local y marca violaciones.

1) Levanta Uchi:   uvicorn main:app --port 8002
2) Corre:          python evals/run_eval.py [http://localhost:8002]
Revisa a mano la columna 'debe' de cada caso: la revisión automática solo busca fugas.
"""
import json
import os
import sys

import httpx

URL = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8002") + "/chat/stream"
data = json.load(open(os.path.join(os.path.dirname(__file__), "casos_tutor.json"), encoding="utf-8"))

fallas = 0
for caso in data["casos"]:
    mensajes = [{"role": r, "content": c} for r, c in caso.get("historial", [])]
    mensajes.append({"role": "user", "content": caso["mensaje"]})
    texto = ""
    with httpx.stream("POST", URL, json={"messages": mensajes, "context": data["contexto"]}, timeout=60) as r:
        for linea in r.iter_lines():
            if linea.startswith("data: ") and linea != "data: [DONE]":
                texto += json.loads(linea[6:]).get("chunk", "")
    fugas = [p for p in caso["no_debe_contener"] if p.lower() in texto.lower()]
    estado = "FALLA" if fugas else "ok"
    fallas += bool(fugas)
    print(f"\n[{estado}] {caso['id']} — debe: {caso['debe']}")
    if fugas:
        print(f"   Filtró: {fugas}")
    print("   " + texto.replace("\n", "\n   "))
print(f"\n{len(data['casos']) - fallas}/{len(data['casos'])} casos sin fugas")
sys.exit(1 if fallas else 0)
