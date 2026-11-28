from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A02 · Módulo 1 — Fundamentos de la configuración segura
# ═════════════════════════════════════════════════════════════════════════════

SALIDA_ENV = '''HTTP/1.1 200 OK
Content-Type: text/plain

NODE_ENV=production
DATABASE_URL=postgres://campus:Cmp2026!@10.20.0.30:5432/campus
JWT_SECRET=c4mpus-s3cret-no-compartir
PASARELA_API_KEY=sk_live_51Hx…'''

QUE_ES = Lab(
    slug='que-es-configuracion-insegura',
    title='Qué es una configuración insegura',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué es una configuración de seguridad insegura, por qué subió al puesto 2 del OWASP Top 10:2025 y cómo distinguirla de un error de código.

## El escenario

**Campus RutSeg** está a punto de salir a producción. El código pasó la revisión: consultas parametrizadas, contraseñas con bcrypt, permisos revisados. Aun así, te piden una última mirada al **servidor** antes del lanzamiento.

## Qué es

La **Configuración de Seguridad** (*Security Misconfiguration*, A02 del Top 10:2025) agrupa los fallos que no están en la lógica del programa sino en **cómo se instaló, desplegó y mantiene** cada pieza: el servidor web, el framework, la base de datos, la nube.

Subió del puesto 5 al **puesto 2** en 2025: en las pruebas de OWASP, prácticamente todas las aplicaciones tenían alguna mala configuración.

## Los síntomas más comunes

| Síntoma | Ejemplo en el Campus |
|---|---|
| Archivos que no debían publicarse | `.env`, `.git/`, `backup.zip` dentro de la carpeta pública |
| Cuentas por defecto | Panel de la base de datos con `admin` / `admin` |
| Errores demasiado detallados | Un *stack trace* con rutas y versiones a la vista del usuario |
| Funciones de más | Modo *debug*, páginas de ejemplo o puertos abiertos en producción |
| Cabeceras de seguridad ausentes | Sin `Strict-Transport-Security` ni `Content-Security-Policy` |
| Nube con permisos abiertos | Un *bucket* de archivos que cualquiera puede listar |

## ¿Código o configuración?

Una regla rápida: **¿la falla seguiría ahí aunque el código fuera perfecto?** Si sí, es configuración.

- Una consulta SQL armada pegando texto → error de **código** (A05, Inyección).
- El archivo `.env` servido por el servidor web → error de **configuración** (A02).

## Por qué se repite

La configuración se hace muchas veces: en cada servidor nuevo, en cada entorno, en cada actualización. Si depende de que alguien recuerde todos los pasos, tarde o temprano uno se olvida. Por eso la recomendación de fondo es **automatizarla** (lo verás al final del curso).

## 🧪 Pruébalo tú

1. Clasifica cada hallazgo: ¿es de código o de configuración?
2. Pídele al servidor del Campus un archivo que nunca debió quedar publicado.

## Idea clave

Una aplicación con código impecable puede caer por cómo se instaló. A02 trata de **todo lo que rodea al código**.
''',
    questions=[
        mc('¿En qué puesto quedó la Configuración de Seguridad en el OWASP Top 10:2025?',
           'Subió del puesto 5 al 2: es la categoría A02 de 2025.',
           'En el puesto 2, desde el puesto 5',
           'En el puesto 5, sin cambios',
           'En el puesto 8, bajó tres lugares',
           'En el puesto 10, el último de la lista',
           correct_at=0),
        mc('¿Dónde suele estar el problema en una configuración insegura?',
           'No está en la lógica del programa sino en cómo se instaló, desplegó o mantiene cada pieza: servidor, framework, base de datos o nube.',
           'En cómo se instala, despliega o mantiene el sistema',
           'En una línea concreta de la lógica de negocio',
           'En el navegador del usuario que visita el sitio',
           'Solamente en la base de datos de la aplicación',
           correct_at=1),
        mc('¿Cuál de estas NO es una mala configuración?',
           'Guardar las contraseñas con bcrypt es una buena práctica. Las otras tres son ejemplos clásicos de A02.',
           'Guardar las contraseñas con bcrypt y sal',
           'Dejar activo el modo debug en producción',
           'Mantener la clave por defecto del panel admin',
           'Dejar el listado de carpetas habilitado',
           correct_at=2),
        mc('¿Qué pregunta ayuda a reconocer una falla de configuración?',
           'Si la falla seguiría existiendo con un código perfecto, el problema está en la instalación o configuración.',
           '¿La falla seguiría ahí con un código perfecto?',
           '¿La falla ocurre solo en el celular?',
           '¿La falla aparece en el registro del servidor?',
           '¿La falla la encontró una herramienta automática?',
           correct_at=3),
        mc('¿Por qué las malas configuraciones se repiten tanto?',
           'La configuración se hace en cada servidor, entorno y actualización. Si depende de la memoria de alguien, un paso se olvida tarde o temprano.',
           'Porque se repiten pasos a mano en cada entorno',
           'Porque los servidores se configuran solos mal',
           'Porque los atacantes cambian la configuración',
           'Porque los navegadores ignoran la configuración',
           correct_at=0),
        act('Clasifica cada hallazgo de la revisión: ¿es un error de código o de configuración?',
            'Si el problema está en la lógica del programa es código; si está en cómo se instaló o se publicó algo, es configuración (A02).',
            Activity(
                type='classify',
                title='¿Código o configuración?',
                instructions='Estos son los hallazgos de la revisión del Campus. Ubica cada uno según dónde está el problema.',
                success='Bien separado. La columna de configuración es la que cubre este curso.',
                hint='Pregunta clave: si el código fuera perfecto, ¿la falla seguiría ahí?',
                config={
                    'buckets': [{'id': 'codigo', 'label': 'Error de código'}, {'id': 'config', 'label': 'Error de configuración'}],
                    'items': [
                        {'id': 'a', 'text': 'El archivo .env se puede descargar desde el navegador.'},
                        {'id': 'b', 'text': 'La búsqueda arma la consulta SQL pegando lo que escribe el usuario.'},
                        {'id': 'c', 'text': 'El panel de la base de datos sigue con usuario admin y clave admin.'},
                        {'id': 'd', 'text': 'Un error muestra el stack trace completo porque el modo debug quedó activo.'},
                        {'id': 'e', 'text': 'El endpoint de notas no revisa que la nota sea del estudiante.'},
                        {'id': 'f', 'text': 'El servidor no envía la cabecera Strict-Transport-Security.'},
                    ],
                },
                solution={'answers': {'a': 'config', 'b': 'codigo', 'c': 'config', 'd': 'config', 'e': 'codigo', 'f': 'config'}},
            )),
        act('Encuentra el archivo de configuración que el Campus dejó expuesto en su servidor web.',
            'El .env nunca debe estar en la carpeta pública. La corrección es de configuración: servir solo la carpeta pública, bloquear archivos ocultos y guardar los secretos en un gestor de secretos.',
            Activity(
                type='terminal',
                title='El archivo que nunca debió publicarse',
                instructions=(
                    '## Escenario\n\n'
                    'Muchos sitios publican un `robots.txt` para decirles a los buscadores qué no indexar:\n\n'
                    '```bash\ncurl https://campus.rutseg.lab/robots.txt\n```\n\n'
                    '```\nUser-agent: *\nDisallow: /backup/\nDisallow: /.env\n```\n\n'
                    '`robots.txt` no protege nada: les dice a los buscadores que no miren… y a cualquiera, dónde mirar. '
                    'El archivo `.env` guarda las variables de entorno: contraseñas de la base de datos y llaves de API.\n\n'
                    '## Tu misión\n\n'
                    'Pídele al servidor el archivo de variables de entorno que aparece en `robots.txt`.\n\n'
                    '> Usa el mismo formato del comando de ejemplo y cambia solo la ruta.'
                ),
                expected='curl https://campus.rutseg.lab/.env',
                accepted=['curl -i https://campus.rutseg.lab/.env', 'curl -s https://campus.rutseg.lab/.env',
                          'curl https://campus.rutseg.lab/.env -i', 'curl "https://campus.rutseg.lab/.env"'],
                hint='Reemplaza /robots.txt por /.env',
                config={'output': SALIDA_ENV},
                success='El servidor entregó el .env completo: la base de datos con su clave, el secreto de los tokens y la llave de pagos. Nadie hackeó nada: el archivo quedó en la carpeta pública.',
            )),
    ],
)

SALIDA_CABECERAS = '''HTTP/1.1 200 OK
Server: Apache/2.4.49 (Ubuntu)
X-Powered-By: PHP/7.4.3
Content-Type: text/html; charset=UTF-8
Set-Cookie: PHPSESSID=8f1c…; path=/'''

CUENTAS = Lab(
    slug='cuentas-por-defecto-y-exposicion',
    title='Cuentas por defecto y paneles expuestos',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por qué las cuentas por defecto y los paneles de administración expuestos son tan peligrosos, cómo un servidor revela su software y versión, y qué se cambia antes de publicar cualquier servicio.

## El escenario

Además de la plataforma, el Campus tiene servicios de apoyo: un panel para administrar la base de datos, otro para el servidor de aplicaciones y la interfaz del router de la sala de servidores. Los instaló un contratista hace un año.

## Cuentas que nadie cambió

Muchos productos traen una cuenta lista para el primer día, pensada para configurarse y cambiarse. El problema aparece cuando nadie la cambia:

| Producto (genérico) | Cuenta típica de fábrica |
|---|---|
| Router o cámara IP | `admin` / `admin` |
| Panel de base de datos | `root` / *(vacía)* |
| Servidor de aplicaciones | `manager` / `manager` |

No hace falta adivinar: esas combinaciones están en el **manual del fabricante**, público en internet.

## Paneles a la vista

Un panel de administración no debería estar en internet. Si tiene que existir, va detrás de una **VPN** o de una lista de IP permitidas, con **MFA** y una cuenta con nombre propio (no `admin` compartido).

## El servidor se presenta solo

Antes de intentar nada, un atacante (o un auditor) mira las **cabeceras** de la respuesta:

```bash
curl -sI https://campus.rutseg.lab
```

- `-s`: modo silencioso.
- `-I`: pide solo las cabeceras, sin el cuerpo.

Cabeceras como `Server: Apache/2.4.49` o `X-Powered-By: PHP/7.4.3` dicen el software **y la versión exacta**. Con eso se busca qué vulnerabilidades conocidas tiene esa versión. Ocultarlas no corrige nada, pero no hay razón para regalar la información; lo que sí corrige es **mantener todo actualizado**.

## Antes de publicar un servicio

- Cambiar o desactivar **toda** cuenta por defecto.
- Quitar del acceso público los paneles de administración.
- Desactivar lo que no se usa: páginas de ejemplo, consolas, puertos.
- Actualizar a una versión con soporte y no anunciar versiones en las cabeceras.

## 🧪 Pruébalo tú

1. Revisa qué cabeceras envía el servidor del Campus.
2. Entra al panel del servidor de aplicaciones con la cuenta de fábrica.

## Idea clave

La cuenta por defecto es la contraseña más fácil del mundo: la publicó el fabricante. Se cambia antes de encender el servicio, no después.
''',
    questions=[
        mc('¿Por qué las credenciales por defecto son tan peligrosas?',
           'Están en el manual del fabricante. Un atacante no adivina nada: prueba las combinaciones conocidas de ese producto.',
           'Porque están publicadas por el propio fabricante',
           'Porque siempre usan cifrado débil',
           'Porque solo existen en los routers caseros',
           'Porque obligan a un ataque de fuerza bruta largo',
           correct_at=1),
        mc('¿Qué hace la opción -I en curl -sI?',
           'Pide solo las cabeceras de la respuesta (como una petición HEAD), sin descargar el cuerpo de la página.',
           'Pide solo las cabeceras, sin el cuerpo',
           'Ignora los errores del certificado TLS',
           'Guarda la respuesta en un archivo',
           'Repite la petición hasta que funcione',
           correct_at=0),
        mc('La respuesta trae Server: Apache/2.4.49. ¿Qué gana un atacante con eso?',
           'Con el software y la versión exacta puede buscar vulnerabilidades conocidas de esa versión y preparar un ataque preciso.',
           'Saber qué fallas conocidas tiene esa versión',
           'La contraseña del administrador del servidor',
           'La ubicación física de la sala de servidores',
           'El contenido completo de la base de datos',
           correct_at=2),
        mc('El panel de la base de datos tiene que existir. ¿Cuál es la mejor opción?',
           'Detrás de una VPN o lista de IP permitidas, con MFA y cuentas personales, el panel deja de estar al alcance de cualquiera.',
           'Ponerlo tras una VPN, con MFA y cuentas propias',
           'Publicarlo con una ruta difícil de adivinar',
           'Publicarlo pero solo en horario de oficina',
           'Publicarlo con la cuenta admin compartida',
           correct_at=3),
        mc('Quitar la versión de la cabecera Server, ¿corrige una versión vulnerable?',
           'No: solo oculta la información. Lo que corrige el riesgo es actualizar el software a una versión con parches.',
           'No: oculta el dato, pero hay que actualizar',
           'Sí: sin versión visible no hay ataque posible',
           'Sí, siempre que también se oculte X-Powered-By',
           'Sí, si además se cambia el puerto del servidor',
           correct_at=0),
        act('Revisa qué cabeceras envía el servidor del Campus.',
            'curl -sI muestra solo las cabeceras. Server y X-Powered-By revelan software y versión exacta: información de reconocimiento gratis.',
            Activity(
                type='terminal',
                title='El servidor se presenta',
                instructions=(
                    '## Tu tarea\n\n'
                    'Pide **solo las cabeceras** de `https://campus.rutseg.lab`, en modo silencioso, sin descargar la página.'
                ),
                expected='curl -sI https://campus.rutseg.lab',
                accepted=['curl -Is https://campus.rutseg.lab', 'curl -s -I https://campus.rutseg.lab', 'curl -I -s https://campus.rutseg.lab',
                          'curl -I https://campus.rutseg.lab', 'curl --head https://campus.rutseg.lab', 'curl -sI https://campus.rutseg.lab/',
                          'curl -I https://campus.rutseg.lab/', 'curl -s --head https://campus.rutseg.lab'],
                hint='Combina -s (silencioso) con -I (solo cabeceras).',
                config={'output': SALIDA_CABECERAS},
                success='Apache 2.4.49 y PHP 7.4.3, a la vista de todos. Apache 2.4.49 tiene una vulnerabilidad conocida de lectura de archivos: un hallazgo para el informe.',
            )),
        act('Entra al panel del servidor de aplicaciones con la cuenta de fábrica.',
            'El panel aceptó manager / manager, la cuenta que trae el producto. Debió cambiarse antes de publicar el servicio y el panel no debería estar en internet.',
            Activity(
                type='http',
                title='La cuenta que trae la caja',
                instructions=(
                    'Este es el inicio de sesión del panel del servidor de aplicaciones del Campus (simulado).\n\n'
                    'Revisa la tabla de la lección: ¿cuál es la cuenta típica de fábrica de un **servidor de aplicaciones**? Úsala en el formulario.'
                ),
                success='Adentro del panel: desde ahí se pueden desplegar aplicaciones en el servidor. Todo con la cuenta que venía en el manual.',
                hint='En la tabla, el servidor de aplicaciones usa el mismo texto como usuario y como clave.',
                config={'host': 'https://campus.rutseg.lab:8443', 'request': {
                    'method': 'POST', 'path': '/manager/login', 'headers': {'Content-Type': 'application/x-www-form-urlencoded'},
                    'body': 'usuario=&clave='}, 'methods': ['POST', 'GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/manager/login', 'bodyRegex': r'usuario=manager&clave=manager$'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/html'},
                                      'body': '<h1>Gestor de aplicaciones</h1>\n<p>Aplicaciones desplegadas: /campus, /pagos, /ejemplos</p>\n<button>Desplegar nueva aplicación (.war)</button>'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/manager/login', 'bodyRegex': r'usuario=(admin|root)'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'text/plain'}, 'body': 'Credenciales incorrectas'},
                         'feedback': 'Esa es la cuenta típica de otro producto. Busca la del servidor de aplicaciones.'},
                        {'when': {'method': 'POST', 'path': '/manager/login'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'text/plain'}, 'body': 'Credenciales incorrectas'},
                         'feedback': 'No es esa. Usa la cuenta de fábrica de la tabla.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'text/plain'}, 'body': 'No encontrado'},
                },
            )),
    ],
)

