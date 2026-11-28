"""OWASP A05: Inyección — remodelación (tanda 6)."""
from rutseg_content import Course
from a05_m1 import MODULO_1
from a05_m2 import MODULO_2
from a05_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a05-inyeccion',
    title='OWASP A05: Inyección',
    description=(
        'La vulnerabilidad #5 del OWASP Top 10:2025. Entiendes la idea que une a todas las inyecciones; saltas un login y '
        'extraes datos con SQL injection, también a ciegas y con sqlmap; ejecutas comandos en un servidor desde un ping; '
        'reconoces inyecciones en LDAP, MongoDB y plantillas; pruebas y corriges un XSS; y armas una defensa por capas: '
        'consultas parametrizadas, argumentos sin shell, codificación de salida y lista blanca.'
    ),
    difficulty='intermedio',
    standard_reference='OWASP Top 10:2025 · A05',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
