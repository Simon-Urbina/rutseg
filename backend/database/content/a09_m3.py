from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A09 · Módulo 3 — Alertas y respuesta
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

ALERTAS = Lab(
    slug='alertas-efectivas-y-honeytokens',
    title='Alertas que alguien atiende, y trampas que nadie debería tocar',
    content=r'''
## Objetivo

Al terminar sabrás por qué tener registros no basta si nadie se entera, qué hace útil a una alerta, cómo se evita la **fatiga de alertas** y cómo funcionan los **honeytokens**: trampas que solo un intruso activaría.

## El escenario

El Campus configuró una alerta por correo para "todo error 4xx o 5xx". Llegan 3.000 correos al día. El equipo creó un filtro que los manda directo a una carpeta que nadie abre.

## Registrar no es detectar

A09 se llama *fallos de registro **y alertas***: el problema no es solo registrar poco, sino que lo registrado **no llegue a una persona** a tiempo. Un ataque registrado perfectamente que nadie ve sigue siendo un ataque exitoso.

## Qué hace útil a una alerta

| Una alerta útil… | Una alerta ruidosa… |
|---|---|
| Se dispara por un **comportamiento** raro (20 fallos en 5 minutos desde una IP) | Se dispara por **cada** evento (cada 404) |
| Dice **qué** pasó, **dónde** y **qué tan grave** es | Dice "error" |
| Llega a **quien puede actuar** por el canal adecuado | Llega a una lista de correo que nadie lee |
| Trae el **primer paso** a seguir (enlace al playbook) | Deja a la persona adivinando |

Cuando hay demasiadas alertas falsas, la gente las ignora, y la verdadera se pierde entre ellas: es la **fatiga de alertas**. Cada alerta que nunca lleva a una acción se ajusta o se elimina.

## Honeytokens

Un **honeytoken** es un dato falso que ningún usuario legítimo tiene por qué usar. Si alguien lo usa, es casi seguro un intruso, y casi sin falsos positivos:

- Una **clave de API falsa** en un archivo de configuración viejo del repositorio.
- Un usuario `admin_respaldo` que no existe para nadie.
- Una fila falsa en la tabla de estudiantes, con un correo que dispara una alerta si recibe algo.
- Una URL secreta (`/panel-antiguo`) que no aparece en ningún enlace.

Herramientas como los *Canarytokens* generan estas trampas en minutos.

## 🧪 Pruébalo tú

1. Clasifica las alertas propuestas para el Campus: ¿útiles o ruido?
2. Revisa el registro de la clave trampa y encuentra la IP del intruso.

## Idea clave

Pocas alertas, por comportamientos que importan, con el primer paso incluido y para quien puede actuar. Y unas cuantas trampas que solo un intruso pisaría.
''',
    questions=[
        mc('¿Qué es la fatiga de alertas?',
           'Cuando llegan tantas alertas falsas o irrelevantes que el equipo deja de atenderlas, y la alerta verdadera se pierde entre ellas.',
           'Ignorar alertas porque llegan demasiadas falsas',
           'Un ataque que apaga el sistema de alertas',
           'El cansancio del servidor por registrar mucho',
           'Una alerta que llega con mucho retraso',
           correct_at=1),
        mc('¿Cuál de estas condiciones da una alerta más útil?',
           'Un comportamiento anormal concreto (20 fallos en 5 minutos desde una IP) dice algo; cada 404 o cada login exitoso por separado solo es ruido.',
           '20 fallos en 5 minutos desde una IP',
           'Cada respuesta 404 del servidor',
           'Cada inicio de sesión exitoso',
           'Cada vez que la CPU pasa del 50 %',
           correct_at=0),
        mc('¿Por qué un honeytoken casi no genera falsos positivos?',
           'Es un dato falso que ningún usuario legítimo tiene por qué usar: si alguien lo usa, muy probablemente es un intruso.',
           'Porque ningún usuario legítimo tiene por qué usarlo',
           'Porque solo funciona los fines de semana',
           'Porque está cifrado con una clave fuerte',
           'Porque lo revisa una persona cada hora',
           correct_at=2),
        mc('¿Qué debe incluir una buena alerta, además de qué pasó?',
           'Dónde pasó, qué tan grave es y el primer paso a seguir (por ejemplo, un enlace al playbook), y llegar a quien puede actuar.',
           'Dónde, qué tan grave y el primer paso a seguir',
           'El registro completo de todo el día',
           'Una lista de todos los usuarios del sistema',
           'El código fuente de la aplicación',
           correct_at=3),
        mc('Una alerta lleva meses disparándose y nunca ha llevado a ninguna acción. ¿Qué se hace?',
           'Se ajusta (umbral, condición) o se elimina: una alerta que nunca lleva a una acción solo aporta ruido y alimenta la fatiga.',
           'Se ajusta o se elimina',
           'Se duplica para que se note más',
           'Se envía a más personas',
           'Se deja igual por si acaso',
           correct_at=0),
        act('Clasifica las alertas propuestas para el Campus: ¿útiles o ruido?',
            'Son útiles las que señalan un comportamiento raro o un evento crítico (ráfaga de fallos, uso de una trampa, cambio de rol a admin, 500 repetidos). Son ruido las que se disparan por cada evento normal.',
            Activity(
                type='classify',
                title='La lista de alertas',
                instructions='El equipo propuso estas alertas. Decide cuáles son **útiles** y cuáles son **ruido**.',
                success='Bien. Con esa lista, el Campus pasa de 3.000 correos al día a unas pocas alertas que sí se atienden.',
                hint='Pregúntate: ¿esta alerta pide que alguien haga algo? ¿Se dispararía todo el tiempo?',
                config={'buckets': [
                    {'id': 'util', 'label': 'Útil'},
                    {'id': 'ruido', 'label': 'Ruido'},
                ], 'items': [
                    {'id': 'a', 'text': 'Cada respuesta 404 del servidor'},
                    {'id': 'b', 'text': 'Más de 20 logins fallidos en 5 minutos desde una misma IP'},
                    {'id': 'c', 'text': 'Alguien usó la clave de API trampa del repositorio viejo'},
                    {'id': 'd', 'text': 'Cada inicio de sesión exitoso de un estudiante'},
                    {'id': 'e', 'text': 'Un usuario pasó a tener el rol admin'},
                    {'id': 'f', 'text': 'Más de 50 errores 500 en un minuto en la misma ruta'},
                ]},
                solution={'answers': {'a': 'ruido', 'b': 'util', 'c': 'util', 'd': 'ruido', 'e': 'util', 'f': 'util'}},
            )),
        act('Revisa el registro de la clave trampa y escribe la IP del intruso.',
            'La clave AKIA…TRAMPA solo existía en un archivo de configuración viejo del repositorio. 91.214.6.88 la usó para listar los buckets: alguien leyó el repositorio y probó la clave.',
            Activity(
                type='log',
                title='Alguien pisó la trampa',
                instructions=(
                    'Estas son llamadas a la nube del Campus. La clave `AKIA…TRAMPA` es un **honeytoken**: solo aparece en un archivo viejo del repositorio '
                    'y nadie del equipo la usa.\n\nEscribe la **IP** que la usó.'
                ),
                success='91.214.6.88 usó la clave trampa. Alerta inmediata y sin dudas: alguien tuvo acceso al repositorio. Toca revisar quién lo clonó y rotar los secretos reales.',
                hint='Filtra la columna de la clave por TRAMPA.',
                config={'columns': ['Hora (UTC)', 'Clave usada', 'Acción', 'IP', 'Resultado'],
                        'rows': [
                            ['2026-11-28 13:02:10', 'AKIA…Q7XZ (respaldos)', 'PutObject', '34.120.8.40', 'ok'],
                            ['2026-11-28 13:30:55', 'AKIA…R2LM (app)', 'GetObject', '34.120.8.41', 'ok'],
                            ['2026-11-28 14:12:03', 'AKIA…TRAMPA', 'ListBuckets', '91.214.6.88', 'denegado'],
                            ['2026-11-28 14:12:04', 'AKIA…TRAMPA', 'GetCallerIdentity', '91.214.6.88', 'denegado'],
                            ['2026-11-28 14:20:17', 'AKIA…R2LM (app)', 'GetObject', '34.120.8.41', 'ok'],
                        ],
                        'answerLabel': 'IP que usó la clave trampa'},
                solution={'answer': '91.214.6.88', 'mode': 'exact'},
            )),
    ],
)

