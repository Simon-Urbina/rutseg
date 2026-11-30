"""Ética y legislación en ciberseguridad — primer curso nuevo (§14). Normas revisadas el 2026-11-29."""
from rutseg_content import Course
from etica_m1 import MODULO_1
from etica_m2 import MODULO_2
from etica_m3 import MODULO_3

CURSO = Course(
    slug='etica-legislacion-ciberseguridad',
    title='Ética y legislación en ciberseguridad',
    description=(
        'Antes de probar la seguridad de algo hay que saber hasta dónde se puede llegar. Repasas los códigos de ética '
        'del oficio y la ley colombiana (la Ley 1273 de 2009, la Ley 2502 de 2025 y los tratados contra la '
        'ciberdelincuencia), qué hacer con los datos personales que aparecen en una prueba, cómo leer una carta de '
        'autorización y un alcance, cómo guardar evidencias y cómo divulgar una vulnerabilidad sin meterte en problemas. '
        'Con un caso del Campus RutSeg de principio a fin. No es asesoría legal.'
    ),
    difficulty='principiante',
    standard_reference='Punto de partida',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
