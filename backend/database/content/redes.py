"""Seguridad en Redes y Criptografía — remodelación (tanda 3)."""
from rutseg_content import Course
from redes_m1 import MODULO_1
from redes_m2 import MODULO_2
from redes_m3 import MODULO_3

CURSO = Course(
    slug='redes-criptografia',
    title='Seguridad en Redes y Criptografía',
    description=(
        'Cómo funcionan por dentro los protocolos que usas todos los días y cómo se protegen. Lees banderas de TCP y escaneos, '
        'registros y túneles DNS y el saludo de TLS; capturas tráfico con tcpdump y Wireshark y detectas un ataque de '
        'envenenamiento ARP; y aplicas hashing, cifrado simétrico con AES y criptografía asimétrica con firmas. '
        'Con un visor de paquetes y actividades prácticas en un entorno simulado.'
    ),
    difficulty='intermedio',
    standard_reference='Complementario',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
