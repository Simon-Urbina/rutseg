from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A02 · Módulo 2 — Cabeceras, nube y endurecimiento
# ═════════════════════════════════════════════════════════════════════════════

SALIDA_HEADERS = '''HTTP/2 200
content-type: text/html; charset=utf-8
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
set-cookie: sesion=9b2e…; Path=/; Secure; HttpOnly; SameSite=Lax'''

CABECERAS = Lab(
    slug='cabeceras-de-seguridad-http',
    title='Cabeceras de seguridad HTTP',
    content=r'''
## Objetivo

Al terminar sabrás qué son las cabeceras de seguridad, qué protege cada una, cómo revisar cuáles envía un sitio y por qué su ausencia es un problema de configuración.

## El escenario

El Campus ya no publica archivos de más. Ahora te piden revisar qué le dice el servidor al **navegador** sobre cómo tratar las páginas.

## Instrucciones para el navegador

Con cada respuesta, el servidor puede enviar cabeceras que le piden al navegador ser más estricto. Si faltan, el navegador usa su comportamiento por defecto, que es más permisivo.

| Cabecera | Qué evita |
|---|---|
| `Strict-Transport-Security` (HSTS) | Que el navegador vuelva a entrar por HTTP sin cifrar |
| `Content-Security-Policy` (CSP) | Que se ejecuten scripts de orígenes no autorizados (frena muchos XSS) |
| `X-Frame-Options` o `frame-ancestors` en la CSP | Que otro sitio cargue el tuyo en un iframe invisible (*clickjacking*) |
| `X-Content-Type-Options: nosniff` | Que el navegador "adivine" el tipo de un archivo y lo ejecute como script |
| `Referrer-Policy` | Que la URL completa (a veces con datos) viaje a otros sitios |

Y en las cookies de sesión, tres atributos:

| Atributo | Qué evita |
|---|---|
| `Secure` | Que la cookie viaje por HTTP sin cifrar |
| `HttpOnly` | Que un script de la página la lea (lo que buscaría un XSS) |
| `SameSite=Lax` o `Strict` | Que otros sitios la envíen en peticiones a tu nombre (CSRF) |

## Revisarlas

```bash
curl -sI https://campus.rutseg.lab
```

Busca las cabeceras de la tabla. Las que **no aparecen** son el hallazgo. También hay servicios en línea que califican las cabeceras de un sitio público.

## Por qué es configuración

Estas cabeceras no se escriben endpoint por endpoint: se configuran **una vez** en el servidor web, el proxy o el framework, y aplican a todo. Olvidarlas es un paso de instalación que faltó.

Y son una **capa adicional**: una CSP no corrige un XSS en el código, pero puede impedir que se aproveche.

## 🧪 Pruébalo tú

1. Revisa las cabeceras del Campus.
2. Relaciona cada cabecera con el ataque que ayuda a evitar.

## Idea clave

Unas pocas líneas de configuración del servidor convierten al navegador en aliado. Si faltan, el navegador no se entera de que debe protegerse.
''',
    questions=[
        mc('¿Qué evita la cabecera Strict-Transport-Security (HSTS)?',
           'HSTS le dice al navegador que use siempre HTTPS con ese sitio, aunque alguien escriba http:// o un atacante intente bajar la conexión a HTTP.',
           'Que el navegador entre al sitio por HTTP sin cifrar',
           'Que se ejecuten scripts de otros dominios',
           'Que el sitio se cargue dentro de un iframe',
           'Que un archivo se ejecute con otro tipo',
           correct_at=0),
        mc('¿Contra qué ataque ayuda principalmente frame-ancestors (o X-Frame-Options)?',
           'Impide que otro sitio cargue el tuyo en un iframe invisible para engañar al usuario y hacerle dar clic en botones reales.',
           'Contra la inyección SQL en formularios',
           'Contra el clickjacking con iframes ocultos',
           'Contra la fuerza bruta de contraseñas',
           'Contra el robo de copias de seguridad',
           correct_at=1),
        mc('¿Qué atributo de la cookie impide que un script de la página la lea?',
           'HttpOnly hace que la cookie no sea accesible desde JavaScript, así que un XSS no puede robarla con document.cookie.',
           'Secure',
           'SameSite=Lax',
           'HttpOnly',
           'Path=/',
           correct_at=2),
        mc('Con una Content-Security-Policy bien configurada, ¿el XSS del código queda corregido?',
           'No. La CSP es una capa adicional que puede impedir que el XSS se aproveche, pero el error del código sigue ahí y hay que corregirlo.',
           'Sí, la CSP reemplaza la corrección del código',
           'Sí, siempre que la CSP use default-src self',
           'Sí, si además se usa la cabecera HSTS',
           'No: ayuda a contenerlo, pero hay que corregir el código',
           correct_at=3),
        mc('¿Por qué la falta de estas cabeceras es un problema de configuración?',
           'Se configuran una sola vez en el servidor, el proxy o el framework y aplican a todo el sitio. Olvidarlas es un paso de instalación que faltó.',
           'Porque se configuran una vez para todo el sitio',
           'Porque cada endpoint debe escribirlas a mano',
           'Porque el navegador las agrega si faltan',
           'Porque solo importan en aplicaciones móviles',
           correct_at=0),
        act('Revisa qué cabeceras de seguridad envía el servidor del Campus.',
            'La respuesta trae nosniff, Referrer-Policy y una cookie bien configurada, pero faltan HSTS, CSP y la protección contra iframes.',
            Activity(
                type='terminal',
                title='¿Qué le dice el servidor al navegador?',
                instructions=(
                    '## Tu tarea\n\n'
                    'Pide **solo las cabeceras** de `https://campus.rutseg.lab`, en modo silencioso, y revisa cuáles de la tabla de la lección aparecen.'
                ),
                expected='curl -sI https://campus.rutseg.lab',
                accepted=['curl -Is https://campus.rutseg.lab', 'curl -s -I https://campus.rutseg.lab', 'curl -I -s https://campus.rutseg.lab',
                          'curl -I https://campus.rutseg.lab', 'curl --head https://campus.rutseg.lab', 'curl -sI https://campus.rutseg.lab/',
                          'curl -I https://campus.rutseg.lab/'],
                hint='Es el mismo comando del lab de cuentas por defecto: -s y -I.',
                config={'output': SALIDA_HEADERS},
                success='Hay nosniff, Referrer-Policy y la cookie tiene Secure, HttpOnly y SameSite. Pero no hay Strict-Transport-Security, ni Content-Security-Policy, ni protección contra iframes: tres hallazgos.',
            )),
        act('Relaciona cada cabecera o atributo con el ataque que ayuda a evitar.',
            'Cada cabecera le pide al navegador una protección concreta: HSTS contra bajar a HTTP, CSP contra scripts ajenos, frame-ancestors contra clickjacking, HttpOnly contra el robo de la cookie y SameSite contra CSRF.',
            Activity(
                type='classify',
                title='Cada cabecera con su ataque',
                instructions='Arrastra cada cabecera o atributo de cookie al ataque que ayuda a evitar.',
                success='Exacto. Con esta tabla en la cabeza, leer un curl -sI toma segundos.',
                hint='Repasa las dos tablas de la lección: cabeceras arriba, atributos de cookie abajo.',
                config={
                    'buckets': [
                        {'id': 'downgrade', 'label': 'Bajar la conexión a HTTP'},
                        {'id': 'xss', 'label': 'Scripts ajenos / robo de cookie con XSS'},
                        {'id': 'click', 'label': 'Clickjacking con iframes'},
                        {'id': 'csrf', 'label': 'Peticiones a tu nombre desde otro sitio (CSRF)'},
                    ],
                    'items': [
                        {'id': 'a', 'text': 'Strict-Transport-Security: max-age=31536000'},
                        {'id': 'b', 'text': "Content-Security-Policy: script-src 'self'"},
                        {'id': 'c', 'text': "Content-Security-Policy: frame-ancestors 'none'"},
                        {'id': 'd', 'text': 'Cookie con HttpOnly'},
                        {'id': 'e', 'text': 'Cookie con SameSite=Strict'},
                        {'id': 'f', 'text': 'Cookie con Secure'},
                        {'id': 'g', 'text': 'X-Frame-Options: DENY'},
                    ],
                },
                solution={'answers': {'a': 'downgrade', 'b': 'xss', 'c': 'click', 'd': 'xss', 'e': 'csrf', 'f': 'downgrade', 'g': 'click'}},
            )),
    ],
)

