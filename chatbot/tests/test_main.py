"""Pruebas offline de main.py: IP del cliente y documentación apagada.

Ejecutar desde la carpeta chatbot/:
    python -m pytest tests -q      (si tienes pytest)
    python tests/test_main.py       (sin pytest)
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from main import app, get_client_ip  # noqa: E402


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
