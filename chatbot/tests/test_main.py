"""Pruebas offline de main.py: IP del cliente, errores del modelo a mitad del stream y documentación apagada.

Ejecutar desde la carpeta chatbot/:
    python -m pytest tests -q      (si tienes pytest)
    python tests/test_main.py       (sin pytest)
"""
import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import main  # noqa: E402
from main import app, get_client_ip, stream_response  # noqa: E402


class _Req:
    def __init__(self, headers):
        self.headers = {k.lower(): v for k, v in headers.items()}
        self.client = type("C", (), {"host": "100.64.0.9"})()


def test_ip_usa_x_real_ip_de_railway():
    # Railway sobrescribe X-Real-IP con la IP real; lo que mande el cliente en X-Forwarded-For no cuenta.
    req = _Req({"x-real-ip": "181.50.1.2", "x-forwarded-for": "10.0.0.7, 181.50.1.2"})
    assert get_client_ip(req) == "181.50.1.2"


def test_ip_sin_x_real_ip_usa_el_primero_de_x_forwarded_for():
    assert get_client_ip(_Req({"x-forwarded-for": "181.50.1.2, 100.64.0.1"})) == "181.50.1.2"


def _eventos(gen):
    async def correr():
        return [e async for e in gen]
    return [e for e in asyncio.run(correr())]


def test_error_del_modelo_avisa_en_vez_de_cortar():
    async def falla(messages, temperature):
        yield "Hola, "
        raise RuntimeError("429 rate limit")

    original = main._model_chunks
    main._model_chunks = falla
    try:
        eventos = _eventos(stream_response([{"role": "user", "content": "hola"}]))
    finally:
        main._model_chunks = original
    datos = [e[len("data: "):].strip() for e in eventos]
    assert datos[-1] == "[DONE]"
    assert json.loads(datos[0]) == {"chunk": "Hola, "}
    assert "error" in json.loads(datos[-2])


def test_documentacion_apagada():
    from fastapi.testclient import TestClient
    client = TestClient(app)
    for ruta in ("/docs", "/redoc", "/openapi.json"):
        assert client.get(ruta).status_code == 404, ruta


if __name__ == "__main__":
    pruebas = [v for k, v in dict(globals()).items() if k.startswith("test_")]
    for prueba in pruebas:
        prueba()
        print("ok ", prueba.__name__)
    print(f"{len(pruebas)} pruebas pasaron")
