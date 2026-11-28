from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A10 · Módulo 2 — Recursos y estados a medias
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

CORREO_CODIGO = '''import requests

def enviar_certificado(estudiante):
    pdf = generar_pdf(estudiante)
    respuesta = requests.post(
        "https://correo-externo.co/api/enviar",
        files={"adjunto": pdf},
        data={"para": estudiante.correo},
    )
    respuesta.raise_for_status()'''

RECURSOS = Lab(
    slug='agotamiento-de-recursos-y-condiciones-de-carrera',
    title='Agotamiento de recursos: límites y tiempos de espera',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué recursos de un servidor se pueden agotar (memoria, CPU, conexiones, disco), cómo una sola petición sin límites puede tumbar el servicio para todos, y qué límites y tiempos de espera ponerle a cada cosa.

## El escenario

El reporte de notas del Campus tiene un parámetro `limite` para la paginación. La interfaz siempre manda 50. Nadie revisó qué pasa con un millón.

## Lo que se puede agotar

| Recurso | Cómo se agota |
|---|---|
| **Memoria** | Una consulta sin límite que trae un millón de filas; un JSON de 500 MB; un ZIP que se expande a 10 GB (*zip bomb*) |
| **CPU** | Una expresión regular con retroceso catastrófico (**ReDoS**) frente a un texto armado a propósito |
| **Conexiones** | Llamadas a servicios externos **sin tiempo de espera** que se quedan colgadas y ocupan el pool |
| **Disco** | Subidas de archivos sin tamaño máximo; registros que nunca se rotan |

Cuando un recurso compartido se agota, el problema no es de una petición: **todos** los usuarios se quedan sin servicio. Por eso esto es una condición excepcional con consecuencias de seguridad (disponibilidad).

## Límites para todo lo que entra

- **Paginación** con máximo en el servidor: `limite = min(limite, 100)`.
- **Tamaño máximo** del cuerpo de la petición y de los archivos (y del contenido descomprimido).
- **Longitud máxima** de los textos antes de pasarlos por una expresión regular, y expresiones sin anidamientos peligrosos (o motores lineales como RE2).
- **Límite de peticiones** por usuario y por IP.

## Tiempos de espera para todo lo que sale

Una llamada a un servicio externo **sin timeout** puede esperar para siempre. Si ese servicio se pone lento, cada petición del Campus se queda colgada esperando hasta agotar las conexiones. Se pone un tiempo de espera **explícito** a cada llamada de red y a cada consulta, y un **cortacircuitos** (*circuit breaker*) deja de llamar a un servicio que está fallando para no hundirse con él.

Las condiciones de carrera, otra forma de que lo concurrente salga mal, las viste en A06.

## 🧪 Pruébalo tú

1. Pide el reporte de notas con un límite que la interfaz nunca enviaría.
2. Encuentra la llamada que puede dejar colgado al servidor y elige la corrección.

## Idea clave

Todo lo que entra tiene un máximo y todo lo que sale tiene un tiempo de espera. Si no, una sola petición decide la disponibilidad de todos.
''',
    questions=[
        mc('¿Por qué una sola petición sin límites puede afectar a todos los usuarios?',
           'Porque consume recursos compartidos (memoria, CPU, conexiones). Cuando se agotan, el servicio deja de responder para todos, no solo para esa petición.',
           'Porque agota recursos que comparten todos los usuarios',
           'Porque cierra la sesión de todos los usuarios',
           'Porque borra la base de datos del servidor',
           'Porque cambia la contraseña del administrador',
           correct_at=0),
        mc('¿Qué es ReDoS?',
           'Una denegación de servicio con expresiones regulares: un texto armado a propósito hace que una regex con retroceso catastrófico consuma la CPU durante segundos o minutos.',
           'Una regex que se vuelve lentísima con un texto armado',
           'Un ataque que borra los registros del servidor',
           'Un error de red al resolver dominios',
           'Una forma de cifrar las expresiones regulares',
           correct_at=2),
        mc('¿Qué riesgo tiene llamar a un servicio externo sin tiempo de espera?',
           'Si el servicio se pone lento, cada petición se queda esperando indefinidamente y ocupa una conexión, hasta que el servidor se queda sin conexiones para nadie.',
           'Que las peticiones se queden colgadas y agoten las conexiones',
           'Que el servicio externo reciba datos cifrados',
           'Que la respuesta llegue más rápido de lo normal',
           'Ninguno: el sistema operativo corta solo a los 2 segundos',
           correct_at=1),
        mc('¿Qué hace un cortacircuitos (circuit breaker)?',
           'Cuando un servicio externo falla repetidamente, deja de llamarlo por un tiempo y responde de inmediato con un error controlado, para no hundirse con él.',
           'Deja de llamar a un servicio que está fallando',
           'Apaga el servidor cuando hay mucho tráfico',
           'Corta la electricidad del centro de datos',
           'Reinicia la base de datos cada hora',
           correct_at=3),
        mc('¿Por qué hay que limitar también el tamaño descomprimido de un archivo ZIP subido?',
           'Una zip bomb ocupa pocos kilobytes comprimida pero se expande a gigabytes: el límite del archivo subido no basta si no se controla lo que sale al descomprimir.',
           'Porque puede expandirse a gigabytes',
           'Porque los ZIP siempre traen virus',
           'Porque los navegadores no saben subir ZIP',
           'Porque así el archivo carga más rápido',
           correct_at=0),
        act('Pide el reporte de notas del Campus con un límite que la interfaz nunca enviaría.',
            'Con limite=1000000 el servidor intenta traer un millón de filas: tarda más de 40 segundos y usa más de 2 GB de memoria. Unas pocas peticiones así dejan el servicio sin recursos.',
            Activity(
                type='http',
                title='Un millón de filas, por favor',
                instructions=(
                    'Envía la petición tal como está: el reporte de notas con 50 filas.\n\n'
                    'Luego cambia `limite` por un número enorme (por ejemplo `1000000`) y mira el tiempo y la memoria que reporta la respuesta.'
                ),
                success='Más de 40 segundos y 2 GB por una sola petición. Diez de estas al mismo tiempo dejan al Campus sin memoria para nadie. Falta un máximo en el servidor.',
                hint='Cambia la ruta a /api/reportes/notas?curso=12&limite=1000000',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/api/reportes/notas?curso=12&limite=50',
                    'headers': {'Cookie': 'sesion=docente-lucia'}, 'body': ''}, 'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'pathRegex': r'^/api/reportes/notas\?.*limite=0*[1-9]\d{4,}'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json', 'X-Tiempo-Respuesta': '41.87s'},
                                      'body': '{"filas":1000000,"tiempo_ms":41870,"memoria_mb":2140,"aviso":"el servidor respondió lento a las demás peticiones durante la consulta"}'},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'^/api/reportes/notas\?.*limite=0*[1-9]\d{2,3}(&|$)'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json', 'X-Tiempo-Respuesta': '0.61s'},
                                      'body': '{"filas":600,"tiempo_ms":610,"memoria_mb":18}'},
                         'feedback': 'El servidor aceptó un límite más alto que el de la interfaz, sin quejarse. Prueba con uno mucho más grande.'},
                        {'when': {'method': 'GET', 'pathRegex': r'^/api/reportes/notas'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json', 'X-Tiempo-Respuesta': '0.08s'},
                                      'body': '{"filas":50,"tiempo_ms":80,"memoria_mb":4}'},
                         'feedback': 'Reporte normal: 50 filas en 80 ms. ¿Y si pides muchas más?'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Encuentra la llamada que puede dejar colgado al servidor y elige la corrección.',
            'La línea 5 llama al servicio de correo externo sin timeout: si ese servicio se pone lento, cada envío de certificado se queda esperando y ocupa una conexión. La corrección es un tiempo de espera explícito y manejar el error.',
            Activity(
                type='code_review',
                title='Esperar para siempre',
                instructions='Esta función envía el certificado por un servicio de correo externo. **Haz clic en la línea** que puede dejar el proceso esperando indefinidamente y elige el arreglo.',
                success='Exacto: requests no tiene tiempo de espera por defecto. Con timeout=(3, 15) y el envío en una cola con reintentos, un proveedor lento ya no congela al Campus.',
                hint='Busca la llamada de red y revisa qué parámetros le faltan.',
                config={'language': 'python', 'code': CORREO_CODIGO, 'fixes': [
                    {'id': 'timeout', 'text': 'Agregar timeout=(3, 15) a requests.post y manejar el error (mejor aún, enviar desde una cola con reintentos)'},
                    {'id': 'raise', 'text': 'Quitar raise_for_status() para que nunca falle'},
                    {'id': 'pdf', 'text': 'Generar el PDF después de enviar el correo'},
                    {'id': 'http', 'text': 'Usar http:// en vez de https:// para que la conexión sea más rápida'},
                ]},
                solution={'line': 5, 'fix': 'timeout',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo no evita que la llamada espere para siempre. Busca el que le pone un límite de tiempo.'},
            )),
    ],
)

INSCRIBIR_CODIGO = '''def inscribir(estudiante, curso):
    cobro = pasarela.cobrar(curso.precio, estudiante.token_tarjeta)
    db.execute(
        "INSERT INTO inscripciones (estudiante_id, curso_id, cobro_id) VALUES (%s, %s, %s)",
        (estudiante.id, curso.id, cobro.id),
    )
    db.commit()
    return cobro'''

TRANSACCIONES = Lab(
    slug='transacciones-y-estados-a-medias',
    title='Transacciones y estados a medias',
    content=r'''
## Objetivo

Al terminar sabrás por qué una operación de varios pasos que falla en la mitad puede dejar el sistema en un estado inconsistente (cobrado pero sin inscribir, puntos que desaparecen), y cómo evitarlo con transacciones, idempotencia, compensaciones y limpieza de recursos.

## El escenario

Soporte recibe tres correos el mismo día: *"Me cobraron el curso pero no aparezco inscrito"*. En los tres casos, la pasarela sí cobró. La base de datos falló justo después.

## El problema de la mitad

Inscribirse son varios pasos: cobrar, crear la inscripción, enviar el correo. Si el paso 2 falla después de que el paso 1 se completó, el sistema queda **a medias**: el dinero salió y la inscripción no existe. Ningún atacante hizo nada, pero el resultado es igual de grave (y un atacante podría provocarlo a propósito, por ejemplo con datos que hacen fallar el segundo paso).

## Dentro de la base: transacciones

Si todos los pasos son en la misma base de datos, se agrupan en una **transacción**: o se aplican todos, o ninguno.

```python
with conexion.transaction():
    restar_puntos(origen, 100)
    sumar_puntos(destino, 100)
# si algo falla adentro, la base deshace todo (ROLLBACK)
```

## Con servicios externos: diseñar el orden

Un cobro en la pasarela no se puede "deshacer" con un `ROLLBACK`. Ahí se diseña el orden y la recuperación:

1. **Primero lo que se puede deshacer**: crear la inscripción en estado `pendiente` y confirmarla en la base.
2. **Cobrar con una clave de idempotencia** ligada a esa inscripción: si se reintenta, la pasarela no cobra dos veces.
3. **Confirmar**: pasar la inscripción a `pagada`.
4. Si algo falla, el sistema queda en un **estado conocido** (`pendiente` o `cobro_fallido`) y un proceso lo **reconcilia** o **compensa** (reembolsa).

## Limpiar siempre

Archivos temporales, bloqueos, conexiones: se liberan en un `finally` (o con `with`), haya error o no. Un bloqueo que nunca se libera tras una excepción es una denegación de servicio esperando a ocurrir.

## 🧪 Pruébalo tú

1. Cruza los cobros de la pasarela con las inscripciones y encuentra el cobro huérfano.
2. Encuentra en el código el orden que deja cobros sin inscripción.

## Idea clave

Una operación de varios pasos debe poder fallar en cualquier punto y dejar un estado conocido: transacción si todo es local, orden e idempotencia si hay terceros, y limpieza siempre.
''',
    questions=[
        mc('¿Qué garantiza una transacción de base de datos?',
           'Que el grupo de cambios se aplique completo o no se aplique nada: si algo falla, la base deshace lo hecho (ROLLBACK).',
           'Que se aplique todo o nada',
           'Que los cambios se cifren automáticamente',
           'Que la consulta sea más rápida',
           'Que nadie pueda leer la tabla',
           correct_at=0),
        mc('¿Por qué no basta una transacción cuando uno de los pasos es un cobro en la pasarela?',
           'El cobro ocurre en un sistema externo: un ROLLBACK de la base no lo deshace. Hay que diseñar el orden, la idempotencia y la compensación (reembolso).',
           'Porque el ROLLBACK de la base no deshace el cobro externo',
           'Porque las pasarelas no aceptan transacciones de más de un peso',
           'Porque las transacciones no existen en PostgreSQL',
           'Porque el cobro siempre funciona a la primera',
           correct_at=2),
        mc('¿Para qué sirve una clave de idempotencia al cobrar?',
           'Si el cobro se reintenta (por un timeout, por ejemplo) con la misma clave, la pasarela reconoce que es el mismo y no cobra dos veces.',
           'Para que un reintento no cobre dos veces',
           'Para cifrar los datos de la tarjeta',
           'Para que el cobro sea más rápido',
           'Para saltarse la verificación del banco',
           correct_at=1),
        mc('¿Por qué se liberan los bloqueos y archivos temporales en un finally?',
           'Porque finally se ejecuta haya error o no. Un bloqueo que queda tomado tras una excepción deja a las siguientes peticiones esperando para siempre.',
           'Porque se ejecuta haya error o no',
           'Porque así el código se ve más ordenado',
           'Porque finally es más rápido que except',
           'Porque los archivos temporales son secretos',
           correct_at=3),
        mc('Si una inscripción queda en estado "pendiente" porque algo falló, ¿qué debe pasar?',
           'Un proceso de reconciliación la revisa: si el cobro sí ocurrió la confirma, si no la cancela, y si quedó cobrada sin servicio, reembolsa.',
           'Se revisa y se reconcilia',
           'Se borra sin revisar nada',
           'Se deja así para siempre',
           'Se le cobra al estudiante otra vez',
           correct_at=0),
        act('Cruza los cobros de la pasarela con las inscripciones y escribe el cobro huérfano.',
            'El cobro ch_51Lx9 de diego fue aprobado por la pasarela, pero la inscripción no se creó porque la base dio un error de tiempo de espera justo después. Es un cobro sin servicio: hay que reconciliarlo.',
            Activity(
                type='log',
                title='Cobrado, pero no inscrito',
                instructions='Este registro cruza los cobros de la pasarela con las inscripciones del Campus. Escribe el **id del cobro** que quedó aprobado sin inscripción.',
                success='ch_51Lx9: la pasarela cobró y la base falló justo después. Con el orden correcto (inscripción pendiente primero), este caso quedaría como pendiente y se reconciliaría solo.',
                hint='Busca un cobro aprobado cuya columna de inscripción no muestra un id.',
                config={'columns': ['Hora', 'Cobro', 'Estudiante', 'Valor', 'Cobro en pasarela', 'Inscripción'],
                        'rows': [
                            ['09:02:10', 'ch_51Kq2', 'ana', '$45.000', 'aprobado', 'i-5520'],
                            ['09:15:33', 'ch_51Kz7', 'bruno', '$45.000', 'rechazado', '—'],
                            ['10:41:05', 'ch_51Lx9', 'diego', '$45.000', 'aprobado', 'error: timeout de la base'],
                            ['10:41:50', 'ch_51Ly1', 'elena', '$45.000', 'aprobado', 'i-5522'],
                            ['11:20:18', 'ch_51Mb4', 'fabio', '$60.000', 'aprobado', 'i-5523'],
                        ],
                        'answerLabel': 'Cobro sin inscripción'},
                solution={'answer': 'ch_51Lx9', 'mode': 'ci'},
            )),
        act('Encuentra en el código el orden que deja cobros sin inscripción y elige la corrección.',
            'La línea 2 cobra antes de que exista cualquier registro de la inscripción: si el INSERT falla, el dinero ya salió y no queda rastro. La corrección es crear primero la inscripción pendiente, cobrar con clave de idempotencia y luego confirmar.',
            Activity(
                type='code_review',
                title='Cobrar primero, preguntar después',
                instructions='Esta es la función que dejó a diego cobrado y sin inscripción. **Haz clic en la línea** que hace irreversible la operación demasiado pronto y elige el arreglo.',
                success='Exacto: el cobro va primero y no hay nada que lo respalde si el INSERT falla. Con la inscripción "pendiente" creada antes y el cobro con clave de idempotencia, un fallo deja un estado que se puede reconciliar.',
                hint='¿Qué paso no se puede deshacer, y en qué orden está?',
                config={'language': 'python', 'code': INSCRIBIR_CODIGO, 'fixes': [
                    {'id': 'orden', 'text': 'Crear primero la inscripción "pendiente", cobrar con una clave de idempotencia ligada a ella y luego marcarla "pagada"'},
                    {'id': 'try', 'text': 'Envolver todo en try/except y registrar el error'},
                    {'id': 'commit', 'text': 'Hacer db.commit() dos veces para asegurar el guardado'},
                    {'id': 'reintento', 'text': 'Si el INSERT falla, volver a cobrar y reintentar'},
                ]},
                solution={'line': 2, 'fix': 'orden',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja el cobro sin respaldo (o, peor, cobra dos veces). Busca el que cambia el orden y evita los cobros dobles.'},
            )),
    ],
)

MODULO_2 = Module(
    slug='recursos-condiciones-de-carrera-y-un-caso-real',
    title='Recursos y estados a medias',
    description='Límites y tiempos de espera para que una petición no agote los recursos de todos; y transacciones, idempotencia y compensaciones para que un fallo no deje cobros sin servicio.',
    labs=[RECURSOS, TRANSACCIONES],
)
