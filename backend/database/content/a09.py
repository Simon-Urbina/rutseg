"""OWASP A09: Fallos de Registro y Alertas de Seguridad — remodelación (tanda 8)."""
from rutseg_content import Course
from a09_m1 import MODULO_1
from a09_m2 import MODULO_2
from a09_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a09-logging-alertas',
    title='OWASP A09: Fallos de Registro y Alertas de Seguridad',
    description=(
        'La vulnerabilidad #9 del OWASP Top 10:2025: ataques que nadie ve porque no se registran o porque nadie se entera. '
        'Decides qué eventos registrar y con qué datos; sigues un identificador de correlación; dejas fuera contraseñas y tokens; '
        'encuentras inyecciones y escáneres en los registros de acceso; falsificas una línea con CRLF y entiendes Log4Shell; '
        'y diseñas alertas útiles, honeytokens, registros centralizados y alertas probadas.'
    ),
    difficulty='principiante',
    standard_reference='OWASP Top 10:2025 · A09',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
