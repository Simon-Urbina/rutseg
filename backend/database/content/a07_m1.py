from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A07 · Módulo 1 — Fundamentos y contraseñas
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

QUE_SON = Lab(
    slug='que-son-fallos-autenticacion',
    title='Fallos de autenticación: quién eres y cómo lo pruebas',
    content=r'''
## Objetivo

Al terminar distinguirás autenticación de autorización, conocerás las fallas que agrupa **A07 del OWASP Top 10:2025** y sabrás cuáles son los pasos de un inicio de sesión seguro, en orden.

## El escenario

El Campus tiene tres formas de entrar: usuario y contraseña, la cuenta institucional y el inicio de sesión con Google. Cada una es una puerta distinta, y basta con que una esté mal hecha.

## Autenticación y autorización

| | Autenticación | Autorización |
|---|---|---|
| Pregunta | **¿Quién eres?** | **¿Qué puedes hacer?** |
| Ejemplo | Comprobar la contraseña de ana | Decidir si ana puede ver las notas de bruno |
| Categoría OWASP | **A07** Fallos de autenticación | **A01** Control de acceso roto |

Si la autenticación falla, el sistema cree que eres otra persona. Todo lo que viene después (permisos, auditoría) parte de una identidad equivocada.

## Qué agrupa A07

- Permitir **fuerza bruta** o **relleno de credenciales** (sin límite de intentos).
- Aceptar contraseñas débiles, conocidas o ya filtradas.
- Revelar qué usuarios existen (**enumeración**).
- Recuperación de cuenta débil (preguntas de seguridad, enlaces que no vencen).
- Sesiones mal manejadas: identificador predecible, que no cambia al iniciar sesión o que sigue vivo tras cerrar sesión.
- **MFA** ausente, o fácil de saltar.
- Contraseñas guardadas sin un hash adecuado (lo viste en A04).

## Un inicio de sesión seguro, paso a paso

1. Recibir las credenciales solo por HTTPS.
2. **Limitar los intentos** por cuenta y por IP antes de hacer trabajo costoso.
3. Verificar la contraseña contra su hash (Argon2id) y responder con un **mensaje genérico** si falla.
4. Si la cuenta tiene **MFA**, pedir el segundo factor antes de dar acceso.
5. **Crear una sesión nueva** (identificador nuevo) con una cookie segura.
6. **Registrar** el evento: éxito o fallo, IP y dispositivo.

Cada lab de este curso profundiza en uno de esos pasos.

## 🧪 Pruébalo tú

1. Clasifica cada hallazgo del Campus: ¿falla de autenticación o de autorización?
2. Ordena los pasos de un inicio de sesión seguro.

## Idea clave

La autenticación es la puerta de todo lo demás. Si el sistema se equivoca sobre **quién eres**, ningún permiso bien configurado te protege.
''',
    questions=[
        mc('¿Qué pregunta responde la autenticación?',
           'La autenticación comprueba la identidad: ¿quién eres? La autorización decide después qué puede hacer esa identidad.',
           '¿Quién eres?',
           '¿Qué puedes hacer?',
           '¿Desde qué país te conectas?',
           '¿Cuánto tiempo llevas en línea?',
           correct_at=0),
        mc('ana puede ver las notas de bruno cambiando el id en la URL. ¿A qué categoría pertenece?',
           'ana está autenticada como ana; el problema es que el sistema no revisa qué puede ver. Es control de acceso roto (A01), no autenticación.',
           'Control de acceso roto (A01)',
           'Fallos de autenticación (A07)',
           'Fallos criptográficos (A04)',
           'Inyección (A05)',
           correct_at=2),
        mc('¿Por qué un fallo de autenticación compromete también los permisos?',
           'Los permisos se asignan a una identidad. Si el sistema cree que eres otra persona, te da sus permisos aunque estén bien configurados.',
           'Porque los permisos siguen a la identidad',
           'Porque borra la tabla de roles de la base de datos',
           'Porque desactiva el cifrado de la conexión',
           'Porque cambia la contraseña del administrador',
           correct_at=1),
        mc('En un inicio de sesión seguro, ¿cuándo se crea el identificador de sesión?',
           'Después de verificar las credenciales (y el segundo factor, si aplica) se crea una sesión nueva, con un identificador nuevo.',
           'Después de verificar credenciales y segundo factor',
           'Antes de que el usuario escriba la contraseña',
           'Una sola vez, cuando la cuenta se registra',
           'Cuando el usuario cierra la pestaña',
           correct_at=3),
        mc('¿Qué conviene responder cuando la contraseña es incorrecta?',
           'Un mensaje genérico ("usuario o contraseña incorrectos"), igual exista o no la cuenta, para no revelar qué usuarios existen.',
           'Un mensaje genérico, exista o no la cuenta',
           'Qué letra de la contraseña estuvo mal',
           'Que el usuario no existe, si es el caso',
           'La contraseña correcta para que la recuerde',
           correct_at=0),
        act('Clasifica cada hallazgo del Campus: ¿falla de autenticación o de autorización?',
            'Las fallas de autenticación permiten que el sistema se equivoque sobre quién eres (fuerza bruta, MFA saltado, sesión robada). Las de autorización dejan hacer de más a alguien bien identificado.',
            Activity(
                type='classify',
                title='¿Quién eres o qué puedes hacer?',
                instructions='Cada tarjeta es un hallazgo de la auditoría del Campus. Decide si es una falla de **autenticación** (A07) o de **autorización** (A01).',
                success='Bien. Distinguirlas evita arreglar la puerta equivocada.',
                hint='Pregúntate: ¿el sistema se equivocó sobre la identidad, o sobre lo que esa identidad puede hacer?',
                config={'buckets': [
                    {'id': 'authn', 'label': 'Autenticación (A07)'},
                    {'id': 'authz', 'label': 'Autorización (A01)'},
                ], 'items': [
                    {'id': 'a', 'text': 'El login permite 10.000 intentos de contraseña por minuto'},
                    {'id': 'b', 'text': 'Un estudiante borra un curso llamando al endpoint de administración'},
                    {'id': 'c', 'text': 'La cookie de sesión sigue sirviendo después de cerrar sesión'},
                    {'id': 'd', 'text': 'Un docente ve las notas de cursos que no dicta'},
                    {'id': 'e', 'text': 'Se puede entrar sin el código de MFA saltando directo al panel'},
                    {'id': 'f', 'text': 'ana descarga el certificado de bruno cambiando el número en la URL'},
                ]},
                solution={'answers': {'a': 'authn', 'b': 'authz', 'c': 'authn', 'd': 'authz', 'e': 'authn', 'f': 'authz'}},
            )),
        act('Ordena los pasos de un inicio de sesión seguro en el Campus.',
            'Primero se limita el abuso, luego se verifica la contraseña con un mensaje genérico, después el segundo factor, se crea una sesión nueva y se registra el evento.',
            Activity(
                type='order',
                title='La puerta, paso a paso',
                instructions='Pon en orden lo que hace el servidor del Campus desde que recibe el formulario de inicio de sesión.',
                success='Así es. Cada uno de esos pasos tiene su lab en este curso.',
                hint='Lo primero es frenar el abuso; lo último, dejar constancia.',
                config={'steps': [
                    {'id': 'limite', 'text': 'Revisar el límite de intentos por cuenta y por IP'},
                    {'id': 'hash', 'text': 'Verificar la contraseña contra su hash Argon2id, con mensaje genérico si falla'},
                    {'id': 'mfa', 'text': 'Pedir y verificar el segundo factor'},
                    {'id': 'sesion', 'text': 'Crear una sesión con identificador nuevo y cookie segura'},
                    {'id': 'registro', 'text': 'Registrar el inicio de sesión con IP y dispositivo'},
                ]},
                solution={'order': ['limite', 'hash', 'mfa', 'sesion', 'registro']},
            )),
    ],
)

