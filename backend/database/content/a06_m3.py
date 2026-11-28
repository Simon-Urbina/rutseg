from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A06 · Módulo 3 — Principios y ciclo de vida del diseño seguro
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

PERMISOS_CODIGO = '''def puede_ver_nota(usuario, nota_id: int) -> bool:
    try:
        return servicio_permisos.verificar(usuario.id, "ver_nota", nota_id, timeout=2)
    except TimeoutError:
        log.warning("El servicio de permisos no respondió a tiempo")
        return True
    except Exception as e:
        log.error("Error verificando permisos: %s", e)
        return False'''

FAIL_SECURE = Lab(
    slug='fail-secure-y-defensa-en-profundidad',
    title='Fallar de forma segura y defensa en profundidad',
    content=r'''
## Objetivo

Al terminar sabrás qué significa que un control **falle cerrado** (*fail closed*), por qué un control que falla abierto es un fallo de diseño, cómo se construye la **defensa en profundidad** y cómo se separan los datos de varias organizaciones (**inquilinos**).

## El escenario

Las notas del Campus pasan por un **servicio de permisos** aparte. Un viernes ese servicio se puso lento y, durante una hora, cualquier estudiante pudo ver las notas de todos. No hubo ataque: el diseño decidió qué hacer cuando el control no responde, y decidió mal.

## Fallar abierto o fallar cerrado

| Postura | Si el control falla… | Ejemplo |
|---|---|---|
| **Fail open** | Se permite la acción | Si permisos no responde, se muestra la nota |
| **Fail closed** | Se niega la acción | Si permisos no responde, se responde 503 y se reintenta |

Para controles de seguridad, OWASP recomienda **fallar cerrado**: un error, una excepción o un tiempo de espera **nunca** deben terminar en "permitido". Un atacante que logra provocar el error (saturando un servicio, enviando datos raros) no debe ganar acceso por eso.

Fallar cerrado también aplica a los mensajes: el error que ve el usuario es genérico; el detalle va al registro.

## Defensa en profundidad

Ningún control es perfecto, así que se ponen **varios, independientes**, para que la falla de uno no lo exponga todo:

- **Red**: solo la API llega a la base de datos.
- **Aplicación**: autenticación, autorización en cada endpoint, validación.
- **Datos**: cifrado por campo, usuario de base con mínimo privilegio, *Row Level Security*.
- **Detección**: registros y alertas que avisan cuando algo se sale de lo normal.

## Separar inquilinos

Si el Campus atiende a **varias universidades** en la misma base, cada consulta debe filtrar por la universidad del usuario. Hacerlo a mano en cada consulta falla tarde o temprano. Mejor por diseño: la universidad sale de la **sesión** (nunca de la URL) y la base lo impone con **Row Level Security** o con esquemas separados.

## 🧪 Pruébalo tú

1. Encuentra la línea que hizo fallar abierto al servicio de notas.
2. Clasifica cada comportamiento ante un error: ¿falla abierto o cerrado?

## Idea clave

Cuando un control falla, la respuesta segura es **no**. Y ningún control trabaja solo: varias capas independientes hacen que un error no lo abra todo.
''',
    questions=[
        mc('¿Qué hace un control de seguridad diseñado con "fail open" cuando falla?',
           'Permite la acción: si el control no responde o da error, deja pasar. Es peligroso porque un atacante puede provocar el error a propósito.',
           'Permite la acción aunque no pudo verificarla',
           'Niega la acción y registra el error',
           'Reinicia el servidor automáticamente',
           'Envía un correo al usuario afectado',
           correct_at=0),
        mc('¿Por qué conviene que los controles de seguridad fallen cerrados?',
           'Porque un error nunca termina en acceso: si un atacante satura el servicio o provoca una excepción, no gana nada por eso.',
           'Porque provocar un error no da acceso',
           'Porque así el sistema nunca tiene errores',
           'Porque así los usuarios no ven mensajes',
           'Porque así se ahorra memoria en el servidor',
           correct_at=2),
        mc('¿Qué logra la defensa en profundidad frente a un solo control muy fuerte?',
           'Con varias capas independientes, la falla o la evasión de una no expone todo: las demás siguen protegiendo.',
           'Que la falla de una capa no lo exponga todo',
           'Que el sistema sea más rápido',
           'Que no haga falta probar el código',
           'Que se pueda prescindir de los registros',
           correct_at=1),
        mc('En un Campus con varias universidades, ¿de dónde debe salir la universidad para filtrar los datos?',
           'De la sesión del usuario autenticado, y la base lo refuerza con Row Level Security. Un parámetro de la URL lo puede cambiar cualquiera.',
           'De la sesión, reforzada por la base de datos',
           'De un parámetro universidad_id en la URL',
           'De una cookie que el frontend escribe',
           'Del nombre del dominio que escribe el usuario',
           correct_at=3),
        mc('¿Qué debe ver el usuario cuando un control de seguridad falla?',
           'Un error genérico (por ejemplo, 503 "intenta de nuevo"). El detalle técnico va al registro, no a la pantalla.',
           'Un error genérico; el detalle va al registro',
           'El mensaje completo de la excepción',
           'La consulta SQL que se intentó ejecutar',
           'El contenido que pidió, por si acaso',
           correct_at=0),
        act('Encuentra la línea que hizo fallar abierto al servicio de notas y elige la corrección.',
            'La línea 6 devuelve True cuando el servicio de permisos no responde a tiempo: cualquier demora da acceso. La corrección es devolver False (y responder 503 para reintentar).',
            Activity(
                type='code_review',
                title='El viernes que se vieron todas las notas',
                instructions='Esta función decide si un usuario puede ver una nota. **Haz clic en la línea** que permitió ver las notas de todos y elige el arreglo.',
                success='Exacto: ante un TimeoutError la función decía "sí". Con return False (y un 503 al usuario), una demora del servicio ya no abre las notas.',
                hint='Mira qué devuelve cada except.',
                config={'language': 'python', 'code': PERMISOS_CODIGO, 'fixes': [
                    {'id': 'false', 'text': 'Devolver False en el TimeoutError y responder 503 para reintentar'},
                    {'id': 'timeout', 'text': 'Subir el timeout del servicio de permisos a 30 segundos'},
                    {'id': 'cache', 'text': 'Devolver True solo si el usuario inició sesión hoy'},
                    {'id': 'log', 'text': 'Cambiar log.warning por log.error en esa excepción'},
                ]},
                solution={'line': 6, 'fix': 'false',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue permitiendo el acceso cuando el control falla. Busca el que niega por defecto.'},
            )),
        act('Clasifica cada comportamiento ante un error: ¿falla abierto o cerrado?',
            'Falla cerrado lo que niega o detiene la acción cuando el control no puede decidir; falla abierto lo que la deja pasar.',
            Activity(
                type='classify',
                title='Cuando el control no responde',
                instructions='Cada tarjeta describe qué hace una parte del Campus cuando algo falla. Decide si **falla abierto** o **falla cerrado**.',
                success='Bien. En una revisión de diseño, la pregunta "¿y si esto falla?" se hace para cada control.',
                hint='Pregúntate: cuando el control no pudo verificar, ¿la acción ocurre o no?',
                config={'buckets': [
                    {'id': 'abierto', 'label': 'Falla abierto'},
                    {'id': 'cerrado', 'label': 'Falla cerrado'},
                ], 'items': [
                    {'id': 'a', 'text': 'Si no se puede validar la firma del token, se rechaza la petición con 401'},
                    {'id': 'b', 'text': 'Si el antivirus de archivos no responde, el archivo se sube igual'},
                    {'id': 'c', 'text': 'Si la pasarela de pagos da error, el pedido queda pendiente y no se envía'},
                    {'id': 'd', 'text': 'Si el servicio de límites de intentos se cae, el login deja de contar intentos'},
                    {'id': 'e', 'text': 'Si la lista de IP bloqueadas no carga, el firewall bloquea todo el tráfico entrante nuevo'},
                    {'id': 'f', 'text': 'Si falla la lectura del rol, el usuario queda con permisos de administrador por defecto'},
                ]},
                solution={'answers': {'a': 'cerrado', 'b': 'abierto', 'c': 'cerrado', 'd': 'abierto', 'e': 'cerrado', 'f': 'abierto'}},
            )),
    ],
)

SDL = Lab(
    slug='patrones-de-diseno-seguro-y-sdl',
    title='Diseño seguro en el ciclo de vida: requisitos, patrones y SAMM',
    content=r'''
## Objetivo

Al terminar sabrás dónde entra la seguridad en cada fase del desarrollo, qué son los **casos de mal uso**, por qué un **camino pavimentado** de componentes seguros evita fallos de diseño repetidos y para qué sirven ASVS y SAMM.

## El escenario

El Campus va a construir el **foro**. Esta vez el equipo quiere que la seguridad entre desde el principio, no en la revisión final.

## Seguridad en cada fase

| Fase | Qué se hace |
|---|---|
| **Requisitos** | Requisitos de seguridad explícitos (con **OWASP ASVS** como lista) y casos de mal uso |
| **Diseño** | Modelado de amenazas y uso de patrones probados |
| **Implementación** | Componentes del camino pavimentado, revisión de código, análisis estático |
| **Pruebas** | Pruebas de los casos de mal uso, pruebas dinámicas |
| **Despliegue y operación** | Configuración endurecida, registros, alertas, respuesta a incidentes |

## Casos de uso y casos de mal uso

Un **caso de uso** describe lo que el usuario legítimo quiere: *"Como estudiante, quiero publicar una pregunta en el foro."*

Un **caso de mal uso** describe lo que alguien podría hacer **en contra** del sistema: *"Como atacante, quiero publicar un mensaje con un script que robe la sesión de quien lo lea."* Cada caso de mal uso se vuelve un requisito y una prueba.

## Camino pavimentado (*paved road*)

En vez de que cada equipo resuelva autenticación, subida de archivos o sanitización de HTML por su cuenta, se ofrecen **componentes ya revisados** que hacen lo correcto por defecto: un módulo de sesión, un sanitizador de Markdown, un cliente HTTP que valida TLS. Usar el camino es más fácil que salirse de él, y un fallo se corrige en un solo lugar.

## Patrones de diseño seguro

- **Denegar por defecto**: lo que no está permitido explícitamente, está prohibido.
- **Mínimo privilegio** para usuarios, servicios y tokens.
- **Validar en el servidor** toda regla del negocio.
- **Separar** datos de distintos inquilinos y funciones de distinto nivel.
- **Fallar cerrado.**

## Medir la madurez: OWASP SAMM

**SAMM** (*Software Assurance Maturity Model*) evalúa qué tan madura es la seguridad de un equipo en cinco funciones (gobierno, diseño, implementación, verificación y operación) y ayuda a decidir qué mejorar primero. No es una lista de vulnerabilidades: es un mapa del proceso.

## 🧪 Pruébalo tú

1. Ordena las actividades de seguridad del foro según la fase en que van.
2. Distingue los casos de uso de los casos de mal uso.

## Idea clave

El diseño inseguro se previene con proceso: requisitos y casos de mal uso, modelado de amenazas, componentes seguros por defecto y una forma de medir si el equipo mejora.
''',
    questions=[
        mc('¿Qué es un caso de mal uso?',
           'Describe lo que alguien podría hacer en contra del sistema ("como atacante, quiero…"). Se convierte en un requisito de seguridad y en una prueba.',
           'Lo que alguien podría hacer en contra del sistema',
           'Un caso de uso que tiene errores de ortografía',
           'Una funcionalidad que nadie usa en producción',
           'Un error del usuario al llenar un formulario',
           correct_at=1),
        mc('¿Qué ventaja tiene un camino pavimentado de componentes seguros?',
           'Hacer lo seguro es lo más fácil: los equipos usan componentes ya revisados y un fallo se corrige en un solo lugar.',
           'Lo seguro se vuelve lo más fácil de usar',
           'Elimina la necesidad de revisar código',
           'Hace que cada equipo invente su propia solución',
           'Prohíbe usar librerías de terceros',
           correct_at=3),
        mc('¿Para qué sirve OWASP ASVS en la fase de requisitos?',
           'Es una lista de requisitos de seguridad verificables por niveles: ayuda a escribir qué debe cumplir la aplicación desde el inicio.',
           'Como lista de requisitos de seguridad verificables',
           'Como herramienta para escanear puertos',
           'Como lenguaje para escribir el backend',
           'Como servicio para alojar la base de datos',
           correct_at=0),
        mc('¿Para qué sirve OWASP SAMM?',
           'Evalúa la madurez del proceso de seguridad del equipo (gobierno, diseño, implementación, verificación, operación) y ayuda a priorizar mejoras.',
           'Para medir la madurez del proceso de seguridad',
           'Para listar las vulnerabilidades de un sitio',
           'Para cifrar el código fuente del proyecto',
           'Para generar contraseñas para los usuarios',
           correct_at=2),
        mc('¿Qué significa el patrón "denegar por defecto"?',
           'Lo que no está permitido explícitamente queda prohibido. Si falta una regla, el resultado es "no", no "sí".',
           'Lo que no está permitido explícitamente, se prohíbe',
           'Todos los usuarios empiezan como administradores',
           'Se niega el acceso solo a las IP extranjeras',
           'Se rechaza cualquier petición de tipo GET',
           correct_at=1),
        act('Ordena las actividades de seguridad del foro según la fase en que van.',
            'Primero los requisitos y casos de mal uso, luego el modelado de amenazas en el diseño, la implementación con componentes seguros, las pruebas de los casos de mal uso y, en operación, el monitoreo.',
            Activity(
                type='order',
                title='La seguridad del foro, de principio a fin',
                instructions='Pon en orden las actividades de seguridad que el equipo planeó para el foro, de la primera fase a la última.',
                success='Así entra la seguridad desde el inicio: cada fase alimenta a la siguiente.',
                hint='Requisitos → diseño → implementación → pruebas → operación.',
                config={'steps': [
                    {'id': 'req', 'text': 'Escribir requisitos con ASVS y casos de mal uso del foro'},
                    {'id': 'modelo', 'text': 'Modelar las amenazas del foro con STRIDE'},
                    {'id': 'impl', 'text': 'Implementar con el sanitizador de Markdown del camino pavimentado'},
                    {'id': 'pruebas', 'text': 'Probar cada caso de mal uso (scripts, archivos, spam) en el CI'},
                    {'id': 'operar', 'text': 'Monitorear reportes y alertas del foro en producción'},
                ]},
                solution={'order': ['req', 'modelo', 'impl', 'pruebas', 'operar']},
            )),
        act('Distingue los casos de uso de los casos de mal uso del foro.',
            'Los casos de uso describen lo que quiere un usuario legítimo; los de mal uso, lo que alguien haría en contra del sistema o de otros usuarios.',
            Activity(
                type='classify',
                title='Usar o abusar',
                instructions='Estas historias salieron del taller de requisitos del foro. Decide si cada una es un **caso de uso** o un **caso de mal uso**.',
                success='Bien. Cada caso de mal uso ya tiene su requisito: sanitizar, limitar, verificar permisos.',
                hint='¿La historia describe lo que alguien quiere hacer con el foro, o contra el foro y sus usuarios?',
                config={'buckets': [
                    {'id': 'uso', 'label': 'Caso de uso'},
                    {'id': 'maluso', 'label': 'Caso de mal uso'},
                ], 'items': [
                    {'id': 'a', 'text': 'Como estudiante, quiero publicar una pregunta con un bloque de código'},
                    {'id': 'b', 'text': 'Como atacante, quiero publicar un mensaje con un script que robe sesiones'},
                    {'id': 'c', 'text': 'Como docente, quiero marcar una respuesta como la correcta'},
                    {'id': 'd', 'text': 'Como spammer, quiero publicar mil mensajes por minuto con un bot'},
                    {'id': 'e', 'text': 'Como estudiante, quiero editar mi propio mensaje'},
                    {'id': 'f', 'text': 'Como estudiante malicioso, quiero editar el mensaje de otro cambiando el id en la petición'},
                ]},
                solution={'answers': {'a': 'uso', 'b': 'maluso', 'c': 'uso', 'd': 'maluso', 'e': 'uso', 'f': 'maluso'}},
            )),
    ],
)

MODULO_3 = Module(
    slug='principios-de-diseno-seguro',
    title='Principios y ciclo de vida del diseño seguro',
    description='Fallar cerrado, defensa en profundidad y separación de inquilinos; y cómo entra la seguridad en cada fase con casos de mal uso, camino pavimentado, ASVS y SAMM.',
    labs=[FAIL_SECURE, SDL],
)
