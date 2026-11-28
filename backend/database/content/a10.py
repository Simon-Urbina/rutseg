"""OWASP A10: Manejo Inadecuado de Condiciones Excepcionales — remodelación (tanda 8)."""
from rutseg_content import Course
from a10_m1 import MODULO_1
from a10_m2 import MODULO_2
from a10_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a10-condiciones-excepcionales',
    title='OWASP A10: Manejo Inadecuado de Condiciones Excepcionales',
    description=(
        'La vulnerabilidad #10 del OWASP Top 10:2025, nueva en esta edición: lo que hace el sistema cuando algo sale mal. '
        'Corriges errores tragados que regalan cursos; cierras los mensajes de error que cuentan demasiado; pones límites y '
        'tiempos de espera para que una petición no agote los recursos de todos; evitas cobros sin inscripción con '
        'transacciones e idempotencia; centralizas el manejo de errores con un caso real; y pruebas lo inesperado con '
        'pruebas negativas, fuzzing e inyección de fallas.'
    ),
    difficulty='intermedio',
    standard_reference='OWASP Top 10:2025 · A10',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