CONTRASENAS = Lab(
    slug='contrasenas-enumeracion-y-recuperacion',
    title='Contraseñas: política, fuerza bruta y relleno de credenciales',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué política de contraseñas recomienda hoy NIST (y por qué contradice a la de muchos sitios), y distinguirás tres ataques: **fuerza bruta**, **relleno de credenciales** y **password spraying**, con sus defensas.

## El escenario

El lunes, el registro de inicios de sesión del Campus muestra cientos de intentos fallidos. No son contra una sola cuenta: son contra muchas, y casi todos con la misma contraseña.

## La política que recomienda NIST

**NIST SP 800-63B** cambió las reglas que muchos sitios todavía aplican:

| Recomendado | Ya no recomendado |
|---|---|
| **Longitud**: al menos 15 caracteres si la contraseña es el único factor (8 si hay MFA), y aceptar hasta 64 o más | Exigir mayúscula, número y símbolo |
| Comparar contra **listas de contraseñas filtradas** y comunes | Obligar a cambiarla cada 90 días |
| Permitir **pegar** (para gestores de contraseñas) y espacios | Preguntas de seguridad |
| Cambiarla solo si hay indicio de compromiso | Pistas de contraseña |

Las reglas de composición producen `Campus2026*`: cumple todo y está en todas las listas de ataque.

## Tres ataques distintos

| Ataque | Cómo funciona | Qué se ve en los registros |
|---|---|---|
| **Fuerza bruta** | Muchas contraseñas contra **una** cuenta | Miles de fallos para el mismo usuario |
| **Password spraying** | **Una** contraseña común contra muchas cuentas | Pocos intentos por cuenta, la misma clave en todas |
| **Relleno de credenciales** | Pares usuario/clave **filtrados de otro sitio** | Muchos usuarios distintos, alto porcentaje de aciertos |

El spraying esquiva los bloqueos por cuenta (cada una recibe uno o dos intentos). El relleno funciona porque la gente **reutiliza** contraseñas.

## Defensas

- **Límite de intentos** por cuenta **y** por IP, con demoras crecientes en vez de bloqueos permanentes (que un atacante usaría para bloquear cuentas ajenas).
- **Bloquear contraseñas filtradas** al registrarse y al cambiarla (por ejemplo, con la API de *Have I Been Pwned* y k-anonimato).
- **MFA**: una contraseña filtrada deja de bastar.
- **Detección**: alertas cuando una IP prueba muchas cuentas o cuando la tasa de aciertos de un origen es anormal.

## 🧪 Pruébalo tú

1. Clasifica cada regla de la política vieja del Campus: ¿se mantiene o se cambia?
2. Lee el registro del lunes y descubre la contraseña que estaba probando el atacante.

## Idea clave

Contraseñas largas, sin reglas raras y comparadas contra filtraciones; límites por cuenta y por IP; y MFA para que una clave robada no alcance.
''',
    questions=[
        mc('Según NIST SP 800-63B, ¿qué importa más en una contraseña?',
           'La longitud y que no esté en listas de contraseñas filtradas o comunes. Las reglas de composición no aportan mucho y llevan a patrones predecibles.',
           'La longitud y que no esté filtrada',
           'Que tenga mayúscula, número y símbolo',
           'Que se cambie cada 90 días',
           'Que no tenga espacios ni tildes',
           correct_at=1),
        mc('¿Por qué NIST desaconseja obligar a cambiar la contraseña cada 90 días?',
           'Los usuarios terminan haciendo cambios predecibles (Campus2026* → Campus2027*). Se cambia solo cuando hay indicio de compromiso.',
           'Porque produce cambios predecibles',
           'Porque los servidores no pueden guardar fechas',
           'Porque las contraseñas nunca se filtran',
           'Porque MFA impide cambiar contraseñas',
           correct_at=0),
        mc('Un atacante prueba la contraseña Campus2026* contra 300 cuentas, una vez cada una. ¿Qué ataque es?',
           'Es password spraying: una contraseña común contra muchas cuentas, con pocos intentos por cuenta para no activar bloqueos.',
           'Password spraying',
           'Fuerza bruta contra una cuenta',
           'Session fixation',
           'Inyección SQL',
           correct_at=3),
        mc('¿Por qué funciona el relleno de credenciales?',
           'Porque la gente reutiliza la misma contraseña en varios sitios: los pares filtrados de un sitio abren cuentas en otro.',
           'Porque la gente reutiliza contraseñas entre sitios',
           'Porque los navegadores guardan las claves sin cifrar',
           'Porque HTTPS no protege los formularios',
           'Porque las bases de datos no usan hash',
           correct_at=2),
        mc('¿Por qué un bloqueo permanente tras 5 fallos puede ser un problema?',
           'Un atacante puede bloquear a propósito las cuentas de otros (denegación de servicio). Las demoras crecientes y los límites por IP frenan el ataque sin dejar a nadie afuera.',
           'Permite que un atacante bloquee cuentas ajenas',
           'Hace que las contraseñas se guarden sin hash',
           'Impide que los usuarios usen MFA',
           'Obliga a cambiar la contraseña cada día',
           correct_at=1),
        act('Clasifica cada regla de la política vieja del Campus: ¿se mantiene o se cambia?',
            'Se mantienen las reglas de longitud, listas de filtradas y pegar desde un gestor. Se cambian la composición obligatoria, la rotación periódica, las pistas y las longitudes máximas cortas.',
            Activity(
                type='classify',
                title='La política de 2021',
                instructions='Esta es la política de contraseñas que el Campus escribió en 2021. Según NIST SP 800-63B, decide qué regla **se mantiene** y cuál **se cambia**.',
                success='Bien. La política nueva es más corta, más amable con el usuario y mucho más difícil de atacar.',
                hint='NIST privilegia longitud y listas de filtradas, y desaconseja reglas que producen patrones predecibles.',
                config={'buckets': [
                    {'id': 'mantener', 'label': 'Se mantiene'},
                    {'id': 'cambiar', 'label': 'Se cambia'},
                ], 'items': [
                    {'id': 'a', 'text': 'Debe tener al menos una mayúscula, un número y un símbolo'},
                    {'id': 'b', 'text': 'Se rechazan las contraseñas que aparecen en filtraciones conocidas'},
                    {'id': 'c', 'text': 'Se debe cambiar cada 90 días'},
                    {'id': 'd', 'text': 'Se permite pegar la contraseña desde un gestor'},
                    {'id': 'e', 'text': 'Máximo 12 caracteres'},
                    {'id': 'f', 'text': 'Mínimo 15 caracteres si la cuenta no tiene MFA'},
                    {'id': 'g', 'text': 'Se guarda una pista para recordarla'},
                ]},
                solution={'answers': {'a': 'cambiar', 'b': 'mantener', 'c': 'cambiar', 'd': 'mantener', 'e': 'cambiar', 'f': 'mantener', 'g': 'cambiar'}},
            )),
        act('Lee el registro del lunes y escribe la contraseña que estaba probando el atacante.',
            'La IP 45.137.22.9 probó Campus2026* contra muchas cuentas distintas, una vez cada una: password spraying. Acertó con hugo, que reutilizaba esa clave.',
            Activity(
                type='log',
                title='El lunes de los mil intentos',
                instructions=(
                    'Este es un extracto del registro de inicios de sesión. La columna *Clave probada* solo existe en el entorno de práctica '
                    '(en producción nunca se registra la contraseña).\n\nEscribe la **contraseña** que probaba el atacante.'
                ),
                success='Campus2026*: una sola clave contra muchas cuentas, un intento por cuenta. Ningún bloqueo por cuenta lo detecta; el límite por IP y la alerta por origen sí.',
                hint='Agrupa por IP de origen y mira qué clave se repite.',
                config={'columns': ['Hora', 'IP', 'Usuario', 'Clave probada', 'Resultado'],
                        'rows': [
                            ['06:01:02', '45.137.22.9', 'ana', 'Campus2026*', 'fallo'],
                            ['06:01:03', '45.137.22.9', 'bruno', 'Campus2026*', 'fallo'],
                            ['06:01:03', '45.137.22.9', 'carla', 'Campus2026*', 'fallo'],
                            ['06:01:04', '45.137.22.9', 'diego', 'Campus2026*', 'fallo'],
                            ['06:01:05', '45.137.22.9', 'elena', 'Campus2026*', 'fallo'],
                            ['06:01:05', '181.49.10.3', 'fabio', '********', 'éxito'],
                            ['06:01:06', '45.137.22.9', 'gina', 'Campus2026*', 'fallo'],
                            ['06:01:07', '45.137.22.9', 'hugo', 'Campus2026*', 'éxito'],
                            ['06:01:08', '45.137.22.9', 'ines', 'Campus2026*', 'fallo'],
                        ],
                        'answerLabel': 'Contraseña que probaba el atacante'},
                solution={'answer': 'Campus2026*', 'mode': 'ci'},
            )),
    ],
)

ENUM_CODIGO = '''@app.post("/api/login")
def login():
    usuario = db.usuarios.buscar(request.json["usuario"])
    if usuario is None:
        return jsonify(error="El usuario no existe"), 404
    if not hasher.verify(usuario.clave_hash, request.json["clave"]):
        return jsonify(error="Contraseña incorrecta"), 401
    return crear_sesion(usuario)'''

ENUMERACION = Lab(
    slug='enumeracion-y-recuperacion-de-cuenta',
    title='Enumeración de usuarios y recuperación de cuenta',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por dónde se filtra qué cuentas existen (login, registro, recuperación, tiempos de respuesta), por qué eso importa y cómo se diseña una recuperación de cuenta que no se pueda usar para entrar a cuentas ajenas.

## El escenario

El formulario *¿Olvidaste tu contraseña?* del Campus responde distinto según el correo: a veces "Te enviamos un enlace", a veces "No existe una cuenta con ese correo".

## Qué es la enumeración

**Enumerar** es averiguar qué usuarios existen. Parece poco, pero es el primer paso de los ataques del lab anterior: con una lista de cuentas reales, el relleno de credenciales y el spraying no pierden intentos, y el phishing se vuelve dirigido ("Hola Ana, tu cuenta del Campus…").

## Por dónde se filtra

| Lugar | La filtración |
|---|---|
| Login | "Usuario no existe" vs. "Contraseña incorrecta" |
| Recuperación | "No existe una cuenta con ese correo" |
| Registro | "Ese correo ya está registrado" |
| Tiempos | La respuesta tarda más cuando el usuario existe (porque sí se calcula el hash) |
| Códigos HTTP | 404 para cuentas inexistentes, 401 para claves incorrectas |

## Cómo evitarla

- **Mensajes y códigos idénticos**: "Usuario o contraseña incorrectos"; "Si el correo está registrado, te enviamos un enlace".
- **Tiempo parecido**: calcular un hash de relleno aunque el usuario no exista.
- En el **registro**, no decir "ya existe": enviar un correo a esa dirección ("¿Intentaste registrarte? Ya tienes cuenta").
- **Límite de peticiones** también en recuperación y registro.

## Una recuperación de cuenta segura

1. El usuario pide el enlace; la respuesta es **la misma** exista o no la cuenta.
2. El token es **aleatorio** (CSPRNG, 128 bits o más), se guarda **hasheado**, **vence** en 15–60 minutos y es de **un solo uso**.
3. El enlace llega solo al **correo verificado**: nunca se acepta un correo distinto enviado en la petición.
4. Al cambiar la contraseña se **cierran todas las sesiones** abiertas y se avisa al usuario por correo.
5. Si la cuenta tiene MFA, se pide también.

## 🧪 Pruébalo tú

1. Usa el formulario de recuperación para descubrir si un correo tiene cuenta.
2. Corrige el código del login que delata a los usuarios.

## Idea clave

Desde afuera, una cuenta que existe y una que no deben verse **idénticas**. Y recuperar una cuenta debe ser tan seguro como entrar a ella.
''',
    questions=[
        mc('¿Por qué importa que un atacante sepa qué cuentas existen?',
           'Con una lista de cuentas reales, el relleno de credenciales y el spraying no desperdician intentos, y el phishing puede ser dirigido.',
           'Porque afina los ataques de clave y el phishing',
           'Porque así puede cambiar el rol de esas cuentas',
           'Porque obtiene las contraseñas en texto plano',
           'Porque borra las cuentas que encuentra',
           correct_at=0),
        mc('El login tarda 300 ms si el usuario existe y 5 ms si no. ¿Qué pasa?',
           'El tiempo delata qué cuentas existen (solo se calcula el hash si el usuario existe). Se corrige calculando un hash de relleno también para usuarios inexistentes.',
           'El tiempo de respuesta delata qué cuentas existen',
           'El servidor está mal configurado y es más lento',
           'Las contraseñas se están guardando sin hash',
           'El atacante no puede aprovecharlo de ninguna forma',
           correct_at=2),
        mc('¿Qué debe responder el formulario de recuperación cuando el correo no tiene cuenta?',
           'Lo mismo que cuando sí la tiene: "Si el correo está registrado, te enviamos un enlace". Así no se revela nada.',
           'Lo mismo que cuando la cuenta sí existe',
           'Que el correo no existe en el Campus',
           'Una lista de correos parecidos que sí existen',
           'Un código de error 404 distinto',
           correct_at=3),
        mc('¿Qué debe pasar con las sesiones abiertas cuando alguien cambia la contraseña con un enlace de recuperación?',
           'Se cierran todas: si un atacante tenía una sesión robada, la pierde. Además se avisa al usuario por correo.',
           'Se cierran todas y se avisa al usuario',
           'Se mantienen para no molestar al usuario',
           'Se cierran solo las del mismo navegador',
           'Se duplican para tener una de respaldo',
           correct_at=1),
        mc('¿Cómo evita el registro revelar que un correo ya tiene cuenta?',
           'Responde igual que siempre ("revisa tu correo") y le envía a esa dirección un aviso de que ya tiene cuenta, sin decirlo en pantalla.',
           'Responde igual y avisa por correo',
           'Muestra "ese correo ya está registrado"',
           'Pide un número de teléfono adicional',
           'Desactiva el registro para todos',
           correct_at=0),
        act('Usa el formulario de recuperación del Campus para descubrir si un correo tiene cuenta.',
            'Con un correo que no existe la respuesta dice "No existe una cuenta con ese correo"; con uno que sí, "Te enviamos un enlace". La diferencia confirma que bruno@campus.edu.co tiene cuenta.',
            Activity(
                type='http',
                title='¿Olvidaste tu contraseña?',
                instructions=(
                    'Envía la petición tal como está, con un correo que no existe, y lee la respuesta.\n\n'
                    'Luego prueba con **bruno@campus.edu.co** y compara.'
                ),
                success='Respuestas distintas: ahora sabes que bruno tiene cuenta. Con una lista de correos, el formulario se vuelve un verificador de usuarios.',
                hint='Cambia el valor de correo por bruno@campus.edu.co.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/recuperar',
                    'headers': {'Content-Type': 'application/json'},
                    'body': '{"correo": "zoe.prueba@campus.edu.co"}'}, 'methods': ['POST']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/api/recuperar', 'bodyRegex': r'"correo"\s*:\s*"\s*bruno@campus\.edu\.co\s*"'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"ok":true,"mensaje":"Te enviamos un enlace a bruno@campus.edu.co"}'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/api/recuperar'},
                         'response': {'status': 404, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"ok":false,"mensaje":"No existe una cuenta con ese correo"}'},
                         'feedback': 'Esa cuenta no existe, y el servidor lo dice. Prueba ahora con bruno@campus.edu.co.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Corrige el código del login que delata a los usuarios.',
            'La línea 5 responde "El usuario no existe" (404) cuando la cuenta no está, distinto del caso de clave incorrecta. La corrección es un mismo mensaje y código para ambos casos, con un hash de relleno.',
            Activity(
                type='code_review',
                title='Dos mensajes de error',
                instructions='Este es el login del Campus. **Haz clic en la línea** que revela qué cuentas existen y elige el arreglo.',
                success='Exacto: dos respuestas distintas son un oráculo. Con un 401 "Usuario o contraseña incorrectos" en ambos casos (y un hash de relleno para igualar el tiempo), no hay nada que comparar.',
                hint='Busca la respuesta que se da cuando el usuario no aparece en la base.',
                config={'language': 'python', 'code': ENUM_CODIGO, 'fixes': [
                    {'id': 'generico', 'text': 'Responder 401 "Usuario o contraseña incorrectos" en ambos casos y calcular un hash de relleno si no existe'},
                    {'id': 'codigo', 'text': 'Cambiar solo el 404 por 401 y dejar el mensaje igual'},
                    {'id': 'captcha', 'text': 'Mostrar un CAPTCHA solo cuando el usuario no existe'},
                    {'id': 'log', 'text': 'Registrar el usuario inexistente en el log y seguir igual'},
                ]},
                solution={'line': 5, 'fix': 'generico',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja una diferencia visible (el mensaje o el CAPTCHA). Busca el que hace idénticas las dos respuestas.'},
            )),
    ],
)

MODULO_1 = Module(
    slug='fundamentos-autenticacion-segura',
    title='Fundamentos y contraseñas',
    description='Autenticación frente a autorización, los pasos de un login seguro, la política de contraseñas de NIST, los ataques de fuerza bruta, spraying y relleno de credenciales, y la enumeración de usuarios.',
    labs=[QUE_SON, CONTRASENAS, ENUMERACION],
)
