"""Fundamentos de Ciberseguridad — curso modelo de la remodelación (tanda 2)."""
from rutseg_content import Course
from fundamentos_m1 import MODULO_1
from fundamentos_m2 import MODULO_2
from fundamentos_m3 import MODULO_3

CURSO = Course(
    slug='fundamentos-ciberseguridad',
    title='Fundamentos de Ciberseguridad',
    description=(
        'El punto de partida de RutSeg. Empiezas por las reglas: qué es el hacking ético y qué dice la ley colombiana. '
        'Luego entiendes cómo hablan la web y la red, reconoces un servidor con Nmap, Gobuster, curl y Nikto, '
        'tienes tu primer contacto con la inyección SQL y el XSS desde el código, y terminas escribiendo un reporte '
        'responsable. Todo con actividades prácticas en un entorno simulado.'
    ),
    difficulty='principiante',
    standard_reference='Punto de partida',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
