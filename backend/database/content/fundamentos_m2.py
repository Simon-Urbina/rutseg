from rutseg_content import Lab, Module, Activity, mc, act

SALIDA_NIKTO = '''- Nikto v2.5.0
+ Target IP:          10.10.10.1
+ Target Port:        80
+ Server: Apache/2.4.52 (Ubuntu)
+ /: The anti-clickjacking X-Frame-Options header is not present.
+ /: The X-Content-Type-Options header is not set.
+ /: Retrieved x-powered-by header: PHP/7.4.3.
+ /backup.zip: Potentially interesting backup/cert file found.
+ /uploads/: Directory indexing found.
+ /phpinfo.php: Output from the phpinfo() function was found.
+ 7 item(s) reported on remote host'''

SALIDA_GOBUSTER = '''===============================================================
Gobuster v3.6
===============================================================
[+] Url:        http://10.10.10.1
[+] Wordlist:   /usr/share/wordlists/dirb/common.txt
===============================================================
/.htaccess            (Status: 403) [Size: 279]
/admin                (Status: 301) [Size: 312]
/backup               (Status: 403) [Size: 279]
/css                  (Status: 301) [Size: 310]
/images               (Status: 301) [Size: 313]
/index.php            (Status: 200) [Size: 4870]
/js                   (Status: 301) [Size: 309]
/phpmyadmin           (Status: 403) [Size: 279]
/robots.txt           (Status: 200) [Size: 112]
/server-status        (Status: 403) [Size: 279]
/uploads              (Status: 301) [Size: 314]
Progress: 4614 / 4615 (99.98%)
==============================================================='''

SALIDA_NMAP = '''Starting Nmap 7.94 ( https://nmap.org )
Nmap scan report for 10.10.10.1
Host is up (0.0021s latency).
Not shown: 995 closed tcp ports (reset)
PORT     STATE    SERVICE    VERSION
22/tcp   open     ssh        OpenSSH 8.9p1 Ubuntu 3ubuntu0.6
80/tcp   open     http       Apache httpd 2.4.52 ((Ubuntu))
443/tcp  open     ssl/http   Apache httpd 2.4.52
3306/tcp open     mysql      MySQL 8.0.36
8080/tcp filtered http-proxy

Nmap done: 1 IP address (1 host up) scanned in 9.84 seconds'''

# ═════════════════════════════════════════════════════════════════════════════
# Módulo 2 — Reconocimiento y escaneo
# ═════════════════════════════════════════════════════════════════════════════

