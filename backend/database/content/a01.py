"""OWASP A01: Control de Acceso Roto — remodelación (tanda 4)."""
from rutseg_content import Course
from a01_m1 import MODULO_1
from a01_m2 import MODULO_2
from a01_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a01-control-acceso',
    title='OWASP A01: Control de Acceso Roto',
    description=(
        'La vulnerabilidad #1 del OWASP Top 10:2025. Distingues autenticación de autorización y diseñas una política de '
        'permisos que niega por defecto; encuentras y corriges IDOR, escalada vertical por asignación masiva y tokens, y '
        'bypass por método, ruta y cabeceras; y entiendes SSRF, que en 2025 pasó a esta categoría, con su defensa en capas. '
        'Con peticiones HTTP, revisión de código, registros y terminal en el Campus RutSeg simulado.'
    ),
    difficulty='intermedio',
    standard_reference='OWASP Top 10:2025 · A01',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
