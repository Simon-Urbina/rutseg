from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A05 · Módulo 2 — Comandos del sistema y otros intérpretes
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

PING_CODIGO = '''import subprocess
from flask import request, jsonify

@app.post("/api/diagnostico/ping")
def ping():
    host = request.json["host"]
    resultado = subprocess.run(f"ping -c 1 {host}", shell=True,
                               capture_output=True, text=True, timeout=10)
    return jsonify(salida=resultado.stdout)'''

COMANDOS = Lab(
    slug='command-injection',
    title='Inyección de comandos: del ping a la shell del servidor',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás cómo una función que llama a un comando del sistema se convierte en ejecución remota de código, qué operadores de la shell lo permiten, cómo se detecta cuando no hay salida visible y cómo se corrige sin pasar por la shell.

## El escenario

El panel de soporte del Campus tiene una **herramienta de diagnóstico**: escribes una IP y el servidor hace `ping` para ver si responde. Por dentro, pega tu texto en un comando.

## Por qué es grave

Una SQL injection te da la base de datos. Una inyección de comandos te da **el servidor**: lo que pueda hacer el usuario del proceso (leer archivos, ver variables de entorno con claves, moverse a otras máquinas de la red).

## Los operadores de la shell

```bash
ping -c 1 8.8.8.8; id          # ; ejecuta un comando después del otro
ping -c 1 8.8.8.8 && id        # && ejecuta el segundo si el primero salió bien
ping -c 1 x || id              # || ejecuta el segundo si el primero falló
ping -c 1 8.8.8.8 | id         # | pasa la salida al segundo comando
ping -c 1 $(id)                # $( ) ejecuta lo de adentro primero
```

Si el código hace `subprocess.run(f"ping -c 1 {host}", shell=True)`, cualquiera de esos operadores dentro de `host` agrega un comando propio.

## Cuando no se ve la salida

Muchas veces la aplicación solo dice "listo" y no muestra lo que pasó. Es una **inyección ciega** y se confirma igual que en SQL:

- **Por tiempo**: `8.8.8.8; sleep 5` y ver si la respuesta tarda 5 segundos.
- **Fuera de banda**: hacer que el servidor consulte un dominio propio (`nslookup prueba.mi-dominio.co`) y ver si llega la consulta.

## La corrección

1. **No usar la shell.** Pasar el comando como **lista de argumentos**: el sistema ejecuta `ping` y recibe `host` como un solo argumento, sin interpretar `;` ni `&&`.

```python
subprocess.run(["ping", "-c", "1", host], capture_output=True, text=True, timeout=10)
```

2. **Validar con lista blanca**: aceptar solo una IP válida (`ipaddress.ip_address(host)`) o un nombre de host con un patrón estricto.
3. **Mejor aún, no llamar comandos**: muchas tareas tienen una librería del lenguaje que no pasa por la shell.
4. Correr el proceso con un usuario **sin privilegios**.

## 🧪 Pruébalo tú

1. Usa la herramienta de diagnóstico para ejecutar `id` en el servidor.
2. Encuentra la línea vulnerable y elige la corrección.

## Idea clave

Si tu dato llega a una shell, la shell lo interpreta. Pasa los argumentos en lista, valida con lista blanca y evita la shell siempre que puedas.
''',
    questions=[
        mc('¿Qué hace el ; en una entrada como 8.8.8.8; id enviada a un comando del sistema?',
           'En la shell, ; separa comandos: primero corre el ping y luego id. Así el atacante agrega su propio comando.',
           'Separa comandos y hace correr id después del ping',
           'Comenta el resto del comando como en SQL',
           'Cifra la dirección IP antes del ping',
           'Hace que el ping se repita varias veces',
           correct_at=0),
        mc('¿Por qué una inyección de comandos suele ser más grave que una SQL injection?',
           'Da ejecución de comandos en el servidor: archivos, variables de entorno con claves, red interna. La SQLi, en principio, da la base de datos.',
           'Porque da control del servidor, no solo de la base',
           'Porque solo afecta al navegador de la víctima',
           'Porque no deja ningún rastro en los registros',
           'Porque funciona sin enviar ninguna petición',
           correct_at=2),
        mc('La herramienta solo responde "listo" y no muestra la salida. ¿Cómo confirmas la inyección?',
           'Con una prueba por tiempo (; sleep 5) o fuera de banda (que el servidor consulte un dominio propio). Es una inyección ciega.',
           'Con ; sleep 5, midiendo la demora',
           'Cambiando la IP por una más larga',
           'Recargando la página varias veces',
           'Borrando las cookies del navegador',
           correct_at=1),
        mc('¿Por qué pasar el comando como lista de argumentos evita la inyección?',
           'Sin shell, nadie interpreta ; && o |. El texto del usuario llega a ping como un único argumento literal.',
           'Porque no hay shell que interprete ; ni &&',
           'Porque la lista cifra los argumentos',
           'Porque Python borra los espacios del texto',
           'Porque el comando corre más rápido así',
           correct_at=3),
        mc('¿Qué validación conviene para el campo host de la herramienta de ping?',
           'Una lista blanca: aceptar solo una IP válida (por ejemplo con ipaddress.ip_address) o un nombre con un patrón estricto, y rechazar lo demás.',
           'Aceptar solo una IP válida y rechazar el resto',
           'Quitar los punto y coma y aceptar lo demás',
           'Limitar el campo a 100 caracteres',
           'Pedir que el host empiece por un número',
           correct_at=0),
        act('Usa la herramienta de diagnóstico del Campus para ejecutar id en el servidor.',
            'Agregando ; id (o && id) al host, el servidor ejecuta el ping y luego id: responde con el usuario del proceso. Es ejecución remota de comandos.',
            Activity(
                type='http',
                title='Un ping con algo más',
                instructions=(
                    'Envía la petición tal como está para ver un ping normal.\n\n'
                    'Luego cambia el valor de `host` para que, después del ping, el servidor ejecute el comando `id`.'
                ),
                success='La salida trae uid=33(www-data): el servidor ejecutó tu comando. Con eso se puede leer el código, las variables de entorno y moverse por la red.',
                hint='El cuerpo puede quedar así: {"host": "8.8.8.8; id"}',
                config={'host': 'https://soporte.campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/diagnostico/ping',
                    'headers': {'Cookie': 'sesion=soporte', 'Content-Type': 'application/json'},
                    'body': '{"host": "8.8.8.8"}'}, 'methods': ['POST']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/api/diagnostico/ping',
                                  'bodyRegex': r'"host"\s*:\s*"[^"]*(;|&&|\|\||\||\$\(|`)\s*(id|whoami)\b'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"salida":"PING 8.8.8.8: 1 packets transmitted, 1 received\\nuid=33(www-data) gid=33(www-data) groups=33(www-data)"}'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/api/diagnostico/ping',
                                  'bodyRegex': r'"host"\s*:\s*"[^"]*(;|&&|\||\$\(|`)'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"salida":"PING 8.8.8.8: 1 packets transmitted, 1 received\\nsh: 1: comando no encontrado"}'},
                         'feedback': 'El separador funcionó: la shell intentó correr lo que sigue. Ahora escribe exactamente id después del separador.'},
                        {'when': {'method': 'POST', 'path': '/api/diagnostico/ping'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"salida":"PING 8.8.8.8: 1 packets transmitted, 1 received, 0% packet loss"}'},
                         'feedback': 'Ping normal. Agrega un separador de la shell y el comando id.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Encuentra la línea que deja pasar la inyección de comandos y elige la corrección.',
            'La línea 7 arma el comando como texto y lo ejecuta con shell=True. La corrección es pasar una lista de argumentos sin shell y validar que host sea una IP.',
            Activity(
                type='code_review',
                title='La herramienta de diagnóstico por dentro',
                instructions='Este es el endpoint que acabas de usar. **Haz clic en la línea** que permite la inyección y elige el arreglo.',
                success='Exacto: el f-string con shell=True le entrega tu texto a la shell. Con ["ping", "-c", "1", host] y una IP validada, ; id es solo un host inválido.',
                hint='Busca dónde se ejecuta el comando y fíjate en shell=True.',
                config={'language': 'python', 'code': PING_CODIGO, 'fixes': [
                    {'id': 'lista', 'text': 'Usar subprocess.run(["ping", "-c", "1", host]) sin shell y validar host con ipaddress'},
                    {'id': 'quitar', 'text': 'Quitar los ; del host con host.replace(";", "") y dejar shell=True'},
                    {'id': 'timeout', 'text': 'Bajar el timeout a 2 segundos para que el ataque no alcance'},
                    {'id': 'comillas', 'text': 'Poner el host entre comillas dobles dentro del f-string'},
                ]},
                solution={'line': 7, 'fix': 'lista',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue pasando por la shell: && | o $( ) siguen funcionando. Busca el que no usa shell.'},
            )),
    ],
)

OTROS = Lab(
    slug='ldap-injection-defensa',
    title='LDAP, NoSQL y plantillas: otras inyecciones',
    ethics=True,
    content=r'''
## Objetivo

Al terminar reconocerás tres inyecciones menos conocidas pero frecuentes: en filtros **LDAP**, en consultas **NoSQL** (MongoDB) y en **motores de plantillas** (SSTI), y sabrás qué tienen en común con la SQL injection.

## El escenario

El Campus tiene tres servicios satélite: el inicio de sesión con la **cuenta institucional** (LDAP), la API de la **app móvil** (MongoDB) y un generador de **correos de bienvenida** con plantillas.

## LDAP injection

El directorio institucional se consulta con filtros como:

```
(&(uid=ana)(userPassword=clave))
```

Si el código pega el usuario sin escapar, el atacante usa los caracteres del filtro: `*` (cualquier valor) y `(` `)`.

```
usuario: *)(uid=*))(|(uid=*
filtro:  (&(uid=*)(uid=*))(|(uid=*)(userPassword=...))
```

El filtro queda reescrito y la condición de la clave pierde efecto. La defensa: **escapar** los caracteres especiales de LDAP (`*` `(` `)` `\` y el carácter nulo) con la función de la librería, y validar el formato del usuario.

## NoSQL injection

En MongoDB las consultas son objetos. Si la API copia el JSON del usuario directo a la consulta:

```javascript
db.usuarios.findOne({ usuario: req.body.usuario, clave: req.body.clave })
```

y el atacante envía `{"usuario": "admin", "clave": {"$ne": ""}}`, la condición pasa a ser "la clave **no es igual** a vacío": verdadera para el admin. Defensa: **validar el tipo** (la clave debe ser un texto, no un objeto) con un esquema, y no pasar objetos del usuario como operadores.

## Inyección en plantillas (SSTI)

Un motor de plantillas (Jinja2, Twig, Handlebars) ejecuta expresiones dentro de `{{ }}`. Si el código arma la **plantilla** con el dato del usuario:

```python
render_template_string(f"Hola {nombre}, bienvenido al Campus")
```

y el nombre es `{{7*7}}`, el correo dice "Hola 49". Con expresiones más largas se llega a ejecutar comandos en el servidor. Defensa: el dato va como **variable** de la plantilla, nunca dentro de su texto: `render_template_string("Hola {{ nombre }}", nombre=nombre)`.

## Lo que se repite

| Inyección | El error | La corrección |
|---|---|---|
| SQL | Pegar el dato en el texto SQL | Parámetros |
| LDAP | Pegar el dato en el filtro | Escapar con la librería |
| NoSQL | Aceptar objetos como dato | Validar el tipo con un esquema |
| SSTI | Pegar el dato en la plantilla | Pasarlo como variable |

## 🧪 Pruébalo tú

1. Entra como admin a la API de la app móvil sin conocer la clave.
2. Reconoce a qué intérprete apunta cada carga de ataque.

## Idea clave

Cambia el intérprete, no el error: el dato del usuario termina dentro de la instrucción. Y la corrección siempre lo deja afuera, como valor.
''',
    questions=[
        mc('¿Qué hace el carácter * en un filtro LDAP?',
           'Es un comodín: coincide con cualquier valor. Si el usuario puede meterlo en el filtro, la búsqueda deja de ser exacta.',
           'Coincide con cualquier valor del atributo',
           'Comenta el resto del filtro',
           'Cierra la conexión con el directorio',
           'Multiplica el número de resultados por dos',
           correct_at=1),
        mc('¿Cómo se corrige una LDAP injection en el inicio de sesión institucional?',
           'Escapando los caracteres especiales de LDAP (* ( ) \\ y nulo) con la función de la librería antes de armar el filtro, y validando el formato del usuario.',
           'Escapando los caracteres especiales',
           'Quitando el atributo uid del filtro',
           'Guardando la clave en texto plano en LDAP',
           'Usando HTTP en vez de LDAPS',
           correct_at=3),
        mc('La API de MongoDB recibe {"clave": {"$ne": ""}}. ¿Qué pasa si copia el JSON directo a la consulta?',
           'El operador $ne significa "no es igual". La condición queda "la clave no es vacía", que es verdadera, y el login pasa sin saber la clave.',
           'La condición de la clave se vuelve verdadera',
           'MongoDB rechaza siempre los objetos anidados',
           'La clave se cifra con el operador $ne',
           'La consulta borra al usuario admin',
           correct_at=0),
        mc('¿Qué defensa corresponde a la NoSQL injection del ejemplo?',
           'Validar con un esquema que la clave sea un texto (no un objeto) y no pasar objetos del usuario como operadores de la consulta.',
           'Validar que la clave sea texto con un esquema',
           'Cambiar MongoDB por una hoja de cálculo',
           'Pedir la clave dos veces en el formulario',
           'Ocultar el mensaje de error del login',
           correct_at=2),
        mc('El correo de bienvenida dice "Hola 49" cuando el nombre es {{7*7}}. ¿Qué indica?',
           'El motor de plantillas evaluó la expresión: el nombre se pegó en el texto de la plantilla. Es una inyección en plantillas (SSTI), que puede llegar a ejecutar comandos.',
           'Que hay inyección en la plantilla (SSTI)',
           'Que el correo tiene un error de ortografía',
           'Que el nombre se guardó cifrado',
           'Que el servidor de correo está caído',
           correct_at=1),
        act('Entra como admin a la API de la app móvil sin conocer su clave.',
            'Cambiando la clave por el objeto {"$ne": ""}, la consulta de MongoDB busca al admin con una clave distinta de vacío, y lo encuentra.',
            Activity(
                type='http',
                title='Una clave que no es texto',
                instructions=(
                    'Esta es la petición de inicio de sesión de la app móvil. Envíala tal como está: la clave es incorrecta.\n\n'
                    'Cambia el valor de `clave` por un **objeto con un operador de MongoDB** que sea verdadero para cualquier clave.'
                ),
                success='La API respondió con un token de admin. La consulta recibió {"$ne": ""} como condición: "cualquier clave que no sea vacía".',
                hint='El cuerpo puede quedar así: {"usuario": "admin", "clave": {"$ne": ""}}',
                config={'host': 'https://api.app.campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/v1/login',
                    'headers': {'Content-Type': 'application/json'},
                    'body': '{"usuario": "admin", "clave": "1234"}'}, 'methods': ['POST']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/v1/login',
                                  'bodyRegex': r'"clave"\s*:\s*\{\s*"\$(ne|gt|gte|regex|exists|nin)"'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"usuario":"admin","rol":"admin","token":"eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJhZG1pbiJ9.x"}'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/v1/login', 'bodyRegex': r'"clave"\s*:\s*\{'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"Usuario o clave incorrectos"}'},
                         'feedback': 'Bien, la clave ya es un objeto. Usa un operador de MongoDB como $ne (no es igual).'},
                        {'when': {'method': 'POST', 'path': '/v1/login'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"Usuario o clave incorrectos"}'},
                         'feedback': 'Clave incorrecta. ¿Y si la clave no fuera un texto sino un objeto?'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Reconoce a qué intérprete apunta cada carga de ataque.',
            'Cada carga usa la sintaxis de su intérprete: comillas y comentarios para SQL, separadores para la shell, etiquetas para el navegador, paréntesis y * para LDAP, operadores $ para MongoDB y {{ }} para plantillas.',
            Activity(
                type='classify',
                title='Cada ataque con su intérprete',
                instructions='Estas cargas aparecieron en los registros del Campus. Ubica cada una según **el intérprete** que intenta engañar.',
                success='Bien. Reconocer la sintaxis de la carga dice qué parte de la aplicación hay que revisar.',
                hint='Fíjate en los caracteres: comillas y --, ; o &&, <etiquetas>, paréntesis con *, $ne, {{ }}.',
                config={'buckets': [
                    {'id': 'sql', 'label': 'SQL'},
                    {'id': 'shell', 'label': 'Shell'},
                    {'id': 'html', 'label': 'Navegador (XSS)'},
                    {'id': 'ldap', 'label': 'LDAP'},
                    {'id': 'nosql', 'label': 'NoSQL'},
                    {'id': 'ssti', 'label': 'Plantillas'},
                ], 'items': [
                    {'id': 'a', 'text': "' UNION SELECT usuario, clave_hash FROM usuarios--"},
                    {'id': 'b', 'text': '8.8.8.8 && cat /etc/passwd'},
                    {'id': 'c', 'text': '<img src=x onerror=alert(document.cookie)>'},
                    {'id': 'd', 'text': '*)(uid=*))(|(uid=*'},
                    {'id': 'e', 'text': '{"usuario": "admin", "clave": {"$gt": ""}}'},
                    {'id': 'f', 'text': "{{ config.items() }}"},
                ]},
                solution={'answers': {'a': 'sql', 'b': 'shell', 'c': 'html', 'd': 'ldap', 'e': 'nosql', 'f': 'ssti'}},
            )),
    ],
)

MODULO_2 = Module(
    slug='comandos-y-otros-interpretes',
    title='Comandos del sistema y otros intérpretes',
    description='Inyección de comandos en la shell del servidor, y las inyecciones en LDAP, MongoDB y motores de plantillas: mismo error, distinta sintaxis.',
    labs=[COMANDOS, OTROS],
)
