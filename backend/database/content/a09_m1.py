from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A09 · Módulo 1 — Qué registrar y cómo
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

QUE_REGISTRAR = Lab(
    slug='que-se-debe-registrar',
    title='Qué registrar: eventos que cuentan la historia',
    content=r'''
## Objetivo

Al terminar sabrás qué eventos de seguridad debe registrar una aplicación, qué datos lleva cada registro para que sirva en una investigación y para qué sirve un **identificador de correlación**. Es la base de **A09 del OWASP Top 10:2025**: fallos de registro y alertas.

## El escenario

Un lunes, una docente reporta que una nota cambió durante el fin de semana y ella no la cambió. El equipo del Campus abre los registros… y solo encuentra `INFO Nota actualizada`. Sin quién, sin cuándo exacto, sin desde dónde.

## Por qué importa

Sin registros útiles no se puede **detectar** un ataque mientras ocurre, ni **investigar** después qué pasó, ni **probar** quién hizo qué. Los informes de incidentes repiten lo mismo año tras año: los ataques que más daño hacen son los que pasan meses sin que nadie los vea.

## Qué eventos registrar

| Tipo | Ejemplos |
|---|---|
| Autenticación | Inicios de sesión exitosos y fallidos, cierre de sesión, cambios de contraseña y de MFA |
| Autorización | Accesos **denegados** (403), intentos de entrar a recursos ajenos |
| Cambios importantes | Notas, roles, permisos, configuración, datos personales |
| Validación | Entradas rechazadas por sospechosas (una comilla en un id numérico) |
| Errores del sistema | Excepciones, servicios caídos, tiempos de espera |
| Administración | Todo lo que haga un administrador |

Se registran **los éxitos y los fallos**: un solo inicio de sesión exitoso después de mil fallidos es la parte más importante de la historia.

## Qué lleva cada registro

**Cuándo** (fecha y hora en UTC), **quién** (usuario o servicio), **desde dónde** (IP, dispositivo), **qué** (la acción y el recurso), **resultado** (éxito o fallo) y un **identificador de correlación**.

## El identificador de correlación

Una petición pasa por varios servicios: la API, el servicio de notas, la base de datos. Si cada uno registra por su cuenta, no hay forma de unir las piezas. El **request id** se genera al entrar la petición y viaja con ella; cada servicio lo incluye en sus registros. Con un solo filtro se ve el recorrido completo.

## 🧪 Pruébalo tú

1. Decide qué eventos del Campus vale la pena registrar.
2. Sigue un identificador de correlación para descubrir quién cambió la nota.

## Idea clave

Un buen registro responde quién, qué, cuándo, desde dónde y con qué resultado, y se puede unir con los demás por un identificador común.
''',
    questions=[
        mc('¿Por qué se registran también los inicios de sesión exitosos, no solo los fallidos?',
           'Un éxito después de muchos fallos, o desde un lugar nuevo, es justamente la señal de que un ataque funcionó. Sin los éxitos, la historia queda incompleta.',
           'Porque un éxito tras fallos delata el ataque',
           'Porque los fallidos no se pueden registrar por ley',
           'Porque así los registros ocupan menos espacio',
           'Porque los exitosos siempre son ataques',
           correct_at=1),
        mc('¿En qué zona horaria conviene guardar la fecha de los registros?',
           'En UTC: así se pueden comparar registros de servidores en distintos lugares sin errores de conversión ni de cambios de horario.',
           'En UTC, igual en todos los servidores',
           'En la hora local de cada servidor',
           'En la hora del navegador del usuario',
           'No hace falta guardar la fecha',
           correct_at=0),
        mc('¿Para qué sirve un identificador de correlación (request id)?',
           'Viaja con la petición por todos los servicios y cada uno lo registra: con un solo filtro se ve el recorrido completo de esa petición.',
           'Para unir los registros de una petición',
           'Para cifrar los registros antes de guardarlos',
           'Para identificar al usuario sin pedirle contraseña',
           'Para que los registros se borren solos',
           correct_at=3),
        mc('¿Por qué conviene registrar los accesos denegados (403)?',
           'Muchos intentos de entrar a recursos ajenos suelen ser alguien probando los límites del control de acceso: es una señal temprana de ataque.',
           'Porque revelan a alguien probando el control de acceso',
           'Porque los 403 siempre son errores del servidor',
           'Porque así el usuario obtiene el acceso',
           'Porque la ley obliga a mostrarlos en pantalla',
           correct_at=2),
        mc('El registro dice solo "INFO Nota actualizada". ¿Qué le falta?',
           'Le falta todo lo que sirve para investigar: quién, sobre qué nota, valor anterior y nuevo, cuándo exacto, desde dónde y con qué resultado.',
           'Quién, qué, cuándo, desde dónde y resultado',
           'Solo le falta estar en mayúsculas',
           'Le falta el color del nivel de registro en la consola',
           'No le falta nada: es suficiente',
           correct_at=0),
        act('Decide qué eventos del Campus vale la pena registrar como eventos de seguridad.',
            'Se registran autenticación, autorización denegada, cambios importantes, administración y entradas sospechosas. No aportan los eventos sin valor de seguridad, como cargar una hoja de estilos o mover el ratón.',
            Activity(
                type='classify',
                title='¿Esto va al registro?',
                instructions='El equipo del Campus está definiendo qué registrar. Clasifica cada evento: ¿se registra como **evento de seguridad** o **no hace falta**?',
                success='Bien. Registrar todo es tan malo como no registrar nada: el ruido esconde lo importante.',
                hint='Pregúntate: si hubiera un incidente, ¿este evento ayudaría a saber qué pasó?',
                config={'buckets': [
                    {'id': 'si', 'label': 'Se registra'},
                    {'id': 'no', 'label': 'No hace falta'},
                ], 'items': [
                    {'id': 'a', 'text': 'Un inicio de sesión fallido'},
                    {'id': 'b', 'text': 'Un docente cambia el rol de un estudiante a monitor'},
                    {'id': 'c', 'text': 'El navegador descarga la hoja de estilos campus.css'},
                    {'id': 'd', 'text': 'Un estudiante recibe 403 al pedir las notas de otro curso'},
                    {'id': 'e', 'text': 'Un usuario pasa el ratón por el menú de cursos'},
                    {'id': 'f', 'text': 'Un id numérico llega con una comilla y se rechaza'},
                ]},
                solution={'answers': {'a': 'si', 'b': 'si', 'c': 'no', 'd': 'si', 'e': 'no', 'f': 'si'}},
            )),
        act('Sigue el identificador de correlación y escribe el usuario que cambió la nota.',
            'El servicio de notas registró el cambio con el request id req-7f3a91, y la API registró esa misma petición con el usuario hugo. Sin el identificador, las dos líneas no se podían unir.',
            Activity(
                type='log',
                title='¿Quién cambió la nota?',
                instructions=(
                    'Estos son registros de la API y del servicio de notas del sábado. La nota de **Elena** en Redes cambió de 3,2 a 4,5.\n\n'
                    'Encuentra el **request id** de ese cambio en el servicio de notas y úsalo para saber **qué usuario** hizo la petición.'
                ),
                success='Fue hugo: el servicio de notas y la API comparten el request id req-7f3a91. Con el identificador de correlación, dos registros sueltos cuentan una historia.',
                hint='Filtra la columna Servicio por notas, toma el request id del cambio de Elena y búscalo en las filas de la API.',
                config={'columns': ['Hora (UTC)', 'Servicio', 'Request id', 'Usuario', 'Evento'],
                        'rows': [
                            ['2026-11-21 22:14:02', 'api', 'req-3c10de', 'ana', 'GET /api/cursos'],
                            ['2026-11-21 22:15:40', 'api', 'req-7f3a91', 'hugo', 'PATCH /api/notas/8812'],
                            ['2026-11-21 22:15:40', 'notas', 'req-7f3a91', 'servicio-api', 'nota 8812 (Elena, Redes): 3.2 → 4.5'],
                            ['2026-11-21 22:16:05', 'api', 'req-9b22f0', 'lucia.mora', 'PATCH /api/notas/8790'],
                            ['2026-11-21 22:16:05', 'notas', 'req-9b22f0', 'servicio-api', 'nota 8790 (Bruno, Redes): 4.0 → 4.1'],
                            ['2026-11-21 22:18:31', 'api', 'req-a40c77', 'hugo', 'GET /api/mi-perfil'],
                        ],
                        'answerLabel': 'Usuario que cambió la nota de Elena'},
                solution={'answer': 'hugo', 'mode': 'ci'},
            )),
    ],
)

