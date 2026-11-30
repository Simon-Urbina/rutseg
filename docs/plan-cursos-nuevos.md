# Plan de cursos nuevos (§14)

**Fecha:** 29 de noviembre de 2026 (actualizado el 30) · **Decisión:** primero **Ética y legislación en ciberseguridad** (publicado el 30 de noviembre); los demás quedan en PENDIENTES en el orden sugerido abajo.

## Cómo se hace cada curso (igual para todos)

- **Como código desde el inicio:** `backend/database/content/<curso>.py` con su `buildN.py`, el mismo esquema de lab (objetivo, temas, idea clave, términos, actividades y preguntas) y el Campus RutSeg como escenario. Al terminar, `export_uchi.py` para que Uchi lo conozca.
- **Tamaño:** 3 módulos, 8 a 10 labs de 10 a 14 minutos, 5 o 6 preguntas por lab y 2 o 3 actividades interactivas.
- **Sin repetir:** cada lab enlaza lo que ya cubren Fundamentos, Redes, Pentesting y los diez cursos OWASP en vez de volver a explicarlo.
- **Fuentes primarias:** cada tema se revisa contra la norma o el estándar original al escribirlo, y el curso guarda su fecha de revisión (`content_reviewed_at`) y su `standard_reference`.
- **Primero el temario:** se escribe y revisa el temario (módulos, labs, actividades) antes del contenido.

---

## Curso 1 · Ética y legislación en ciberseguridad ✅ publicado (2026-11-30)

| | |
|---|---|
| **Slug** | `etica-legislacion-ciberseguridad` · etiqueta "Punto de partida" |
| **Dificultad** | Principiante, desde los 14 años; recomendado antes de los cursos ofensivos |
| **Tamaño** | 3 módulos, 10 labs (11 a 16 min, unas 2 h 20 min), 68 preguntas, 19 actividades, 1950 puntos |
| **Código** | `backend/database/content/etica*.py` y `build10.py` → `cursos/etica-legislacion.sql` y `migrations/2026-11-29_curso_etica_legislacion.sql` |
| **Hilo conductor** | Eres practicante del equipo de seguridad del Campus RutSeg (jefa: Andrea) y pruebas el portal de inscripciones de la Facultad. |

### Temario final

| Módulo | Lab | Actividades |
|---|---|---|
| 1 · Las reglas del oficio | Hacker ético: oficio, códigos y zonas grises | Clasificar (permitido, zona gris, delito) |
| | La Ley 1273 de 2009, artículo por artículo | Clasificar por artículo; clasificar agravantes del 269H |
| | **Más allá de la Ley 1273: IA, fronteras y tratados** *(nuevo tras la revisión)* | Ordenar la línea de tiempo |
| | Datos personales cuando haces seguridad | Ordenar; revisión de un informe |
| 2 · Autorización y alcance | La carta de autorización y las reglas de enfrentamiento | Revisión de la carta; clasificar quién firma |
| | ¿Está dentro del alcance? | Terminal (`dig`); HTTP (redirección a un tercero); clasificar activos |
| | Evidencias y bitácora | Terminal (`sha256sum`); logs (acción fuera del alcance) |
| 3 · Reportar y divulgar | Divulgación coordinada: CVE, CSIRT y plazos | Ordenar; clasificar a quién acudir |
| | Bug bounty y puerto seguro | Clasificar según una política de ejemplo |
| | Caso final: de la autorización al informe | Clasificar; ordenar; revisión del informe final |

La revisión de código ahora sirve también para textos (carta, informe): `config.lineLabel`, `config.fixLabel`, `config.wrap` y `solution.wrongLineFeedback`.

### Revisión de pertinencia y vigencia (2026-11-29)

| Norma o estándar | Estado revisado | Efecto en el curso |
|---|---|---|
| Ley 1273 de 2009 (arts. 269A–269J) | Sin modificaciones en el texto oficial | Lab 2 completo, con agravantes (269H) y art. 58 num. 17 |
| **Ley 2502 de 2025** | Agrava la falsedad personal (art. 296) hecha con IA; rige desde julio de 2026; exequible en la **C-212 de 2026** | Lab nuevo (IA, fronteras y tratados) |
| Convenio de Budapest (Ley 1928 de 2018, C-224 de 2019) | Colombia es parte desde 2020 | Lab 3 |
| Segundo Protocolo de Budapest | Hoja de ruta para ratificarlo (feb. de 2026); sin ratificar | Lab 3 |
| **Convención de la ONU contra la Ciberdelincuencia** | Colombia la firmó el 21-04-2026; no está en vigor (necesita 40 ratificaciones) | Lab 3 |
| Ley 1581 de 2012, Decreto 1074 de 2015 (cap. 25) | Vigentes; proyecto de ley estatutaria de reforma en trámite | Lab 4: se avisa que puede cambiar |
| Circular Externa 003 de 2018 (SIC) | Reporte de incidentes en 15 días hábiles | Lab 4 |
| Decreto 338 de 2022 | ColCERT (MinTIC) es el punto de contacto nacional | Lab 8 |
| ISO/IEC 29147:2018 y 30111:2019 | Vigentes; ISO prepara ediciones nuevas | Lab 8 |
| Programa CVE | MITRE con patrocinio de CISA; plan de calidad de sept. de 2026 | Lab 8 |
| Project Zero | 90 días; 60 desde el 2027-02-02 y 30 desde el 2028-01-03 | Lab 8 |
| Políticas de pruebas de AWS, Azure y Google Cloud | AWS sin aprobación para servicios listados; Azure sin aviso con reglas; GCP sin aviso | Lab 6 |
| disclose.io (puerto seguro) | Términos vigentes | Lab 9 |

