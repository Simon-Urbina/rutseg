from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A10 · Módulo 1 — Excepciones y mensajes de error
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

PAGO_CODIGO = '''def confirmar_inscripcion(inscripcion):
    try:
        pasarela.cobrar(inscripcion.total, inscripcion.token_tarjeta)
    except PasarelaError:
        log.warning("El cobro falló para la inscripción %s", inscripcion.id)
    inscripcion.estado = "pagada"
    inscripcion.guardar()
    enviar_certificado(inscripcion.estudiante)'''

QUE_ES = Lab(
    slug='que-es-un-manejo-inadecuado-de-excepciones',
    title='Condiciones excepcionales: cuando lo inesperado decide por ti',
    content=r'''
## Objetivo

Al terminar sabrás qué agrupa **A10 del OWASP Top 10:2025** (manejo inadecuado de condiciones excepcionales), reconocerás las formas típicas de manejar mal un error y sabrás qué principios aplicar para que lo inesperado no termine en un agujero de seguridad.

## El escenario

La pasarela de pagos del Campus tuvo una caída de 20 minutos. Ese rato, todas las inscripciones a cursos pagos quedaron **aprobadas**… sin cobrar. Nadie atacó: el código decidió qué hacer cuando el cobro falló, y decidió mal.

## Una categoría nueva

A10 es nueva en 2025. Reúne fallas que antes se veían como "código de mala calidad", pero que tienen consecuencias de seguridad: lo que hace el sistema **cuando algo no sale como se esperaba** (una red que no responde, un dato con un formato raro, un disco lleno, una dependencia caída).

## Cuatro formas de manejarlo mal

| Forma | Qué pasa | Ejemplo |
|---|---|---|
| **No manejarla** | La excepción tumba el proceso | Un JSON mal formado reinicia el servidor: denegación de servicio |
| **Tragársela** | `except: pass` y el programa sigue en un estado inválido | La inscripción queda pagada aunque el cobro falló |
| **Fallar abierto** | Ante la duda, se permite | El servicio de permisos no responde y se da acceso (lo viste en A06) |
| **Contar demasiado** | El error llega al usuario con detalles internos | Una traza con rutas, versiones y la consulta SQL (siguiente lab) |

Y una quinta, silenciosa: **no revisar** lo que devuelve una función (`None`, `-1`, `False`) y seguir como si hubiera funcionado.

## Principios

1. **Anticipar**: preguntarse en cada operación externa *¿y si falla?* (red, disco, base, servicio de terceros).
2. **Manejar donde se pueda decidir**: capturar la excepción específica en el lugar que sabe qué hacer con ella; si no, dejarla subir.
3. **Fallar cerrado**: si no se pudo completar, no se da por completado.
4. **Dejar todo consistente**: deshacer lo que quedó a medias (módulo 2).
5. **Registrar** con detalle para el equipo y responder genérico al usuario.

## 🧪 Pruébalo tú

1. Encuentra la línea que hizo que las inscripciones quedaran pagadas sin cobro.
2. Clasifica cómo maneja cada fragmento de código su error.

## Idea clave

Lo inesperado va a pasar. Lo que importa es que, cuando pase, el sistema **no permita de más, no se caiga y no cuente de más**.
''',
    questions=[
        mc('¿Qué agrupa A10 del OWASP Top 10:2025?',
           'Lo que hace el sistema cuando algo no sale como se esperaba: excepciones sin manejar, errores tragados, fallar abierto, mensajes que filtran información, estados a medias.',
           'Cómo reacciona el sistema cuando algo sale mal',
           'Solo los errores de ortografía del código',
           'Los ataques de inyección en formularios',
           'Las fallas de los certificados TLS',
           correct_at=1),
        mc('¿Qué problema tiene un except: pass alrededor de una operación importante?',
           'Esconde el error y el programa sigue como si todo hubiera salido bien, en un estado inválido (por ejemplo, una inscripción pagada sin cobro).',
           'Sigue en un estado inválido, sin avisar',
           'Hace que el programa sea más lento',
           'Muestra el error completo al usuario',
           'Obliga a reiniciar el servidor',
           correct_at=0),
        mc('Un JSON mal formado hace caer el proceso del servidor. ¿Qué tipo de manejo inadecuado es?',
           'Una excepción sin manejar: cualquiera puede tumbar el servicio con una petición rara, lo que lo vuelve una denegación de servicio.',
           'Una excepción sin manejar',
           'Un error tragado que deja datos a medias',
           'Un mensaje de error demasiado genérico',
           'Una falla de cifrado de la conexión',
           correct_at=3),
        mc('¿Dónde conviene capturar una excepción?',
           'En el lugar que sabe qué hacer con ella, capturando el tipo específico. Si ese código no puede decidir, la deja subir hasta quien sí pueda (o al manejador central).',
           'Donde se sepa qué hacer con ella',
           'Siempre en la primera línea de cada función',
           'Nunca: las excepciones no se capturan',
           'Solo en el frontend, para no molestar al servidor',
           correct_at=2),
        mc('Una función devuelve None cuando no encuentra al usuario y el código sigue sin revisarlo. ¿Qué riesgo hay?',
           'El programa continúa como si la operación hubiera funcionado y puede fallar más adelante, o peor, decidir mal (por ejemplo, tratar None como "sin restricciones").',
           'Que siga como si funcionara',
           'Que el usuario se cree dos veces',
           'Que la base de datos se borre',
           'Ninguno: None siempre es seguro',
           correct_at=0),
        act('Encuentra la línea que hizo que las inscripciones quedaran pagadas sin cobro y elige la corrección.',
            'La línea 4 captura el error de la pasarela, solo registra una advertencia y deja que el código siga: la inscripción se marca pagada y se envía el certificado. La corrección es marcarla como fallida y detenerse.',
            Activity(
                type='code_review',
                title='Pagada sin cobrar',
                instructions='Esta función confirma una inscripción a un curso pago. **Haz clic en la línea** donde el error de la pasarela se maneja mal y elige el arreglo.',
                success='Exacto: el except se traga el error y el código sigue hasta "pagada". Marcando la inscripción como fallida y saliendo (o dejando subir la excepción), una caída de la pasarela ya no regala cursos.',
                hint='¿Qué hace el código después de capturar PasarelaError?',
                config={'language': 'python', 'code': PAGO_CODIGO, 'fixes': [
                    {'id': 'cerrar', 'text': 'En el except, marcar la inscripción como "cobro_fallido", avisar al estudiante y salir sin enviar el certificado'},
                    {'id': 'exception', 'text': 'Cambiar PasarelaError por Exception para capturar más errores'},
                    {'id': 'error', 'text': 'Cambiar log.warning por log.error'},
                    {'id': 'reintentar', 'text': 'Reintentar el cobro una vez y, si vuelve a fallar, seguir igual'},
                ]},
                solution={'line': 4, 'fix': 'cerrar',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja que el código siga hasta marcarla "pagada". Busca el que se detiene cuando el cobro falla.'},
            )),
        act('Clasifica cómo maneja cada fragmento de código su error.',
            'Está bien manejado lo que captura el error específico y falla cerrado, responde genérico o deja subir lo que no puede resolver. Está mal lo que se traga el error, permite ante la duda o le cuenta detalles internos al usuario.',
            Activity(
                type='classify',
                title='¿Bien o mal manejado?',
                instructions='Estos fragmentos aparecieron en la revisión de código del Campus. Decide si cada uno maneja su error **bien** o **mal**.',
                success='Bien. En la revisión, la pregunta para cada try/except es: ¿en qué estado queda el sistema si esto falla?',
                hint='Pregúntate: después del error, ¿el sistema queda consistente, cerrado y callado frente al usuario?',
                config={'buckets': [
                    {'id': 'bien', 'label': 'Bien manejado'},
                    {'id': 'mal', 'label': 'Mal manejado'},
                ], 'items': [
                    {'id': 'a', 'text': 'except Exception: pass alrededor del guardado de la nota'},
                    {'id': 'b', 'text': 'except TimeoutError: responde 503 "intenta de nuevo" y registra el detalle'},
                    {'id': 'c', 'text': 'Si el antivirus no responde, el archivo se publica igual'},
                    {'id': 'd', 'text': 'except ValueError: responde 400 "cantidad inválida" sin detalles internos'},
                    {'id': 'e', 'text': 'La respuesta de error incluye la traza completa y la consulta SQL'},
                    {'id': 'f', 'text': 'Deja subir la excepción al manejador central, que registra y responde 500 genérico'},
                ]},
                solution={'answers': {'a': 'mal', 'b': 'bien', 'c': 'mal', 'd': 'bien', 'e': 'mal', 'f': 'bien'}},
            )),
    ],
)

TRAZA = '''Traceback (most recent call last):
  File "/srv/campus/venv/lib/python3.11/site-packages/flask/app.py", line 1463, in wsgi_app
  File "/srv/campus/app/inscripciones.py", line 42, in crear_inscripcion
    total = precio * int(datos["cantidad"])
ValueError: invalid literal for int() with base 10: 'diez'

Flask 3.0.2 · psycopg 3.1.18 · DATABASE_URL=postgresql://campus_app@db-interna.campus.local:5432/campus'''

MANEJADOR_CODIGO = '''@app.errorhandler(Exception)
def manejar_error(e):
    request_id = g.request_id
    log.exception("Error no manejado", extra={"request_id": request_id})
    return jsonify(
        error=str(e),
        traza=traceback.format_exc(),
        request_id=request_id,
    ), 500'''

MENSAJES = Lab(
    slug='mensajes-de-error-que-filtran-informacion',
    title='Mensajes de error que cuentan demasiado',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué información interna filtra un mensaje de error detallado, por qué le sirve a un atacante, y cómo separar lo que ve el usuario (genérico, con un identificador) de lo que va al registro (todo el detalle).

## El escenario

El formulario de inscripción del Campus espera un número en `cantidad`. Un estudiante curioso escribe "diez". La respuesta ocupa media pantalla.

## Lo que cuenta una traza

Una traza de error en producción puede revelar:

- **Rutas internas** (`/srv/campus/app/inscripciones.py`) y la estructura del proyecto.
- **Versiones** exactas de frameworks y librerías, para buscar vulnerabilidades conocidas.
- **Consultas SQL**, nombres de tablas y columnas.
- **Hosts internos**, usuarios de base de datos y, en el peor caso, contraseñas en cadenas de conexión.
- Que la aplicación corre en **modo depuración**, que a veces permite ejecutar código desde el navegador.

Cada dato le ahorra trabajo al atacante. Y en A05 viste que un error de SQL confirma una inyección.

## Separar los dos mundos

| El usuario ve | El registro guarda |
|---|---|
| "No pudimos procesar tu inscripción. Código: req-3c10de" | La traza completa, los datos de la petición (sin secretos), el usuario |
| Un código HTTP correcto (400, 404, 500) | Todo lo necesario para reproducir el error |

El **request id** une las dos cosas: el usuario lo reporta a soporte y el equipo encuentra el registro exacto.

Además:

- Los errores **esperados** (dato inválido) son un 400 con un mensaje útil y sin detalles internos: *"La cantidad debe ser un número entre 1 y 10"*.
- **Nunca** el modo depuración en producción (`DEBUG=False`, `app.run(debug=False)`, `NODE_ENV=production`).
- Las páginas de error por defecto del servidor web también se personalizan (no deben mostrar la versión).

## 🧪 Pruébalo tú

1. Envía una cantidad que no es un número y mira qué cuenta el servidor.
2. Corrige el manejador de errores que la devolvió.

## Idea clave

Al usuario, un mensaje genérico con un código para soporte. Al registro, todo el detalle. Nunca al revés.
''',
    questions=[
        mc('¿Por qué le sirve a un atacante ver la versión exacta del framework en un error?',
           'Puede buscar vulnerabilidades conocidas de esa versión y preparar un ataque específico, sin tener que adivinar.',
           'Para buscar fallas conocidas de esa versión',
           'Para saber cuántos usuarios tiene el sitio',
           'Para cambiar el idioma de la aplicación',
           'No le sirve: las versiones son públicas',
           correct_at=0),
        mc('¿Qué debe ver el usuario cuando ocurre un error inesperado en el servidor?',
           'Un mensaje genérico con un código de referencia (request id) para reportarlo a soporte. El detalle técnico va al registro.',
           'Un mensaje genérico con un código',
           'La traza completa para que pueda reportarla',
           'Nada: la página debe quedar en blanco',
           'La consulta SQL que falló',
           correct_at=2),
        mc('El usuario envía "diez" en un campo que espera un número. ¿Cómo debe responder la API?',
           'Es un error esperado de validación: un 400 con un mensaje útil ("la cantidad debe ser un número entre 1 y 10") y sin detalles internos.',
           'Con un 400 y un mensaje útil',
           'Con un 500 y la traza completa',
           'Con un 200 y la cantidad en cero',
           'Cerrando la conexión sin responder',
           correct_at=1),
        mc('¿Por qué el modo depuración nunca debe estar activo en producción?',
           'Muestra trazas y variables internas a cualquiera, y en algunos frameworks incluye una consola que permite ejecutar código desde el navegador.',
           'Expone trazas y a veces una consola',
           'Hace que la aplicación consuma menos memoria',
           'Impide que se registren los errores',
           'Obliga a los usuarios a iniciar sesión dos veces',
           correct_at=3),
        mc('¿Para qué se muestra un request id en el mensaje de error?',
           'Para que el usuario lo reporte a soporte y el equipo encuentre en el registro el error exacto, sin mostrarle al usuario ningún detalle interno.',
           'Para que soporte halle el error',
           'Para que el usuario pueda reintentar más rápido',
           'Para cifrar la respuesta de error',
           'Para identificar al atacante automáticamente',
           correct_at=0),
        act('Envía una cantidad que no es un número y mira qué cuenta el servidor.',
            'Con "cantidad": "diez" la API responde 500 con la traza completa: rutas internas, versión de Flask y psycopg, y la cadena de conexión con el host y el usuario de la base de datos.',
            Activity(
                type='http',
                title='Diez, en letras',
                instructions=(
                    'Envía la inscripción tal como está para ver una respuesta normal.\n\n'
                    'Luego cambia `cantidad` por un texto que no sea un número, por ejemplo `"diez"`, y lee la respuesta con atención.'
                ),
                success='El servidor contó su ruta de instalación, las versiones de Flask y psycopg, y el host y el usuario de la base. Todo eso, por escribir "diez".',
                hint='El cuerpo puede quedar así: {"curso": "redes", "cantidad": "diez"}',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/inscripciones',
                    'headers': {'Cookie': 'sesion=ana', 'Content-Type': 'application/json'},
                    'body': '{"curso": "redes", "cantidad": 1}'}, 'methods': ['POST']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/api/inscripciones', 'bodyRegex': r'"cantidad"\s*:\s*("[^"0-9]*[A-Za-zÀ-ÿ][^"]*"|true|false|null|\[|\{)'},
                         'response': {'status': 500, 'headers': {'Content-Type': 'text/plain; charset=utf-8'}, 'body': TRAZA},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/api/inscripciones'},
                         'response': {'status': 201, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"inscripcion":5521,"curso":"redes","cantidad":1,"estado":"pendiente_de_pago"}'},
                         'feedback': 'Inscripción normal. Ahora pon en cantidad algo que no sea un número.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Corrige el manejador de errores que devolvió la traza.',
            'Las líneas 6 y 7 devuelven al usuario el mensaje de la excepción y la traza completa. La corrección es responder un mensaje genérico con el request id y dejar el detalle solo en el registro, que la línea 4 ya hace.',
            Activity(
                type='code_review',
                title='El manejador que cuenta todo',
                instructions='Este es el manejador global de errores del Campus. El registro (línea 4) está bien. **Haz clic en la línea** que manda la traza al usuario y elige el arreglo.',
                success='Exacto: la traza viaja en la respuesta. Con jsonify(error="Ocurrió un error inesperado", request_id=request_id), el usuario tiene un código para soporte y el detalle queda solo en el registro.',
                hint='Busca qué campos lleva la respuesta JSON.',
                config={'language': 'python', 'code': MANEJADOR_CODIGO, 'fixes': [
                    {'id': 'generico', 'text': 'Responder solo un mensaje genérico y el request_id; la traza queda en el registro'},
                    {'id': 'recortar', 'text': 'Enviar solo las primeras 3 líneas de la traza'},
                    {'id': 'b64', 'text': 'Codificar la traza en base64 antes de enviarla'},
                    {'id': 'quitar_log', 'text': 'Quitar el log.exception para no duplicar la información'},
                ]},
                solution={'line': 7, 'fix': 'generico',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue enviando detalles internos al usuario (o borra el registro que sí hace falta). Busca el que responde genérico.'},
            )),
    ],
)

MODULO_1 = Module(
    slug='fail-open-vs-fail-closed-y-errores',
    title='Excepciones y mensajes de error',
    description='Qué agrupa A10, las formas de manejar mal un error (no manejarlo, tragárselo, fallar abierto, contar de más) y cómo separar lo que ve el usuario de lo que va al registro.',
    labs=[QUE_ES, MENSAJES],
)
