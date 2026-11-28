"""OWASP A08: Fallos de Integridad de Software y Datos — remodelación (tanda 7)."""
from rutseg_content import Course
from a08_m1 import MODULO_1
from a08_m2 import MODULO_2
from a08_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a08-integridad-software',
    title='OWASP A08: Fallos de Integridad de Software y Datos',
    description=(
        'La vulnerabilidad #8 del OWASP Top 10:2025: usar código o datos sin comprobar que no fueron alterados. Proteges '
        'scripts de CDN con SRI; verificas actualizaciones firmadas y evitas el rollback; dejas de confiar en cookies y campos '
        'que el cliente puede cambiar; verificas la firma de los webhooks de pago; y reconoces y reemplazas la '
        'deserialización insegura de pickle, Java, PHP y YAML.'
    ),
    difficulty='avanzado',
    standard_reference='OWASP Top 10:2025 · A08',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