**Próxima revisión:** cuando se apruebe la reforma de la Ley 1581, cuando la Convención de la ONU entre en vigor o Colombia ratifique el Segundo Protocolo, y en febrero de 2027 (plazo de Project Zero).

### Cuidados

- Casos ficticios, sin nombres de personas ni de empresas reales (dominios `*.campus.rutseg.lab` y `*.example`, IP de documentación).
- No es asesoría legal: cada lab lo dice. Que lo revise la misma persona con conocimiento legal que revise las políticas (§13).

---

## Los que siguen (esbozo para después)

| Orden | Curso | Por qué | Referencia | Enlaza con | Qué hace falta construir |
|---|---|---|---|---|---|
| 2 | **Ciberseguridad personal** *(idea nueva)* | Abre RutSeg a colegios y a quien no estudia sistemas; bueno para redes sociales | Guías de MinTIC y colCERT | Fundamentos | Nada nuevo: Clasificar y Ordenar |
| 3 | **Defensa / blue team** | El que más piden las ofertas de práctica; equilibra una plataforma hoy más ofensiva | NIST CSF 2.0, NIST SP 800-61r3, MITRE ATT&CK, CIS Benchmarks | A09, A02, Pentesting (persistencia, defender el dominio) | Actividad "regla de detección" validada contra logs |
| 4 | **OWASP API Security Top 10 (2023)** | Las API son hoy la mayor superficie de ataque web | OWASP API Security Top 10 2023 | A01 (SSRF y control de acceso), A07 | Las mini-apps vulnerables de §4 |
| 5 | **OWASP Top 10 para LLM (2026)** | El tema más nuevo; Uchi sirve de caso real | OWASP Top 10 for LLM Applications 2026 y Top 10 for Agentic Applications 2026 | A05 (salida del modelo → XSS o SQL), A03 | Actividad de chat simulado (reglas fijas, sin modelo real ni costo) |
| 6 | **Seguridad en el desarrollo** | Une lo de los diez cursos OWASP desde el lado de quien programa | OWASP ASVS 5.0 (mayo de 2025), SSDLC | A06, A03, A08 | Revisión de código ampliada y un pipeline simulado |

**Temario tentativo de cada uno**

- **Ciberseguridad personal:** contraseñas y gestores, verificación en dos pasos, phishing y estafas comunes en Colombia (mensajes de "premios", falsos funcionarios de bancos o billeteras), privacidad en redes sociales, celular y computador al día, y qué hacer si te roban una cuenta.
- **Defensa:** endurecimiento de Linux y Windows; registros y SIEM; detección con reglas y MITRE ATT&CK; respuesta a incidentes y forense básico; gestión de vulnerabilidades (CVSS 4.0, EPSS y el catálogo KEV).
- **API Security:** BOLA y BFLA; autenticación rota; BOPLA (exposición y asignación masiva de propiedades); consumo sin límites y flujos de negocio sensibles; SSRF, mala configuración, inventario incompleto y consumo inseguro de API de terceros.
- **LLM 2026:** cómo funciona una aplicación con LLM (RAG, herramientas, filtros); LLM01 inyección de prompts, LLM02 divulgación de información sensible y LLM08 exposición del contexto oculto; LLM03 agencia excesiva y los riesgos de agentes; LLM04 cadena de suministro, LLM05 envenenamiento de datos y modelos, LLM09 debilidades de vectores y embeddings; LLM10 manejo inadecuado de la salida, LLM06 consumo sin límites y LLM07 desinformación.
- **Seguridad en el desarrollo:** ciclo de desarrollo seguro, modelado de amenazas, revisión de código, SAST, DAST y SCA, manejo de secretos, seguridad del CI/CD y requisitos ASVS 5.0.

**Otras ideas para el banco:** phishing e ingeniería social con análisis de cabeceras (SPF, DKIM, DMARC); seguridad en la nube (IAM, almacenamiento expuesto); OWASP Mobile Top 10 2024; forense digital; criptografía poscuántica (FIPS 203, 204 y 205) como extensión de Redes y Criptografía; y retos tipo CTF que alimenten el CTF mensual de §10.