NMAP = Lab(
    slug='introduccion-nmap',
    title='Nmap: qué puertos y servicios expone un equipo',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás escanear un equipo con Nmap, leer su salida y decidir cuáles de los servicios expuestos son un riesgo.

## El escenario

El equipo de TI del **Campus RutSeg** te contrató para revisar el servidor `10.10.10.1`. Tienes la autorización firmada y el alcance dice: *un solo equipo, escaneo de puertos y servicios*. Tu primera pregunta es la de cualquier auditoría: **¿qué tiene abierto este equipo?**

## Qué hace Nmap

Nmap envía paquetes a cada puerto y mira cómo responde el equipo. Según la respuesta, clasifica el puerto:

| Estado | Significa |
|---|---|
| `open` | Hay un servicio escuchando y aceptó la conexión |
| `closed` | El equipo responde, pero nada escucha en ese puerto |
| `filtered` | No hubo respuesta: un firewall está bloqueando el paso |

## Los comandos que más usarás

```bash
nmap 10.10.10.1              # los 1000 puertos más comunes
nmap -sV 10.10.10.1          # además, qué programa y versión corre en cada puerto
nmap -p 22,80,443 10.10.10.1 # solo esos puertos
nmap -p- 10.10.10.1          # los 65535 puertos (tarda más)
```

La opción `-sV` es la que más información da: no basta con saber que el 80 está abierto, interesa saber que es **Apache 2.4.52**, porque con la versión se buscan vulnerabilidades conocidas.

## Cómo se lee la salida

```
PORT     STATE SERVICE VERSION
22/tcp   open  ssh     OpenSSH 8.9p1
3306/tcp open  mysql   MySQL 8.0.36
```

Cada fila es un puerto: número y protocolo, estado, servicio y versión. La pregunta que se hace un auditor en cada fila es: **¿este servicio tiene que verse desde aquí?** Un servidor web necesita el 80 y el 443; una base de datos abierta a toda la red, no.

## 🧪 Pruébalo tú

1. En la terminal, escanea `10.10.10.1` detectando las versiones de los servicios.
2. Luego revisa la salida completa de ese escaneo y encuentra el servicio que no debería estar expuesto.

## Errores comunes

- **Escanear sin autorización.** Un escaneo es el primer paso de un ataque y deja rastro en los registros del equipo; hazlo solo dentro del alcance.
- **Quedarse con los 1000 puertos por defecto.** Un servicio en un puerto raro no aparece; en una auditoría real se termina con `-p-`.
- **Confundir `filtered` con `closed`.** `filtered` no dice que no haya nada: dice que algo bloquea la vista.

## Idea clave

Nmap responde **qué está abierto y qué corre ahí**. El trabajo del auditor empieza después: decidir qué de eso sobra.
''',
    questions=[
        mc('¿Qué agrega la opción -sV a un escaneo de Nmap?',
           '-sV intenta identificar el programa y la versión de cada servicio abierto. Con la versión se pueden buscar vulnerabilidades conocidas.',
           'Detecta el programa y la versión de cada servicio',
           'Escanea los 65535 puertos en vez de los 1000 comunes',
           'Hace el escaneo más lento para no ser detectado',
           'Guarda el resultado en un archivo de texto plano',
           correct_at=1),
        mc('Nmap marca el puerto 8080 como filtered. ¿Qué significa?',
           'filtered quiere decir que no llegó respuesta: un firewall bloquea el puerto. No se sabe si hay un servicio detrás.',
           'Un firewall bloquea el puerto y no se sabe qué hay',
           'El puerto está cerrado y nada escucha en él',
           'Hay un servicio que aceptó la conexión sin problema',
           'El servicio usa cifrado y Nmap no pudo leerlo',
           correct_at=0),
        mc('¿Qué comando escanea los 65535 puertos de 10.10.10.1?',
           '-p- indica todos los puertos, del 1 al 65535. Sin esa opción, Nmap revisa solo los 1000 más comunes.',
           'nmap -p- 10.10.10.1',
           'nmap -sV 10.10.10.1',
           'nmap -F 10.10.10.1',
           'nmap -sn 10.10.10.1',
           correct_at=2),
        mc('En el servidor web del Campus aparecen abiertos 22, 80, 443 y 3306. ¿Cuál es el hallazgo más importante para reportar?',
           'El 3306 es MySQL. Un servidor web necesita 80 y 443; la base de datos solo debería aceptar conexiones de la aplicación, no de toda la red.',
           'La base de datos MySQL accesible desde la red',
           'El servidor web responde por HTTP y por HTTPS',
           'Que el servidor tenga SSH para administración',
           'Que Nmap haya detectado un sistema Ubuntu',
           correct_at=3),
        mc('Antes de escanear un equipo de una empresa, ¿qué necesitas?',
           'Un escaneo sin permiso puede encajar en el acceso abusivo de la Ley 1273. Se necesita autorización escrita con el alcance definido.',
           'Su autorización escrita con el alcance definido',
           'Saber la dirección IP pública de la empresa',
           'Un VPN para que no se vea tu dirección IP',
           'Que la empresa tenga un firewall instalado',
           correct_at=0),
        act('Escanea 10.10.10.1 detectando la versión de cada servicio.',
            'nmap -sV 10.10.10.1 lista los puertos abiertos y, para cada uno, el programa y la versión que responde.',
            Activity(
                type='terminal',
                title='Tu primer escaneo de servicios',
                instructions=(
                    '## Escenario\n\n'
                    'Tienes autorización para auditar el servidor del Campus en `10.10.10.1`.\n\n'
                    '## Tu tarea\n\n'
                    'Escribe el comando de Nmap que escanea ese equipo **y detecta la versión** de cada servicio.'
                ),
                expected='nmap -sV 10.10.10.1',
                accepted=['sudo nmap -sV 10.10.10.1', 'nmap -sV -p- 10.10.10.1', 'nmap -p- -sV 10.10.10.1', 'nmap -sC -sV 10.10.10.1',
                          'nmap -sV -sC 10.10.10.1', 'nmap -A 10.10.10.1', 'nmap -sV -T4 10.10.10.1', 'nmap -T4 -sV 10.10.10.1',
                          'nmap --version-all -sV 10.10.10.1', 'nmap -sV -Pn 10.10.10.1', 'nmap -Pn -sV 10.10.10.1'],
                hint='La opción que detecta versiones empieza por -s y termina en V (de version).',
                config={'output': SALIDA_NMAP},
                success='Escaneo listo: cinco puertos con su servicio y versión. Ahora toca leerlos con ojo de auditor.',
            )),
        act('¿Qué servicio del escaneo no debería estar expuesto en un servidor web?',
            'MySQL en el 3306 permite intentar conectarse directamente a la base de datos. Lo correcto es que escuche solo para la aplicación o detrás de un firewall.',
            Activity(
                type='log',
                title='Leer el resultado del escaneo',
                instructions=(
                    'Este es el resultado del escaneo, fila por fila. Filtra por `open` para ver solo lo abierto y pregúntate en cada fila: '
                    '**¿un servidor web necesita esto visible?**\n\n'
                    'Escribe el **número de puerto** del servicio que no debería estar expuesto.'
                ),
                success='Correcto: MySQL en el 3306. En el reporte iría como hallazgo con la recomendación de cerrarlo al exterior.',
                hint='SSH se usa para administrar y la web usa 80 y 443. ¿Cuál queda que sea una base de datos?',
                config={
                    'columns': ['Puerto', 'Estado', 'Servicio', 'Versión'],
                    'rows': [
                        ['22/tcp', 'open', 'ssh', 'OpenSSH 8.9p1 Ubuntu'],
                        ['80/tcp', 'open', 'http', 'Apache httpd 2.4.52'],
                        ['443/tcp', 'open', 'ssl/http', 'Apache httpd 2.4.52'],
                        ['3306/tcp', 'open', 'mysql', 'MySQL 8.0.36'],
                        ['8080/tcp', 'filtered', 'http-proxy', '—'],
                    ],
                    'answerLabel': 'Puerto que no debería estar expuesto',
                },
                solution={'answer': '3306', 'accept': ['3306/tcp', 'mysql', 'MySQL'], 'mode': 'ci'},
            )),
    ],
)

GOBUSTER_FILAS = [
    ['/.htaccess', '403', '279'],
    ['/admin', '301', '312'],
    ['/backup', '403', '279'],
    ['/css', '301', '310'],
    ['/images', '301', '313'],
    ['/index.php', '200', '4870'],
    ['/js', '301', '309'],
    ['/phpmyadmin', '403', '279'],
    ['/robots.txt', '200', '112'],
    ['/server-status', '403', '279'],
    ['/uploads', '301', '314'],
]

GOBUSTER = Lab(
    slug='reconocimiento-web',
    title='Gobuster: descubrir rutas ocultas',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás descubrir rutas que un sitio no enlaza, leer los códigos de respuesta de Gobuster y decidir qué rutas merecen atención.

## El escenario

El escaneo de Nmap mostró que el Campus tiene un servidor web en el puerto 80. La página de inicio solo enlaza tres secciones, pero un servidor web suele guardar mucho más: paneles de administración, copias de seguridad, carpetas de subida de archivos. Nadie las enlaza, pero **siguen ahí si alguien sabe el nombre**.

## Cómo funciona Gobuster

Gobuster toma una **lista de palabras** (una por línea: `admin`, `backup`, `login`…) y pide cada una como ruta: `http://10.10.10.1/admin`, `http://10.10.10.1/backup`… Luego te muestra las que no dieron 404. Es fuerza bruta de nombres: no adivina nada que no esté en la lista.

```bash
gobuster dir -u http://10.10.10.1 -w /usr/share/wordlists/dirb/common.txt
```

- `dir`: modo de búsqueda de directorios y archivos.
- `-u`: la URL objetivo.
- `-w`: la lista de palabras.
- `-x php,txt,zip` *(opcional)*: prueba además cada palabra con esas extensiones.

## Cómo se lee el resultado

| Código | Lectura del auditor |
|---|---|
| 200 | Existe y se puede ver: revisa qué muestra |
| 301 | Existe y es un directorio (redirige a `/ruta/`) |
| 403 | **Existe**, pero está prohibido. Confirma que la ruta está ahí |
| 404 | No existe (Gobuster no lo muestra) |

Un 403 no es un callejón sin salida: confirma que la ruta existe. `/backup` con 403 te dice que hay una carpeta de copias de seguridad, y vale la pena buscar archivos dentro con `-x zip,sql`.

## 🧪 Pruébalo tú

1. Lanza Gobuster contra `http://10.10.10.1` con la lista `common.txt`.
2. Revisa el resultado completo y cuenta cuántas rutas existen pero están prohibidas.

## Defensa

- No guardes copias de seguridad ni paneles dentro de la carpeta pública del sitio.
- Protege los paneles con autenticación y, si se puede, limita su acceso por red.
- `robots.txt` no protege nada: es una lista pública de lo que no quieres indexado, y los atacantes la leen primero.

## Idea clave

Que una ruta no esté enlazada no significa que esté escondida. **Gobuster encuentra lo que el sitio no muestra**, y un 403 también es información.
''',
    questions=[
        mc('¿Cómo descubre Gobuster las rutas de un sitio?',
           'Gobuster prueba como ruta cada palabra de una lista y reporta las que existen. No puede encontrar nombres que no estén en la lista.',
           'Prueba como ruta cada palabra de una lista',
           'Lee el mapa del sitio que publica el servidor',
           'Sigue todos los enlaces desde la página de inicio',
           'Le pide al servidor el listado de sus carpetas',
           correct_at=0),
        mc('Gobuster muestra /backup con código 403. ¿Qué te dice eso?',
           '403 significa que la ruta existe pero el servidor no permite verla. Es una pista valiosa: hay una carpeta de copias de seguridad.',
           'Que la ruta existe, pero no se permite verla',
           'Que la ruta no existe en el servidor del sitio',
           'Que el servidor falló al procesar la petición',
           'Que la ruta redirige a la página de inicio',
           correct_at=1),
        mc('¿Qué opción de Gobuster sirve para probar también cada palabra con extensiones, como admin.php o backup.zip?',
           '-x agrega extensiones a cada palabra de la lista. Es útil para encontrar archivos, no solo directorios.',
           '-x php,zip', '-u php,zip', '-w php,zip', '-t php,zip', correct_at=0),
        mc('El administrador del Campus dice que /admin está seguro porque "no está enlazado desde ninguna página". ¿Qué le respondes?',
           'No enlazar una ruta no la protege. Herramientas como Gobuster la encuentran probando nombres comunes; la protección real es autenticación y control de acceso.',
           'Que Gobuster la encuentra igual; necesita autenticación',
           'Que tiene razón mientras la ruta no salga en Google',
           'Que basta con agregarla al archivo robots.txt',
           'Que debe cambiarle el nombre por uno más largo',
           correct_at=2),
        mc('¿Por qué un atacante revisa primero el archivo robots.txt?',
           'robots.txt es público y suele listar rutas que el dueño no quiere ver en buscadores, lo que a menudo señala zonas sensibles.',
           'Porque suele listar rutas que el dueño quiere ocultar',
           'Porque contiene las contraseñas de los buscadores',
           'Porque desactiva la protección contra fuerza bruta',
           'Porque ahí se guardan los registros de las visitas',
           correct_at=3),
        act('Lanza Gobuster contra el servidor web del Campus con la lista common.txt.',
            'gobuster dir -u http://10.10.10.1 -w /usr/share/wordlists/dirb/common.txt prueba cada palabra de la lista como ruta del sitio.',
            Activity(
                type='terminal',
                title='Buscar rutas que el sitio no muestra',
                instructions=(
                    '## Escenario\n\n'
                    'El servidor web del Campus responde en `http://10.10.10.1`. La lista de palabras está en '
                    '`/usr/share/wordlists/dirb/common.txt`.\n\n'
                    '## Tu tarea\n\n'
                    'Escribe el comando de Gobuster, en modo `dir`, que busque rutas en ese sitio con esa lista.'
                ),
                expected='gobuster dir -u http://10.10.10.1 -w /usr/share/wordlists/dirb/common.txt',
                accepted=['gobuster dir -w /usr/share/wordlists/dirb/common.txt -u http://10.10.10.1',
                          'gobuster dir --url http://10.10.10.1 --wordlist /usr/share/wordlists/dirb/common.txt',
                          'gobuster dir --wordlist /usr/share/wordlists/dirb/common.txt --url http://10.10.10.1',
                          'gobuster dir -u http://10.10.10.1/ -w /usr/share/wordlists/dirb/common.txt',
                          'gobuster dir -u http://10.10.10.1 -w /usr/share/wordlists/dirb/common.txt -x php,txt,zip',
                          'gobuster dir -u http://10.10.10.1 -w /usr/share/wordlists/dirb/common.txt -t 50'],
                hint='La estructura es: gobuster dir -u <URL> -w <ruta de la lista>.',
                config={'output': SALIDA_GOBUSTER},
                success='Gobuster terminó y encontró once rutas. Toca revisarlas una por una.',
            )),
        act('¿Cuántas rutas existen pero están prohibidas (código 403)?',
            'Son 4: /.htaccess, /backup, /phpmyadmin y /server-status. Cada una confirma que la ruta existe aunque no se pueda ver.',
            Activity(
                type='log',
                title='Leer lo que encontró Gobuster',
                instructions=(
                    'Este es el resultado de Gobuster. Agrupa por **Código** o filtra por `403`.\n\n'
                    'Escribe **cuántas rutas** existen pero están prohibidas.'
                ),
                success='Son cuatro. /backup y /phpmyadmin son las que irían primero en el reporte: confirman una carpeta de copias y un panel de base de datos.',
                hint='Agrupa por la columna Código y mira cuántas filas tiene el grupo 403.',
                config={'columns': ['Ruta', 'Código', 'Tamaño'], 'rows': GOBUSTER_FILAS, 'answerLabel': 'Número de rutas con 403'},
                solution={'answer': '4', 'accept': ['cuatro'], 'mode': 'ci'},
            )),
    ],
)

