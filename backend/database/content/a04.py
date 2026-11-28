"""OWASP A04: Fallos Criptográficos — remodelación (tanda 5)."""
from rutseg_content import Course
from a04_m1 import MODULO_1
from a04_m2 import MODULO_2

CURSO = Course(
    slug='owasp-a04-fallos-criptograficos',
    title='OWASP A04: Fallos Criptográficos',
    description=(
        'La vulnerabilidad #4 del OWASP Top 10:2025. Distingues codificar, cifrar y hashear; guardas contraseñas con sal '
        'y Argon2id; decides qué datos cifrar y con qué modo (AES-GCM, no ECB); configuras TLS sin versiones obsoletas y '
        'validando certificados; generas tokens con aleatoriedad criptográfica; y gestionas, detectas y rotas claves y secretos.'
    ),
    difficulty='intermedio',
    standard_reference='OWASP Top 10:2025 · A04',
    modules=[MODULO_1, MODULO_2],
)
