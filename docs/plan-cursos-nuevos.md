# Plan de cursos nuevos (§14)

**Fecha:** 29 de noviembre de 2026 · **Decisión:** primero **Ética y legislación en ciberseguridad**; los demás quedan en PENDIENTES en el orden sugerido abajo.

## Cómo se hace cada curso (igual para todos)

- **Como código desde el inicio:** `backend/database/content/<curso>.py` con su `buildN.py`, el mismo esquema de lab (objetivo, temas, idea clave, términos, actividades y preguntas) y el Campus RutSeg como escenario. Al terminar, `export_uchi.py` para que Uchi lo conozca.
- **Tamaño:** 3 módulos, 8 a 10 labs de 10 a 14 minutos, 5 o 6 preguntas por lab y 2 o 3 actividades interactivas.
- **Sin repetir:** cada lab enlaza lo que ya cubren Fundamentos, Redes, Pentesting y los diez cursos OWASP en vez de volver a explicarlo.
- **Fuentes primarias:** cada tema se revisa contra la norma o el estándar original al escribirlo, y el curso guarda su fecha de revisión (`content_reviewed_at`) y su `standard_reference`.
- **Primero el temario:** se escribe y revisa el temario (módulos, labs, actividades) antes del contenido.

---

## Curso 1 · Ética y legislación en ciberseguridad (el primero)

| | |
|---|---|
| **Dificultad** | Principiante |
| **Para quién** | Cualquier persona de RutSeg, desde los 14 años; recomendado antes de los cursos ofensivos |
| **Duración** | Unas 2 horas (9 labs) |
| **Referencia** | Ley 1273 de 2009 · Ley 1581 de 2012 |
| **Parte de** | Los labs "Hacking ético: qué se puede hacer y qué no" y "Del hallazgo al reporte: divulgación responsable" de Fundamentos |
| **Hilo conductor** | Eres practicante del equipo de seguridad del Campus RutSeg y te llega tu primer encargo: probar el portal de inscripciones de la Facultad. |

**Objetivo del curso:** al terminar sabrás cuándo una prueba de seguridad es legal, qué debe tener una autorización, qué hacer si encuentras datos personales o algo fuera del alcance, y cómo reportar una vulnerabilidad sin meterte en problemas.

### Módulo 1 · Las reglas del oficio

1. **Hacker ético: oficio, códigos y zonas grises.** Qué separa a quien protege de quien ataca (autorización, alcance e intención), los códigos de ética profesionales y casos de zona gris (probar la red del colegio "para ayudar", el wifi del vecino, la cuenta de un amigo). *Actividad:* Clasificar ocho situaciones en "permitido", "zona gris, pide autorización" y "delito".
2. **La Ley 1273 de 2009, artículo por artículo.** Los delitos informáticos del Código Penal (arts. 269A a 269J): acceso abusivo, obstaculización, interceptación, daño informático, software malicioso, violación de datos personales, suplantación de sitios, hurto por medios informáticos y transferencia no consentida de activos; las penas y los agravantes (269H). El Convenio de Budapest (Ley 1928 de 2018; Colombia es parte desde 2020) y por qué un delito informático cruza fronteras. *Actividades:* Clasificar casos ficticios según el artículo; Ordenar de menor a mayor gravedad.
3. **Datos personales cuando haces seguridad.** La Ley 1581 aplicada al pentester: qué hacer si una prueba te muestra cédulas, notas o correos de personas reales; minimizar, no copiar, anonimizar en el informe y borrar al terminar. *Actividades:* Ordenar los pasos correctos al encontrar una base de datos con datos personales; Revisión de un informe para marcar la línea que expone datos de una persona.

### Módulo 2 · Autorización y alcance

4. **La carta de autorización y las reglas de enfrentamiento.** Quién puede autorizar (el dueño, no el que te contrata "de palabra"), alcance (IP, dominios, aplicaciones), exclusiones, ventanas de tiempo, técnicas permitidas (ingeniería social y denegación de servicio solo si se dicen por escrito), contactos de emergencia y manejo de los datos. *Actividad:* Revisión de una carta de autorización para encontrar la cláusula que falta o que es peligrosa.
5. **¿Está dentro del alcance?** Activos de terceros (proveedores de nube, SaaS, CDN), subdominios que no son del cliente e IP compartidas; las políticas de pruebas de los proveedores de nube. *Actividades:* Terminal simulada (`whois`, `dig`, `host`) para comprobar a quién pertenece cada activo; HTTP: una ruta que redirige a un tercero.
6. **Evidencias y bitácora.** Registrar cada acción con hora, cadena de custodia, huellas `sha256sum` de las evidencias, guardarlas cifradas y borrarlas al cerrar el trabajo. *Actividades:* Terminal (`sha256sum` para verificar que una evidencia no cambió); Logs: encontrar en la bitácora el momento en que alguien se salió del alcance.

### Módulo 3 · Reportar y divulgar

7. **Divulgación coordinada.** Continúa "Del hallazgo al reporte": cómo avisarle al dueño, plazos habituales (por ejemplo, 90 días), qué es un CVE y quién lo asigna, colCERT y los CSIRT sectoriales, y qué hacer si nadie responde (ISO/IEC 29147 y 30111). *Actividad:* Ordenar los pasos de una divulgación.
8. **Bug bounty y "safe harbor".** Cómo leer la política de un programa (alcance, fuera de alcance, recompensas, puerto seguro), las plataformas más usadas y lo que siempre está prohibido (denegación de servicio, ingeniería social, entrar a datos de otros usuarios). *Actividad:* Clasificar acciones como permitidas o no según una política de ejemplo.
9. **Caso final: de la autorización al informe.** El encargo del portal de inscripciones de principio a fin: revisar la carta, detectar un activo fuera del alcance, manejar un hallazgo con datos personales y escribir el reporte. *Actividades:* mezcla de Clasificar, Ordenar y Revisión. Al aprobarlo, certificado del curso.

### Fuentes que hay que revisar al escribirlo

- Ley 1273 de 2009 (Código Penal, Título VII bis) y Ley 1928 de 2018 (Convenio de Budapest).
- Ley 1581 de 2012 y capítulo 25 del Decreto 1074 de 2015.
- ISO/IEC 29147 (divulgación de vulnerabilidades) e ISO/IEC 30111 (manejo de vulnerabilidades).
- colCERT (y verificar si hoy hay otra autoridad nacional de incidentes) y la ruta de denuncia de delitos informáticos de la Policía Nacional.
- Políticas de pruebas de penetración de AWS, Azure y Google Cloud, y plantillas de política de divulgación (disclose.io).

### Cuidados

- Casos ficticios, sin nombres de personas ni de empresas reales.
- No es asesoría legal: cada lab lo dice y remite a un abogado para casos reales. Que lo revise la misma persona con conocimiento legal que revise las políticas (§13).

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
