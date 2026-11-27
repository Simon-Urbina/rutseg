-- =============================================================================
-- Migración 2026-11-26 — Práctica de terminal en el Lab 1 de 8 cursos OWASP
--   A02, A03, A04, A06, A07, A08, A09 y A10 (A01 ya la tiene; A05 ya tenía una).
--   Cada Lab 1 recibe una sección "Pruébalo tú" y una pregunta 6 con actividad
--   en el escenario ficticio Campus RutSeg. El progreso existente no cambia.
-- Además corrige A02: en el Top 10:2025 la Configuración de Seguridad quedó #2
-- (no #1; el #1 es Control de Acceso Roto). Idempotente.
-- =============================================================================

-- ── owasp-a02-configuracion · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: lo que el servidor deja ver\n\nUna mala configuración casi nunca se ve en el código: se ve **preguntándole al servidor**. La pregunta 6 te lleva a Campus RutSeg, una plataforma ficticia, a encontrar un archivo que nunca debió quedar publicado.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'que-es-configuracion-insegura' AND cm.slug = 'fundamentos-configuracion-segura'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a02-configuracion · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Encuentra el archivo de configuración que Campus RutSeg dejó expuesto en su servidor web. Copia la respuesta generada.',
  'El .env nunca debe estar en la carpeta pública del servidor web. La corrección es de configuración: servir solo la carpeta pública, bloquear archivos ocultos (.env, .git) y guardar los secretos en un gestor de secretos.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-configuracion-insegura' AND cm.slug = 'fundamentos-configuracion-segura'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'El archivo que nunca debió publicarse',
  E'## Escenario\n\nEstás revisando **Campus RutSeg** antes de su lanzamiento. Muchos sitios publican un `robots.txt` para decirle a los buscadores qué no indexar:\n\n```bash\ncurl https://campus.rutseg.lab/robots.txt\n```\n\n```\nUser-agent: *\nDisallow: /backup/\nDisallow: /.env\n```\n\n`robots.txt` no protege nada: les dice a los buscadores que no miren… y a un atacante, dónde mirar. El archivo `.env` suele guardar las variables de entorno: contraseñas de la base de datos y llaves de API.\n\n## Tu misión\n\nPídele al servidor el archivo de variables de entorno que aparece en `robots.txt`.\n\n> Usa el mismo formato del comando de ejemplo y cambia solo la ruta.',
  'curl https://campus.rutseg.lab/.env',
  'El servidor entregó el .env completo: DATABASE_URL con usuario y contraseña, JWT_SECRET y la llave de la pasarela de pagos. Nadie hackeó nada: el archivo quedó dentro de la carpeta pública del servidor web. Eso es una configuración insegura. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-configuracion-insegura' AND cm.slug = 'fundamentos-configuracion-segura' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'que-es-configuracion-insegura' AND cm.slug = 'fundamentos-configuracion-segura';

-- ── owasp-a03-cadena-suministro · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: ¿de quién es ese paquete?\n\nCada dependencia es código de otra persona corriendo dentro de tu aplicación. En la pregunta 6 vas a revisar el `package.json` de Campus RutSeg, una plataforma ficticia, e investigar un paquete con un nombre sospechoso.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'que-es-una-falla-de-cadena-de-suministro' AND cm.slug = 'gestion-de-dependencias'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a03-cadena-suministro · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Investiga el paquete con nombre sospechoso del package.json de Campus RutSeg. Copia la respuesta generada.',
  'Typosquatting: un paquete malicioso con un nombre casi igual al legítimo. Se previene revisando cada dependencia nueva, fijando versiones con un lockfile, usando herramientas de análisis de dependencias (npm audit, SCA) y desconfiando de paquetes recién publicados con scripts de instalación.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-una-falla-de-cadena-de-suministro' AND cm.slug = 'gestion-de-dependencias'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'Un nombre casi idéntico',
  E'## Escenario\n\nAntes de hacer `npm install` en el proyecto de **Campus RutSeg**, revisas sus dependencias:\n\n```bash\ncat package.json\n```\n\n```\n"dependencies": {\n  "express": "^4.18.2",\n  "expresss": "^4.18.2",\n  "jsonwebtoken": "^9.0.2"\n}\n```\n\nUna de ellas tiene un nombre casi idéntico al de una librería famosa. A eso se le llama **typosquatting**: publicar un paquete malicioso con el nombre mal escrito de uno popular.\n\n## Tu misión\n\nConsulta en el registro de npm la información del paquete sospechoso (quién lo publicó y qué scripts ejecuta) con `npm view` seguido del nombre del paquete.\n\n> Escribe el nombre del paquete exactamente como aparece en el package.json.',
  'npm view expresss',
  'El paquete expresss fue publicado hace 3 días por una cuenta nueva, tiene 12 descargas y un script postinstall que descarga y ejecuta un archivo desde un servidor externo. Con npm install, ese código habría corrido en tu máquina y en tu pipeline. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-una-falla-de-cadena-de-suministro' AND cm.slug = 'gestion-de-dependencias' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'que-es-una-falla-de-cadena-de-suministro' AND cm.slug = 'gestion-de-dependencias';

-- ── owasp-a04-fallos-criptograficos · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: un hash rápido no es un escondite\n\nEn la pregunta 6 vas a ver por qué un hash sin sal se puede "descifrar" sin descifrar nada: basta con calcular el hash de las contraseñas más comunes y comparar.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'cifrado-simetrico-asimetrico-y-hashing' AND cm.slug = 'fundamentos-cifrado-hashing'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a04-fallos-criptograficos · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Comprueba si el hash filtrado de ana corresponde a la contraseña 123456. Copia la respuesta generada.',
  'SHA-256 sirve para verificar integridad, no para guardar contraseñas: es rápido y, sin sal, la misma contraseña siempre da el mismo hash. Para contraseñas se usa un algoritmo lento con sal (Argon2id, bcrypt o scrypt).'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'cifrado-simetrico-asimetrico-y-hashing' AND cm.slug = 'fundamentos-cifrado-hashing'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'La contraseña detrás del hash',
  E'## Escenario\n\nAsí se calcula el SHA-256 de un texto en la terminal:\n\n```bash\necho -n hola | sha256sum\n```\n\n(`-n` evita que se agregue un salto de línea al texto.)\n\nEn una filtración de **Campus RutSeg**, una plataforma ficticia, aparece esta fila de la tabla de usuarios:\n\n- **usuario:** `ana`\n- **password_hash:** `8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92`\n\nSon 64 caracteres hexadecimales: parece un SHA-256 sin sal. La contraseña más usada del mundo es `123456`.\n\n## Tu misión\n\nCalcula el SHA-256 de `123456` y compáralo con el hash filtrado.\n\n> Usa el mismo formato del comando de ejemplo y cambia solo el texto.',
  'echo -n 123456 | sha256sum',
  '8d969eef…6c92: ¡coincide! La contraseña de ana era 123456. Con un hash rápido y sin sal, un atacante prueba miles de millones de contraseñas por segundo o usa tablas precalculadas. Por eso las contraseñas se guardan con algoritmos lentos y con sal: Argon2id, bcrypt o scrypt. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'cifrado-simetrico-asimetrico-y-hashing' AND cm.slug = 'fundamentos-cifrado-hashing' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'cifrado-simetrico-asimetrico-y-hashing' AND cm.slug = 'fundamentos-cifrado-hashing';

-- ── owasp-a06-diseno-inseguro · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: la regla que nadie escribió\n\nUn fallo de diseño no es un error de tipeo: es una regla de negocio que nadie pensó. En la pregunta 6 vas a comprobar si la tienda de Campus RutSeg, una plataforma ficticia, pensó en algo tan simple como que no se puede comprar una cantidad negativa.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'diseno-inseguro-vs-implementacion-insegura' AND cm.slug = 'amenazas-de-diseno-y-modelado'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a06-diseno-inseguro · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Comprueba si la tienda de Campus RutSeg valida que la cantidad sea positiva. Copia la respuesta generada.',
  'Es un fallo de diseño: la regla ''cantidad > 0'' nunca se definió. Se detecta con historias de abuso y modelado de amenazas, y se corrige validando las reglas de negocio en el servidor.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'diseno-inseguro-vs-implementacion-insegura' AND cm.slug = 'amenazas-de-diseno-y-modelado'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'La tienda que te debe plata',
  E'## Escenario\n\nLa tienda de **Campus RutSeg** vende cursos premium. Agregar un curso al carrito funciona así:\n\n```bash\ncurl -X POST https://campus.rutseg.lab/api/carrito -d producto=curso-pro -d cantidad=1\n```\n\n```\nHTTP/1.1 200 OK\n{"producto":"curso-pro","cantidad":1,"total":100000}\n```\n\nEl código hace exactamente lo que le pidieron: precio × cantidad. La pregunta es si alguien **diseñó** la regla "la cantidad debe ser mayor que cero".\n\n## Tu misión\n\nRepite la petición con una cantidad de `-1`.\n\n> Usa el mismo formato del comando de ejemplo y cambia solo el valor de cantidad.',
  'curl -X POST https://campus.rutseg.lab/api/carrito -d producto=curso-pro -d cantidad=-1',
  'El servidor aceptó cantidad=-1 y el total quedó en -100000: la tienda te debe plata. El código no tiene un error de programación, hace justo lo que se diseñó; el problema es que nadie diseñó la regla. Se arregla definiendo las reglas de negocio y sus abusos (modelado de amenazas) antes de programar. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'diseno-inseguro-vs-implementacion-insegura' AND cm.slug = 'amenazas-de-diseno-y-modelado' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'diseno-inseguro-vs-implementacion-insegura' AND cm.slug = 'amenazas-de-diseno-y-modelado';

-- ── owasp-a07-fallos-autenticacion · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: el mensaje de error que habla de más\n\nUn login que responde distinto cuando el usuario existe y cuando no, le regala al atacante la lista de cuentas válidas. En la pregunta 6 lo vas a comprobar en Campus RutSeg, una plataforma ficticia.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'que-son-fallos-autenticacion' AND cm.slug = 'fundamentos-autenticacion-segura'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a07-fallos-autenticacion · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Comprueba si el login de Campus RutSeg revela qué usuarios existen. Copia la respuesta generada.',
  'Mensajes distintos permiten enumerar usuarios. La respuesta debe ser idéntica (mismo texto, mismo código y tiempo parecido) exista o no la cuenta, y combinarse con límite de intentos y MFA.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-son-fallos-autenticacion' AND cm.slug = 'fundamentos-autenticacion-segura'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'El login que habla de más',
  E'## Escenario\n\nAsí responde el login de **Campus RutSeg** con un usuario que **sí existe** (`ana`) y una contraseña cualquiera:\n\n```bash\ncurl -d usuario=ana -d clave=x https://campus.rutseg.lab/api/login\n```\n\n```\nHTTP/1.1 401 Unauthorized\n{"error":"Contraseña incorrecta"}\n```\n\n## Tu misión\n\nHaz la misma petición con un usuario que **no existe**: `noexiste`. Compara los mensajes.\n\n> Usa el mismo formato del comando de ejemplo y cambia solo el usuario.',
  'curl -d usuario=noexiste -d clave=x https://campus.rutseg.lab/api/login',
  'La respuesta fue {"error":"El usuario no existe"}. Como los mensajes son distintos, un atacante puede probar miles de nombres y quedarse solo con los que existen (enumeración de usuarios) para después atacar esas cuentas. El login debería responder siempre lo mismo: "Usuario o contraseña incorrectos". Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-son-fallos-autenticacion' AND cm.slug = 'fundamentos-autenticacion-segura' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'que-son-fallos-autenticacion' AND cm.slug = 'fundamentos-autenticacion-segura';

-- ── owasp-a08-integridad-software · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: ¿es el archivo que dicen que es?\n\nLa forma más básica de verificar integridad es comparar el hash de lo que descargaste con el que publicó el autor. En la pregunta 6 lo vas a hacer con un instalador de Campus RutSeg, una plataforma ficticia.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'que-es-un-fallo-de-integridad' AND cm.slug = 'verificacion-de-integridad'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a08-integridad-software · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Verifica la integridad del instalador que descargaste del mirror. Copia la respuesta generada.',
  'Comparar el hash (o, mejor, verificar una firma digital) antes de ejecutar es la defensa básica de integridad. Un hash solo sirve si lo obtienes por un canal confiable, distinto del que te dio el archivo.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-un-fallo-de-integridad' AND cm.slug = 'verificacion-de-integridad'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'El instalador del mirror',
  E'## Escenario\n\nAsí se calcula el hash SHA-256 de cualquier archivo:\n\n```bash\nsha256sum otro-archivo.zip\n```\n\nLa página oficial de **Campus RutSeg** publica su instalador con este hash:\n\n- **instalador-rutseg.sh** → SHA-256 `3f2a9c…e81b`\n\nPero tú lo descargaste de un "mirror más rápido" que alguien recomendó en un foro, y ya está en tu carpeta como `instalador-rutseg.sh`.\n\n## Tu misión\n\nAntes de ejecutarlo, calcula el SHA-256 de `instalador-rutseg.sh` y compáralo con el publicado.\n\n> Usa el mismo formato del comando de ejemplo y cambia solo el nombre del archivo.',
  'sha256sum instalador-rutseg.sh',
  'El hash del archivo es 9b71d2…04c7, distinto del publicado (3f2a9c…e81b): el instalador fue modificado en el mirror. Si lo hubieras ejecutado, habrías corrido código de un desconocido con tus permisos. Descárgalo solo de la fuente oficial y verifica siempre el hash o la firma digital. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-un-fallo-de-integridad' AND cm.slug = 'verificacion-de-integridad' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'que-es-un-fallo-de-integridad' AND cm.slug = 'verificacion-de-integridad';

-- ── owasp-a09-logging-alertas · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: lo que nunca debe quedar en un log\n\nRegistrar mucho no es lo mismo que registrar bien. En la pregunta 6 vas a buscar en los logs de Campus RutSeg, una plataforma ficticia, algo que nunca debió escribirse ahí.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'que-se-debe-registrar' AND cm.slug = 'por-que-importa-el-logging'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a09-logging-alertas · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Busca en los logs de Campus RutSeg datos que nunca debieron registrarse. Copia la respuesta generada.',
  'Los logs deben registrar el evento (quién, qué, cuándo, desde dónde), nunca los secretos. Contraseñas, tokens y datos personales sensibles se omiten o se enmascaran antes de escribir el log.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-se-debe-registrar' AND cm.slug = 'por-que-importa-el-logging'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'Lo que el log no debía guardar',
  E'## Escenario\n\nTienes acceso de lectura a los logs de **Campus RutSeg**. Así se ven las últimas líneas:\n\n```bash\ntail -n 3 /var/log/campus/app.log\n```\n\n```\n2026-11-20 10:14:02 INFO login ok usuario=ana ip=181.52.10.4\n2026-11-20 10:14:09 INFO GET /api/cursos usuario=ana\n2026-11-20 10:15:31 WARN login fallido usuario=bruno ip=181.52.10.9\n```\n\nUn desarrollador dejó activado un modo de depuración que escribe el cuerpo completo de cada petición de login.\n\n## Tu misión\n\nBusca en ese mismo log las líneas que contienen la palabra `password`, usando `grep` seguido de la palabra y la ruta del log.\n\n> Usa la misma ruta del log del comando de ejemplo.',
  'grep password /var/log/campus/app.log',
  'Aparecieron 214 líneas como: DEBUG login body={"usuario":"bruno","password":"Bruno2026*"}. Las contraseñas quedaron en texto plano en el log, que lee más gente (soporte, proveedores de logs, backups) que la base de datos. Nunca se registran contraseñas, tokens, números de tarjeta ni datos sensibles: se omiten o se enmascaran. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-se-debe-registrar' AND cm.slug = 'por-que-importa-el-logging' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'que-se-debe-registrar' AND cm.slug = 'por-que-importa-el-logging';

-- ── owasp-a10-condiciones-excepcionales · Lab 1: sección "Pruébalo tú" ──
UPDATE laboratories l SET content_markdown = l.content_markdown || E'\n\n## 🧪 Pruébalo tú: un error que cuenta demasiado\n\nCuando una aplicación no anticipa una entrada rara, el error puede terminar mostrando sus entrañas. En la pregunta 6 vas a mandarle a Campus RutSeg, una plataforma ficticia, un valor que no espera.'
FROM course_modules cm WHERE cm.id = l.module_id AND l.slug = 'que-es-un-manejo-inadecuado-de-excepciones' AND cm.slug = 'fail-open-vs-fail-closed-y-errores'
  AND position('Pruébalo tú' in l.content_markdown) = 0;

-- ── owasp-a10-condiciones-excepcionales · Lab 1 · Pregunta 6 (actividad de terminal) ──
INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
SELECT l.id, 6, 'activity_response',
  'Envía al catálogo de Campus RutSeg un valor de página que no espera. Copia la respuesta generada.',
  'La aplicación no validó la entrada y dejó escapar la excepción con detalles internos. Se valida antes de usar el dato, se captura el error, se registra en el servidor y al usuario se le muestra un mensaje genérico.'
FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-un-manejo-inadecuado-de-excepciones' AND cm.slug = 'fail-open-vs-fail-closed-y-errores'
ON CONFLICT (laboratory_id, question_order) DO NOTHING;

INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback, is_published)
SELECT q.id,
  'La página que no era un número',
  E'## Escenario\n\nEl catálogo de **Campus RutSeg** se pagina así:\n\n```bash\ncurl https://campus.rutseg.lab/api/cursos?pagina=2\n```\n\n```\nHTTP/1.1 200 OK\n{"pagina":2,"cursos":[...]}\n```\n\nEl parámetro `pagina` debería ser un número. ¿Qué pasa si no lo es?\n\n## Tu misión\n\nPide la página `abc`.\n\n> Usa el mismo formato del comando de ejemplo y cambia solo el valor de pagina.',
  'curl https://campus.rutseg.lab/api/cursos?pagina=abc',
  'El servidor respondió 500 con el stack trace completo: la ruta /srv/campus/src/db/cursos.js, la versión de PostgreSQL y la consulta SQL que falló. Nadie validó el parámetro (no prevenir) y el error llegó crudo al usuario (manejo inadecuado). Lo correcto: validar la entrada, capturar la excepción, registrar el detalle en el servidor y responder un mensaje genérico. Copia esta respuesta para el quiz.',
  TRUE