LISTADO_BUCKET = '''<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult>
  <Name>campus-archivos</Name>
  <Contents><Key>logos/escudo.png</Key><Size>48211</Size></Contents>
  <Contents><Key>publico/calendario-2026.pdf</Key><Size>210533</Size></Contents>
  <Contents><Key>admisiones/inscritos-2026-2.csv</Key><Size>1873002</Size></Contents>
  <Contents><Key>tmp/prueba.txt</Key><Size>12</Size></Contents>
</ListBucketResult>'''

POLITICA_BUCKET = '''{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "LecturaPublica",
      "Effect": "Allow",
      "Principal": "*",
      "Action": ["s3:GetObject", "s3:ListBucket"],
      "Resource": [
        "arn:aws:s3:::campus-archivos",
        "arn:aws:s3:::campus-archivos/*"
      ]
    }
  ]
}'''

NUBE = Lab(
    slug='nube-y-endurecimiento-del-sistema',
    title='Buckets y permisos en la nube',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por qué el almacenamiento en la nube mal configurado es una de las fuentes de filtraciones más comunes, cómo se lee una política de permisos y qué controles evitan que un *bucket* quede abierto a internet.

## El escenario

El Campus guarda sus archivos (logos, calendarios, documentos de admisiones) en un **bucket** de almacenamiento en la nube llamado `campus-archivos`. Para que la página pudiera mostrar el logo, alguien le dio "lectura pública".

## Qué es un bucket

Un *bucket* es una "carpeta" de almacenamiento de un proveedor de nube (S3 en AWS, Cloud Storage en Google, Blob Storage en Azure). Cada archivo tiene una URL. Quién puede leer, listar o escribir lo decide una **política de permisos**.

## Cómo se abre sin querer

Una política como esta da a **cualquiera** (`"Principal": "*"`) permiso de leer **y listar** todo el bucket:

```json
{"Effect": "Allow", "Principal": "*", "Action": ["s3:GetObject", "s3:ListBucket"], "Resource": "..."}
```

Para mostrar un logo bastaba con hacer público **ese archivo** o la carpeta `publico/`. Al abrir todo el bucket y además permitir **listarlo**, cualquiera puede ver los nombres de todos los archivos y descargar los que no debían ser públicos.

No hace falta un exploit: muchas filtraciones grandes de la última década fueron exactamente esto, un permiso que nadie cerró.

## Los controles

- **Bloqueo de acceso público** activado por defecto en la cuenta; se abre solo lo necesario, de forma explícita.
- **Separar** lo público de lo privado: un bucket (o prefijo) para archivos públicos y otro, privado, para datos.
- Para compartir algo privado, **URL firmadas** que vencen en minutos.
- **Mínimo privilegio** en los roles: la aplicación lee de `publico/` y escribe en `subidas/`, nada más.
- **Registro de accesos** y alertas cuando una política se vuelve pública.
- Revisar la configuración **al crear** el recurso, no después del incidente.

## 🧪 Pruébalo tú

1. Desde afuera, lista el bucket y descarga el archivo que no debía ser público.
2. Encuentra en la política la línea que lo abrió a todo el mundo.

## Idea clave

En la nube, "público" es un clic. Lo seguro es que todo nazca privado y se abra solo lo que tiene que verse, archivo por archivo.
''',
    questions=[
        mc('¿Qué significa "Principal": "*" en una política de un bucket?',
           'El asterisco significa cualquier persona, sin autenticarse. Combinado con Allow, abre esas acciones a todo internet.',
           'Que cualquier persona tiene esos permisos',
           'Que solo el dueño de la cuenta tiene acceso',
           'Que los permisos aplican a todos los buckets',
           'Que el bucket está cifrado con todas las llaves',
           correct_at=0),
        mc('¿Qué agrega s3:ListBucket a la lectura pública de archivos?',
           'Permite ver el listado con los nombres de todos los archivos. Así no hace falta adivinar: el atacante sabe qué descargar.',
           'Permite borrar todos los archivos del bucket',
           'Permite ver los nombres de todos los archivos',
           'Permite cambiar la política del bucket',
           'Permite subir archivos nuevos al bucket',
           correct_at=1),
        mc('Solo se necesitaba mostrar el logo en la página. ¿Qué era lo correcto?',
           'Mínimo privilegio: hacer público solo ese archivo o la carpeta publico/, y dejar el resto del bucket privado y sin listado.',
           'Dar lectura pública a todo el bucket',
           'Dar lectura y listado públicos al bucket',
           'Hacer público solo el logo o la carpeta publico/',
           'Subir el logo a la carpeta de admisiones',
           correct_at=2),
        mc('¿Cómo se comparte de forma segura un archivo privado del bucket con una persona?',
           'Una URL firmada da acceso a ese archivo por un tiempo corto, sin abrir el bucket ni el archivo a todo el mundo.',
           'Hacer el archivo público durante un día',
           'Enviar las llaves de la cuenta por correo',
           'Copiar el archivo a la carpeta publico/',
           'Generar una URL firmada que vence pronto',
           correct_at=3),
        mc('¿Qué control evita que un bucket quede público por un clic equivocado?',
           'El bloqueo de acceso público a nivel de cuenta impide aplicar políticas públicas salvo que se desactive a propósito.',
           'El bloqueo de acceso público en la cuenta',
           'Un nombre de bucket largo y difícil de adivinar',
           'Guardar los archivos con extensiones raras',
           'Cambiar la región del bucket cada mes',
           correct_at=0),
        act('Desde afuera, lista el bucket del Campus y descarga el archivo que no debía ser público.',
            'El bucket permitía listar a cualquiera; el listado mostró admisiones/inscritos-2026-2.csv y la lectura pública dejó descargarlo.',
            Activity(
                type='http',
                title='Un bucket que se deja leer',
                instructions=(
                    'Envía la petición tal como está: es la URL del logo del Campus.\n\n'
                    'Ahora pide la **raíz del bucket** (`/`) para ver si se puede listar, y descarga el archivo con **datos personales**.'
                ),
                success='inscritos-2026-2.csv: nombres, documentos y correos de los aspirantes, descargados sin ninguna credencial. Una filtración de datos personales por un permiso de más.',
                hint='Pide GET / para ver el listado. El archivo con datos está en la carpeta admisiones/.',
                config={'host': 'https://campus-archivos.storage.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/logos/escudo.png', 'headers': {}, 'body': ''}, 'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/admisiones/inscritos-2026-2.csv'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/csv'},
                                      'body': 'documento,nombre,correo,programa\n1.0xx.xxx.311,Laura M.,laura@correo.co,Ingeniería de Sistemas\n1.0xx.xxx.902,Andrés P.,andres@correo.co,Derecho\n…(4.180 filas)'},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'^/(\?.*)?$'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/xml'}, 'body': LISTADO_BUCKET},
                         'feedback': 'El bucket se deja listar. ¿Cuál de esos archivos tiene datos personales?'},
                        {'when': {'method': 'GET', 'path': '/logos/escudo.png'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'image/png'}, 'body': '(imagen PNG, 48 KB)'},
                         'feedback': 'El logo es público, como debe ser. Ahora prueba con la raíz del bucket.'},
                        {'when': {'method': 'GET', 'pathRegex': r'^/(publico/calendario-2026\.pdf|tmp/prueba\.txt)$'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/octet-stream'}, 'body': '(archivo)'},
                         'feedback': 'Ese se descargó, pero no tiene datos personales. Busca en admisiones/.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/xml'}, 'body': '<Error><Code>NoSuchKey</Code></Error>'},
                },
            )),
        act('Encuentra en la política del bucket la línea que lo abrió a todo el mundo y elige el arreglo.',
            'La línea 7, "Principal": "*", da los permisos a cualquiera. El arreglo es dejar el bucket privado y publicar solo la carpeta publico/ con lectura (sin listado).',
            Activity(
                type='code_review',
                title='La política del bucket',
                instructions='Esta es la política de permisos de `campus-archivos`. **Haz clic en la línea** que lo deja abierto a cualquiera y elige el mejor arreglo.',
                success='Exacto: el asterisco es "todo internet". Con lectura pública solo en publico/* y sin ListBucket, el CSV de admisiones queda privado.',
                hint='Busca la línea que dice quién recibe los permisos.',
                config={'language': 'json', 'code': POLITICA_BUCKET, 'fixes': [
                    {'id': 'scope', 'text': 'Dar lectura pública solo a campus-archivos/publico/* y quitar s3:ListBucket; el resto queda privado'},
                    {'id': 'rename', 'text': 'Cambiar el nombre del bucket por uno aleatorio'},
                    {'id': 'deny-list', 'text': 'Quitar solo s3:ListBucket y dejar la lectura pública de todo'},
                    {'id': 'sid', 'text': 'Cambiar el Sid "LecturaPublica" por "LecturaInterna"'},
                ]},
                solution={'line': 7, 'fix': 'scope',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja archivos privados al alcance de quien adivine su nombre. Busca el que limita lo público a una carpeta.'},
            )),
    ],
)

ENDURECIMIENTO = Lab(
    slug='endurecimiento-y-automatizacion',
    title='Endurecimiento repetible: entornos iguales y configuración como código',
    content=r'''
## Objetivo

Al terminar sabrás qué es el endurecimiento (*hardening*), por qué la configuración segura tiene que ser **repetible** y qué herramientas y prácticas la convierten en algo que no depende de la memoria de nadie.

## El escenario

Todos los hallazgos del curso (el `.env`, la cuenta de fábrica, el `.bak`, las cabeceras, el bucket) tienen algo en común: alguien configuró algo **a mano** y nadie lo volvió a revisar. El Campus quiere que la próxima instalación no repita ninguno.

## Qué es endurecer

Endurecer un sistema es **quitarle todo lo que no necesita y ajustar lo que queda** a una postura segura: menos servicios, menos puertos, menos cuentas, menos permisos, valores seguros por defecto. Hay guías públicas para casi todo: los **CIS Benchmarks** describen, paso a paso, cómo endurecer un Linux, un servidor web o una base de datos.

## Entornos iguales

Una causa frecuente: desarrollo, pruebas y producción **no se parecen**. En desarrollo se apaga una protección "para ir más rápido" y esa configuración termina en producción.

La regla: los tres entornos parten de **la misma base endurecida**. Cambian las credenciales y los datos, no la postura de seguridad.

## Configuración como código

Si la configuración vive en archivos versionados (Terraform, Ansible, Dockerfile, la configuración del servidor web), entonces:

- cada cambio pasa por un *pull request* y alguien lo revisa;
- se puede **revisar automáticamente** con escáneres de configuración (Checkov, tfsec, Trivy) que detectan buckets públicos, puertos abiertos o contenedores como root;
- crear un servidor nuevo da **siempre** el mismo resultado.

## Verificar siempre, no una vez al año

- Escáner de configuración en cada *pull request*.
- Revisión periódica del entorno en vivo (que nadie haya cambiado algo a mano).
- Inventario de lo que está expuesto a internet.
- Retirar lo que no se usa: servicios, cuentas, dependencias, páginas de ejemplo.

## Segmentar

Separar componentes en redes o grupos de seguridad distintos limita el daño: si un servicio cae, el atacante no salta automáticamente al resto. La base de datos, por ejemplo, solo acepta conexiones del servidor de la aplicación.

## 🧪 Pruébalo tú

1. Ordena el flujo para crear un servidor nuevo del Campus de forma repetible.
2. Clasifica cada práctica: ¿endurece el sistema o lo debilita?

## Idea clave

Una configuración segura que se hace a mano se rompe en la siguiente instalación. La que está en código, revisada y verificada automáticamente, se repite igual cada vez.
''',
    questions=[
        mc('¿Qué significa endurecer (hardening) un servidor?',
           'Es quitar lo que no se necesita y ajustar lo que queda a valores seguros: menos servicios, puertos, cuentas y permisos.',
           'Quitar lo que sobra y ajustar lo demás a valores seguros',
           'Comprar un servidor con más memoria y procesador',
           'Cambiar la contraseña del servidor cada semana',
           'Instalar todos los servicios por si se necesitan',
           correct_at=0),
        mc('¿Qué son los CIS Benchmarks?',
           'Son guías públicas con los pasos para endurecer sistemas operativos, servidores web, bases de datos y servicios de nube.',
           'Un ranking de los servidores más rápidos',
           'Guías públicas para endurecer sistemas paso a paso',
           'Un tipo de cifrado para bases de datos',
           'Un antivirus para servidores Linux',
           correct_at=1),
        mc('Según la paridad de entornos, ¿qué cambia entre desarrollo y producción?',
           'Los entornos parten de la misma base endurecida: cambian las credenciales y los datos, no la postura de seguridad.',
           'Desarrollo va sin protecciones para ir más rápido',
           'Solo producción necesita cabeceras de seguridad',
           'Las credenciales y los datos, no la seguridad',
           'Pruebas debe ser más estricto que producción',
           correct_at=2),
        mc('¿Qué ventaja da tener la infraestructura definida como código?',
           'Los cambios se revisan en pull requests, se pueden escanear automáticamente y cada instalación da el mismo resultado.',
           'Hace que la nube cueste la mitad',
           'Elimina la necesidad de tener contraseñas',
           'Hace innecesarias las pruebas de seguridad',
           'Permite revisar, escanear y repetir cada cambio',
           correct_at=3),
        mc('La base de datos del Campus solo acepta conexiones del servidor de la aplicación. ¿Qué práctica es?',
           'Es segmentación: limitar quién puede hablar con quién, para que un servicio comprometido no dé acceso a todo lo demás.',
           'Segmentación de la red',
           'Cifrado de la base de datos',
           'Autenticación multifactor',
           'Copia de seguridad diaria',
           correct_at=0),
        act('Ordena el flujo para crear un servidor nuevo del Campus de forma repetible.',
            'Se parte de una base endurecida definida en código, el cambio se revisa y se escanea antes de aplicarse, y después se verifica el entorno en vivo.',
            Activity(
                type='order',
                title='Un servidor nuevo, siempre igual',
                instructions='El Campus necesita un servidor más para la temporada de matrículas. Pon los pasos en orden.',
                success='Así la seguridad no depende de quién instale el servidor: está en el código y se comprueba en cada paso.',
                hint='Primero la base y el código; la revisión y el escáner van antes de aplicar; la verificación, al final.',
                config={'steps': [
                    {'id': 'base', 'text': 'Partir de la imagen base endurecida (guía CIS) que usan todos los entornos'},
                    {'id': 'codigo', 'text': 'Describir el servidor y sus permisos en Terraform/Ansible'},
                    {'id': 'pr', 'text': 'Abrir un pull request para que otra persona revise el cambio'},
                    {'id': 'scan', 'text': 'Correr el escáner de configuración (Checkov/Trivy) en el pull request'},
                    {'id': 'apply', 'text': 'Aplicar el cambio de forma automática desde el repositorio'},
                    {'id': 'verify', 'text': 'Verificar el servidor en vivo: puertos, cabeceras y accesos públicos'},
                ]},
                solution={'order': ['base', 'codigo', 'pr', 'scan', 'apply', 'verify']},
            )),
        act('Clasifica cada práctica: ¿endurece el sistema o lo debilita?',
            'Endurecer es quitar lo que sobra, cerrar lo que no se usa y verificar siempre. Dejar cosas "por si acaso" o configurar a mano sin registro debilita.',
            Activity(
                type='classify',
                title='¿Suma o resta?',
                instructions='Estas son prácticas reales de equipos de desarrollo. Ubica cada una.',
                success='Bien. Casi todo lo que debilita se resume en "lo dejé por si acaso" o "lo cambié a mano".',
                hint='Pregúntate si la práctica reduce lo expuesto y si se puede repetir igual la próxima vez.',
                config={
                    'buckets': [{'id': 'endurece', 'label': 'Endurece'}, {'id': 'debilita', 'label': 'Debilita'}],
                    'items': [
                        {'id': 'a', 'text': 'Desactivar los servicios y puertos que el servidor no usa.'},
                        {'id': 'b', 'text': 'Abrir el puerto de la base de datos a internet "para conectarse desde la casa".'},
                        {'id': 'c', 'text': 'Correr un escáner de configuración en cada pull request.'},
                        {'id': 'd', 'text': 'Cambiar un permiso del bucket desde la consola web, sin dejar registro.'},
                        {'id': 'e', 'text': 'Usar la misma imagen base endurecida en desarrollo, pruebas y producción.'},
                        {'id': 'f', 'text': 'Dejar las páginas de ejemplo del servidor "por si sirven después".'},
                        {'id': 'g', 'text': 'Correr los contenedores con un usuario sin privilegios en vez de root.'},
                    ],
                },
                solution={'answers': {'a': 'endurece', 'b': 'debilita', 'c': 'endurece', 'd': 'debilita', 'e': 'endurece', 'f': 'debilita', 'g': 'endurece'}},
            )),
    ],
)

MODULO_2 = Module(
    slug='cabeceras-nube-endurecimiento',
    title='Cabeceras, nube y endurecimiento',
    description='Las cabeceras que protegen al navegador, los permisos del almacenamiento en la nube y cómo volver la configuración segura algo repetible y verificable.',
    labs=[CABECERAS, NUBE, ENDURECIMIENTO],
)
