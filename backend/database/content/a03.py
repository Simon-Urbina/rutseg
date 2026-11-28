"""OWASP A03: Fallos en la Cadena de Suministro de Software — remodelación (tanda 5)."""
from rutseg_content import Course
from a03_m1 import MODULO_1
from a03_m2 import MODULO_2
from a03_m3 import MODULO_3

CURSO = Course(
    slug='owasp-a03-cadena-suministro',
    title='OWASP A03: Fallos en la Cadena de Suministro de Software',
    description=(
        'La categoría que la comunidad votó como la más urgente del OWASP Top 10:2025. Inventarías tus dependencias con un '
        'SBOM y priorizas lo vulnerable con CVSS, EPSS y KEV; reconoces paquetes maliciosos (typosquatting, confusión de '
        'dependencias, scripts de instalación); endureces el pipeline de CI/CD y verificas lo que despliegas; y respondes a '
        'una dependencia comprometida, con casos como SolarWinds, Log4Shell, xz utils y los gusanos de npm de 2025.'
    ),
    difficulty='avanzado',
    standard_reference='OWASP Top 10:2025 · A03',
    modules=[MODULO_1, MODULO_2, MODULO_3],
)
