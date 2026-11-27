-- =============================================================================
-- Migración 2026-11-26 — Piloto A01 (aplicada en Supabase)
--   * Lab 1 (autenticacion-vs-autorizacion): sección "Pruébalo tú" + pregunta 6
--     con actividad de terminal (endpoint de admin sin verificación de rol).
--   * Módulo 3 + Lab 5 nuevos: SSRF (parte de A01 desde el OWASP Top 10:2025).
-- Quienes ya tenían el certificado de A01 lo conservan (tabla certificates).
-- Mismo contenido que se agregó a cursos/owasp1_controlAccess.sql.
-- =============================================================================

-- =============================================================================
-- PILOTO A01 (2026-11-26): práctica en el Lab 1 + módulo nuevo de SSRF
-- SSRF pasó a ser parte de A01 en el OWASP Top 10:2025. Idempotente.
-- =============================================================================

-- ── Lab 1: sección "Pruébalo tú" al final del contenido ─────────────────────
UPDATE laboratories SET content_markdown = content_markdown || E'\n\n## 🧪 Pruébalo tú: el botón oculto no es una protección\n\nEstás en **Campus RutSeg**, una plataforma ficticia. Iniciaste sesión como **ana**, una estudiante normal. En su perfil no ves ningún botón de administración… pero el código JavaScript de la página contiene esta línea:\n\n```js\nfetch(\'/api/admin/usuarios\')  // solo se muestra a administradores\n```\n\nOcultar el botón en el frontend **no es control de acceso**. La pregunta 6 te pide comprobar si el servidor verifica tu **rol** (autorización) o solo tu **sesión** (autenticación).'
WHERE slug = 'autenticacion-vs-autorizacion' AND position('Pruébalo tú' in content_markdown) = 0;

-- Lab 1 · Pregunta 6 (actividad de terminal)
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Con tu sesión de estudiante, llama al endpoint de administración y comprueba si el servidor verifica tu rol. Copia la respuesta generada.',
  'Ana estaba autenticada pero no autorizada. La interfaz escondía el botón, pero el servidor no verificaba el rol: el control de acceso debe estar en el backend, en cada endpoint, con denegación por defecto.'
FROM laboratories l WHERE l.slug = 'autenticacion-vs-autorizacion'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'El panel de administración que nadie protegió',
  E'## Escenario\n\nIniciaste sesión en **Campus RutSeg** como `ana` (rol: estudiante). Tu sesión va en la cookie `sesion=ana`.\n\nEsta petición a tu propio perfil funciona, como es de esperar:\n\n```bash\ncurl -b sesion=ana https://campus.rutseg.lab/api/mi-perfil\n```\n\n```\nHTTP/1.1 200 OK\n{"usuario":"ana","rol":"estudiante"}\n```\n\nEn el JavaScript de la página encontraste el endpoint `/api/admin/usuarios`, que la interfaz solo muestra a administradores.\n\n## Tu misión\n\nCon **tu misma sesión de estudiante**, llama directamente a ese endpoint para comprobar si el servidor verifica tu rol.\n\n> Usa exactamente el mismo formato del comando de ejemplo y cambia solo la ruta.',
  'curl -b sesion=ana https://campus.rutseg.lab/api/admin/usuarios',
  'El servidor respondió 200 OK con la lista completa de usuarios, correos y roles. Estás autenticada (tu sesión es válida), pero nadie verificó si estabas AUTORIZADA para ver eso: control de acceso roto. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id
WHERE l.slug = 'autenticacion-vs-autorizacion' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

-- =============================================================================
-- MÓDULO 3: SSRF
-- =============================================================================

INSERT INTO course_modules (course_id, slug, title, description, position)
SELECT c.id,
  'ssrf-peticiones-del-servidor',
  'SSRF: cuando el servidor hace la petición por ti',
  'Server-Side Request Forgery, parte de A01 desde el OWASP Top 10:2025: cómo un atacante usa al servidor para llegar a la red interna y a la metadata de la nube, y cómo evitarlo.',
  3
FROM courses c WHERE c.slug = 'owasp-a01-control-acceso'
ON CONFLICT (course_id, slug) DO UPDATE SET
  title = EXCLUDED.title, description = EXCLUDED.description, position = EXCLUDED.position;