LISTADO_BACKUP = '''<html><head><title>Index of /backup</title></head><body>
<h1>Index of /backup</h1>
<pre>
<a href="../">../</a>
<a href="campus_2026-10-01.sql.gz">campus_2026-10-01.sql.gz</a>    01-Oct-2026 02:00   48M
<a href="config.php.bak">config.php.bak</a>              14-Sep-2026 17:42   1.2K
<a href="notas_importar.csv">notas_importar.csv</a>          02-Nov-2026 09:15   310K
</pre></body></html>'''

CONFIG_BAK = '''<?php
// Configuración del Campus — copia antes de migrar
$db_host = "10.20.0.30";
$db_user = "campus_app";
$db_pass = "Cmp2026!";
$debug   = true;'''

LOG_ESCANEO = [
    ['03:12:01', '45.83.64.10', '/.git/HEAD', '404', '162'],
    ['03:12:01', '45.83.64.10', '/.env', '403', '199'],
    ['03:12:02', '45.83.64.10', '/backup.zip', '404', '162'],
    ['03:12:02', '45.83.64.10', '/wp-admin/', '404', '162'],
    ['03:12:03', '45.83.64.10', '/phpinfo.php', '200', '86120'],
    ['03:12:03', '45.83.64.10', '/server-status', '403', '199'],
    ['03:12:04', '45.83.64.10', '/config.php.bak', '404', '162'],
    ['03:12:04', '45.83.64.10', '/.DS_Store', '404', '162'],
    ['03:12:05', '45.83.64.10', '/admin/', '403', '199'],
]

