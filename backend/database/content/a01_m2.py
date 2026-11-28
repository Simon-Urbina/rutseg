from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A01 · Módulo 2 — Fallas de control de acceso
# ═════════════════════════════════════════════════════════════════════════════

IDOR_CODIGO = '''@app.get("/api/certificados/<int:cert_id>")
@requiere_sesion
def descargar_certificado(cert_id):
    usuario = usuario_actual()
    cert = db.execute("SELECT * FROM certificados WHERE id = ?", (cert_id,)).fetchone()
    if cert is None:
        return {"error": "No existe"}, 404
    return generar_pdf(cert)'''

IDOR = Lab(
    slug='idor-referencias-directas',
    title='IDOR: cambiar un número y ver lo de otro',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás reconocer un IDOR (*Insecure Direct Object Reference*), lo comprobarás en una API simulada y sabrás corregirlo en el código.

## El escenario

En el Campus, cada estudiante descarga su certificado desde:

```
GET /api/certificados/1042
Cookie: sesion=ana
```

`1042` es el número del certificado de ana. Los números son consecutivos: el siguiente certificado que se emitió es el `1043`.

## Qué es un IDOR

Un IDOR ocurre cuando la aplicación usa un **identificador que manda el cliente** (en la URL, en el cuerpo, en una cookie) para buscar un objeto, **sin revisar que ese objeto sea de quien lo pide**. Es la forma más común de control de acceso roto.

```python
cert = db.execute("SELECT * FROM certificados WHERE id = ?", (cert_id,)).fetchone()
return generar_pdf(cert)   # ¿y si el certificado no es de este usuario?
```

La consulta está **parametrizada** (no hay inyección SQL), la sesión es **válida** (no hay falla de autenticación)… y aun así cualquiera ve cualquier certificado.

## Dónde aparece

| Lugar | Ejemplo |
|---|---|
| Ruta | `/api/certificados/1043` |
| Parámetro | `/descargar?archivo=notas_bruno.pdf` |
| Cuerpo JSON | `{"pedido_id": 77, "accion": "cancelar"}` |
| Cabecera o cookie | `X-Usuario-Id: 42`, `usuario=bruno` |

## Escalada horizontal

Con un IDOR, ana no gana más privilegios: sigue siendo estudiante, pero ve lo de **otro estudiante**. A eso se le llama escalada **horizontal**. En el siguiente lab verás la vertical.

## La corrección

La regla de propiedad va **en la consulta misma**, para que sea imposible olvidarla:

```python
cert = db.execute(
    "SELECT * FROM certificados WHERE id = ? AND usuario_id = ?",
    (cert_id, usuario.id),
).fetchone()
if cert is None:
    return {"error": "No existe"}, 404      # 404 también para lo ajeno: no confirma que exista
```

Usar UUID en vez de números consecutivos **dificulta adivinar** IDs, pero **no corrige** el IDOR: los IDs se filtran en enlaces, correos y registros.

## 🧪 Pruébalo tú

1. Pide tu certificado y luego el de al lado.
2. Encuentra en el código la línea que debió revisar la propiedad.

## Idea clave

Cada vez que el servidor busca algo por un ID que manda el cliente, debe preguntar también: **¿esto es de quien lo pide?**
''',
    questions=[
        mc('¿Qué hace que una referencia directa a un objeto sea insegura (IDOR)?',
           'El problema no es usar IDs, sino buscar el objeto con el ID del cliente sin revisar que pertenezca a quien lo pide.',
           'Que no se revisa de quién es el objeto pedido',
           'Que el ID del objeto viaja dentro de la URL',
           'Que la consulta SQL no usa ningún parámetro',
           'Que el objeto se guarda en una base de datos',
           correct_at=0),
        mc('ana (estudiante) descarga el certificado de bruno (estudiante) cambiando el número. ¿Qué tipo de escalada es?',
           'ana no gana privilegios nuevos: accede a datos de alguien con su mismo rol. Eso es escalada horizontal.',
           'Escalada horizontal, a alguien de su mismo rol',
           'Escalada vertical, porque gana privilegios',
           'Falla de autenticación, porque cambió de usuario',
           'Inyección, porque modificó la URL',
           correct_at=1),
        mc('El equipo cambia los IDs consecutivos por UUID. ¿El IDOR queda corregido?',
           'No. Los UUID son difíciles de adivinar, pero se filtran en enlaces, correos y registros. Sin revisar la propiedad, quien tenga el UUID entra.',
           'No: dificulta adivinar, pero falta revisar la propiedad',
           'Sí: un UUID no se puede adivinar ni filtrar',
           'Sí, siempre que el UUID sea de la versión 4',
           'Solo si además se usa HTTPS en toda la app',
           correct_at=0),
        mc('¿Por qué conviene poner la revisión de propiedad en la consulta (AND usuario_id = ?)?',
           'Así no hay forma de obtener el objeto sin la condición: si no es tuyo, la consulta no lo devuelve. Es más difícil de olvidar que un if aparte.',
           'Porque así es imposible traer el objeto sin la condición',
           'Porque así la consulta usa menos memoria del servidor',
           'Porque la base de datos cifra los resultados ajenos',
           'Porque evita también los ataques de inyección SQL',
           correct_at=2),
        mc('Para un certificado ajeno, ¿por qué responder 404 en vez de 403?',
           'Un 403 confirma que el recurso existe y que el ID es válido. Un 404 no le da esa pista a quien está probando números.',
           'Para no confirmar que el certificado existe',
           'Porque 403 solo se usa con los administradores',
           'Porque 404 hace que el navegador lo reintente',
           'Porque 403 cierra la sesión del usuario',
           correct_at=3),
        act('Descarga tu certificado y luego comprueba si puedes descargar el siguiente.',
            'Bastó con cambiar 1042 por 1043. El servidor buscó el certificado por su número y nunca revisó que fuera de ana.',
            Activity(
                type='http',
                title='El certificado de al lado',
                instructions=(
                    'Tienes la sesión de **ana**. Envía la petición tal como está para ver tu certificado.\n\n'
                    'Luego cambia **solo el número** para pedir el certificado que se emitió justo después del tuyo.'
                ),
                success='El servidor entregó el certificado de otra persona, con su nombre, documento y nota. Ese 200 OK es un IDOR.',
                hint='Los certificados son consecutivos: si el tuyo es el 1042, prueba con el 1043.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/api/certificados/1042', 'headers': {'Cookie': 'sesion=ana'}, 'body': ''},
                    'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/api/certificados/1042'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"id":1042,"estudiante":"Ana Rojas","curso":"Fundamentos de Ciberseguridad","nota":4.6}'},
                         'feedback': 'Este es tu certificado. Ahora cambia el número por el siguiente.'},
                        {'when': {'method': 'GET', 'path': '/api/certificados/1043'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"id":1043,"estudiante":"Bruno Pardo","documento":"1.049.xxx.xxx","curso":"Redes y Criptografía","nota":3.9}'},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'^/api/certificados/10[0-9]{2}$'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"id":1041,"estudiante":"Carla Méndez","documento":"52.xxx.xxx","curso":"OWASP A02","nota":4.2}'},
                         'success': True},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Encuentra la línea que debió revisar de quién es el certificado y elige el arreglo.',
            'La consulta de la línea 5 busca solo por id. Agregar AND usuario_id = ? con el usuario de la sesión hace que lo ajeno no se encuentre.',
            Activity(
                type='code_review',
                title='Revisar la descarga de certificados',
                instructions='Este es el endpoint que acabas de usar. **Haz clic en la línea** donde falta la revisión de propiedad y elige cómo corregirla.',
                success='Exacto: la consulta busca por id sin preguntar de quién es. Con la propiedad dentro del WHERE, el 1043 ya no sale para ana.',
                hint='La línea que trae el certificado de la base de datos solo usa cert_id. ¿Qué otro dato debería usar?',
                config={'language': 'python', 'code': IDOR_CODIGO, 'fixes': [
                    {'id': 'owner', 'text': 'Buscar con WHERE id = ? AND usuario_id = ? usando el id del usuario de la sesión'},
                    {'id': 'uuid', 'text': 'Cambiar los números consecutivos por UUID aleatorios'},
                    {'id': 'hide', 'text': 'Quitar el número del certificado de la interfaz del Campus'},
                    {'id': 'rate', 'text': 'Limitar a 10 descargas de certificados por minuto'},
                ]},
                solution={'line': 5, 'fix': 'owner',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo solo dificulta el ataque: quien conozca el ID entra igual. Busca el que revisa la propiedad.'},
            )),
    ],
)

SALIDA_JWT = '''{"sub":"ana","rol":"estudiante","exp":1796000000}'''

ESCALADA = Lab(
    slug='escalada-horizontal-vertical',
    title='Escalada vertical: de estudiante a administrador',
    ethics=True,
    content=r'''
## Objetivo

Al terminar distinguirás la escalada horizontal de la vertical, reconocerás la **asignación masiva** (*mass assignment*) y sabrás por qué un token JWT no se puede confiar si no se verifica su firma.

## El escenario

En el Campus, cada estudiante puede editar su nombre y su foto:

```http
PATCH /api/mi-perfil
Content-Type: application/json

{"nombre": "Ana Rojas"}
```

El servidor responde con el perfil completo, que incluye un campo interesante:

```json
{"usuario": "ana", "nombre": "Ana Rojas", "rol": "estudiante"}
```

## Horizontal y vertical

| Tipo | Qué logra | Ejemplo |
|---|---|---|
| **Horizontal** | Datos de otro con **el mismo** rol | ana ve el certificado de bruno (lab anterior) |
| **Vertical** | Funciones de un rol **más alto** | ana usa funciones de admin |

## Asignación masiva

Muchos frameworks permiten actualizar un objeto con **todo** lo que llega en el cuerpo:

```python
usuario.update(**request.json)   # ❌ copia cualquier campo, también "rol"
```

Si ana agrega `"rol": "admin"` al JSON y el servidor lo copia, se nombró administradora sola. La corrección es una **lista blanca** de campos editables:

```python
CAMPOS_EDITABLES = {"nombre", "foto"}
cambios = {k: v for k, v in request.json.items() if k in CAMPOS_EDITABLES}
usuario.update(**cambios)        # ✅ "rol" se ignora
```

## Tokens JWT: legibles, no secretos

Un JWT tiene tres partes separadas por puntos: `cabecera.payload.firma`. El **payload** va en Base64: cualquiera lo puede leer.

```bash
echo "eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIn0" | base64 -d
```

Leerlo no es un problema. El problema es **confiar** en él sin verificar la firma: si el servidor acepta un token con `"rol":"admin"` que nadie firmó, o acepta `"alg":"none"`, cualquiera se escala. El servidor debe:

- verificar la firma con su clave y un algoritmo **fijo**,
- tomar el rol de su base de datos o del token **verificado**, nunca de un campo que mande el cliente.

## 🧪 Pruébalo tú

1. Lee el payload de un token del Campus.
2. Edita tu perfil y comprueba si el servidor acepta un rol que no le pediste cambiar.

## Idea clave

El cliente **propone**, el servidor **decide**: qué campos se pueden cambiar y qué rol tienes lo define el servidor, no el JSON ni el token sin verificar.
''',
    questions=[
        mc('¿Cuál de estos casos es una escalada vertical?',
           'Vertical es pasar a funciones de un rol más alto. Ver datos de alguien con el mismo rol es horizontal.',
           'Un estudiante logra usar funciones de administrador',
           'Un estudiante ve el certificado de otro estudiante',
           'Un docente ve las notas de otro docente',
           'Un estudiante ve el horario de su compañero',
           correct_at=0),
        mc('¿Qué es la asignación masiva (mass assignment)?',
           'Ocurre cuando el servidor copia al objeto todos los campos del cuerpo, incluidos los que el usuario no debería poder cambiar, como el rol.',
           'Copiar al objeto todos los campos que manda el cliente',
           'Enviar muchas peticiones al servidor al mismo tiempo',
           'Asignar el mismo rol a todos los usuarios nuevos',
           'Guardar muchos registros en una sola consulta SQL',
           correct_at=2),
        mc('¿Cuál es la corrección adecuada para la asignación masiva en el perfil?',
           'Una lista blanca de campos editables hace que cualquier otro campo, como rol, se ignore aunque venga en el JSON.',
           'Una lista blanca de los campos que el usuario puede editar',
           'Ocultar el campo rol en la respuesta del perfil',
           'Validar el JSON en el navegador antes de enviarlo',
           'Cambiar el nombre del campo rol por uno secreto',
           correct_at=1),
        mc('Decodificas el payload de tu JWT y ves "rol":"estudiante". ¿Qué concluyes?',
           'El payload de un JWT va en Base64, no cifrado: es normal poder leerlo. La seguridad depende de que el servidor verifique la firma.',
           'Es normal: el payload se puede leer, lo que importa es la firma',
           'Hay una falla grave: el payload debería ir cifrado siempre',
           'El token está dañado, porque se pudo decodificar',
           'Puedes cambiar el rol y el servidor lo aceptará siempre',
           correct_at=0),
        mc('¿Qué debe hacer el servidor con un JWT que dice "alg":"none"?',
           'Con alg none el token no tiene firma. El servidor debe usar un algoritmo fijo y rechazar cualquier token que no esté firmado con él.',
           'Rechazarlo: debe exigir un algoritmo fijo y firma',
           'Aceptarlo solo si el usuario ya tenía sesión',
           'Aceptarlo, porque none significa sin cifrado',
           'Convertirlo a HS256 y luego validarlo',
           correct_at=2),
        act('Lee el payload del token de ana para ver qué datos lleva.',
            'El payload de un JWT es Base64: cualquiera lo lee. Por eso no lleva secretos y por eso el servidor no puede confiar en él sin verificar la firma.',
            Activity(
                type='terminal',
                title='¿Qué dice el token?',
                instructions=(
                    '## Escenario\n\n'
                    'Este es el payload (la parte del medio) del token de sesión de ana en el Campus:\n\n'
                    '```\neyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiZXhwIjoxNzk2MDAwMDAwfQ\n```\n\n'
                    '## Tu tarea\n\n'
                    'Decodifícalo en la terminal: imprímelo con `echo` y pásalo por `base64 -d` con una tubería (`|`).'
                ),
                expected='echo "eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiZXhwIjoxNzk2MDAwMDAwfQ" | base64 -d',
                accepted=['echo eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiZXhwIjoxNzk2MDAwMDAwfQ | base64 -d',
                          "echo 'eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiZXhwIjoxNzk2MDAwMDAwfQ' | base64 -d",
                          'echo "eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiZXhwIjoxNzk2MDAwMDAwfQ" | base64 --decode',
                          'echo eyJzdWIiOiJhbmEiLCJyb2wiOiJlc3R1ZGlhbnRlIiwiZXhwIjoxNzk2MDAwMDAwfQ | base64 --decode'],
                hint='La forma es: echo "TEXTO" | base64 -d',
                config={'output': SALIDA_JWT},
                success='Ahí está: sub, rol y fecha de vencimiento, legibles para cualquiera. Por eso el rol que cuenta es el del token VERIFICADO o el de la base de datos.',
            )),
        act('Edita tu perfil y comprueba si el servidor acepta que te cambies el rol.',
            'El servidor copió todos los campos del JSON al usuario, incluido rol. Con una lista blanca de campos editables, "rol" se habría ignorado.',
            Activity(
                type='http',
                title='Un campo de más en el perfil',
                instructions=(
                    'Tienes la sesión de **ana**. Envía la petición tal como está: cambia tu nombre.\n\n'
                    'Mira la respuesta: el perfil tiene un campo `rol`. Ahora agrega ese campo al JSON con el valor `admin` y vuelve a enviar.'
                ),
                success='El servidor respondió con "rol":"admin". ana se nombró administradora con un campo de más: asignación masiva y escalada vertical.',
                hint='El cuerpo puede quedar así: {"nombre": "Ana Rojas", "rol": "admin"}',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'PATCH', 'path': '/api/mi-perfil',
                    'headers': {'Cookie': 'sesion=ana', 'Content-Type': 'application/json'},
                    'body': '{"nombre": "Ana Rojas"}'}, 'methods': ['PATCH', 'GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'PATCH', 'path': '/api/mi-perfil', 'bodyRegex': r'"rol"\s*:\s*"admin"'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","rol":"admin"}'},
                         'success': True},
                        {'when': {'method': 'PATCH', 'path': '/api/mi-perfil', 'bodyRegex': r'"rol"'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","rol":"docente"}'},
                         'feedback': 'El servidor copió el rol que mandaste. Prueba con el rol más alto del Campus.'},
                        {'when': {'method': 'PATCH', 'path': '/api/mi-perfil'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","rol":"estudiante"}'},
                         'feedback': 'Nombre actualizado. Fíjate en el campo rol de la respuesta.'},
                        {'when': {'method': 'GET', 'path': '/api/mi-perfil'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","rol":"estudiante"}'}},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
    ],
)

LOG_BYPASS = [
    ['10:02:11', '190.24.8.77', 'GET', '/admin/reportes', '403'],
    ['10:02:15', '190.24.8.77', 'GET', '/ADMIN/reportes', '403'],
    ['10:02:19', '190.24.8.77', 'GET', '/admin/./reportes', '403'],
    ['10:02:24', '190.24.8.77', 'POST', '/admin/reportes', '403'],
    ['10:02:31', '190.24.8.77', 'GET', '/admin/reportes (X-Original-URL)', '403'],
    ['10:02:40', '190.24.8.77', 'GET', '/admin/reportes (X-Forwarded-For: 127.0.0.1)', '200'],
    ['10:03:02', '190.24.8.77', 'GET', '/admin/reportes/exportar.csv (X-Forwarded-For: 127.0.0.1)', '200'],
    ['10:05:47', '10.20.0.15', 'GET', '/admin/reportes', '200'],
    ['10:06:12', '181.51.33.4', 'GET', '/admin/reportes', '403'],
]

BYPASS = Lab(
    slug='bypass-controles-prevencion',
    title='Bypass de controles: métodos, rutas y cabeceras',
    ethics=True,
    content=r'''
## Objetivo

Al terminar reconocerás las formas más comunes de saltarse un control de acceso mal ubicado (por método, por ruta y por cabeceras), las identificarás en un registro y sabrás por qué todas tienen la misma causa.

## El escenario

El panel de reportes del Campus (`/admin/reportes`) solo debe abrirse desde la red de la universidad. Para eso, alguien configuró una regla en el **proxy** de entrada:

> "Si la petición a `/admin/` viene de una IP de afuera, responder 403."

El backend, detrás del proxy, no revisa nada: confía en que el proxy ya filtró.

## Tres familias de bypass

**1. Por método.** La regla se escribió para `GET` y se olvidó `POST`, `PUT` o cabeceras como `X-HTTP-Method-Override`.

**2. Por ruta.** La regla compara texto exacto y el servidor normaliza distinto:

```
/admin/reportes    → bloqueado
/ADMIN/reportes    → ¿el backend no distingue mayúsculas?
/admin/./reportes  → ¿el backend limpia el "./"?
/admin/reportes/   → ¿la barra final cuenta?
```

**3. Por cabeceras de confianza.** El backend decide *"¿viene de adentro?"* leyendo una cabecera que **el cliente puede escribir**:

```http
GET /admin/reportes HTTP/1.1
X-Forwarded-For: 127.0.0.1
```

`X-Forwarded-For` la agregan los proxies para contar la IP original… pero si el backend la lee sin verificar que la puso **su** proxy, cualquiera dice "soy 127.0.0.1". Lo mismo pasa con `X-Real-IP`, `X-Original-URL` o `X-Rewrite-URL`.

## La causa común

En los tres casos, la autorización se hizo **en el lugar equivocado** (el borde, la interfaz) o **con un dato que controla el atacante**. Por eso:

- la decisión de acceso va **en la aplicación**, para cada petición y cualquier método;
- la IP del cliente se toma de la conexión o de la cabecera que pone **tu** proxy de confianza, nunca de la primera cabecera que llegue;
- las rutas se **normalizan antes** de autorizar;
- "viene de la red interna" **no reemplaza** una sesión con el rol adecuado.

## 🧪 Pruébalo tú

1. Salta el bloqueo del proxy con una cabecera.
2. Revisa el registro de acceso y encuentra qué técnica funcionó.

## Idea clave

Si la regla de acceso se puede saltar cambiando el método, la forma de la ruta o una cabecera, la regla está en el lugar equivocado. Va en la aplicación, con datos que el cliente no controla.
''',
    questions=[
        mc('Una regla bloquea GET /admin/borrar pero POST /admin/borrar funciona. ¿Qué tipo de bypass es?',
           'La regla se escribió para un método y se olvidó el resto. La autorización debe aplicarse a la ruta con cualquier método.',
           'Bypass por método HTTP',
           'Bypass por cabecera de IP',
           'Bypass por inyección SQL',
           'Bypass por fuerza bruta',
           correct_at=0),
        mc('¿Por qué X-Forwarded-For: 127.0.0.1 puede abrir un panel "solo interno"?',
           'Si el backend lee esa cabecera sin comprobar que la puso su propio proxy, el cliente puede escribir cualquier IP y hacerse pasar por la máquina local.',
           'Porque cualquier cliente puede escribir esa cabecera',
           'Porque 127.0.0.1 es una IP pública muy común',
           'Porque el proxy cifra esa cabecera siempre',
           'Porque el navegador la agrega con la IP real',
           correct_at=1),
        mc('/admin/reportes está bloqueado, pero /admin/./reportes abre el panel. ¿Qué falló?',
           'La regla compara el texto de la ruta y el servidor la normaliza después. Hay que normalizar antes de decidir el acceso.',
           'La ruta no se normalizó antes de autorizar',
           'El servidor no tiene certificado TLS válido',
           'La sesión del usuario ya había vencido',
           'El panel tenía la contraseña por defecto',
           correct_at=2),
        mc('¿Cuál es la corrección de fondo para todos estos bypass?',
           'Todos ocurren porque la autorización estaba en el borde o dependía de datos del cliente. Debe ir en la aplicación, en cada petición y con la sesión del usuario.',
           'Autorizar en la aplicación con la sesión, en cada petición',
           'Bloquear más variantes de la ruta en el proxy',
           'Cambiar el nombre del panel por uno difícil de adivinar',
           'Agregar un CAPTCHA a la página del panel',
           correct_at=3),
        mc('El equipo propone: "si viene de la red interna, no pidas sesión". ¿Qué opinas?',
           'Estar en la red interna no prueba quién eres ni qué rol tienes. Un equipo comprometido o un SSRF también "vienen de adentro".',
           'Es riesgoso: estar adentro no dice quién eres',
           'Es correcto: la red interna es de confianza',
           'Es correcto si además se usa una VPN',
           'Es correcto si el panel solo muestra reportes',
           correct_at=0),
        act('Abre el panel de reportes desde afuera, haciéndote pasar por una petición interna.',
            'El backend decidió "es interno" leyendo X-Forwarded-For, una cabecera que escribe el cliente. La IP debe salir de la conexión o del proxy de confianza.',
            Activity(
                type='http',
                title='El panel solo interno',
                instructions=(
                    'Envía la petición tal como está: el proxy responde **403** porque vienes de afuera.\n\n'
                    'Agrega una cabecera que le diga al backend que la petición viene de **la misma máquina** (127.0.0.1) y vuelve a enviar.'
                ),
                success='200 OK con los reportes de la rectoría. El backend creyó la IP que tú escribiste en la cabecera.',
                hint='La cabecera que usan los proxies para indicar la IP original es X-Forwarded-For.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/admin/reportes', 'headers': {'Cookie': 'sesion=ana'}, 'body': ''},
                    'methods': ['GET', 'POST']},
                solution={
                    'routes': [
                        {'when': {'path': '/admin/reportes', 'header': {'name': 'X-Forwarded-For', 'regex': r'^\s*(127\.0\.0\.1|localhost|::1)'}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"reporte":"Matrículas 2026-2","estudiantes":4180,"deserciones":312,"exportar":"/admin/reportes/exportar.csv"}'},
                         'success': True},
                        {'when': {'path': '/admin/reportes', 'header': {'name': 'X-Forwarded-For'}},
                         'response': {'status': 403, 'headers': {'Content-Type': 'text/plain'}, 'body': 'Acceso solo desde la red interna'},
                         'feedback': 'El backend sí lee esa cabecera. Prueba con la IP de la propia máquina.'},
                        {'when': {'path': '/admin/reportes', 'header': {'name': 'X-Real-IP', 'regex': r'^\s*127\.0\.0\.1'}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"reporte":"Matrículas 2026-2","estudiantes":4180,"deserciones":312}'},
                         'success': True},
                    ],
                    'fallback': {'status': 403, 'headers': {'Content-Type': 'text/plain'}, 'body': 'Acceso solo desde la red interna'},
                },
            )),
        act('Revisa el registro de acceso del panel: ¿con qué cabecera entró la IP de afuera?',
            'La IP 190.24.8.77 probó mayúsculas, ./, POST y X-Original-URL (todo 403) hasta que X-Forwarded-For: 127.0.0.1 le dio 200 y exportó el CSV.',
            Activity(
                type='log',
                title='¿Por dónde entraron?',
                instructions=(
                    'Este es el registro del panel de reportes. La IP `10.20.0.15` es de la red interna; las demás son de afuera.\n\n'
                    'Filtra por el código `200` y escribe el **nombre de la cabecera** que usó la IP de afuera para entrar.'
                ),
                success='Correcto: X-Forwarded-For. En el informe recomendarías que el backend ignore esa cabecera si no la puso su propio proxy.',
                hint='Mira las filas con 200 que no son de 10.20.0.15: lo que está entre paréntesis es la cabecera.',
                config={
                    'columns': ['Hora', 'IP', 'Método', 'Ruta (cabecera)', 'Código'],
                    'rows': LOG_BYPASS,
                    'answerLabel': 'Cabecera que permitió entrar',
                },
                solution={'answer': 'X-Forwarded-For', 'accept': ['X-Forwarded-For: 127.0.0.1', 'x forwarded for', 'XFF'], 'mode': 'ci'},
            )),
    ],
)

MIDDLEWARE_CODIGO = '''const app = new Hono()

app.use('/api/*', requireSession)          // todas las rutas de la API piden sesión

app.get('/api/cursos', listarCursos)
app.get('/api/mis-notas', verMisNotas)

app.get('/api/admin/usuarios', requireRole('admin'), listarUsuarios)
app.delete('/api/admin/cursos/:id', requireRole('admin'), borrarCurso)
app.get('/api/admin/exportar', exportarTodo)

app.patch('/api/notas/:id', requireRole('docente'), editarNota)'''

PREVENCION = Lab(
    slug='prevenir-control-acceso-roto',
    title='Prevenir el control de acceso roto: diseño y pruebas',
    content=r'''
## Objetivo

Al terminar sabrás cómo se construye un control de acceso que no dependa de la memoria de nadie: centralizado, que niega por defecto, que revisa la propiedad y que se **prueba** igual que cualquier otra función.

## El escenario

Después de los hallazgos de los labs anteriores, el equipo del Campus te pide una lista de cambios concretos y una forma de comprobar que nada vuelva a romperse.

## Las medidas, en orden de impacto

1. **Un único punto de autorización.** Un *middleware* o módulo que todas las rutas usan. Las reglas viven en un solo archivo, legible y revisable.
2. **Denegar por defecto.** Las rutas nuevas nacen cerradas. Mejor aún: que el framework falle si una ruta no declara su permiso.
3. **Propiedad en la consulta.** `WHERE id = ? AND usuario_id = ?`, como viste con el IDOR.
4. **Datos sensibles fuera del cliente.** El rol sale de la base de datos o de un token verificado; los campos editables son una lista blanca.
5. **Sesiones y tokens con fecha de vencimiento.** Tokens cortos; al cerrar sesión o cambiar el rol, las sesiones viejas dejan de servir.
6. **CORS mínimo.** Solo los orígenes propios; nunca `*` con credenciales.
7. **Registrar y alertar.** Los 403 repetidos de una misma cuenta o IP son una señal (como el registro del lab anterior).
8. **Límite de peticiones** en endpoints que se pueden enumerar.

## Probar la autorización

Las pruebas de autorización son **pruebas de acceso cruzado**: para cada endpoint, un usuario que **sí** debe entrar y otro que **no**.

```ts
test('un estudiante no puede listar usuarios', async () => {
  const res = await api.get('/api/admin/usuarios').as('ana')       // estudiante
  expect(res.status).toBe(403)
})

test('un estudiante no ve el certificado de otro', async () => {
  const res = await api.get('/api/certificados/1043').as('ana')    // es de bruno
  expect(res.status).toBe(404)
})
```

Si estas pruebas corren en cada *pull request*, un endpoint nuevo sin permiso **no llega a producción**.

## 🧪 Pruébalo tú

1. Ordena los pasos para agregar un endpoint nuevo de forma segura.
2. Revisa la configuración de rutas del Campus y encuentra la que quedó abierta.

## Idea clave

El control de acceso no es un `if` que alguien recuerda poner: es un diseño (centralizado, cerrado por defecto) más una red de pruebas que avisa cuando algo se sale de la regla.
''',
    questions=[
        mc('¿Qué es una prueba de acceso cruzado?',
           'Para cada endpoint se prueba con un usuario que debe entrar y con otro que no. Si el segundo entra, la prueba falla y avisa antes de desplegar.',
           'Probar cada endpoint con un usuario que no debería entrar',
           'Probar la aplicación en dos navegadores distintos',
           'Probar que dos servidores respondan igual',
           'Probar el login con dos contraseñas distintas',
           correct_at=0),
        mc('¿Por qué conviene que el framework falle si una ruta no declara su permiso?',
           'Convierte un olvido en un error visible durante el desarrollo, en vez de una ruta abierta en producción. Es denegar por defecto llevado al código.',
           'Porque un olvido se vuelve un error visible y no un hueco',
           'Porque así las rutas cargan más rápido en producción',
           'Porque el framework asigna el permiso correcto solo',
           'Porque así ya no hace falta iniciar sesión',
           correct_at=2),
        mc('Un administrador le quita el rol docente a carla. ¿Qué debe pasar con su sesión abierta?',
           'Si la sesión vieja sigue sirviendo con el rol anterior, carla conserva permisos que ya no tiene. Las sesiones deben invalidarse o el rol revisarse en cada petición.',
           'Dejar de servir o perder el rol en la siguiente petición',
           'Seguir activa hasta que carla cierre el navegador',
           'Seguir activa con el rol docente hasta el otro mes',
           'Convertirse en una sesión de administrador',
           correct_at=1),
        mc('¿Qué configuración de CORS es peligrosa en una API con sesiones?',
           'Permitir cualquier origen y además enviar credenciales deja que cualquier sitio haga peticiones autenticadas en nombre del usuario.',
           'Permitir cualquier origen (*) y enviar credenciales',
           'Permitir solo el dominio propio del Campus',
           'No enviar cabeceras CORS en las rutas públicas',
           'Permitir el origen del frontend en desarrollo local',
           correct_at=3),
        mc('En el registro aparecen 40 respuestas 403 seguidas para la misma cuenta. ¿Qué indica?',
           'Muchos 403 seguidos sugieren que alguien está probando rutas o IDs a ver cuál se le escapa al control de acceso. Es una señal para alertar.',
           'Que alguien está probando qué se le escapa al control',
           'Que el servidor está caído y necesita reiniciarse',
           'Que la cuenta tiene muchos cursos inscritos',
           'Que el certificado TLS del servidor venció',
           correct_at=0),
        act('Ordena los pasos para agregar un endpoint nuevo de forma segura.',
            'Primero se decide quién puede usarlo (y se escribe la prueba que lo demuestra), luego se implementa con la regla central y la propiedad en la consulta, y al final la revisión y el despliegue.',
            Activity(
                type='order',
                title='Un endpoint nuevo, bien hecho',
                instructions='El Campus necesita `GET /api/mis-pagos`. Pon los pasos en el orden en que deberían hacerse.',
                success='Ese orden hace que el permiso sea parte del diseño y no un parche al final.',
                hint='Antes de escribir código, decide quién puede usarlo y cómo lo vas a comprobar.',
                config={'steps': [
                    {'id': 'regla', 'text': 'Definir en la matriz quién puede usarlo: cada estudiante, solo sus pagos'},
                    {'id': 'test', 'text': 'Escribir las pruebas: ana ve sus pagos y no ve los de bruno'},
                    {'id': 'codigo', 'text': 'Implementar con el middleware central y WHERE usuario_id = ? en la consulta'},
                    {'id': 'ci', 'text': 'Correr las pruebas de autorización en el pull request'},
                    {'id': 'deploy', 'text': 'Desplegar y vigilar los 403 en el registro'},
                ]},
                solution={'order': ['regla', 'test', 'codigo', 'ci', 'deploy']},
            )),
        act('Revisa las rutas del Campus y encuentra la que quedó sin control de rol.',
            'La ruta de exportar está bajo /api/admin pero solo pasa por requireSession: cualquier usuario con sesión exporta todo. Le falta requireRole("admin").',
            Activity(
                type='code_review',
                title='La ruta que se quedó abierta',
                instructions='Esta es la configuración de rutas del backend (Hono). **Haz clic en la línea** de la ruta administrativa que no revisa el rol y elige el arreglo.',
                success='Exacto: /api/admin/exportar solo pide sesión. Por eso conviene un middleware que aplique requireRole("admin") a todo /api/admin/*.',
                hint='Todas las rutas /api/admin deberían tener requireRole(\'admin\'). ¿Cuál no lo tiene?',
                config={'language': 'typescript', 'code': MIDDLEWARE_CODIGO, 'fixes': [
                    {'id': 'group', 'text': "Aplicar requireRole('admin') a todo el grupo: app.use('/api/admin/*', requireRole('admin'))"},
                    {'id': 'rename', 'text': 'Cambiar la ruta a /api/admin/exportar-x9f2 para que nadie la adivine'},
                    {'id': 'button', 'text': 'Quitar el botón Exportar de la interfaz de los estudiantes'},
                    {'id': 'post', 'text': 'Cambiar la ruta de GET a POST'},
                ]},
                solution={'line': 10, 'fix': 'group',
                          'lineFeedback': 'Esa es la ruta. Pero ese arreglo no agrega la revisión del rol. Busca el que la aplica a todo el grupo /api/admin.'},
            )),
    ],
)

MODULO_2 = Module(
    slug='escalada-privilegios-bypass',
    title='Fallas de control de acceso y cómo prevenirlas',
    description='IDOR, escalada vertical por asignación masiva y tokens, bypass por método, ruta y cabeceras, y el diseño y las pruebas que los evitan.',
    labs=[IDOR, ESCALADA, BYPASS, PREVENCION],
)
