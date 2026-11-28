"""OWASP A07: Fallos de Autenticación — remodelación (tanda 7)."""
from rutseg_content import Course
from a07_m1 import MODULO_1
from a07_m2 import MODULO_2
from a07_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a07-fallos-autenticacion',
    title='OWASP A07: Fallos de Autenticación',
    description=(
        'La vulnerabilidad #7 del OWASP Top 10:2025. Distingues autenticación de autorización; aplicas la política de contraseñas '
        'de NIST y reconoces fuerza bruta, spraying y relleno de credenciales; cierras la enumeración de usuarios y diseñas una '
        'recuperación segura; proteges sesiones y tokens (fixation, cookies, JWT, "recordarme"); eliges un MFA que resista el '
        'phishing y detectas y respondes a una toma de cuenta.'
    ),
    difficulty='intermedio',
    standard_reference='OWASP Top 10:2025 · A07',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