CURL = Lab(
    slug='cabeceras-con-curl',
    title='curl: lo que el servidor cuenta de sí mismo',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás pedirle a un servidor solo sus cabeceras con `curl`, reconocer las que revelan tecnología y versión, y cuáles faltan por seguridad.

## El escenario

Gobuster ya te dio un mapa del sitio del Campus. Ahora quieres saber con qué está hecho: qué servidor web, qué lenguaje, qué versión. No necesitas atacarlo; muchas veces **el servidor lo dice solo**, en las cabeceras de cada respuesta.

## curl en una línea

`curl` hace peticiones HTTP desde la terminal. Con `-I` envía una petición `HEAD`, que pide solo las cabeceras, sin el cuerpo de la página:

```bash
curl -I http://10.10.10.1
```

```http
HTTP/1.1 200 OK
Server: Apache/2.4.52 (Ubuntu)
X-Powered-By: PHP/7.4.3
Content-Type: text/html; charset=UTF-8
```

## Cabeceras que hablan de más

| Cabecera | Qué revela |
|---|---|
| `Server` | Programa y versión del servidor web |
| `X-Powered-By` | Lenguaje o framework y su versión |
| `X-AspNet-Version` | Versión de .NET |

Saber que el sitio usa **PHP 7.4.3**, una versión sin soporte desde 2022, le ahorra trabajo a un atacante: va directo a las vulnerabilidades conocidas de esa versión. Ocultar la versión no arregla nada, pero no hay por qué regalarla.

## Cabeceras que deberían estar

Estas cabeceras protegen al navegador del usuario. Que falten también es un hallazgo:

| Cabecera | Para qué sirve |
|---|---|
| `Strict-Transport-Security` | Obliga a usar HTTPS en las siguientes visitas |
| `Content-Security-Policy` | Limita de dónde se pueden cargar scripts (frena XSS) |
| `X-Content-Type-Options: nosniff` | Evita que el navegador "adivine" el tipo de un archivo |
| `X-Frame-Options` o `frame-ancestors` | Evita que el sitio se cargue dentro de otro (clickjacking) |

## 🧪 Pruébalo tú

En el editor de peticiones, pide solo las cabeceras de la página de inicio del Campus y encuentra la versión de PHP.

## Defensa

- En Apache, `ServerTokens Prod` y `ServerSignature Off` ocultan la versión.
- En PHP, `expose_php = Off` elimina `X-Powered-By`.
- Y, sobre todo, **actualizar**: ocultar una versión vieja no la hace segura.

## Idea clave

Antes de atacar, se escucha. `curl -I` muestra **lo que el servidor cuenta de sí mismo** y lo que no hace para proteger a sus usuarios.
''',
    questions=[
        mc('¿Qué hace la opción -I de curl?',
           '-I envía una petición HEAD: el servidor devuelve solo las cabeceras, sin el cuerpo de la página.',
           'Pide solo las cabeceras con una petición HEAD',
           'Ignora los errores del certificado del sitio',
           'Incluye las cabeceras de la petición en pantalla',
           'Instala el certificado del servidor en el equipo',
           correct_at=0),
        mc('Una respuesta trae la cabecera "X-Powered-By: PHP/7.4.3". ¿Por qué es un hallazgo?',
           'Revela el lenguaje y una versión sin soporte. Con ese dato un atacante busca directamente las vulnerabilidades conocidas de esa versión.',
           'Revela una versión de PHP vieja y sin soporte',
           'Indica que el sitio no usa cifrado en absoluto',
           'Demuestra que el sitio ya fue comprometido',
           'Indica que PHP corre con permisos de root',
           correct_at=1),
        mc('¿Qué cabecera obliga al navegador a usar HTTPS en las visitas siguientes?',
           'Strict-Transport-Security (HSTS) le dice al navegador que, por un tiempo, solo se conecte al sitio por HTTPS.',
           'Strict-Transport-Security',
           'Content-Security-Policy',
           'X-Content-Type-Options',
           'Access-Control-Allow-Origin',
           correct_at=0),
        mc('El administrador oculta la versión de Apache con ServerTokens Prod, pero no actualiza. ¿Qué tan seguro quedó?',
           'Ocultar la versión dificulta un poco el reconocimiento, pero las vulnerabilidades siguen ahí y se pueden probar a ciegas. La solución es actualizar.',
           'Igual de vulnerable: solo ocultó la versión',
           'Protegido, porque ya nadie conoce la versión',
           'Protegido, siempre que también use HTTPS',
           'Más vulnerable que antes de ocultarla',
           correct_at=2),
        mc('¿Qué cabecera ayuda a frenar ataques XSS limitando de dónde se cargan scripts?',
           'Content-Security-Policy define de qué orígenes puede cargar scripts, estilos e imágenes la página.',
           'Content-Security-Policy',
           'Strict-Transport-Security',
           'X-Powered-By',
           'Cache-Control',
           correct_at=3),
        act('Pide solo las cabeceras de la página de inicio del Campus.',
            'Una petición HEAD a / devuelve las cabeceras sin el cuerpo. Entre ellas aparecen Server y X-Powered-By con sus versiones.',
            Activity(
                type='http',
                title='Escuchar lo que dice el servidor',
                instructions=(
                    'Equivale a `curl -I http://10.10.10.1`.\n\n'
                    '1. Cambia el método a **HEAD** y envía la petición a `/`.\n'
                    '2. Busca en las cabeceras de la respuesta la versión de PHP.'
                ),
                success='Ahí está: Apache 2.4.52 y PHP 7.4.3, y ninguna cabecera de seguridad. Tres hallazgos sin enviar un solo ataque.',
                hint='Arriba a la izquierda está el selector de método: elige HEAD y deja la ruta en /.',
                config={'host': 'http://10.10.10.1', 'request': {'method': 'GET', 'path': '/', 'headers': {}, 'body': ''},
                        'methods': ['GET', 'HEAD', 'POST', 'OPTIONS']},
                solution={
                    'routes': [
                        {'when': {'method': 'HEAD', 'path': '/'},
                         'response': {'status': 200, 'headers': {'Server': 'Apache/2.4.52 (Ubuntu)', 'X-Powered-By': 'PHP/7.4.3',
                                                                 'Content-Type': 'text/html; charset=UTF-8', 'Set-Cookie': 'PHPSESSID=9f2c7a1e; path=/'},
                                      'body': ''},
                         'success': True},
                        {'when': {'method': 'GET', 'path': '/'},
                         'response': {'status': 200, 'headers': {'Server': 'Apache/2.4.52 (Ubuntu)', 'X-Powered-By': 'PHP/7.4.3',
                                                                 'Content-Type': 'text/html; charset=UTF-8'},
                                      'body': '<!doctype html>\n<html lang="es">\n<head><title>Campus RutSeg</title></head>\n<body>\n  <h1>Bienvenido al Campus</h1>\n  …\n</body>\n</html>'},
                         'feedback': 'Con GET llegó toda la página. curl -I usa HEAD: pide solo las cabeceras. Cambia el método.'},
                        {'when': {'method': 'OPTIONS', 'path': '/'},
                         'response': {'status': 200, 'headers': {'Allow': 'GET, POST, OPTIONS, HEAD', 'Server': 'Apache/2.4.52 (Ubuntu)'}, 'body': ''},
                         'feedback': 'OPTIONS muestra qué métodos acepta el servidor. Buena idea, pero la tarea pide HEAD.'},
                        {'when': {'method': 'HEAD'},
                         'response': {'status': 404, 'headers': {'Server': 'Apache/2.4.52 (Ubuntu)'}, 'body': ''},
                         'feedback': 'El método es el correcto, pero la ruta debe ser / (la página de inicio).'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Server': 'Apache/2.4.52 (Ubuntu)', 'Content-Type': 'text/html'}, 'body': '<h1>Not Found</h1>'},
                },
            )),
    ],
)

NIKTO = Lab(
    slug='nikto-web-scanner',
    title='Nikto: revisión automática de un servidor web',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás lanzar Nikto contra un servidor web, leer su reporte y separar los hallazgos graves de los informativos.

## El escenario

Ya tienes los puertos (Nmap), las rutas (Gobuster) y las versiones (curl). Nikto junta muchas de esas revisiones y otras miles más en un solo escaneo automático del servidor web del Campus.

## Qué revisa Nikto

Nikto tiene una base de datos con miles de pruebas conocidas:

- Archivos peligrosos que no deberían estar publicados (`/backup.zip`, `/.git/`, `phpinfo.php`).
- Versiones viejas de servidores y lenguajes.
- Cabeceras de seguridad que faltan.
- Configuraciones por defecto: páginas de ejemplo, listados de directorios.

```bash
nikto -h http://10.10.10.1
```

`-h` indica el objetivo. Con `-o reporte.html` guardas el resultado en un archivo.

## Nikto hace ruido

Nikto no intenta pasar desapercibido: envía miles de peticiones en pocos minutos y **cualquier sistema de detección lo nota**. Por eso se usa en auditorías autorizadas, no para "echar un vistazo".

## Cómo priorizar el reporte

No todo lo que reporta Nikto es igual de grave. Una forma simple de ordenarlo:

| Prioridad | Ejemplos |
|---|---|
| Alta | Copias de seguridad o archivos de configuración descargables, `.git` expuesto |
| Media | Versiones sin soporte, listado de directorios activo |
| Baja | Cabeceras de seguridad que faltan, versión visible en `Server` |

Nikto también da **falsos positivos**: antes de reportar, confirma cada hallazgo a mano (por ejemplo, abriendo la ruta).

## 🧪 Pruébalo tú

1. Lanza Nikto contra el servidor web del Campus.
2. Revisa el reporte y encuentra la ruta que expone una copia de seguridad descargable.

## Idea clave

Nikto es rápido y ruidoso, y su reporte es **un punto de partida, no la conclusión**: se prioriza y se confirma antes de entregarlo.
''',
    questions=[
        mc('¿Qué opción de Nikto indica el servidor que se va a revisar?',
           '-h (host) recibe la URL o IP del objetivo. -o guarda el reporte en un archivo.',
           '-h', '-o', '-u', '-w', correct_at=2),
        mc('¿Por qué Nikto no es adecuado para un reconocimiento discreto?',
           'Nikto envía miles de peticiones en poco tiempo y no intenta ocultarse, así que los sistemas de detección lo notan enseguida.',
           'Envía miles de peticiones y no intenta ocultarse',
           'Solo funciona si el sitio no tiene HTTPS activo',
           'Necesita un usuario y contraseña del sitio web',
           'Borra los registros del servidor al terminar',
           correct_at=0),
        mc('Nikto reporta "/backup.zip: archivo de respaldo encontrado". ¿Qué haces antes de ponerlo en el informe?',
           'Nikto puede dar falsos positivos. Se confirma que la ruta existe y es descargable, con el mínimo de evidencia, sin abrir ni copiar datos de más.',
           'Confirmo que existe y es descargable, sin copiar datos',
           'Lo reporto tal cual, porque Nikto nunca se equivoca',
           'Lo descargo completo para revisar qué hay dentro',
           'Lo descarto, porque los .zip no son un riesgo real',
           correct_at=1),
        mc('¿Cuál de estos hallazgos de Nikto es más grave?',
           'Un .git expuesto permite descargar el código fuente y su historial, que a menudo incluye contraseñas. Las cabeceras faltantes y la versión visible son de prioridad baja.',
           'El directorio /.git/ es accesible desde la web',
           'Falta la cabecera X-Content-Type-Options',
           'La cabecera Server muestra la versión de Apache',
           'El servidor responde al método OPTIONS',
           correct_at=0),
        mc('Nikto, Gobuster y Nmap son herramientas automáticas. ¿Qué parte del trabajo siguen haciendo las personas?',
           'Las herramientas encuentran indicios. La auditora decide qué es real, qué tan grave es y cómo se corrige, y lo explica en el informe.',
           'Confirmar, priorizar y explicar cada hallazgo',
           'Escribir a mano cada petición que se envía',
           'Nada: el reporte se entrega tal como sale',
           'Solo elegir el orden en que se lanzan',
           correct_at=3),
        act('Lanza Nikto contra el servidor web del Campus.',
            'nikto -h http://10.10.10.1 revisa el servidor contra su base de pruebas conocidas y lista lo que encuentra.',
            Activity(
                type='terminal',
                title='Revisión automática del servidor',
                instructions=(
                    '## Escenario\n\n'
                    'El alcance de tu auditoría incluye el servidor web `http://10.10.10.1`.\n\n'
                    '## Tu tarea\n\n'
                    'Escribe el comando de Nikto que lo revisa.'
                ),
                expected='nikto -h http://10.10.10.1',
                accepted=['nikto -h 10.10.10.1', 'nikto -host http://10.10.10.1', 'nikto -host 10.10.10.1', 'nikto -h http://10.10.10.1/',
                          'nikto -h http://10.10.10.1 -o reporte.html', 'nikto -h http://10.10.10.1 -output reporte.html'],
                hint='Nikto usa -h seguido del objetivo.',
                config={'output': SALIDA_NIKTO},
                success='Nikto terminó con siete hallazgos. Ahora hay que leerlos y priorizarlos.',
            )),
        act('¿Qué ruta expone una copia de seguridad descargable?',
            '/backup.zip devuelve 200: el archivo se puede descargar. Puede contener el código del sitio y credenciales; va de primero en el informe.',
            Activity(
                type='log',
                title='Priorizar el reporte de Nikto',
                instructions=(
                    'Este es el reporte de Nikto. Filtra por palabras como `backup` o `respaldo`.\n\n'
                    'Escribe la **ruta** del archivo de copia de seguridad que cualquiera puede descargar.'
                ),
                success='Correcto: /backup.zip. Es el hallazgo de mayor prioridad del reporte.',
                hint='Busca una fila que hable de un archivo de respaldo con una extensión de archivo comprimido.',
                config={
                    'columns': ['ID', 'Ruta', 'Hallazgo'],
                    'rows': [
                        ['000001', '/', 'Server: Apache/2.4.52 (Ubuntu) — versión visible en la cabecera'],
                        ['000002', '/', 'Falta la cabecera X-Frame-Options (riesgo de clickjacking)'],
                        ['000003', '/', 'Falta la cabecera X-Content-Type-Options'],
                        ['000004', '/', 'X-Powered-By: PHP/7.4.3 — versión sin soporte'],
                        ['000005', '/backup.zip', 'Archivo de respaldo encontrado (200, 18 MB)'],
                        ['000006', '/uploads/', 'Listado de directorio activo'],
                        ['000007', '/phpinfo.php', 'phpinfo() expone la configuración completa de PHP'],
                    ],
                    'answerLabel': 'Ruta del respaldo',
                },
                solution={'answer': '/backup.zip', 'accept': ['backup.zip', 'http://10.10.10.1/backup.zip'], 'mode': 'ci'},
            )),
    ],
)

MODULO_2 = Module(
    slug='reconocimiento-escaneo',
    title='Reconocimiento y escaneo',
    description='Con autorización, averiguar qué expone un servidor: puertos y servicios con Nmap, rutas con Gobuster, cabeceras con curl y revisión automática con Nikto.',
    labs=[NMAP, GOBUSTER, CURL, NIKTO],
)