LOGIN_LOG_CODIGO = '''import logging
log = logging.getLogger("campus.auth")

def iniciar_sesion(usuario: str, clave: str, ip: str):
    if not verificar(usuario, clave):
        log.warning(f"Login fallido usuario={usuario} clave={clave} ip={ip}")
        raise Credenciales()
    sesion = crear_sesion(usuario)
    log.info(f"Login exitoso usuario={usuario} ip={ip}")
    return sesion'''

SENSIBLES = Lab(
    slug='datos-sensibles-y-formato-de-logs',
    title='Datos sensibles y formato de los registros',
    content=r'''
## Objetivo

Al terminar sabrás qué datos nunca deben ir en un registro, cómo enmascarar los que sí hacen falta, por qué los registros **estructurados** (JSON) son mejores que el texto libre y cuánto tiempo conservarlos.

## El escenario

Revisando los registros del login del Campus, alguien encuentra miles de líneas así: `Login fallido usuario=ana clave=Camp0s2026!`. Muchas son contraseñas reales mal escritas por una letra.

## Los registros también se filtran

Los registros se copian a otros sistemas, los leen más personas que la base de datos y se guardan por más tiempo. Por eso son un objetivo: un registro con datos sensibles es **una base de datos sin protección**.

## Lo que nunca va en un registro

- **Contraseñas**, aunque estén equivocadas (suelen estar a una letra de la correcta).
- **Tokens** de sesión, de API, de recuperación; cabeceras `Authorization` y cookies completas.
- **Claves** y secretos de cualquier tipo.
- Números de **tarjeta** completos y códigos CVV.
- Datos personales sensibles que no hagan falta (salud, documento completo).

## Enmascarar lo necesario

| Dato | Cómo registrarlo |
|---|---|
| Correo | `a***@campus.edu.co` o un identificador interno |
| Documento | Últimos 4 dígitos |
| Token | Sus primeros 6 caracteres o un hash, para correlacionar sin poder usarlo |
| Tarjeta | Últimos 4 dígitos |

En Colombia, la **Ley 1581 de 2012** (protección de datos personales) aplica también a los registros: solo se guarda lo necesario y por el tiempo necesario.

## Registros estructurados

```json
{"ts":"2026-11-28T15:02:11Z","nivel":"warning","evento":"login_fallido",
 "usuario":"ana","ip":"181.49.10.3","request_id":"req-3c10de"}
```

Frente al texto libre, un registro en JSON se puede **filtrar y agregar** sin expresiones regulares frágiles, cada campo tiene un nombre fijo, y es más difícil de falsificar (lo verás en el lab de inyección en logs).

## Niveles y retención

- **Niveles**: `debug` (solo en desarrollo), `info`, `warning`, `error`. En producción, nada de `debug` con datos de las peticiones.
- **Retención**: definida por escrito; por ejemplo 90 días a mano y un año archivados para investigar. Después se borran.

## 🧪 Pruébalo tú

1. Encuentra la línea del login que guarda lo que nunca debe guardarse.
2. Decide cómo se registra cada dato del Campus.

## Idea clave

Un registro útil no necesita secretos. Nada de contraseñas ni tokens, lo personal enmascarado, todo en campos estructurados y con fecha de borrado.
''',
    questions=[
        mc('¿Por qué no se registran ni siquiera las contraseñas equivocadas?',
           'Suelen estar a una letra de la correcta, o ser la contraseña de otro sitio. Un registro con ellas es una lista de claves casi válidas.',
           'Porque suelen estar a una letra de la correcta',
           'Porque ocupan mucho espacio en el disco',
           'Porque los registros no aceptan símbolos',
           'Porque se registran solo las correctas',
           correct_at=2),
        mc('¿Cómo conviene registrar un token de sesión para poder correlacionar eventos?',
           'Solo un prefijo corto o un hash: sirve para unir eventos de la misma sesión, pero no para usarlo y entrar a la cuenta.',
           'Con un prefijo corto o un hash, nunca completo',
           'Completo, para poder copiarlo si hace falta',
           'En base64, para que no se lea a simple vista',
           'No hace falta: los tokens no sirven para correlacionar',
           correct_at=0),
        mc('¿Qué ventaja tiene un registro estructurado en JSON frente a texto libre?',
           'Cada dato va en un campo con nombre fijo: se puede filtrar y agregar sin expresiones regulares frágiles, y es más difícil de falsificar.',
           'Se puede filtrar por campos con nombre fijo',
           'Ocupa menos espacio que el texto libre',
           'Se cifra automáticamente al escribirse',
           'Se puede leer sin ninguna herramienta',
           correct_at=1),
        mc('¿Qué nivel de registro no debe estar activo en producción con datos de las peticiones?',
           'debug: registra demasiado detalle (cuerpos, cabeceras, consultas) y suele terminar guardando datos sensibles.',
           'debug',
           'warning',
           'error',
           'info',
           correct_at=3),
        mc('¿Qué dice la Ley 1581 de 2012 que afecta a los registros?',
           'Los datos personales, también los de los registros, se guardan solo si son necesarios y por el tiempo necesario, con medidas para protegerlos.',
           'Guardar solo lo necesario, el tiempo necesario',
           'Que los registros se publiquen en el sitio web',
           'Que los registros se guarden para siempre',
           'Que los registros no pueden tener la IP',
           correct_at=0),
        act('Encuentra la línea del login que guarda lo que nunca debe guardarse y elige la corrección.',
            'La línea 6 registra la contraseña que escribió el usuario. La corrección es registrar el evento sin la clave (usuario, IP, motivo), idealmente como registro estructurado.',
            Activity(
                type='code_review',
                title='Lo que quedó en el registro',
                instructions='Este es el login del Campus. **Haz clic en la línea** que escribe en el registro algo que nunca debe guardarse y elige el arreglo.',
                success='Exacto: la clave escrita queda en texto plano en el registro. Con log.warning("login_fallido", extra={"usuario": usuario, "ip": ip}) el evento sirve igual y no expone nada.',
                hint='Busca qué variables se incluyen en el mensaje del login fallido.',
                config={'language': 'python', 'code': LOGIN_LOG_CODIGO, 'fixes': [
                    {'id': 'quitar', 'text': 'Registrar el evento sin la clave: usuario, IP y motivo en campos estructurados'},
                    {'id': 'b64', 'text': 'Registrar la clave codificada en base64'},
                    {'id': 'nivel', 'text': 'Cambiar log.warning por log.debug para que no se vea'},
                    {'id': 'mitad', 'text': 'Registrar solo la primera mitad de la clave'},
                ]},
                solution={'line': 6, 'fix': 'quitar',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue guardando la clave (o parte de ella). Busca el que la deja por fuera.'},
            )),
        act('Decide cómo se registra cada dato del Campus.',
            'Se registran completos los datos sin riesgo (ids internos, IP, request id); se enmascaran los personales que ayudan a investigar (correo, documento, tarjeta); y nunca se registran contraseñas, tokens completos ni CVV.',
            Activity(
                type='classify',
                title='Completo, enmascarado o nunca',
                instructions='Para cada dato que podría aparecer en un registro del Campus, decide **cómo** debe guardarse.',
                success='Bien. Esa tabla va en la guía del equipo junto con la configuración del logger.',
                hint='Pregúntate: ¿sirve para investigar? ¿Alguien podría usarlo para entrar o para dañar a la persona?',
                config={'buckets': [
                    {'id': 'completo', 'label': 'Completo'},
                    {'id': 'mascara', 'label': 'Enmascarado'},
                    {'id': 'nunca', 'label': 'Nunca'},
                ], 'items': [
                    {'id': 'a', 'text': 'El request id de la petición'},
                    {'id': 'b', 'text': 'La contraseña escrita en un login fallido'},
                    {'id': 'c', 'text': 'El correo del estudiante'},
                    {'id': 'd', 'text': 'El token de sesión completo'},
                    {'id': 'e', 'text': 'La IP de origen de la petición'},
                    {'id': 'f', 'text': 'El número de documento de identidad'},
                    {'id': 'g', 'text': 'El código CVV de una tarjeta'},
                ]},
                solution={'answers': {'a': 'completo', 'b': 'nunca', 'c': 'mascara', 'd': 'nunca', 'e': 'completo', 'f': 'mascara', 'g': 'nunca'}},
            )),
    ],
)

MODULO_1 = Module(
    slug='por-que-importa-el-logging',
    title='Qué registrar y cómo',
    description='Los eventos que cuentan la historia de un incidente, los datos que lleva cada registro y el identificador de correlación; y lo que nunca debe quedar en un registro.',
    labs=[QUE_REGISTRAR, SENSIBLES],
)