ARCHIVOS = Lab(
    slug='archivos-y-errores-expuestos',
    title='Archivos olvidados, listado de carpetas y errores detallados',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué archivos y funciones del desarrollo no deben llegar a producción, por qué el listado de carpetas y los errores detallados son un regalo para un atacante, y cómo se ve en un registro un escaneo que los busca.

## El escenario

El Campus migró de servidor en septiembre. En la migración se hicieron copias "por si acaso" y se activó el modo *debug* para encontrar un error. Nadie volvió a revisar.

## Archivos que se quedan atrás

```
.git/            → el historial completo del repositorio, con secretos de commits viejos
.env             → variables de entorno: claves de base de datos y llaves de API
backup.zip       → una copia de todo el sitio
dump.sql.gz      → una copia de la base de datos
config.php.bak   → el ".bak" hace que el servidor lo entregue como texto, sin ejecutarlo
phpinfo.php      → una página que muestra toda la configuración del servidor
```

El caso del `.bak` es sutil: `config.php` se **ejecuta** y el visitante ve solo el resultado; `config.php.bak` no se reconoce como PHP y se **descarga tal cual**, con las contraseñas adentro.

## Listado de carpetas

Si una carpeta no tiene página de inicio y el servidor tiene el listado habilitado, muestra **todos sus archivos**: una página "Index of /backup". Basta con que alguien adivine el nombre de la carpeta.

## Errores demasiado detallados

Con el modo *debug* activo, un error muestra el *stack trace*: rutas de archivos, versiones de librerías, a veces fragmentos de consultas SQL y variables. Al usuario le basta *"algo salió mal, código 7F3A"*; el detalle va al **registro del servidor**.

## Así se ve un escaneo

Hay herramientas que prueban cientos de nombres conocidos (`/.git/HEAD`, `/.env`, `/backup.zip`, `/phpinfo.php`) en segundos. En el registro aparecen como muchas peticiones seguidas, de la misma IP, casi todas con 404 o 403. **La que responde 200 es el hallazgo.**

## Prevención

- Publicar solo la carpeta pública (`public/`, `dist/`), nunca la raíz del proyecto.
- Bloquear en el servidor web los archivos ocultos (`.*`) y las extensiones de respaldo (`.bak`, `.old`, `.sql`, `.zip`).
- Desactivar el listado de carpetas.
- Modo *debug* apagado en producción; errores genéricos al usuario y detalle en el registro.
- Las copias de seguridad van a un almacenamiento aparte, cifradas, nunca al servidor web.

## 🧪 Pruébalo tú

1. Explora la carpeta de copias del Campus y descarga el archivo que expone las credenciales.
2. Revisa el registro del escaneo de anoche y encuentra qué archivo sí respondió.

## Idea clave

Lo que se publica es todo lo que está en la carpeta pública. Si el proceso de despliegue no deja afuera lo del desarrollo, alguien lo va a encontrar.
''',
    questions=[
        mc('¿Por qué config.php.bak es más peligroso que config.php en un servidor PHP?',
           'El servidor ejecuta config.php y el visitante solo ve el resultado. El .bak no se reconoce como PHP y se entrega como texto, con las claves adentro.',
           'Porque el .bak se descarga como texto, sin ejecutarse',
           'Porque el .bak se ejecuta dos veces seguidas',
           'Porque el .bak ocupa más espacio en el disco',
           'Porque el navegador bloquea los archivos .bak',
           correct_at=0),
        mc('¿Qué riesgo tiene que la carpeta .git quede publicada?',
           'El historial del repositorio puede contener secretos que se borraron del código pero siguen en commits antiguos.',
           'Que se vean secretos que quedaron en commits viejos',
           'Que el sitio cargue más lento para los usuarios',
           'Ninguno, porque Git cifra todo su historial',
           'Que GitHub cierre la cuenta del proyecto',
           correct_at=1),
        mc('¿Qué muestra una página "Index of /backup"?',
           'Es el listado de carpetas: el servidor muestra todos los archivos de esa carpeta porque no tiene página de inicio y el listado está habilitado.',
           'Todos los archivos que hay en esa carpeta',
           'Un error del servidor por falta de espacio',
           'El índice de búsqueda de Google del sitio',
           'La lista de usuarios que hicieron copias',
           correct_at=2),
        mc('Un error en producción muestra el stack trace completo. ¿Qué debería verse?',
           'El usuario solo necesita un mensaje genérico con un código de referencia. El detalle técnico va al registro del servidor.',
           'Un mensaje genérico y el detalle en el registro',
           'El stack trace, para que el usuario lo reporte',
           'Una página en blanco sin ningún mensaje',
           'La consulta SQL que causó el error',
           correct_at=3),
        mc('¿Cuál es la forma más segura de manejar las copias de seguridad de la base de datos?',
           'En un almacenamiento aparte y cifradas, nunca en el servidor web. Así un error de configuración web no las expone.',
           'Guardarlas cifradas en un almacenamiento aparte',
           'Guardarlas en /backup con un nombre difícil',
           'Guardarlas en la raíz del proyecto, junto al código',
           'Guardarlas en el servidor con extensión .bak',
           correct_at=0),
        act('Explora la carpeta de copias del Campus y descarga el archivo que expone las credenciales.',
            'El listado de carpetas mostró todo el contenido de /backup, y config.php.bak se entregó como texto con la clave de la base de datos.',
            Activity(
                type='http',
                title='Lo que quedó de la migración',
                instructions=(
                    'Envía la petición tal como está: es la carpeta `/backup/` que aparecía en `robots.txt`.\n\n'
                    'Lee el listado y pide el archivo de **configuración** que quedó como respaldo.'
                ),
                success='config.php.bak entregó la IP, el usuario y la clave de la base de datos, y confirmó que el modo debug está activo. Tres fallas de configuración en un archivo.',
                hint='En el listado hay un archivo .php.bak. Pídelo con GET /backup/ seguido de su nombre.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/backup/', 'headers': {}, 'body': ''}, 'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/backup/config.php.bak'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/octet-stream'}, 'body': CONFIG_BAK},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'^/backup/?$'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/html'}, 'body': LISTADO_BACKUP},
                         'feedback': 'El servidor muestra todo lo que hay en la carpeta. ¿Cuál de esos archivos es de configuración?'},
                        {'when': {'method': 'GET', 'pathRegex': r'^/backup/(campus_2026-10-01\.sql\.gz|notas_importar\.csv)$'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/octet-stream'}, 'body': '(archivo binario de varios megas)'},
                         'feedback': 'También es grave que esté ahí, pero buscamos el archivo de configuración con las credenciales.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'text/plain'}, 'body': 'No encontrado'},
                },
            )),
        act('Revisa el registro del escaneo de anoche: ¿qué archivo respondió con éxito?',
            'De todas las rutas probadas, /phpinfo.php respondió 200 con 86 KB: la página completa de configuración del servidor quedó expuesta.',
            Activity(
                type='log',
                title='El escaneo de las 3 a. m.',
                instructions=(
                    'Este es el registro del servidor web a las 3 de la mañana. Una sola IP probó nombres de archivos conocidos en pocos segundos.\n\n'
                    'Filtra por el código `200` y escribe la **ruta** que sí respondió.'
                ),
                success='Correcto: /phpinfo.php. Es una página de pruebas que muestra versiones, rutas y variables del servidor; no debe existir en producción.',
                hint='Casi todo es 404 o 403. Busca la única fila con 200.',
                config={
                    'columns': ['Hora', 'IP', 'Ruta', 'Código', 'Bytes'],
                    'rows': LOG_ESCANEO,
                    'answerLabel': 'Ruta que respondió 200',
                },
                solution={'answer': '/phpinfo.php', 'accept': ['phpinfo.php', 'phpinfo'], 'mode': 'ci'},
            )),
    ],
)

MODULO_1 = Module(
    slug='fundamentos-configuracion-segura',
    title='Fundamentos de la configuración segura',
    description='Qué es una configuración insegura y los casos más comunes: archivos publicados por error, cuentas de fábrica, paneles a la vista y errores detallados.',
    labs=[QUE_ES, CUENTAS, ARCHIVOS],
)
