"""OWASP A02: Configuración de Seguridad — remodelación (tanda 4)."""
from rutseg_content import Course
from a02_m1 import MODULO_1
from a02_m2 import MODULO_2

CURSO = Course(
    slug='owasp-a02-configuracion',
    title='OWASP A02: Configuración de Seguridad',
    description=(
        'La vulnerabilidad #2 del OWASP Top 10:2025 (subió desde el puesto 5). Encuentras lo que una instalación descuidada '
        'deja a la vista: archivos .env, .git y copias .bak, listados de carpetas, errores detallados, cuentas de fábrica y '
        'paneles expuestos; revisas cabeceras de seguridad y permisos de buckets en la nube; y aprendes a volver la '
        'configuración segura algo repetible con endurecimiento y configuración como código.'
    ),
    difficulty='principiante',
    standard_reference='OWASP Top 10:2025 · A02',
    modules=[MODULO_1, MODULO_2],
)