FROM laboratory_questions q JOIN laboratories l ON q.laboratory_id = l.id JOIN course_modules cm ON cm.id = l.module_id
WHERE l.slug = 'que-es-un-manejo-inadecuado-de-excepciones' AND cm.slug = 'fail-open-vs-fail-closed-y-errores' AND q.question_order = 6
ON CONFLICT (question_id) DO NOTHING;

UPDATE laboratories l SET
  quiz_questions_required = LEAST(20, GREATEST(5, (SELECT COUNT(*) FROM laboratory_questions q WHERE q.laboratory_id = l.id))),
  estimated_minutes = estimate_lab_minutes(l.id)
FROM course_modules cm
WHERE cm.id = l.module_id AND l.slug = 'que-es-un-manejo-inadecuado-de-excepciones' AND cm.slug = 'fail-open-vs-fail-closed-y-errores';

-- ── Corrección A02: puesto #2 en el OWASP Top 10:2025 (no #1) ──
UPDATE laboratories SET content_markdown = replace(content_markdown, '## La vulnerabilidad #1 del OWASP Top 10 2025', '## La vulnerabilidad #2 del OWASP Top 10 2025') WHERE slug = 'que-es-configuracion-insegura';
UPDATE laboratories SET content_markdown = replace(content_markdown, 'subió del puesto #5 al puesto **#1** en la edición 2025', 'subió del puesto #5 al puesto **#2** en la edición 2025') WHERE slug = 'que-es-configuracion-insegura';
UPDATE courses SET description = replace(description, 'Domina la vulnerabilidad #1 del OWASP Top 10 2025', 'Domina la vulnerabilidad #2 del OWASP Top 10 2025') WHERE slug = 'owasp-a02-configuracion';
UPDATE laboratory_questions q SET explanation = replace(q.explanation, 'Quedó en el puesto #1, subiendo', 'Quedó en el puesto #2, subiendo')
FROM laboratories l WHERE l.id = q.laboratory_id AND l.slug = 'que-es-configuracion-insegura' AND q.question_order = 1;
UPDATE laboratory_question_options o SET option_text = '#2 — subió desde el puesto #5'
FROM laboratory_questions q JOIN laboratories l ON l.id = q.laboratory_id
WHERE o.question_id = q.id AND l.slug = 'que-es-configuracion-insegura' AND q.question_order = 1
  AND o.option_text = '#1 — subió desde el puesto #5';
-- Recalcula también A02 L1 por si el texto corregido cambia su tiempo
UPDATE laboratories SET estimated_minutes = estimate_lab_minutes(id) WHERE slug = 'que-es-configuracion-insegura';