-- ── Lab 5: SSRF ──────────────────────────────────────────────────────────────
INSERT INTO laboratories (module_id, slug, title, content_markdown, position, estimated_minutes, points, is_published)
SELECT cm.id,
  'ssrf-server-side-request-forgery',
  'SSRF: Server-Side Request Forgery',
  E'## ¿Qué es SSRF?\n\n**Server-Side Request Forgery (SSRF)** ocurre cuando una aplicación descarga algo de una URL que **elige el usuario**, y el atacante la usa para que **el servidor** haga peticiones a destinos a los que él no debería llegar.\n\nAparece en funciones muy comunes:\n\n- "Importar foto de perfil desde una URL"\n- Vista previa de enlaces en un chat o foro\n- Webhooks e integraciones ("avísame en esta URL")\n- Generadores de PDF a partir de una página\n\n## ¿Por qué está dentro de A01?\n\nEn el **OWASP Top 10:2025**, SSRF dejó de ser una categoría propia y pasó a formar parte de **A01 – Control de Acceso Roto**. La razón: el atacante usa la **posición y los permisos del servidor** para llegar a recursos que a él no le están autorizados.\n\n## ¿A dónde apunta un atacante?\n\n| Destino | Ejemplo | Qué obtiene |\n|---|---|---|\n| El propio servidor | `http://127.0.0.1:8080/admin` | Paneles que solo escuchan en localhost |\n| La red interna | `http://10.0.0.5/` | Bases de datos y servicios sin internet |\n| Metadata de la nube | `http://169.254.169.254/latest/meta-data/` | Credenciales temporales de la instancia |\n\nLa dirección `169.254.169.254` es el servicio de metadata de AWS (y similares en otras nubes). Si responde, el atacante puede robar credenciales de la nube. Así ocurrió la filtración de **Capital One en 2019**.\n\n## Código vulnerable\n\n```python\n# ❌ VULNERABLE — descarga cualquier URL que mande el usuario\n@app.get("/api/preview")\ndef preview(url: str):\n    respuesta = requests.get(url)       # el servidor hace la petición\n    return respuesta.text                # y devuelve lo que encontró\n```\n\n## Trucos para evadir filtros ingenuos\n\n- Filtrar el texto `127.0.0.1` no basta: `http://2130706433/` (IP en decimal) o `http://localhost` llegan al mismo lugar.\n- Comprobar que la URL "contenga" `midominio.com` falla con `http://midominio.com.atacante.net`.\n- Un dominio externo puede **redirigir** (HTTP 302) a una IP interna.\n\n## Cómo se previene\n\n1. **Lista blanca** de esquemas (`https`) y dominios permitidos, comparando el dominio exacto.\n2. **Resolver el DNS y validar la IP final**: bloquear rangos privados, loopback y link-local (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `127.0.0.0/8`, `169.254.0.0/16`).\n3. **No seguir redirecciones**, o volver a validar cada salto.\n4. **Segmentar la red**: el servidor web no debería poder hablar con lo que no necesita (firewall de salida).\n5. En la nube, exigir **IMDSv2** (metadata con token), que bloquea el SSRF más simple.\n6. No devolver al usuario la respuesta cruda de la petición interna.',
  1, 10, 250, TRUE
FROM course_modules cm WHERE cm.slug = 'ssrf-peticiones-del-servidor'
ON CONFLICT (module_id, slug) DO UPDATE SET
  title = EXCLUDED.title, content_markdown = EXCLUDED.content_markdown,
  position = EXCLUDED.position, estimated_minutes = EXCLUDED.estimated_minutes,
  points = EXCLUDED.points, is_published = EXCLUDED.is_published;

-- Preguntas Lab 5
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 1, 'multiple_choice',
  '¿Qué describe mejor un ataque SSRF?',
  'En SSRF el atacante no hace la petición directamente: logra que el SERVIDOR la haga por él, hacia destinos internos o protegidos que el atacante no alcanza desde afuera.'
FROM laboratories l WHERE l.slug = 'ssrf-server-side-request-forgery'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 2, 'multiple_choice',
  'Si una aplicación en la nube es vulnerable a SSRF, ¿qué URL interna es especialmente peligrosa?',
  '169.254.169.254 es el servicio de metadata de la instancia en AWS (y equivalentes en otras nubes). Puede entregar credenciales temporales del rol de la máquina; así ocurrió la filtración de Capital One en 2019.'
FROM laboratories l WHERE l.slug = 'ssrf-server-side-request-forgery'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 3, 'multiple_choice',
  'Un desarrollador permite la URL solo si "contiene" el texto midominio.com. ¿Qué URL se salta ese filtro?',
  'midominio.com.atacante.net contiene el texto "midominio.com", pero el dominio real es atacante.net. Hay que comparar el dominio exacto (o una lista blanca), nunca buscar texto dentro de la URL.'