TIMEDATECTL_SALIDA = '''               Local time: Sat 2026-11-28 15:40:12 -05
           Universal time: Sat 2026-11-28 20:40:12 UTC
                 RTC time: Sat 2026-11-28 20:33:58
                Time zone: America/Bogota (-05, -0500)
System clock synchronized: no
              NTP service: inactive
          RTC in local TZ: no'''

CENTRALIZAR = Lab(
    slug='centralizar-conservar-y-responder',
    title='Centralizar, conservar y responder: que el registro sirva el día del incidente',
    content=r'''
## Objetivo

Al terminar sabrás por qué los registros se juntan en un sistema central, por qué los relojes de los servidores deben estar sincronizados, cuánto tiempo conservar los registros y cómo se **prueba** que una alerta de verdad funciona.

## El escenario

Investigando un incidente, el equipo del Campus pone lado a lado los registros de la API y de la base de datos. Según ellos, la base respondió una consulta **seis minutos antes** de que la API la enviara.

## Todo en un solo lugar

Cada servicio escribe sus registros, pero se **envían** a un sistema central (un SIEM o una plataforma de registros como Grafana Loki, Elastic u OpenSearch). Así:

- Se buscan y correlacionan todos los servicios a la vez, con el request id.
- Las reglas de alerta ven el panorama completo.
- Un atacante que entra a un servidor no alcanza a borrar lo que ya salió (lab anterior).

## Relojes sincronizados

Si cada servidor tiene su propia hora, la línea de tiempo de un incidente es imposible de armar. Todos se sincronizan con **NTP** y registran en **UTC**. Un reloj atrasado seis minutos convierte "la API consultó y la base respondió" en un orden imposible.

## Cuánto conservar

Muchos ataques se descubren **meses** después de empezar. Una política razonable: unos 90 días disponibles para búsqueda rápida y uno o más años archivados (más baratos), según lo que exijan la ley y los contratos. Pasado ese tiempo, se borran: guardar de más también es un riesgo (Ley 1581).

## Probar las alertas

Una regla de alerta que nunca se probó **no se sabe si funciona**. Se prueba como cualquier código:

1. Se escribe la regla.
2. Se **simula** el ataque en un entorno de pruebas (por ejemplo, 30 logins fallidos desde una IP).
3. Se confirma que la alerta **llega** a la persona correcta, por el canal correcto, y a tiempo.
4. Se ajusta el umbral si hubo ruido o si no se disparó.
5. Se documenta en el **playbook**: qué significa y qué hacer.

Dos números miden qué tan bien funciona todo: el **tiempo hasta detectar** (MTTD) y el **tiempo hasta responder** (MTTR).

## 🧪 Pruébalo tú

1. Revisa el reloj del servidor de base de datos del Campus.
2. Ordena los pasos para probar una regla de alerta.

## Idea clave

Registros centralizados, relojes sincronizados, una retención definida y alertas probadas antes de necesitarlas: así el registro sirve el día que importa.
''',
    questions=[
        mc('¿Por qué conviene enviar los registros a un sistema central?',
           'Permite buscar y correlacionar todos los servicios a la vez, alimenta las reglas de alerta y pone la evidencia fuera del alcance de un atacante que entra a un servidor.',
           'Para correlacionar y proteger la evidencia',
           'Para que cada servidor ocupe más espacio',
           'Para que los usuarios vean los registros',
           'Para no tener que registrar errores',
           correct_at=0),
        mc('¿Qué problema causa un servidor con el reloj atrasado seis minutos?',
           'Su línea de tiempo no cuadra con la de los demás: los eventos aparecen en un orden imposible y la investigación se vuelve confusa.',
           'Los eventos aparecen en un orden imposible',
           'Los registros se cifran con otra clave',
           'El servidor deja de registrar errores',
           'Las alertas llegan seis minutos antes',
           correct_at=2),
        mc('¿Por qué no conviene guardar los registros solo una semana?',
           'Muchos ataques se descubren meses después de empezar: sin registros de ese tiempo no hay forma de investigar cómo entró el atacante ni qué hizo.',
           'Porque muchos ataques se descubren meses después',
           'Porque la ley obliga a guardarlos para siempre',
           'Porque los registros viejos son más rápidos de buscar',
           'Porque así se gasta más disco',
           correct_at=1),
        mc('¿Cómo se sabe que una regla de alerta funciona?',
           'Simulando el ataque en un entorno de pruebas y confirmando que la alerta llega a la persona correcta, por el canal correcto y a tiempo.',
           'Simulando el ataque y viendo si llega',
           'Esperando a que ocurra un ataque real',
           'Leyendo la regla en voz alta en una reunión',
           'Si la regla no da error al guardarse',
           correct_at=3),
        mc('¿Qué mide el MTTD?',
           'El tiempo promedio que pasa desde que empieza un incidente hasta que se detecta. Bajarlo es el objetivo de registrar y alertar bien.',
           'El tiempo promedio hasta detectar un incidente',
           'El tamaño promedio de un registro',
           'La cantidad de usuarios del sistema',
           'El tiempo que tarda en cargar la página',
           correct_at=0),
        act('Revisa el reloj del servidor de base de datos del Campus.',
            'timedatectl muestra que el reloj del sistema no está sincronizado y que el servicio NTP está inactivo: por eso sus registros no cuadran con los de la API.',
            Activity(
                type='terminal',
                title='¿Qué hora tiene la base de datos?',
                instructions=(
                    '## Escenario\n\nEstás conectado al servidor de base de datos del Campus.\n\n'
                    '## Tu tarea\n\nConsulta el estado del reloj y de la sincronización con `timedatectl`.'
                ),
                success='"System clock synchronized: no" y "NTP service: inactive". Ese servidor lleva su propia hora: hay que activar NTP (timedatectl set-ntp true) y anotar el desfase en el informe.',
                hint='El comando es timedatectl (puede llevar status).',
                config={'output': TIMEDATECTL_SALIDA},
                expected='timedatectl',
                accepted=['timedatectl status', 'sudo timedatectl', 'sudo timedatectl status', 'timedatectl show'],
            )),
        act('Ordena los pasos para probar la regla de alerta de fuerza bruta.',
            'Primero se escribe la regla, luego se simula el ataque en pruebas, se confirma que la alerta llega a quien debe, se ajusta el umbral y se documenta en el playbook.',
            Activity(
                type='order',
                title='Probar antes de necesitarla',
                instructions='El Campus escribió una regla: "más de 20 logins fallidos en 5 minutos desde una IP". Pon en orden los pasos para dejarla lista.',
                success='Así una alerta pasa de "creemos que funciona" a "sabemos que funciona".',
                hint='Como cualquier código: se escribe, se prueba, se corrige y se documenta.',
                config={'steps': [
                    {'id': 'regla', 'text': 'Escribir la regla en el sistema central de registros'},
                    {'id': 'simular', 'text': 'Simular 30 logins fallidos desde una IP en el entorno de pruebas'},
                    {'id': 'llega', 'text': 'Confirmar que la alerta llegó a quien está de turno, por el canal acordado'},
                    {'id': 'ajustar', 'text': 'Ajustar el umbral si hubo ruido o si no se disparó'},
                    {'id': 'playbook', 'text': 'Documentar en el playbook qué significa la alerta y el primer paso'},
                ]},
                solution={'order': ['regla', 'simular', 'llega', 'ajustar', 'playbook']},
            )),
    ],
)

MODULO_3 = Module(
    slug='alertas-integridad-e-inyeccion-en-logs',
    title='Alertas y respuesta',
    description='Alertas útiles en vez de ruido, honeytokens que delatan intrusos, y registros centralizados, sincronizados y probados para el día del incidente.',
    labs=[ALERTAS, CENTRALIZAR],
)
