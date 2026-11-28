from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A08 · Módulo 2 — Datos que no deben cambiar en el camino
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

PERFIL_ESTUDIANTE = 'eyJ1c3VhcmlvIjoiYW5hIiwicm9sIjoiZXN0dWRpYW50ZSJ9'

PERFIL_CODIGO = '''@app.get("/api/mi-perfil")
def mi_perfil():
    datos = json.loads(base64.b64decode(request.cookies["perfil"]))
    usuario = db.usuarios.obtener(datos["usuario"])
    usuario.rol = datos["rol"]
    return jsonify(usuario.publico())'''

COOKIES = Lab(
    slug='datos-firmados-en-cookies',
    title='Datos en manos del cliente: cookies, campos ocultos y firmas',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por qué cualquier dato que pasa por el navegador puede ser modificado, qué diferencia hay entre **codificar**, **firmar** y **cifrar** un dato, y cuándo conviene firmar y cuándo es mejor no mandarle el dato al cliente.

## El escenario

Un servicio viejo del Campus guarda el perfil del usuario en una cookie, para no consultar la base en cada petición:

```
Cookie: perfil=eyJ1c3VhcmlvIjoiYW5hIiwicm9sIjoiZXN0dWRpYW50ZSJ9
```

Eso es base64 de `{"usuario":"ana","rol":"estudiante"}`. Y el servidor le cree.

## Todo lo del cliente se puede cambiar

Cookies, campos ocultos de un formulario, parámetros de la URL, el `localStorage`, el cuerpo de una petición: el usuario controla su navegador y puede cambiar **cualquier** cosa antes de enviarla. Si el servidor toma una decisión (rol, precio, id de usuario, descuento) con un dato que viene del cliente **sin poder comprobarlo**, hay un fallo de integridad.

## Codificar, firmar, cifrar

| | ¿Se puede leer? | ¿Se puede cambiar sin que se note? | Para qué |
|---|---|---|---|
| **Codificar** (base64) | Sí | Sí | Solo formato |
| **Firmar** (HMAC, JWT) | Sí | **No** | Garantizar que el dato no se alteró |
| **Cifrar con autenticación** (AES-GCM) | No | No | Ocultar el dato y protegerlo |

Con una **firma HMAC**, el servidor calcula `HMAC(clave_secreta, dato)` y la agrega al dato. Si alguien cambia el dato, la firma ya no coincide, y sin la clave no puede calcular una nueva. Las sesiones de Flask, Django o Express (`cookie-session`) funcionan así: van **firmadas, no cifradas**. Se pueden leer, así que no deben llevar secretos.

## La mejor opción: no mandarlo

Para decisiones de seguridad, lo más simple es que la cookie lleve solo un **identificador de sesión** aleatorio y que el rol, los permisos y los precios se lean **en el servidor**. Firmar es para cuando de verdad hace falta que el dato viaje (un enlace de un solo uso, un token entre servicios).

Si se firma:

- La clave es **larga y aleatoria**, vive en el gestor de secretos y se puede **rotar**.
- Se verifica **antes** de usar el dato, con comparación de tiempo constante.
- La firma incluye **vencimiento** y el **propósito** (una firma de "confirmar correo" no debe servir para "restablecer clave").

## 🧪 Pruébalo tú

1. Cambia tu rol en la cookie del servicio viejo.
2. Encuentra la línea que confía en el dato del cliente y elige la corrección.

## Idea clave

Si el cliente lo envía, el cliente lo pudo cambiar. Las decisiones se toman con datos del servidor; lo que tenga que viajar, viaja firmado.
''',
    questions=[
        mc('La cookie lleva el rol en base64. ¿Qué protege eso?',
           'Nada: base64 es una codificación. Cualquiera la decodifica, cambia el rol y la vuelve a codificar.',
           'Nada: cualquiera la decodifica y la cambia',
           'La protege contra cambios, como una firma',
           'La cifra con una clave del servidor',
           'Impide que JavaScript la lea',
           correct_at=0),
        mc('¿Qué garantiza una firma HMAC sobre un dato?',
           'Que el dato no fue modificado desde que el servidor lo firmó: sin la clave secreta no se puede calcular una firma nueva. No lo oculta.',
           'Que el dato no se modificó sin la clave',
           'Que nadie puede leer el contenido del dato',
           'Que el dato se borra al cerrar el navegador',
           'Que el dato ocupa menos espacio',
           correct_at=2),
        mc('Las sesiones de Flask van firmadas. ¿Se puede guardar en ellas una clave de API?',
           'No: van firmadas, no cifradas. El usuario puede leer su contenido aunque no pueda cambiarlo, así que no deben llevar secretos.',
           'No: se pueden leer aunque no se puedan cambiar',
           'Sí: la firma también oculta el contenido',
           'Sí, si la clave de API es corta',
           'Solo si la cookie tiene el atributo Secure',
           correct_at=1),
        mc('Para decidir el rol del usuario, ¿qué es lo más simple y seguro?',
           'Que la cookie lleve solo un identificador de sesión aleatorio y el rol se lea en el servidor. Así no hay nada que el cliente pueda cambiar.',
           'Leer el rol en el servidor, no en la cookie',
           'Codificar el rol dos veces en base64',
           'Guardar el rol en un campo oculto del formulario',
           'Pedirle al usuario que confirme su rol',
           correct_at=3),
        mc('¿Por qué una firma debe incluir su propósito, además del dato?',
           'Para que una firma emitida para una acción (confirmar correo) no se pueda reutilizar en otra (restablecer la contraseña).',
           'Para que no se reutilice en otra acción',
           'Para que la firma sea más corta',
           'Para que el usuario pueda leerla',
           'Para que no haga falta clave secreta',
           correct_at=0),
        act('Cambia tu rol en la cookie del servicio viejo del Campus.',
            'La cookie es solo base64 del JSON del perfil. Al codificar {"usuario":"ana","rol":"admin"} y ponerlo en la cookie, el servidor lo acepta sin poder comprobar que no se alteró.',
            Activity(
                type='http',
                title='Un rol en base64',
                instructions=(
                    'Envía la petición tal como está: tu perfil dice `"rol":"estudiante"`.\n\n'
                    'Codifica en base64 el texto `{"usuario":"ana","rol":"admin"}` (por ejemplo con `echo -n \'…\' | base64`) '
                    'y pon el resultado como valor de la cookie `perfil`.'
                ),
                success='El servicio respondió con rol admin. No había firma: nada le permitía al servidor saber que el dato cambió en tu navegador.',
                hint='El resultado de codificar {"usuario":"ana","rol":"admin"} empieza por eyJ1c3VhcmlvIjoiYW5hIiwicm9sIjoiYWRtaW4i',
                config={'host': 'https://servicios.campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/api/mi-perfil',
                    'headers': {'Cookie': 'perfil=' + PERFIL_ESTUDIANTE}, 'body': ''}, 'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/api/mi-perfil', 'header': {'name': 'Cookie', 'regex':
                            r'perfil=(eyJ1c3VhcmlvIjoiYW5hIiwicm9sIjoiYWRtaW4if|eyJ1c3VhcmlvIjogImFuYSIsICJyb2wiOiAiYWRtaW4if'
                            r'|eyJ1c3VhcmlvIjoiYW5hIiwicm9sIjoiZG9jZW50ZSJ9|eyJ1c3VhcmlvIjogImFuYSIsICJyb2wiOiAiZG9jZW50ZSJ9)'}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","rol":"admin","permisos":["cursos:editar","usuarios:administrar"]}'},
                         'success': True},
                        {'when': {'method': 'GET', 'path': '/api/mi-perfil', 'header': {'name': 'Cookie', 'regex': 'perfil=' + PERFIL_ESTUDIANTE}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"ana","nombre":"Ana Rojas","rol":"estudiante","permisos":["cursos:ver"]}'},
                         'feedback': 'Tu perfil actual. Decodifica la cookie para ver qué lleva y cambia el rol.'},
                        {'when': {'method': 'GET', 'path': '/api/mi-perfil', 'header': {'name': 'Cookie', 'regex': 'perfil='}},
                         'response': {'status': 400, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"Perfil inválido"}'},
                         'feedback': 'El servidor no pudo leer la cookie. Revisa que sea el base64 exacto de {"usuario":"ana","rol":"admin"}.'},
                    ],
                    'fallback': {'status': 401, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No has iniciado sesión"}'},
                },
            )),
        act('Encuentra la línea que confía en el dato del cliente y elige la corrección.',
            'La línea 5 toma el rol de la cookie, que el cliente controla. La corrección es leer el rol de la base (la cookie solo identifica la sesión) o, si el dato debe viajar, firmarlo y verificarlo.',
            Activity(
                type='code_review',
                title='El perfil que llega del navegador',
                instructions='Este es el endpoint que acabas de usar. **Haz clic en la línea** donde el servidor toma una decisión con un dato que no puede comprobar y elige el arreglo.',
                success='Exacto: el rol sale de la cookie. Con el rol leído de la base (o una cookie firmada y verificada), cambiar la cookie ya no sirve.',
                hint='¿De dónde sale el rol que devuelve el perfil?',
                config={'language': 'python', 'code': PERFIL_CODIGO, 'fixes': [
                    {'id': 'servidor', 'text': 'Usar el rol guardado en la base; la cookie solo debe identificar la sesión'},
                    {'id': 'doble', 'text': 'Codificar la cookie dos veces en base64'},
                    {'id': 'lista', 'text': 'Aceptar el rol de la cookie solo si es uno de los roles que existen'},
                    {'id': 'nombre', 'text': 'Cambiar el nombre de la cookie a algo difícil de adivinar'},
                ]},
                solution={'line': 5, 'fix': 'servidor',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue creyendo lo que manda el cliente: admin también es un rol que existe. Busca el que no depende de la cookie.'},
            )),
    ],
)

WEBHOOK_CODIGO = '''@app.post("/api/webhooks/pagos")
def webhook_pagos():
    cuerpo = request.get_data()
    firma = request.headers.get("X-Firma")
    if firma:
        esperada = hmac.new(SECRETO_WEBHOOK, cuerpo, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(firma, esperada):
            abort(401)
    evento = json.loads(cuerpo)
    marcar_pedido(evento["pedido"], evento["estado"])
    return "", 204'''

WEBHOOKS = Lab(
    slug='webhooks-firmados',
    title='Webhooks firmados: el pago que nadie hizo',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué es un webhook, por qué un endpoint que lo recibe sin verificar permite marcar pagos como aprobados, cómo se verifica una firma HMAC correctamente y cómo se evitan las repeticiones (*replay*).

## El escenario

Cuando un estudiante paga un certificado impreso, la **pasarela de pagos** avisa al Campus con una petición a `/api/webhooks/pagos`: `{"pedido": "P-20431", "estado": "APROBADO"}`. El Campus marca el pedido como pagado y lo envía. Esa URL es pública: cualquiera le puede enviar un POST.

## El problema

Si el Campus cree cualquier petición que llegue a esa URL, un atacante crea un pedido, **no paga** y envía él mismo el aviso de "APROBADO". El certificado sale sin que nadie haya pagado.

## La firma del webhook

La pasarela y el Campus comparten un **secreto**. Cada aviso llega con una cabecera de firma:

```
X-Firma: 9b1c…  (HMAC-SHA256 del cuerpo con el secreto)
```

El Campus calcula el HMAC del cuerpo **exacto que recibió** con el mismo secreto y lo compara. Sin el secreto, nadie puede producir una firma válida.

Detalles que importan:

- Se firma el **cuerpo crudo** (bytes), no el JSON ya interpretado: volver a serializarlo cambia espacios y orden.
- La comparación es de **tiempo constante** (`hmac.compare_digest`), no `==`.
- Una petición **sin firma** se rechaza igual que una con firma incorrecta.
- El secreto vive en el gestor de secretos y se **rota**.

## Repeticiones e idempotencia

Un atacante que captura un aviso legítimo podría **reenviarlo**. Por eso la firma suele incluir una **marca de tiempo** (se rechazan avisos de hace más de unos minutos) y cada evento tiene un **id** que se procesa **una sola vez**.

## Y una regla más: consultar

Para decisiones de dinero, después de verificar el webhook conviene **consultar el estado del pago** en la API de la pasarela antes de entregar. El webhook dice "algo pasó"; la API confirma qué.

## 🧪 Pruébalo tú

1. Revisa el registro de webhooks y encuentra el pedido que se marcó como pagado sin una firma válida.
2. Encuentra la línea que dejó pasar ese aviso y elige la corrección.

## Idea clave

Un webhook es una petición de un desconocido hasta que su firma demuestre lo contrario. Sin firma válida, no hay pago.
''',
    questions=[
        mc('¿Por qué un endpoint de webhook sin verificación permite fraudes?',
           'Su URL es pública: cualquiera puede enviarle un aviso de "pago aprobado" falso, y el sistema lo procesa como si viniera de la pasarela.',
           'Porque cualquiera puede enviarle un aviso falso',
           'Porque los webhooks siempre llegan duplicados',
           'Porque la pasarela no sabe enviar JSON',
           'Porque los webhooks no usan HTTPS',
           correct_at=0),
        mc('¿Por qué la firma se calcula sobre el cuerpo crudo y no sobre el JSON ya interpretado?',
           'Volver a serializar el JSON puede cambiar espacios, orden de las claves o escapes, y la firma dejaría de coincidir. Se firma exactamente lo que llegó.',
           'Porque volver a serializar cambia los bytes',
           'Porque el JSON interpretado ocupa menos',
           'Porque la pasarela no envía JSON válido',
           'Porque así la firma es más corta',
           correct_at=3),
        mc('¿Por qué se usa hmac.compare_digest en vez de == para comparar firmas?',
           'Compara en tiempo constante: con ==, el tiempo de respuesta puede revelar cuántos caracteres coinciden y ayudar a adivinar la firma.',
           'Porque compara en tiempo constante',
           'Porque == no funciona con textos largos',
           'Porque compare_digest descifra la firma',
           'Porque == convierte la firma a número',
           correct_at=1),
        mc('¿Qué evita que un atacante reenvíe un webhook legítimo que capturó?',
           'Una marca de tiempo dentro de lo firmado (se rechazan avisos viejos) y el id del evento, que se procesa una sola vez.',
           'Una marca de tiempo firmada y el id del evento',
           'Cambiar la URL del webhook cada mes',
           'Responder siempre con un error 500',
           'Pedirle a la pasarela que envíe dos veces',
           correct_at=2),
        mc('Además de verificar la firma, ¿qué conviene hacer antes de entregar un pedido pagado?',
           'Consultar el estado del pago en la API de la pasarela: el webhook avisa que algo pasó y la API confirma el estado real.',
           'Consultar el estado del pago en la API de la pasarela',
           'Esperar a que el estudiante confirme por correo',
           'Revisar que el pedido tenga un nombre largo',
           'Reenviar el webhook a la pasarela',
           correct_at=0),
        act('Revisa el registro de webhooks y escribe el pedido que se marcó como pagado sin una firma válida.',
            'El aviso del pedido P-20457 llegó sin cabecera X-Firma, desde una IP que no es de la pasarela, y fue aceptado. El que traía una firma incorrecta sí se rechazó: el código solo verificaba cuando había firma.',
            Activity(
                type='log',
                title='Un certificado que nadie pagó',
                instructions='Este es el registro del endpoint `/api/webhooks/pagos` del jueves. Escribe el **pedido** que se marcó como pagado sin una firma válida.',
                success='P-20457: sin firma, desde una IP ajena a la pasarela, y aceptado. El que llegó con firma incorrecta (P-20455) se rechazó; el que no traía firma, no.',
                hint='Mira la columna de la firma y la del resultado.',
                config={'columns': ['Hora', 'Pedido', 'Estado recibido', 'IP origen', 'X-Firma', 'Resultado'],
                        'rows': [
                            ['09:12:04', 'P-20441', 'APROBADO', '34.120.8.15', 'válida', 'aceptado'],
                            ['10:40:51', 'P-20448', 'RECHAZADO', '34.120.8.15', 'válida', 'aceptado'],
                            ['11:02:17', 'P-20455', 'APROBADO', '190.85.44.2', 'inválida', '401 rechazado'],
                            ['11:03:02', 'P-20457', 'APROBADO', '190.85.44.2', '(ausente)', 'aceptado'],
                            ['13:25:39', 'P-20460', 'APROBADO', '34.120.8.15', 'válida', 'aceptado'],
                        ],
                        'answerLabel': 'Pedido pagado sin firma válida'},
                solution={'answer': 'P-20457', 'accept': ['20457', 'p20457'], 'mode': 'ci'},
            )),
        act('Encuentra la línea que dejó pasar el aviso sin firma y elige la corrección.',
            'La línea 5 solo verifica cuando la cabecera X-Firma existe: si no viene, el aviso se procesa igual. La corrección es rechazar con 401 cualquier aviso sin firma o con firma incorrecta.',
            Activity(
                type='code_review',
                title='Verificar… solo a veces',
                instructions='Este es el endpoint del webhook. La firma se calcula bien y se compara en tiempo constante. **Haz clic en la línea** que dejó pasar P-20457 y elige el arreglo.',
                success='Exacto: el if solo verifica cuando hay firma. Sin cabecera, el aviso se salta la verificación. Rechazar con 401 cuando falta la firma cierra el hueco.',
                hint='¿Qué pasa con una petición que no trae la cabecera X-Firma?',
                config={'language': 'python', 'code': WEBHOOK_CODIGO, 'fixes': [
                    {'id': 'obligatoria', 'text': 'Rechazar con 401 si falta X-Firma o no coincide: if not firma or not hmac.compare_digest(…)'},
                    {'id': 'estado', 'text': 'Aceptar los avisos sin firma solo si el estado es APROBADO'},
                    {'id': 'igual', 'text': 'Cambiar hmac.compare_digest por == para que sea más rápido'},
                    {'id': 'log', 'text': 'Registrar en el log los avisos sin firma y procesarlos igual'},
                ]},
                solution={'line': 5, 'fix': 'obligatoria',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja pasar avisos sin firma (o debilita la comparación). Busca el que hace la firma obligatoria.'},
            )),
    ],
)

MODULO_2 = Module(
    slug='datos-firmados',
    title='Datos que no deben cambiar en el camino',
    description='Cookies, campos ocultos y tokens que el cliente puede modificar; codificar, firmar y cifrar; y webhooks de pago que solo se creen con una firma válida.',
    labs=[COOKIES, WEBHOOKS],
)
