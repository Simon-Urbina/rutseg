from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A08 · Módulo 1 — Código que llega de afuera
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

PAGINA_HTML = '''<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Campus RutSeg · Pagos</title>
  <link rel="stylesheet" href="/static/campus.css">
  <script src="https://cdn.widgets-pagos.co/checkout/3.2.0/checkout.min.js"></script>
  <script src="/static/pagos.js" defer></script>
</head>'''

SRI_SALIDA = 'p7Q0dA9V3kz1rGmXcB2fJw8hTe5nLy4sUoKxRi6vCq0HbNjWgM3aDtZFlE9YuPOS'

INTEGRIDAD = Lab(
    slug='que-es-un-fallo-de-integridad',
    title='Fallos de integridad: confiar en código y datos sin verificarlos',
    content=r'''
## Objetivo

Al terminar sabrás qué es un fallo de integridad de software y datos (**A08 del OWASP Top 10:2025**), en qué se diferencia de la cadena de suministro (A03) y cómo se protege un script cargado desde otro dominio con **Subresource Integrity** (SRI).

## El escenario

La página de pagos del Campus carga el *widget* de la pasarela desde el CDN del proveedor. Si alguien compromete ese CDN, el script que reciben los estudiantes ya no es el del proveedor… y corre en la página donde escriben los datos de su tarjeta.

## La pregunta de fondo

Un fallo de integridad ocurre cuando la aplicación **usa código o datos sin comprobar que no fueron alterados** y que vienen de quien dicen venir. La pregunta es siempre la misma: *¿cómo sé que esto es lo que debería ser?*

## A08 frente a A03

| | A03 Cadena de suministro | A08 Integridad de software y datos |
|---|---|---|
| Foco | Las **dependencias** y el pipeline que construye el software | **Cualquier** código o dato que se usa sin verificar |
| Ejemplos | Un paquete npm malicioso, una action sin fijar | Un script de CDN alterado, una actualización sin firma, una cookie que el cliente modifica, un webhook falso, deserializar datos ajenos |

Se tocan, pero A08 es más amplio: también cubre los **datos** que cruzan un límite de confianza.

## Scripts de otros dominios: SRI

Con **Subresource Integrity**, la página declara el hash esperado del script:

```html
<script src="https://cdn.widgets-pagos.co/checkout/3.2.0/checkout.min.js"
        integrity="sha384-p7Q0dA9V3kz1…"
        crossorigin="anonymous"></script>
```

El navegador calcula el hash del archivo que recibe y, si no coincide, **no lo ejecuta**. El hash se calcula así:

```bash
openssl dgst -sha384 -binary checkout.min.js | openssl base64 -A
```

SRI sirve para archivos **versionados** que no cambian. Si el proveedor actualiza el archivo en la misma URL, el hash deja de coincidir: por eso se fija la versión en la ruta (`/3.2.0/`).

## Otras superficies de A08

- **Actualizaciones** automáticas sin firma (el siguiente lab).
- **Datos firmados** que el cliente puede cambiar: cookies, tokens, webhooks (módulo 2).
- **Deserialización** de datos que no son de confianza (módulo 3).

## 🧪 Pruébalo tú

1. Encuentra en la página de pagos el script cargado sin verificación.
2. Calcula el hash SRI del widget de la versión 3.2.0.

## Idea clave

Todo lo que viene de afuera se verifica antes de usarlo: un script con SRI, una actualización con firma, un dato con firma o validación.
''',
    questions=[
        mc('¿Qué pregunta define un fallo de integridad de software y datos?',
           '¿Cómo sé que esto (un código, una actualización, un dato) no fue alterado y viene de quien dice venir? Si no hay forma de comprobarlo, hay un fallo de integridad.',
           '¿Cómo sé que esto no fue alterado?',
           '¿Quién tiene acceso a la base de datos?',
           '¿Qué tan rápido carga la página?',
           '¿Cuántas dependencias tiene el proyecto?',
           correct_at=0),
        mc('¿En qué se diferencia A08 de A03?',
           'A03 se centra en las dependencias y el pipeline; A08 cubre cualquier código o dato usado sin verificar: scripts de CDN, actualizaciones, cookies, webhooks, deserialización.',
           'A08 cubre cualquier código o dato sin verificar',
           'A08 solo trata contraseñas y sesiones',
           'A08 solo aplica a bases de datos NoSQL',
           'No hay diferencia: son la misma categoría',
           correct_at=2),
        mc('¿Qué hace el navegador si el script no coincide con el hash del atributo integrity?',
           'No lo ejecuta. Así, un script alterado en el CDN no corre en la página.',
           'No lo ejecuta',
           'Lo ejecuta y muestra una advertencia',
           'Lo descarga de nuevo hasta que coincida',
           'Lo ejecuta solo para administradores',
           correct_at=1),
        mc('¿Por qué SRI necesita que la URL del script incluya la versión?',
           'Si el proveedor cambia el archivo en la misma URL, el hash deja de coincidir y el script no carga. Con la versión fijada, el archivo no cambia.',
           'Porque si el archivo cambia, el hash falla',
           'Porque el navegador solo acepta URL con números',
           'Porque así el script carga más rápido',
           'Porque el CDN cobra por cada versión',
           correct_at=3),
        mc('¿Cuál de estos es un fallo de integridad de datos, no de dependencias?',
           'Aceptar una cookie con el rol del usuario que el navegador puede modificar sin que el servidor lo note: es un dato sin firma que cruza un límite de confianza.',
           'Creer el rol que trae una cookie',
           'Usar un paquete npm abandonado',
           'Tener una action de GitHub sin fijar por SHA',
           'No generar un SBOM del proyecto',
           correct_at=0),
        act('Encuentra en la página de pagos el script que se carga sin verificación y elige la corrección.',
            'La línea 7 carga el widget de la pasarela desde un CDN externo sin atributo integrity. La corrección es agregar integrity con el hash sha384 de esa versión y crossorigin="anonymous".',
            Activity(
                type='code_review',
                title='Un script ajeno en la página de pagos',
                instructions='Este es el encabezado de la página de pagos del Campus. **Haz clic en la línea** del script que se ejecuta sin verificar y elige el arreglo.',
                success='Exacto: el widget viene de otro dominio y nadie comprueba su contenido. Con integrity="sha384-…" y crossorigin="anonymous", un archivo alterado en el CDN no se ejecuta.',
                hint='Busca el script que viene de un dominio que no es del Campus.',
                config={'language': 'html', 'code': PAGINA_HTML, 'fixes': [
                    {'id': 'sri', 'text': 'Agregar integrity="sha384-…" con el hash de la versión 3.2.0 y crossorigin="anonymous"'},
                    {'id': 'async', 'text': 'Agregar el atributo async para que cargue en paralelo'},
                    {'id': 'http', 'text': 'Cargar el script por http:// para evitar errores de certificado'},
                    {'id': 'latest', 'text': 'Cambiar la ruta a /checkout/latest/ para tener siempre la última versión'},
                ]},
                solution={'line': 7, 'fix': 'sri',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo no verifica el contenido del script (y "latest" lo haría cambiar sin aviso). Busca el que comprueba su hash.'},
            )),
        act('Calcula el hash SRI del widget checkout.min.js de la versión 3.2.0.',
            'openssl dgst -sha384 -binary calcula el hash en bytes y openssl base64 -A lo codifica en una sola línea. Ese valor, con el prefijo sha384-, va en el atributo integrity.',
            Activity(
                type='terminal',
                title='El hash para integrity',
                instructions=(
                    '## Escenario\n\nDescargaste `checkout.min.js` de la versión 3.2.0 y comprobaste con el proveedor que es el archivo correcto.\n\n'
                    '## Tu tarea\n\nCalcula su hash SHA-384 en binario con `openssl dgst -sha384 -binary` y pásalo a `openssl base64 -A`.'
                ),
                success='Ese es el valor que va en integrity="sha384-…". Si el CDN sirve otra cosa, el navegador lo bloquea.',
                hint='La forma es: openssl dgst -sha384 -binary ARCHIVO | openssl base64 -A',
                config={'output': SRI_SALIDA},
                expected='openssl dgst -sha384 -binary checkout.min.js | openssl base64 -A',
                accepted=[
                    'cat checkout.min.js | openssl dgst -sha384 -binary | openssl base64 -A',
                    'openssl dgst -sha384 -binary checkout.min.js | base64 -w0',
                    'openssl dgst -sha384 -binary checkout.min.js | base64 -w 0',
                    'openssl dgst -sha384 -binary < checkout.min.js | openssl base64 -A',
                    'shasum -b -a 384 checkout.min.js | awk \'{ print $1 }\' | xxd -r -p | base64',
                ],
            )),
    ],
)

GPG_SALIDA = '''gpg: Signature made Fri Nov 27 18:40:11 2026 -05
gpg:                using RSA key 7B3F09A1C4D2E58F
gpg: Good signature from "Equipo de Releases RutSeg <releases@rutseg.lab>" [full]'''

ACTUALIZACIONES = Lab(
    slug='actualizaciones-sin-firmar-y-cicd',
    title='Actualizaciones firmadas: que solo se instale lo legítimo',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por qué una actualización automática sin firma es una puerta para ejecutar código en miles de equipos a la vez, cómo se verifica una firma con GPG, por qué la clave de firma no debe vivir en el servidor de descargas y qué es un ataque de *rollback*.

## El escenario

El Campus instala en los laboratorios de la universidad un **agente** que se actualiza solo: cada noche descarga `campus-agente-latest.tar.gz` del servidor de descargas y lo instala. No comprueba nada más.

## Por qué es grave

Quien controle el servidor de descargas, el DNS o la red del laboratorio puede reemplazar el archivo, y el agente lo instalará **con sus permisos** en todos los equipos. Así funcionaron ataques reales: firmware de routers sin firma, y el caso de **SolarWinds**, donde la actualización legítima llevaba código malicioso.

## Firmar y verificar

1. El equipo de releases **firma** cada versión con su clave privada, en un equipo aparte (idealmente con la clave en un HSM o una llave de hardware).
2. El agente trae **incrustada** la clave pública (no la descarga del mismo servidor).
3. Antes de instalar, el agente **verifica la firma**. Si no coincide, no instala y genera una alerta.

```bash
gpg --verify campus-agente-2.4.1.tar.gz.sig campus-agente-2.4.1.tar.gz
```

Un hash publicado en el **mismo** servidor que el archivo no protege: quien cambia uno cambia el otro. La firma sí, porque la clave privada no está ahí.

## Rollback y congelamiento

Aunque todo esté firmado, un atacante puede servir una versión **vieja y legítimamente firmada** que tenía una vulnerabilidad conocida (*rollback*), o seguir sirviendo siempre la misma para que nunca llegue el parche (*freeze*). Defensas: el manifiesto firmado incluye **versión y fecha de vencimiento**, y el agente **nunca** instala una versión menor a la que tiene. Marcos como **TUF** (*The Update Framework*) resuelven esto de forma completa.

## 🧪 Pruébalo tú

1. Verifica la firma de la versión 2.4.1 del agente.
2. Ordena los pasos que hace un agente que se actualiza de forma segura.

## Idea clave

Una actualización automática es ejecución de código remoto con permiso. Se firma con una clave que no vive en el servidor de descargas, se verifica antes de instalar y nunca se acepta una versión anterior.
''',
    questions=[
        mc('¿Por qué un agente que instala cualquier archivo que descarga es tan peligroso?',
           'Quien controle el servidor, el DNS o la red puede reemplazar el archivo, y el agente lo ejecutará con sus permisos en todos los equipos a la vez.',
           'Porque quien cambie el archivo ejecuta código',
           'Porque las actualizaciones ocupan mucho espacio en disco',
           'Porque los equipos se reinician cada noche',
           'Porque el agente consume mucha memoria',
           correct_at=1),
        mc('¿Por qué no sirve publicar el hash en el mismo servidor que el archivo?',
           'Quien logra cambiar el archivo en ese servidor también puede cambiar el hash. La firma sí protege, porque la clave privada no está en ese servidor.',
           'Porque quien cambia el archivo también cambia el hash',
           'Porque los hashes no se pueden publicar en internet',
           'Porque el hash ocupa más que el archivo',
           'Porque el navegador no sabe leer hashes',
           correct_at=0),
        mc('¿Dónde debe estar la clave pública con la que el agente verifica las actualizaciones?',
           'Incrustada en el agente desde su instalación. Si se descargara del mismo servidor, un atacante podría reemplazarla junto con el archivo.',
           'Incrustada en el agente desde la instalación',
           'En el mismo servidor que las descargas',
           'En un correo enviado a cada usuario',
           'En un archivo de texto dentro del paquete',
           correct_at=3),
        mc('¿Qué es un ataque de rollback contra un sistema de actualizaciones?',
           'Servir una versión vieja, legítimamente firmada, que tenía una vulnerabilidad conocida. Se previene rechazando versiones menores a la instalada.',
           'Servir una versión vieja pero firmada',
           'Borrar la clave privada del equipo de releases',
           'Instalar dos versiones al mismo tiempo',
           'Cifrar el paquete con una clave distinta',
           correct_at=2),
        mc('¿Qué confirma la salida "Good signature" de gpg --verify?',
           'Que el archivo coincide con lo que firmó el dueño de esa clave: no fue alterado y viene de quien tiene la clave privada.',
           'Que no se alteró desde que se firmó',
           'Que el archivo no tiene ningún virus',
           'Que el archivo es la versión más reciente',
           'Que la conexión de descarga fue cifrada',
           correct_at=0),
        act('Verifica la firma de la versión 2.4.1 del agente del Campus.',
            'gpg --verify recibe primero el archivo de firma y luego el archivo firmado. "Good signature" confirma que el paquete es el que firmó el equipo de releases.',
            Activity(
                type='terminal',
                title='¿Lo firmó el equipo de releases?',
                instructions=(
                    '## Escenario\n\nDescargaste `campus-agente-2.4.1.tar.gz` y su firma `campus-agente-2.4.1.tar.gz.sig`. '
                    'La clave pública del equipo de releases ya está importada.\n\n'
                    '## Tu tarea\n\nVerifica la firma con `gpg --verify`: primero el archivo `.sig` y luego el paquete.'
                ),
                success='Good signature del equipo de releases: el paquete no fue alterado desde que se firmó. Solo así se instala.',
                hint='La forma es: gpg --verify FIRMA ARCHIVO',
                config={'output': GPG_SALIDA},
                expected='gpg --verify campus-agente-2.4.1.tar.gz.sig campus-agente-2.4.1.tar.gz',
                accepted=[
                    'gpg --verify campus-agente-2.4.1.tar.gz.sig',
                    'gpg2 --verify campus-agente-2.4.1.tar.gz.sig campus-agente-2.4.1.tar.gz',
                    'gpg --verify ./campus-agente-2.4.1.tar.gz.sig ./campus-agente-2.4.1.tar.gz',
                ],
            )),
        act('Ordena los pasos que hace un agente que se actualiza de forma segura.',
            'Primero se obtiene el manifiesto firmado y se verifica con la clave incrustada, luego se rechaza cualquier versión anterior o vencida, se descarga y comprueba el paquete contra el hash del manifiesto, y solo entonces se instala.',
            Activity(
                type='order',
                title='La actualización de esta noche',
                instructions='Pon en orden lo que hace el agente nuevo del Campus cada noche, desde que consulta si hay actualización.',
                success='Así se actualiza un equipo sin darle las llaves a quien controle la red.',
                hint='Primero se confía en el manifiesto (firma), después en el paquete (hash del manifiesto).',
                config={'steps': [
                    {'id': 'manifiesto', 'text': 'Descargar el manifiesto de la nueva versión y su firma'},
                    {'id': 'firma', 'text': 'Verificar la firma del manifiesto con la clave pública incrustada en el agente'},
                    {'id': 'version', 'text': 'Rechazar si la versión es menor a la instalada o el manifiesto está vencido'},
                    {'id': 'paquete', 'text': 'Descargar el paquete y comprobar que su hash coincide con el del manifiesto'},
                    {'id': 'instalar', 'text': 'Instalar y registrar la versión instalada'},
                ]},
                solution={'order': ['manifiesto', 'firma', 'version', 'paquete', 'instalar']},
            )),
    ],
)

MODULO_1 = Module(
    slug='verificacion-de-integridad',
    title='Código que llega de afuera',
    description='Qué es un fallo de integridad y en qué se diferencia de la cadena de suministro; scripts de CDN con SRI y actualizaciones firmadas que resisten el rollback.',
    labs=[INTEGRIDAD, ACTUALIZACIONES],
)
