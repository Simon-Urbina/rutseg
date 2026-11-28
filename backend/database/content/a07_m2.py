from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A07 · Módulo 2 — Sesiones y tokens
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

LOGIN_EXPRESS = '''app.post("/login", async (req, res) => {
  const usuario = await verificarCredenciales(req.body.usuario, req.body.clave)
  if (!usuario) return res.status(401).json({ error: "Usuario o contraseña incorrectos" })
  req.session.usuarioId = usuario.id
  req.session.rol = usuario.rol
  res.json({ ok: true })
})'''

SESIONES = Lab(
    slug='sesiones-fixation-y-cookie',
    title='Sesiones: identificador, fixation, cookies y cierre de sesión',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué hace a un identificador de sesión seguro, qué es **session fixation** y cómo se evita, qué atributos debe llevar la cookie de sesión y por qué cerrar sesión debe invalidarla **en el servidor**.

## El escenario

En el computador compartido de la biblioteca, ana cierra sesión en el Campus y se va. El siguiente estudiante abre el historial del navegador… y la sesión de ana sigue funcionando.

## La sesión es la identidad

Después del login, el servidor no vuelve a pedir la contraseña: confía en el **identificador de sesión** que llega en una cookie. Quien tiene ese identificador **es** el usuario para el sistema. Por eso debe ser:

- **Aleatorio** e impredecible (CSPRNG, al menos 64 bits de entropía; los frameworks usan 128 o más).
- **Nuevo** en cada inicio de sesión.
- Con **vencimiento**: por inactividad (por ejemplo 15–30 minutos en sitios con datos sensibles) y absoluto (por ejemplo 8–12 horas).
- **Invalidado en el servidor** al cerrar sesión, al cambiar la contraseña y al detectar algo raro.

## Session fixation

1. El atacante obtiene un identificador válido **sin iniciar sesión** (visitando el sitio).
2. Logra que la víctima use **ese mismo** identificador (un enlace con `?sid=…` o una cookie plantada desde un subdominio).
3. La víctima inicia sesión… y el servidor **mantiene** el identificador.
4. El atacante, que lo conocía de antes, ahora tiene una sesión autenticada.

La corrección es simple: **regenerar el identificador** al iniciar sesión (y al cambiar de privilegio). En Express: `req.session.regenerate()`; en Django y Laravel lo hace el login del framework.

## La cookie de sesión

```
Set-Cookie: __Host-sesion=4f1c…; Path=/; Secure; HttpOnly; SameSite=Lax
```

| Atributo | Qué hace |
|---|---|
| `HttpOnly` | JavaScript no la puede leer (un XSS no la roba directamente) |
| `Secure` | Solo viaja por HTTPS |
| `SameSite=Lax` o `Strict` | No se envía en la mayoría de peticiones desde otros sitios (frena CSRF) |
| Prefijo `__Host-` | Obliga a `Secure`, `Path=/` y sin `Domain`: un subdominio no la puede plantar |

## Cerrar sesión de verdad

Borrar la cookie en el navegador no basta: si el servidor sigue aceptando ese identificador, cualquiera que lo tenga (historial, proxy, un dispositivo robado) sigue adentro. El logout **destruye la sesión en el servidor**.

## 🧪 Pruébalo tú

1. Comprueba si la sesión de ana sigue viva después de cerrar sesión.
2. Encuentra en el login la línea que permite session fixation.

## Idea clave

El identificador de sesión vale lo mismo que la contraseña. Que sea aleatorio, nuevo en cada login, con cookie `HttpOnly`, `Secure` y `SameSite`, y que muera en el servidor al cerrar sesión.
''',
    questions=[
        mc('¿Qué es session fixation?',
           'El atacante hace que la víctima inicie sesión con un identificador que él ya conoce; si el servidor no lo cambia al autenticar, el atacante queda con una sesión válida.',
           'Darle a la víctima un identificador ya conocido',
           'Robar la contraseña de la víctima con un formulario falso',
           'Repetir el mismo login muchas veces seguidas',
           'Cifrar la cookie de sesión con una clave débil',
           correct_at=1),
        mc('¿Qué medida evita la session fixation?',
           'Regenerar el identificador de sesión al iniciar sesión (y al subir de privilegio): el identificador conocido por el atacante deja de servir.',
           'Regenerar el identificador al iniciar sesión',
           'Pedir la contraseña dos veces seguidas',
           'Guardar la sesión en localStorage',
           'Usar un identificador más corto',
           correct_at=0),
        mc('¿Qué atributo de la cookie impide que se envíe por HTTP sin cifrar?',
           'Secure hace que el navegador solo la envíe por HTTPS. HttpOnly, en cambio, impide que JavaScript la lea.',
           'Secure',
           'HttpOnly',
           'Path',
           'Max-Age',
           correct_at=2),
        mc('¿Qué aporta el prefijo __Host- en el nombre de la cookie?',
           'Obliga a que sea Secure, con Path=/ y sin Domain, así un subdominio no puede plantar ni sobrescribir la cookie de sesión.',
           'Que un subdominio no la pueda plantar',
           'Hace que la cookie nunca venza',
           'Cifra el contenido de la cookie',
           'Permite leerla desde JavaScript',
           correct_at=3),
        mc('ana cierra sesión y la aplicación solo borra la cookie del navegador. ¿Qué riesgo queda?',
           'El identificador sigue siendo válido en el servidor: quien lo tenga (historial, otro dispositivo, un proxy) sigue con la sesión abierta.',
           'Que el identificador siga sirviendo en el servidor',
           'Que la contraseña de ana quede en texto plano',
           'Que ana no pueda volver a iniciar sesión',
           'Ninguno: borrar la cookie cierra la sesión',
           correct_at=0),
        act('Comprueba si la sesión de ana sigue viva después de cerrar sesión.',
            'El logout respondió "sesión cerrada", pero al repetir la petición al perfil con la misma cookie el servidor sigue respondiendo con los datos de ana: la sesión no se destruyó en el servidor.',
            Activity(
                type='http',
                title='La sesión que no se cerró',
                instructions=(
                    'Tienes la cookie que quedó en el navegador de la biblioteca. Envía la petición tal como está: ana cierra sesión.\n\n'
                    'Luego, **con la misma cookie**, pide `GET /api/mi-perfil`.'
                ),
                success='200 OK con los datos de ana. El logout solo borró la cookie del navegador; en el servidor la sesión seguía viva.',
                hint='Cambia el método a GET y la ruta a /api/mi-perfil, sin tocar la cookie.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/logout',
                    'headers': {'Cookie': 'sesion=4f1c9e7a2b8d'}, 'body': ''}, 'methods': ['POST', 'GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/api/mi-perfil', 'header': {'name': 'Cookie', 'regex': r'sesion=4f1c9e7a2b8d'}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","correo":"ana@campus.edu.co","rol":"estudiante"}'},
                         'success': True},
                        {'when': {'method': 'GET', 'path': '/api/mi-perfil'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"No has iniciado sesión"}'},
                         'feedback': 'Sin la cookie no hay sesión. Repite la petición con la cookie de ana.'},
                        {'when': {'method': 'POST', 'path': '/api/logout'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json', 'Set-Cookie': 'sesion=; Max-Age=0'},
                                      'body': '{"ok":true,"mensaje":"Sesión cerrada"}'},
                         'feedback': 'El servidor dice que cerró la sesión. Ahora pide GET /api/mi-perfil con la misma cookie.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Encuentra en el login la línea que permite session fixation y elige la corrección.',
            'En la línea 4 se guarda el usuario en la sesión que ya traía el navegador, sin regenerar el identificador. La corrección es llamar a req.session.regenerate() antes de guardar al usuario.',
            Activity(
                type='code_review',
                title='El mismo identificador antes y después',
                instructions='Este es el login del Campus en Express. **Haz clic en la línea** donde se debió cambiar el identificador de sesión y elige el arreglo.',
                success='Exacto: el usuario se guarda en la sesión que existía antes del login. Con req.session.regenerate() primero, el identificador que conocía el atacante deja de servir.',
                hint='Busca dónde la sesión pasa de anónima a autenticada.',
                config={'language': 'javascript', 'code': LOGIN_EXPRESS, 'fixes': [
                    {'id': 'regen', 'text': 'Llamar a req.session.regenerate() y guardar al usuario en la sesión nueva'},
                    {'id': 'httponly', 'text': 'Agregar HttpOnly a la cookie y mantener la misma sesión'},
                    {'id': 'rol', 'text': 'Guardar el rol antes que el id del usuario'},
                    {'id': 'id', 'text': 'Guardar el nombre de usuario en vez del id'},
                ]},
                solution={'line': 4, 'fix': 'regen',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo mantiene el identificador que el atacante ya conoce. Busca el que lo cambia.'},
            )),
    ],
)

JWT_SALIDA = '{"sub":"ana","rol":"estudiante","iat":1764288000}'

TOKENS = Lab(
    slug='tokens-recordarme-y-expiracion',
    title='Tokens, "recordarme" y expiración',
    content=r'''
## Objetivo

Al terminar sabrás qué cambia cuando la sesión es un **token** (JWT) en vez de un identificador en el servidor, dónde guardarlo, por qué necesita vencer pronto, cómo funcionan los tokens de renovación y cómo se hace bien la opción **"recordarme"**.

## El escenario

La app móvil del Campus usa JWT. Un estudiante perdió el celular hace un mes, cambió la contraseña… y la app del celular perdido sigue entrando.

## Sesión en el servidor vs. token

| | Sesión en el servidor | Token autocontenido (JWT) |
|---|---|---|
| Qué viaja | Un identificador aleatorio | Los datos (usuario, rol, vencimiento) firmados |
| Dónde está el estado | En el servidor | En el token |
| Revocar | Borrar la sesión | Difícil: el token es válido hasta que **vence** |

Un JWT se puede leer (el contenido solo está codificado en base64url, no cifrado) pero no modificar sin la clave, porque va **firmado**. Como el servidor no guarda nada, un token sin `exp` (vencimiento) sirve **para siempre**: ni cambiar la contraseña lo invalida.

## Vencimiento y renovación

- **Token de acceso corto**: 5–15 minutos, con `exp`.
- **Token de renovación** (*refresh token*): largo, aleatorio, guardado **en el servidor** (hasheado) para poder revocarlo. Cada vez que se usa, se **rota** (se emite uno nuevo y se invalida el anterior); si llega uno ya usado, es señal de robo y se revoca toda la familia.
- Al cambiar la contraseña o cerrar sesión en todos los dispositivos, se revocan los tokens de renovación.

## Dónde guardarlo

| Lugar | Riesgo |
|---|---|
| `localStorage` | Cualquier XSS lo lee y lo envía al atacante |
| Cookie `HttpOnly; Secure; SameSite` | JavaScript no lo lee; hay que cuidar CSRF |
| Almacenamiento seguro del sistema (app móvil) | El adecuado en móviles (Keychain, Keystore) |

## "Recordarme"

Es un token de larga duración, así que se trata como una credencial:

- **Aleatorio** (no el id del usuario ni su correo en base64), guardado **hasheado**.
- Con vencimiento (por ejemplo 30 días) y **rotación** en cada uso.
- Invalidado al cambiar la contraseña, y con las acciones sensibles (cambiar correo, pagar) pidiendo la contraseña otra vez.

## 🧪 Pruébalo tú

1. Decodifica el contenido del token de la app y descubre por qué sigue funcionando.
2. Clasifica cada configuración de tokens del Campus: ¿segura o insegura?

## Idea clave

Un token que no vence no se puede quitar. Accesos cortos, renovaciones revocables y rotadas, y nada de secretos de sesión en `localStorage`.
''',
    questions=[
        mc('¿Por qué un JWT sin campo exp es peligroso?',
           'El servidor no guarda estado: si el token no vence, sigue siendo válido para siempre, incluso después de cambiar la contraseña.',
           'Porque sigue siendo válido para siempre',
           'Porque cualquiera lo puede modificar sin la clave',
           'Porque ocupa demasiado espacio en la cookie',
           'Porque obliga a iniciar sesión en cada clic',
           correct_at=0),
        mc('¿Se puede leer el contenido de un JWT sin conocer la clave del servidor?',
           'Sí: el contenido está codificado en base64url, no cifrado. La firma impide modificarlo, no leerlo. Por eso no se ponen secretos dentro.',
           'Sí: está codificado, no cifrado',
           'No, el contenido va cifrado con AES',
           'Solo si el token ya venció',
           'Solo desde el mismo navegador que lo recibió',
           correct_at=2),
        mc('¿Para qué sirve rotar el token de renovación en cada uso?',
           'Si un atacante roba un refresh token y lo usa, el legítimo (o el robado) llegará ya usado: el servidor lo detecta como robo y revoca toda la familia.',
           'Para detectar el robo cuando llega uno ya usado',
           'Para que el token de acceso dure más tiempo',
           'Para no tener que guardar nada en el servidor',
           'Para que el usuario no tenga que iniciar sesión nunca',
           correct_at=1),
        mc('¿Por qué no conviene guardar el token de sesión en localStorage?',
           'Cualquier script de la página puede leer localStorage: un solo XSS basta para robar el token. Una cookie HttpOnly no es accesible desde JavaScript.',
           'Porque cualquier XSS lo puede leer',
           'Porque localStorage se borra cada minuto',
           'Porque no funciona en navegadores modernos',
           'Porque el servidor no puede leer localStorage',
           correct_at=3),
        mc('¿Cómo debe guardarse en el servidor un token de "recordarme"?',
           'Como cualquier credencial: aleatorio, guardado hasheado, con vencimiento, rotado en cada uso e invalidado al cambiar la contraseña.',
           'Aleatorio, hasheado, con vencimiento y rotación',
           'Como el id del usuario en base64',
           'En texto plano, para poder compararlo rápido',
           'No se guarda: el navegador lo recuerda solo',
           correct_at=0),
        act('Decodifica el contenido del token de la app móvil y descubre por qué sigue funcionando.',
            'El contenido del token tiene sub, rol e iat, pero no exp: no tiene vencimiento. Como la app no consulta al servidor, el token del celular perdido sigue siendo válido.',
            Activity(
                type='terminal',
                title='Lo que dice el token',
                instructions=(
                    '## Escenario\n\nEste es el token que tenía el celular perdido. La parte del medio (entre los dos puntos) es el contenido:\n\n'
                    '```\neyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ.Xk2…\n```\n\n'
                    '## Tu tarea\n\nDecodifica el contenido con `echo` y `base64 -d`. Agrégale `==` al final para completar el relleno: '
                    '`eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ==`'
                ),
                success='El contenido trae usuario, rol y fecha de emisión (iat), pero ningún exp. Ese token no vence: por eso el celular perdido sigue entrando aunque se cambió la contraseña.',
                hint='La forma es: echo TEXTO | base64 -d',
                config={'output': JWT_SALIDA},
                expected='echo eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ== | base64 -d',
                accepted=[
                    'echo "eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ==" | base64 -d',
                    "echo 'eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ==' | base64 -d",
                    'echo eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ== | base64 --decode',
                    'echo "eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ==" | base64 --decode',
                    'echo -n eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ== | base64 -d',
                    'echo eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiaWF0IjoxNzY0Mjg4MDAwfQ | base64 -d',
                ],
            )),
        act('Clasifica cada configuración de tokens del Campus: ¿segura o insegura?',
            'Son seguras las que vencen pronto, se pueden revocar y viven fuera del alcance de JavaScript. Son inseguras las que no vencen, no se pueden revocar o quedan expuestas a un XSS.',
            Activity(
                type='classify',
                title='Revisión de tokens',
                instructions='Estas son configuraciones que aparecieron en la revisión de la app web y la app móvil del Campus. Decide si cada una es **segura** o **insegura**.',
                success='Bien. Con esas correcciones, el celular perdido habría perdido el acceso a los 15 minutos de cambiar la contraseña.',
                hint='Pregúntate: ¿vence pronto?, ¿se puede revocar?, ¿un XSS lo puede leer?',
                config={'buckets': [
                    {'id': 'segura', 'label': 'Segura'},
                    {'id': 'insegura', 'label': 'Insegura'},
                ], 'items': [
                    {'id': 'a', 'text': 'Token de acceso con exp de 15 minutos'},
                    {'id': 'b', 'text': 'JWT sin exp guardado en localStorage'},
                    {'id': 'c', 'text': 'Refresh token rotado en cada uso y revocado al cambiar la contraseña'},
                    {'id': 'd', 'text': 'Cookie "recordarme" con el correo del usuario en base64'},
                    {'id': 'e', 'text': 'Token guardado en el Keychain del sistema en la app móvil'},
                    {'id': 'f', 'text': 'Refresh token que nunca vence y no se guarda en el servidor'},
                ]},
                solution={'answers': {'a': 'segura', 'b': 'insegura', 'c': 'segura', 'd': 'insegura', 'e': 'segura', 'f': 'insegura'}},
            )),
    ],
)

MODULO_2 = Module(
    slug='sesiones-y-tokens',
    title='Sesiones y tokens',
    description='El identificador de sesión como credencial: fixation, atributos de cookie y cierre real; y los tokens JWT, la renovación rotada y el "recordarme" bien hecho.',
    labs=[SESIONES, TOKENS],
)
