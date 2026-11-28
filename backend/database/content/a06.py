"""OWASP A06: Diseño Inseguro — remodelación (tanda 6)."""
from rutseg_content import Course
from a06_m1 import MODULO_1
from a06_m2 import MODULO_2
from a06_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a06-diseno-inseguro',
    title='OWASP A06: Diseño Inseguro',
    description=(
        'La vulnerabilidad #6 del OWASP Top 10:2025: fallos que ninguna implementación perfecta corrige porque la protección '
        'nunca se pensó. Distingues diseño de implementación; modelas amenazas con STRIDE; rompes reglas de negocio que solo '
        'vivían en la interfaz; detectas pasos saltados, acciones sin límite y condiciones de carrera; y aplicas fallar cerrado, '
        'defensa en profundidad, casos de mal uso, camino pavimentado, ASVS y SAMM.'
    ),
    difficulty='avanzado',
    standard_reference='OWASP Top 10:2025 · A06',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
