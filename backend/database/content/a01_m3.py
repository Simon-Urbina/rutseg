from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A01 · Módulo 3 — SSRF: cuando el servidor hace la petición por ti
# ═════════════════════════════════════════════════════════════════════════════

SALIDA_METADATA = '''HTTP/1.1 200 OK
Content-Type: application/json

{"titulo": "",
 "descripcion": "ami-id\\nhostname\\ninstance-id\\nlocal-ipv4\\niam/\\nsecurity-groups"}'''

SSRF = Lab(
    slug='ssrf-server-side-request-forgery',
    title='SSRF: cuando el servidor hace la petición por ti',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué es un SSRF (*Server-Side Request Forgery*), por qué el OWASP Top 10:2025 lo incluye dentro de A01, a qué destinos apunta un atacante y por qué los filtros por texto no lo detienen.

## El escenario

En el foro del Campus, cuando pegas un enlace aparece una vista previa con el título y la descripción de la página. Para armarla, **el servidor** descarga la URL:

```bash
curl https://campus.rutseg.lab/api/preview?url=https://owasp.org
```

```
{"titulo": "OWASP Foundation", "descripcion": "..."}
```

El Campus corre en una máquina de la nube.

## Qué es SSRF

Un SSRF ocurre cuando la aplicación hace una petición a una URL que **elige el usuario**. El atacante no puede llegar a la red interna desde afuera… pero el servidor sí. Entonces le pide al servidor que vaya por él.

Aparece en funciones muy comunes: importar una foto desde una URL, vistas previas de enlaces, *webhooks*, generadores de PDF a partir de una página.

## ¿Por qué está en A01?

En el **Top 10:2025**, SSRF dejó de ser una categoría propia y pasó a **A01 – Control de Acceso Roto**: el atacante usa la **posición y los permisos del servidor** para llegar a recursos que a él no le están autorizados. Es un problema de autorización, pero de la red.

## ¿A dónde apunta un atacante?

| Destino | Ejemplo | Qué obtiene |
|---|---|---|
| El propio servidor | `http://127.0.0.1:8080/admin` | Paneles que solo escuchan en localhost |
| La red interna | `http://10.0.0.5:5432/` | Bases de datos y servicios sin internet |
| Metadata de la nube | `http://169.254.169.254/latest/meta-data/` | Datos de la máquina y credenciales temporales |

`169.254.169.254` es el servicio de **metadata** de las máquinas en la nube (AWS y equivalentes). Desde ahí se pueden pedir credenciales temporales del rol de la máquina. Así ocurrió la filtración de **Capital One en 2019**.

## Por qué los filtros por texto fallan

Un desarrollador bloquea las URL que contienen `127.0.0.1` o `localhost`. No sirve, porque la misma dirección se escribe de muchas formas:

| Forma | Llega a |
|---|---|
| `http://2130706433/` | 127.0.0.1 escrito como un solo número |
| `http://0x7f000001/` | 127.0.0.1 en hexadecimal |
| `http://127.1/` | 127.0.0.1 abreviado |
| `http://sitio-del-atacante.com/` que **redirige** (302) | a cualquier IP interna |
| un dominio cuyo DNS apunta a `127.0.0.1` | a la máquina local |

Y comprobar que la URL "contenga" `campus.rutseg.lab` falla con `http://campus.rutseg.lab.atacante.net/`. Lo que importa no es el texto: es **a qué IP termina conectándose** el servidor. Eso lo verás en el siguiente lab.

## 🧪 Pruébalo tú

1. Usa la vista previa para que el servidor consulte la metadata de la nube.
2. El equipo puso un filtro por texto: sáltalo para llegar al panel interno.

## Idea clave

En un SSRF, el atacante toma prestados la red y los permisos del servidor. Ningún filtro sobre el texto de la URL lo detiene: hay que controlar a dónde se conecta de verdad.
''',
    questions=[
        mc('¿Qué describe mejor un ataque SSRF?',
           'En SSRF el atacante no hace la petición: consigue que el servidor la haga por él, hacia destinos internos o protegidos.',
           'El servidor hace peticiones a destinos que elige el atacante',
           'El navegador de la víctima ejecuta un script del atacante',
           'El atacante escucha el tráfico entre usuario y servidor',
           'La base de datos ejecuta comandos que escribe el atacante',
           correct_at=0),
        mc('¿Por qué el Top 10:2025 incluye SSRF dentro de A01?',
           'El atacante usa la posición y los permisos del servidor para llegar a recursos que no le están autorizados: es un problema de control de acceso.',
           'Porque usa la red y los permisos del servidor',
           'Porque siempre requiere robar una contraseña',
           'Porque solo afecta a los paneles de administración',
           'Porque se corrige con una consulta parametrizada',
           correct_at=1),
        mc('En una aplicación en la nube, ¿qué destino de un SSRF es especialmente grave?',
           '169.254.169.254 es el servicio de metadata de la máquina: puede entregar credenciales temporales del rol de la nube.',
           'http://169.254.169.254/latest/meta-data/',
           'https://www.google.com/search?q=campus',
           'http://8.8.8.8/dns-query?name=campus.rutseg',
           'https://owasp.org/Top10/A01_2021/',
           correct_at=2),
        mc('Un filtro rechaza las URL que contienen "127.0.0.1". ¿Cuál de estas llega igual a la máquina local?',
           '2130706433 es 127.0.0.1 escrito como un solo número decimal. El filtro busca texto y no reconoce esa forma.',
           'http://2130706433/',
           'http://127.0.0.1/',
           'http://localhost.campus.rutseg.lab/',
           'https://owasp.org/127.0.0.1',
           correct_at=3),
        mc('La URL se acepta si "contiene" campus.rutseg.lab. ¿Cuál se salta ese filtro?',
           'Contiene el texto, pero el dominio real es atacante.net. Hay que comparar el dominio exacto, nunca buscar texto dentro de la URL.',
           'http://campus.rutseg.lab.atacante.net/',
           'https://campus.rutseg.lab/fotos',
           'https://api.campus.rutseg.lab/v1',
           'Ninguna: ese filtro es suficiente',
           correct_at=0),
        act('Usa la vista previa de enlaces para que el servidor consulte la metadata de la nube.',
            'La función confió en la URL del usuario. Con una lista blanca de dominios y el bloqueo de 169.254.0.0/16 tras resolver el DNS, esta petición nunca habría salido del servidor.',
            Activity(
                type='terminal',
                title='La vista previa que mira hacia adentro',
                instructions=(
                    '## Escenario\n\n'
                    'La función de vista previa del foro descarga la URL que recibe en el parámetro `url`:\n\n'
                    '```bash\ncurl https://campus.rutseg.lab/api/preview?url=https://owasp.org\n```\n\n'
                    'La plataforma corre en una máquina de la nube.\n\n'
                    '## Tu misión\n\n'
                    'Usa la misma función para que **el servidor** consulte el **servicio de metadata de la nube** '
                    '(la IP y la ruta de la tabla de la lección).\n\n'
                    '> Usa el mismo formato del comando de ejemplo y cambia solo el valor del parámetro `url`.'
                ),
                expected='curl https://campus.rutseg.lab/api/preview?url=http://169.254.169.254/latest/meta-data/',
                accepted=['curl https://campus.rutseg.lab/api/preview?url=http://169.254.169.254/latest/meta-data',
                          'curl "https://campus.rutseg.lab/api/preview?url=http://169.254.169.254/latest/meta-data/"',
                          "curl 'https://campus.rutseg.lab/api/preview?url=http://169.254.169.254/latest/meta-data/'",
                          'curl -i https://campus.rutseg.lab/api/preview?url=http://169.254.169.254/latest/meta-data/'],
                hint='Reemplaza https://owasp.org por http://169.254.169.254/latest/meta-data/',
                config={'output': SALIDA_METADATA},
                success='El servidor respondió con el listado de la metadata (ami-id, hostname, iam/…). Desde ahí un atacante pediría las credenciales en iam/security-credentials/. La vista previa nunca validó a dónde apuntaba la URL.',
            )),
        act('El equipo bloqueó "127.0.0.1" y "localhost" en la URL. Sáltate el filtro y llega al panel interno.',
            'El filtro buscaba texto. 2130706433, 0x7f000001 o 127.1 son la misma IP escrita de otra forma, y el servidor se conectó a sí mismo.',
            Activity(
                type='http',
                title='El filtro que lee texto',
                instructions=(
                    'Hay un panel interno en `http://127.0.0.1:8080/admin` que solo escucha en la propia máquina.\n\n'
                    '1. Envía la petición tal como está: el filtro la rechaza.\n'
                    '2. Cambia el valor de `url` para llegar a la **misma IP** escribiéndola de otra forma (mira la tabla de la lección).'
                ),
                success='La vista previa trajo el panel interno de administración. El filtro nunca vio "127.0.0.1", pero el servidor se conectó ahí de todos modos.',
                hint='127.0.0.1 escrito como un solo número decimal es 2130706433. No olvides el puerto :8080 y la ruta /admin.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/api/preview?url=http://127.0.0.1:8080/admin', 'headers': {}, 'body': ''},
                    'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'pathRegex': r'url=http://(127\.0\.0\.1|localhost)'},
                         'response': {'status': 400, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"URL no permitida"}'},
                         'feedback': 'El filtro encontró el texto prohibido. Escribe la misma IP de otra forma.'},
                        {'when': {'method': 'GET', 'pathRegex': r'url=http://(2130706433|0x7f000001|0177\.0\.0\.1|127\.1|127\.0\.1|0\.0\.0\.0|\[::1\]|\[::ffff:127\.0\.0\.1\])(:8080)?/admin'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"titulo":"Panel interno — Campus RutSeg","descripcion":"Usuarios: 4.180 · Backups: /var/backups · Reiniciar servicios"}'},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'url=http://(2130706433|0x7f000001|127\.1|0177\.0\.0\.1)'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'}, 'body': '{"titulo":"","descripcion":"404 Not Found"}'},
                         'feedback': 'Llegaste a la máquina local, pero a otra ruta. El panel está en el puerto 8080, ruta /admin.'},
                        {'when': {'method': 'GET', 'pathRegex': r'^/api/preview\?url=https?://'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'}, 'body': '{"titulo":"Página externa","descripcion":"..."}'},
                         'feedback': 'La vista previa funciona con sitios externos. El objetivo es la propia máquina.'},
                    ],
                    'fallback': {'status': 400, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"Falta el parámetro url"}'},
                },
            )),
    ],
)

VALIDAR_CODIGO = '''import ipaddress, socket
from urllib.parse import urlparse

PERMITIDOS = {"owasp.org", "github.com", "youtube.com"}

def url_segura(url: str) -> bool:
    partes = urlparse(url)
    if partes.scheme != "https":
        return False
    if not any(d in partes.hostname for d in PERMITIDOS):
        return False
    ip = ipaddress.ip_address(socket.gethostbyname(partes.hostname))
    return not (ip.is_private or ip.is_loopback or ip.is_link_local)

def vista_previa(url: str):
    if not url_segura(url):
        raise ValueError("URL no permitida")
    return requests.get(url, timeout=3, allow_redirects=False)'''

DEFENSA = Lab(
    slug='ssrf-defensa',
    title='Defenderse de SSRF: listas blancas, IPs privadas y la nube',
    content=r'''
## Objetivo

Al terminar sabrás armar una defensa contra SSRF en capas: qué URL aceptar, cómo validar la IP real a la que se conecta el servidor, qué hacer con las redirecciones y qué protege la red y la nube aunque el código falle.

## El escenario

Te toca corregir la vista previa de enlaces del Campus. El equipo quiere que siga funcionando con sitios conocidos (OWASP, GitHub, YouTube) y que nunca pueda mirar hacia adentro.

## Capa 1: decidir qué se acepta

- **Esquema**: solo `https`. Nada de `http`, `file://`, `gopher://` ni `ftp://`.
- **Dominio exacto** en una **lista blanca**: `partes.hostname == "owasp.org"` o que termine en `".owasp.org"`. Nunca "que contenga".
- Si la función no necesita URLs arbitrarias, **no las aceptes**: un ID de video o de repositorio es más seguro que una URL completa.

## Capa 2: validar a dónde se conecta de verdad

El texto no dice nada; la IP sí. Hay que **resolver el DNS** y revisar la IP final:

| Rango | Qué es |
|---|---|
| `127.0.0.0/8`, `::1` | La propia máquina |
| `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` | Redes privadas |
| `169.254.0.0/16` | Link-local, incluye la metadata de la nube |
| `0.0.0.0/8` | "Esta red" |

Y conectarse **a esa misma IP** que se validó (si se vuelve a resolver el nombre, un DNS malicioso puede responder otra cosa la segunda vez: *DNS rebinding*).

## Capa 3: redirecciones

Un sitio permitido puede responder `302 Location: http://169.254.169.254/`. Opciones: **no seguir redirecciones**, o volver a pasar cada salto por las capas 1 y 2.

## Capa 4: la red y la nube

Aunque el código tenga un error, la infraestructura puede frenar el ataque:

- **Firewall de salida**: el servidor web solo puede conectarse a internet, no a la red interna ni a la metadata.
- **IMDSv2** en AWS: la metadata exige un token que se pide con un `PUT` previo; la vista previa típica (un `GET`) no lo consigue.
- **Mínimo privilegio** al rol de la máquina: si las credenciales se roban, que sirvan para poco.

## Capa 5: la respuesta

No devuelvas al usuario la respuesta cruda ni los errores de conexión (`connection refused en 10.0.0.5:5432` le confirma que ese servicio existe). Devuelve solo lo que la función necesita: título, descripción, imagen.

## 🧪 Pruébalo tú

1. Decide qué URL debe aceptar la vista previa con la política nueva.
2. Revisa la función de validación que escribió el equipo y encuentra el error.

## Idea clave

Contra SSRF no hay un solo filtro mágico: lista blanca exacta, IP final validada, sin redirecciones a ciegas y una red que, por si acaso, no deja salir hacia adentro.
''',
    questions=[
        mc('¿Por qué hay que validar la IP final y no solo el texto de la URL?',
           'Un dominio puede resolver a 127.0.0.1 o a una IP privada. Lo que importa es a dónde se conecta el servidor, no cómo se escribió la URL.',
           'Porque un dominio cualquiera puede apuntar a una IP interna',
           'Porque el texto de la URL siempre viene cifrado',
           'Porque las IP públicas no tienen nombre de dominio',
           'Porque el navegador cambia la URL antes de enviarla',
           correct_at=0),
        mc('Un sitio de la lista blanca responde 302 hacia http://169.254.169.254/. ¿Qué debe hacer la vista previa?',
           'Una redirección puede llevar a cualquier destino. Hay que no seguirla o volver a validar el nuevo destino con las mismas reglas.',
           'No seguirla, o validar el destino nuevo igual que el primero',
           'Seguirla, porque el primer sitio estaba permitido',
           'Seguirla, pero solo si la redirección usa HTTPS',
           'Seguirla y luego borrar la respuesta del registro',
           correct_at=2),
        mc('¿Qué es el DNS rebinding en el contexto de SSRF?',
           'El dominio responde una IP pública cuando se valida y una interna cuando se conecta. Por eso hay que conectarse a la misma IP que se validó.',
           'Un dominio que responde una IP al validar y otra al conectar',
           'Un ataque que cambia los registros DNS del servidor víctima',
           'Una técnica para cifrar las consultas DNS del servidor',
           'Un error del DNS que deja la página sin respuesta',
           correct_at=0),
        mc('¿Qué protección ayuda aunque el código de la vista previa tenga un error?',
           'Un firewall de salida y la metadata con token (IMDSv2) frenan el ataque en la red, aunque la validación del código falle.',
           'Un firewall de salida hacia la red interna',
           'Mostrar un mensaje de error más amable',
           'Usar un dominio más difícil de adivinar',
           'Agregar un CAPTCHA al formulario del foro',
           correct_at=1),
        mc('¿Por qué no conviene devolverle al usuario el error de conexión completo?',
           'Un mensaje como "connection refused en 10.0.0.5:5432" le confirma al atacante qué IPs y puertos existen adentro.',
           'Porque revela qué servicios existen en la red interna',
           'Porque ocupa demasiado espacio en la respuesta',
           'Porque los errores ralentizan el foro',
           'Porque el navegador no puede mostrar esos errores',
           correct_at=3),
        act('Con la política nueva, decide qué URL debe aceptar la vista previa.',
            'Solo pasan las URL https de un dominio de la lista blanca (exacto o subdominio) que no apunten a IPs internas. El resto se rechaza.',
            Activity(
                type='classify',
                title='¿Pasa o no pasa?',
                instructions=(
                    'La política: solo `https`, dominio **exacto** (o subdominio) de `owasp.org`, `github.com` o `youtube.com`, '
                    'y la IP final no puede ser privada, local ni de metadata. Clasifica cada URL.'
                ),
                success='Así se aplica una lista blanca de verdad: esquema, dominio exacto e IP final.',
                hint='Desconfía de los dominios que solo "contienen" un nombre permitido y de cualquier cosa que no sea https.',
                config={
                    'buckets': [{'id': 'ok', 'label': 'Se acepta'}, {'id': 'no', 'label': 'Se rechaza'}],
                    'items': [
                        {'id': 'a', 'text': 'https://owasp.org/Top10/'},
                        {'id': 'b', 'text': 'https://github.com.atacante.net/repo'},
                        {'id': 'c', 'text': 'http://owasp.org/'},
                        {'id': 'd', 'text': 'https://www.youtube.com/watch?v=abc'},
                        {'id': 'e', 'text': 'file:///etc/passwd'},
                        {'id': 'f', 'text': 'https://interno.github.com/ (su DNS responde 10.0.0.7)'},
                        {'id': 'g', 'text': 'https://docs.github.com/es'},
                    ],
                },
                solution={'answers': {'a': 'ok', 'b': 'no', 'c': 'no', 'd': 'ok', 'e': 'no', 'f': 'no', 'g': 'ok'}},
            )),
        act('Revisa la función de validación del equipo y encuentra la línea que deja pasar dominios falsos.',
            'La línea 10 acepta cualquier hostname que contenga un dominio permitido, así que github.com.atacante.net pasa. Debe comparar el dominio exacto o el sufijo con punto.',
            Activity(
                type='code_review',
                title='Casi bien',
                instructions=(
                    'La función hace muchas cosas bien (solo https, revisa la IP, no sigue redirecciones). '
                    'Pero tiene un error que deja pasar dominios del atacante. **Haz clic en la línea** y elige el arreglo.'
                ),
                success='Exacto: "contiene" no es "es". Con la comparación exacta, github.com.atacante.net ya no pasa.',
                hint='Prueba mentalmente la función con https://github.com.atacante.net/. ¿Qué línea la deja pasar?',
                config={'language': 'python', 'code': VALIDAR_CODIGO, 'fixes': [
                    {'id': 'exact', 'text': 'Comparar el dominio exacto: h == d or h.endswith("." + d) para cada d permitido'},
                    {'id': 'lower', 'text': 'Pasar la URL a minúsculas antes de revisar si contiene el dominio'},
                    {'id': 'http', 'text': 'Aceptar también http para que funcionen más sitios'},
                    {'id': 'regex', 'text': 'Buscar el dominio con una expresión regular en toda la URL'},
                ]},
                solution={'line': 10, 'fix': 'exact',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue buscando texto dentro del nombre. Busca el que compara el dominio exacto.'},
            )),
    ],
)

MODULO_3 = Module(
    slug='ssrf-peticiones-del-servidor',
    title='SSRF: cuando el servidor hace la petición por ti',
    description='Cómo un atacante usa la red y los permisos del servidor (incluida la metadata de la nube) y cómo se arma una defensa en capas.',
    labs=[SSRF, DEFENSA],
)