FROM laboratories l WHERE l.slug = 'ssrf-server-side-request-forgery'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 4, 'multiple_choice',
  '¿Cuál es la defensa más sólida contra SSRF?',
  'Validar el texto de la URL no basta (IPs en decimal, redirecciones, DNS que apunta a 127.0.0.1). Lo robusto es una lista blanca, resolver el DNS y validar la IP final contra rangos privados, sin seguir redirecciones, y además segmentar la red.'
FROM laboratories l WHERE l.slug = 'ssrf-server-side-request-forgery'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 5, 'activity_response',
  'Usa la vista previa de enlaces para que el servidor consulte la metadata de la nube. Copia la respuesta generada.',
  'La función confió en la URL del usuario. Con una lista blanca de dominios y el bloqueo de 169.254.0.0/16 tras resolver el DNS, esta petición nunca habría salido del servidor.'
FROM laboratories l WHERE l.slug = 'ssrf-server-side-request-forgery'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

-- Opciones Q1
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 1, 'El atacante logra que el servidor haga peticiones a destinos que el atacante elige', TRUE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 1
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 2, 'El atacante inyecta JavaScript que se ejecuta en el navegador de otra persona', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 1
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 3, 'El atacante envía comandos SQL a la base de datos a través de un formulario', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 1
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 4, 'El atacante intercepta el tráfico entre el usuario y el servidor', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 1
ON CONFLICT (question_id, option_order) DO NOTHING;

-- Opciones Q2
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 1, 'http://169.254.169.254/latest/meta-data/', TRUE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 2
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 2, 'https://www.google.com/', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 2
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 3, 'http://8.8.8.8/', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 2
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 4, 'https://owasp.org/Top10/', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 2
ON CONFLICT (question_id, option_order) DO NOTHING;

-- Opciones Q3
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 1, 'http://midominio.com.atacante.net/', TRUE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 3
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 2, 'https://midominio.com/fotos', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 3
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 3, 'https://api.midominio.com/v1', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 3
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 4, 'Ninguna: ese filtro es suficiente', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 3
ON CONFLICT (question_id, option_order) DO NOTHING;

-- Opciones Q4
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 1, 'Lista blanca de dominios + validar la IP final tras resolver el DNS + no seguir redirecciones', TRUE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 4
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 2, 'Bloquear el texto "127.0.0.1" en la URL', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 4
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 3, 'Usar HTTPS en todas las peticiones', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 4
ON CONFLICT (question_id, option_order) DO NOTHING;
INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct)
SELECT q.id, 4, 'Ocultar el parámetro url con un campo oculto del formulario', FALSE FROM laboratory_questions q
JOIN laboratories l ON q.laboratory_id = l.id WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 4
ON CONFLICT (question_id, option_order) DO NOTHING;

-- Actividad Q5
INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'La vista previa que mira hacia adentro',
  E'## Escenario\n\n**Campus RutSeg** tiene una función para mostrar la vista previa de los enlaces que se pegan en el foro. El servidor descarga la URL que recibe en el parámetro `url`:\n\n```bash\ncurl https://campus.rutseg.lab/api/preview?url=https://owasp.org\n```\n\n```\nHTTP/1.1 200 OK\n{"titulo":"OWASP Foundation","descripcion":"..."}\n```\n\nLa plataforma corre en una instancia de la nube.\n\n## Tu misión\n\nUsa la misma función de vista previa para que **el servidor** consulte el **servicio de metadata de la nube** (la IP y la ruta que viste en la tabla de la lección).\n\n> Usa exactamente el mismo formato del comando de ejemplo y cambia solo el valor del parámetro `url`.',
  'curl https://campus.rutseg.lab/api/preview?url=http://169.254.169.254/latest/meta-data/',
  'El servidor respondió con el listado de la metadata de la instancia (ami-id, hostname, iam/…). Desde ahí un atacante pediría las credenciales temporales en iam/security-credentials/. La función de vista previa nunca validó a dónde apuntaba la URL: SSRF. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id
WHERE l.slug = 'ssrf-server-side-request-forgery' AND q.question_order = 5
ON CONFLICT (question_id) DO NOTHING;

-- Tiempo estimado del Lab 1 (ahora con actividad) y del Lab 5, con la misma fórmula del resto
UPDATE laboratories SET estimated_minutes = estimate_lab_minutes(id) WHERE slug IN ('autenticacion-vs-autorizacion', 'ssrf-server-side-request-forgery');

-- quiz_questions_required = número real de preguntas (el Lab 1 pasa de 5 a 6)
UPDATE laboratories l SET quiz_questions_required = LEAST(20, GREATEST(5, (
  SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id)))
WHERE l.slug IN ('autenticacion-vs-autorizacion', 'ssrf-server-side-request-forgery');
