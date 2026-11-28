from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A06 · Módulo 2 — Lógica de negocio y abuso de flujos
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

CARRITO_CODIGO = '''@app.post("/api/tienda/carrito")
def agregar_al_carrito():
    datos = request.json
    producto = db.productos.obtener(datos["producto"])
    cantidad = int(datos["cantidad"])
    subtotal = producto.precio * cantidad
    carrito = carrito_de(usuario_actual())
    carrito.agregar(producto.id, cantidad, subtotal)
    return jsonify(total=carrito.total())'''

LOGICA = Lab(
    slug='logica-de-negocio-rota',
    title='Lógica de negocio rota: reglas que nadie escribió',
    ethics=True,
    content=r'''
## Objetivo

Al terminar reconocerás los fallos de **lógica de negocio**: peticiones técnicamente válidas que rompen una regla del negocio que nadie programó, y sabrás cómo se prueban y cómo se corrigen en el servidor.

## El escenario

La **tienda del Campus** vende camisetas, mugs y certificados impresos. En la página, el selector de cantidad va de 1 a 10. Pero la API recibe lo que le manden.

## Qué es un fallo de lógica

No hay comilla, ni etiqueta, ni carácter raro: la petición es **válida** para el protocolo y para el código. El problema es que el sistema hace algo que el negocio nunca quiso:

- Una **cantidad negativa** que resta del total.
- Un **cupón** que se aplica dos veces.
- Un **precio** que llega desde el navegador y el servidor cobra tal cual.
- Un **paso** que se salta: confirmar el pedido sin haber pagado.
- Un **límite** que solo vive en la interfaz (el máximo de 10 del selector).

Los escáneres automáticos casi nunca los encuentran porque no saben cuál es la regla. Se encuentran **pensando en el negocio**.

## Cómo se prueban

Por cada campo, la pregunta es: *¿qué pasa con un valor que la interfaz no permite?*

| Campo | Valores a probar |
|---|---|
| Cantidad | 0, -1, 1000, 1.5, "diez" |
| Precio o descuento | Si viaja en la petición, cambiarlo |
| Identificadores | El pedido o el cupón de otra persona |
| Pasos de un flujo | Saltar uno, repetirlo, hacerlo en otro orden |

## La corrección

1. **Toda regla vive en el servidor.** El selector de 1 a 10 es comodidad para el usuario, no un control.
2. El servidor **calcula** lo que importa (precios, descuentos, totales) con sus propios datos.
3. Se valida contra la **regla del negocio**, no solo el tipo: cantidad entera entre 1 y 10, cupón vigente y no usado, pedido pagado antes de enviarse.
4. Las reglas se escriben como **requisitos** y como **casos de mal uso** desde el diseño, con pruebas que las verifiquen.

## 🧪 Pruébalo tú

1. Agrega al carrito una cantidad que la interfaz no permite y mira el total.
2. Encuentra en el código la regla que falta y elige la corrección.

## Idea clave

Si una regla del negocio solo está en la interfaz, no está. El servidor decide cantidades, precios y pasos.
''',
    questions=[
        mc('¿Qué distingue a un fallo de lógica de negocio de una inyección?',
           'La petición es válida para el protocolo y el código: no hay caracteres raros. El fallo es que el sistema hace algo que el negocio nunca quiso permitir.',
           'La petición es válida pero rompe una regla del negocio',
           'Siempre usa caracteres especiales como comillas',
           'Solo ocurre en sistemas sin base de datos',
           'Se detecta siempre con un escáner automático',
           correct_at=1),
        mc('El selector de la tienda permite de 1 a 10 unidades. ¿Es un control de seguridad?',
           'No. Es una comodidad de la interfaz: cualquiera puede enviar otra cantidad directo a la API. El límite debe validarse en el servidor.',
           'No: la API recibe lo que le manden',
           'Sí: el navegador impide cambiarlo',
           'Sí, si la página usa HTTPS',
           'Solo si el usuario no sabe programar',
           correct_at=0),
        mc('¿Por qué los escáneres automáticos casi nunca encuentran fallos de lógica?',
           'Porque no conocen las reglas del negocio: no saben que una cantidad negativa o un cupón repetido son indebidos.',
           'Porque no conocen las reglas del negocio',
           'Porque los fallos de lógica solo existen en papel',
           'Porque los escáneres no envían peticiones POST',
           'Porque estos fallos requieren acceso físico',
           correct_at=3),
        mc('¿Quién debe calcular el total de un pedido?',
           'El servidor, con sus propios precios y reglas. Lo que llega del navegador (precio, descuento, total) puede estar alterado.',
           'El servidor, con sus propios precios',
           'El navegador, para que sea más rápido',
           'El usuario, escribiéndolo en un campo',
           'La pasarela de pagos, adivinándolo',
           correct_at=2),
        mc('Además de corregir el código, ¿cómo se evita que vuelva a pasar?',
           'Escribiendo las reglas como requisitos y casos de mal uso desde el diseño, con pruebas automáticas que las verifiquen.',
           'Con requisitos, casos de mal uso y pruebas',
           'Ocultando la API para que nadie la vea',
           'Quitando el selector de cantidad de la página',
           'Usando un tipo de letra más grande en la tienda',
           correct_at=0),
        act('Agrega al carrito una cantidad que la interfaz no permite y mira el total.',
            'Con una cantidad negativa, el subtotal resta del carrito y el total queda por debajo de lo que vale lo demás. La API nunca validó la regla.',
            Activity(
                type='http',
                title='Menos una camiseta',
                instructions=(
                    'Tu carrito ya tiene un certificado impreso de $45.000. Envía la petición tal como está: agrega una camiseta.\n\n'
                    'Luego cambia la `cantidad` por un valor que el selector de la tienda **nunca** permitiría, de forma que el total baje.'
                ),
                success='El total quedó en $10.000: la camiseta "negativa" restó $35.000. La API aceptó una cantidad que el negocio nunca quiso permitir.',
                hint='Prueba con "cantidad": -1',
                config={'host': 'https://tienda.campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/tienda/carrito',
                    'headers': {'Cookie': 'sesion=ana', 'Content-Type': 'application/json'},
                    'body': '{"producto": "camiseta-rutseg", "cantidad": 1}'}, 'methods': ['POST']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/api/tienda/carrito', 'bodyRegex': r'"cantidad"\s*:\s*"?-\s*\d'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"items":[{"producto":"certificado-impreso","cantidad":1,"subtotal":45000},{"producto":"camiseta-rutseg","cantidad":-1,"subtotal":-35000}],"total":10000}'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/api/tienda/carrito', 'bodyRegex': r'"cantidad"\s*:\s*"?0*(1[1-9]|[2-9]\d|\d{3,})'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"items":[{"producto":"certificado-impreso","cantidad":1,"subtotal":45000},{"producto":"camiseta-rutseg","cantidad":500,"subtotal":17500000}],"total":17545000}'},
                         'feedback': 'La API aceptó más de 10, otro límite que solo estaba en la interfaz. Pero el total subió: busca un valor que lo haga bajar.'},
                        {'when': {'method': 'POST', 'path': '/api/tienda/carrito'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"items":[{"producto":"certificado-impreso","cantidad":1,"subtotal":45000},{"producto":"camiseta-rutseg","cantidad":1,"subtotal":35000}],"total":80000}'},
                         'feedback': 'Total normal: $80.000. ¿Qué cantidad no permitiría nunca el selector de la tienda?'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Encuentra en el código la regla que falta y elige la corrección.',
            'La línea 5 convierte la cantidad a entero, pero no comprueba la regla: entre 1 y 10. La corrección valida el rango en el servidor y rechaza lo demás.',
            Activity(
                type='code_review',
                title='El carrito por dentro',
                instructions='El precio ya sale de la base (bien). Pero falta una regla del negocio. **Haz clic en la línea** donde debió validarse y elige el arreglo.',
                success='Exacto: int() acepta -1 y 500. Con un rango del negocio (1 a 10) validado en el servidor, la camiseta negativa responde 400.',
                hint='¿Dónde se lee la cantidad? ¿Qué comprueba esa línea?',
                config={'language': 'python', 'code': CARRITO_CODIGO, 'fixes': [
                    {'id': 'rango', 'text': 'Validar en el servidor que la cantidad sea un entero entre 1 y 10, y responder 400 si no'},
                    {'id': 'abs', 'text': 'Usar abs(cantidad) para que siempre sea positiva'},
                    {'id': 'front', 'text': 'Agregar min="1" max="10" al selector de cantidad del HTML'},
                    {'id': 'float', 'text': 'Cambiar int() por float() para aceptar decimales'},
                ]},
                solution={'line': 5, 'fix': 'rango',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo no aplica la regla: abs() convierte -500 en 500 y el HTML lo controla el usuario. Busca la validación del rango en el servidor.'},
            )),
    ],
)

CUPON_CODIGO = '''def redimir_cupon(codigo: str, usuario_id: int):
    cupon = db.execute("SELECT id, usado FROM cupones WHERE codigo = %s", (codigo,)).fetchone()
    if cupon is None or cupon.usado:
        raise CuponInvalido()
    aplicar_descuento(usuario_id, cupon.id)
    db.execute("UPDATE cupones SET usado = true WHERE id = %s", (cupon.id,))
    db.commit()'''

LIMITES = Lab(
    slug='limites-flujos-y-condiciones-de-carrera',
    title='Límites, flujos y condiciones de carrera',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás detectar tres abusos de diseño que no se ven en una sola petición: **saltarse pasos** de un flujo, abusar de acciones **sin límite** (bots, reventa, enumeración) y explotar **condiciones de carrera** enviando peticiones al mismo tiempo.

## El escenario

El Campus regala un cupón de un solo uso, `BIENVENIDA`, que da un certificado impreso gratis. El lunes se entregaron **más certificados que cupones**. Nadie modificó el código.

## Flujos de varios pasos

Un pedido es *carrito → pago → confirmación*. Si el endpoint de confirmación no revisa que el pago **ocurrió y se aprobó**, se puede llamar directo. Cada paso debe comprobar en el servidor el **estado** del proceso, no confiar en que el usuario llegó por el camino normal.

## Acciones sin límite

Una acción barata para el usuario y costosa (o valiosa) para el negocio necesita un **límite** pensado desde el diseño:

- **Reventa** (*scalping*): bots que compran todos los cupos de un evento en segundos.
- **Enumeración**: probar todos los códigos de 6 dígitos de un cupón o de una recuperación de cuenta.
- **Envíos**: un formulario que manda correos o SMS sin tope se vuelve una herramienta de spam con tu nombre.

Las defensas van juntas: límites por cuenta, por IP y por tiempo (*rate limiting*), códigos largos e impredecibles, CAPTCHA o verificación en los momentos críticos, y alertas cuando el comportamiento se sale de lo normal.

## Condiciones de carrera

El código del cupón hace dos cosas separadas: **lee** si está usado y, un momento después, **lo marca** como usado. Si llegan 3 peticiones en el mismo milisegundo, las 3 leen *no usado* antes de que la primera lo marque, y las 3 reciben el descuento. Es el patrón *check-then-act* (comprobar y luego actuar).

La corrección es que comprobar y cambiar sean **una sola operación atómica**:

```sql
UPDATE cupones SET usado = true
WHERE codigo = %s AND usado = false
RETURNING id
```

Si no devuelve fila, otro llegó primero. También sirven un bloqueo de fila (`SELECT … FOR UPDATE`) o una restricción única en la tabla de redenciones.

## 🧪 Pruébalo tú

1. Revisa el registro de redenciones y cuenta cuántas veces se usó el cupón de un solo uso.
2. Encuentra la comprobación que no protege contra peticiones simultáneas.

## Idea clave

Una petición a la vez puede verse bien; el abuso aparece con **muchas** o **al mismo tiempo**. Cada paso valida el estado, cada acción valiosa tiene límite y cada cambio crítico es atómico.
''',
    questions=[
        mc('¿Qué control evita que alguien llame directo al endpoint de confirmación sin haber pagado?',
           'El servidor comprueba el estado del proceso en cada paso: que el pago de ese pedido existe y fue aprobado, sin confiar en el camino que siguió el usuario.',
           'Que el servidor verifique el estado del pago en ese paso',
           'Que el botón de confirmar esté oculto en la página',
           'Que la URL de confirmación sea larga y difícil',
           'Que el usuario tenga una sesión iniciada y nada más',
           correct_at=2),
        mc('¿Qué es una condición de carrera en el cupón de un solo uso?',
           'Varias peticiones simultáneas leen "no usado" antes de que la primera lo marque, y todas reciben el descuento.',
           'Peticiones simultáneas leen el estado antes de que cambie',
           'Un usuario que redime el cupón muy rápido en la página',
           'Un cupón que vence antes de la fecha anunciada',
           'Dos usuarios con el mismo nombre en el Campus',
           correct_at=0),
        mc('¿Cómo se corrige el patrón "comprobar y luego actuar" del cupón?',
           'Haciendo que comprobar y cambiar sean una operación atómica: UPDATE … WHERE usado = false RETURNING id, un bloqueo de fila o una restricción única.',
           'Con un UPDATE atómico que solo cambia si no está usado',
           'Agregando una pausa de un segundo entre las dos líneas',
           'Mostrando un mensaje para no hacer doble clic',
           'Revisando el cupón dos veces seguidas',
           correct_at=1),
        mc('¿Qué combinación de defensas ayuda contra bots de reventa de cupos?',
           'Límites por cuenta, IP y tiempo, verificación en el momento crítico (CAPTCHA) y alertas cuando el comportamiento se sale de lo normal.',
           'Límites por cuenta e IP, verificación y alertas',
           'Un logo más grande en la página del evento',
           'Abrir la venta a medianoche sin avisar',
           'Usar solo HTTPS en la página de compra',
           correct_at=3),
        mc('¿Por qué un código de recuperación de 4 dígitos sin límite de intentos es un fallo de diseño?',
           'Solo hay 10.000 combinaciones: un script las prueba todas en minutos. Hacen falta códigos largos e impredecibles y un límite de intentos.',
           'Porque se prueban las 10.000 combinaciones en minutos',
           'Porque los números no se pueden enviar por correo',
           'Porque 4 dígitos ocupan demasiado espacio',
           'Porque el código se debe escribir en mayúsculas',
           correct_at=0),
        act('Revisa el registro de redenciones y cuenta cuántas veces se usó el cupón de un solo uso BIENVENIDA.',
            'BIENVENIDA aparece en tres redenciones con milisegundos de diferencia, todas aprobadas. Es la huella de una condición de carrera: tres peticiones simultáneas pasaron la comprobación.',
            Activity(
                type='log',
                title='Más certificados que cupones',
                instructions='Este es el registro de redenciones del lunes. `BIENVENIDA` es de **un solo uso**. Escribe **cuántas veces** se aprobó.',
                success='Tres veces, en 6 milisegundos y desde la misma cuenta. Una herramienta envió las peticiones en paralelo y las tres pasaron la comprobación antes de que se marcara como usado.',
                hint='Filtra por el código del cupón y fíjate en la columna de resultado y en la hora.',
                config={'columns': ['Hora', 'Usuario', 'Cupón', 'Resultado', 'Descuento'],
                        'rows': [
                            ['08:02:11.204', 'carla', 'DOCENTES10', 'aprobado', '$4.500'],
                            ['09:15:39.912', 'hugo', 'BIENVENIDA', 'aprobado', '$45.000'],
                            ['09:15:39.914', 'hugo', 'BIENVENIDA', 'aprobado', '$45.000'],
                            ['09:15:39.918', 'hugo', 'BIENVENIDA', 'aprobado', '$45.000'],
                            ['09:15:40.118', 'diego', 'BIENVENIDA', 'rechazado: ya usado', '$0'],
                            ['10:30:02.551', 'elena', 'DOCENTES10', 'aprobado', '$4.500'],
                            ['11:47:20.007', 'fabio', 'PRIMERCURSO', 'aprobado', '$10.000'],
                        ],
                        'answerLabel': 'Veces que se aprobó BIENVENIDA'},
                solution={'answer': '3', 'accept': ['tres'], 'mode': 'ci'},
            )),
        act('Encuentra la comprobación que no protege contra peticiones simultáneas y elige la corrección.',
            'La línea 3 comprueba el estado leído en la línea 2, pero el cupón se marca en la línea 6. Entre las dos caben otras peticiones. La corrección es un UPDATE atómico que solo cambia el cupón si no estaba usado.',
            Activity(
                type='code_review',
                title='Comprobar y luego actuar',
                instructions='Esta función redimió BIENVENIDA tres veces. **Haz clic en la línea de la comprobación** que deja pasar a las peticiones simultáneas y elige el arreglo.',
                success='Exacto: la comprobación usa un dato que puede cambiar antes del UPDATE. Con UPDATE … WHERE codigo = %s AND usado = false RETURNING id, solo una petición recibe la fila.',
                hint='Busca el if que decide si el cupón sirve.',
                config={'language': 'python', 'code': CUPON_CODIGO, 'fixes': [
                    {'id': 'atomico', 'text': 'Reemplazar leer y comprobar por UPDATE cupones SET usado = true WHERE codigo = %s AND usado = false RETURNING id'},
                    {'id': 'sleep', 'text': 'Agregar time.sleep(1) antes de aplicar el descuento'},
                    {'id': 'doble', 'text': 'Repetir el SELECT y el if dos veces seguidas'},
                    {'id': 'front', 'text': 'Desactivar el botón de redimir después del primer clic'},
                ]},
                solution={'line': 3, 'fix': 'atomico',
                          'lineFeedback': 'Esa es la comprobación. Pero ese arreglo no la vuelve atómica: las peticiones simultáneas siguen leyendo el mismo estado. Busca el que comprueba y cambia en una sola operación.'},
            )),
    ],
)

MODULO_2 = Module(
    slug='logica-de-negocio',
    title='Lógica de negocio y abuso de flujos',
    description='Reglas del negocio que solo vivían en la interfaz, pasos que se saltan, acciones sin límite y condiciones de carrera: los fallos que ningún escáner encuentra.',
    labs=[LOGICA, LIMITES],
)
