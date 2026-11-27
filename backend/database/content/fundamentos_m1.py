from rutseg_content import Lab, Module, Activity, mc, act

SALIDA_CHMOD = '''(chmod no imprime nada cuando todo sale bien; revisemos el resultado)
root@rutseg:/var/www/campus# ls -l config.env
-rw------- 1 www-data www-data 312 nov 20 10:14 config.env'''

# ═════════════════════════════════════════════════════════════════════════════
# Módulo 1 — Antes de empezar: ética, la web y la red
# ═════════════════════════════════════════════════════════════════════════════

ETICA = Lab(
    slug='etica-y-ley',
    title='Hacking ético: qué se puede hacer y qué no',
    ethics=False,
    content=r'''
## Objetivo

Al terminar sabrás cuándo una prueba de seguridad es legal, qué exige un trabajo profesional y qué dice la ley colombiana.

## Un caso para empezar

Laura estudia ingeniería y acaba de aprender a usar un escáner de puertos. Por curiosidad lo lanza contra el servidor de notas de su universidad y encuentra un panel de administración sin contraseña. No cambia nada; solo entra a mirar.

¿Hizo algo malo? **Sí.** Aunque no haya dañado nada, entró a un sistema sin permiso. Lo que separa a una auditora de seguridad de una delincuente no es la herramienta: es la **autorización**.

## Las tres reglas del hacking ético

1. **Autorización por escrito.** Antes de probar nada, el dueño del sistema firma un permiso. Un "hágale" por chat no basta.
2. **Alcance definido.** El permiso dice qué sistemas, qué fechas y qué técnicas están permitidas. Lo que queda fuera del alcance no se toca, aunque esté a un clic.
3. **Reportar y no aprovecharse.** Lo que encuentres se le cuenta al dueño para que lo arregle. No se copian datos, no se publican y no se usan para otra cosa.

## Lo que dice la ley en Colombia

La **Ley 1273 de 2009** agregó al Código Penal los delitos informáticos. Los que más se relacionan con este curso son:

| Artículo | Delito | En palabras simples |
|---|---|---|
| 269A | Acceso abusivo a un sistema informático | Entrar, o quedarse, sin permiso o por fuera de lo acordado |
| 269B | Obstaculización ilegítima | Tumbar o bloquear un sistema o una red |
| 269C | Interceptación de datos informáticos | Capturar datos que viajan por una red sin orden judicial |
| 269D | Daño informático | Borrar, alterar o destruir datos o sistemas |
| 269F | Violación de datos personales | Obtener, vender o divulgar datos personales sin estar facultado |

El acceso abusivo, por ejemplo, tiene pena de prisión de 48 a 96 meses y multa de 100 a 1000 salarios mínimos. La expresión "por fuera de lo acordado" importa: aunque tengas permiso, salirte del alcance también es delito.

## Dónde sí puedes practicar

- Los **laboratorios simulados de RutSeg**: todo lo que atacas aquí es de mentira y está hecho para eso.
- **Máquinas propias**: una máquina virtual en tu computador.
- **Programas de recompensas (bug bounty)**: empresas que publican qué se puede probar y pagan por los hallazgos. Sus reglas son el alcance.
- **Competencias CTF** y plataformas de práctica que te dan objetivos autorizados.

## 🧪 Pruébalo tú

En la actividad clasificarás situaciones reales: cuáles son trabajo ético y cuáles serían delito.

## Idea clave

La técnica es la misma para quien protege y para quien ataca. Lo que te hace profesional es **el permiso, el alcance y el reporte**.
''',
    questions=[
        mc('¿Qué diferencia a una auditoría de seguridad legítima de un ataque informático?',
           'La herramienta y la técnica pueden ser idénticas. Lo que hace legítima una prueba es la autorización previa y por escrito del dueño del sistema, con un alcance definido.',
           'La autorización previa y escrita del dueño del sistema',
           'Las herramientas que se usan durante la prueba',
           'Que no se modifique ningún dato del sistema',
           'Que la prueba se haga desde una red universitaria'),
        mc('Laura entra a un panel sin contraseña de su universidad "solo para mirar" y no cambia nada. Según la Ley 1273 de 2009, ¿qué pasó?',
           'El artículo 269A castiga entrar a un sistema sin autorización aunque no se dañe nada. No modificar datos no lo hace legal.',
           'Pudo incurrir en acceso abusivo a un sistema informático',
           'Nada, porque no modificó ni borró información',
           'Una falta leve que solo se sanciona en la universidad',
           'Nada, porque el panel no tenía ninguna contraseña',
           correct_at=0),
        mc('Una empresa te autoriza a probar su sitio web. Durante la prueba descubres el servidor de correo de la misma empresa. ¿Qué haces?',
           'El alcance define qué se puede tocar. Lo que está fuera, aunque sea de la misma empresa, no se prueba sin un permiso nuevo; probarlo sería actuar "por fuera de lo acordado".',
           'Lo anotas y pides permiso antes de probarlo',
           'Lo pruebas, porque es de la misma empresa',
           'Lo pruebas solo con herramientas pasivas',
           'Lo pruebas fuera del horario laboral',
           correct_at=1),
        mc('¿Cuál de estos lugares es adecuado para practicar técnicas de ataque?',
           'Practicar es legal en entornos propios o autorizados: máquinas virtuales, laboratorios como los de RutSeg, CTF y programas de recompensas dentro de sus reglas.',
           'Una máquina virtual instalada en tu computador',
           'El sitio web de un comercio de tu barrio',
           'La red wifi abierta de un centro comercial',
           'El portal de la universidad en vacaciones',
           correct_at=2),
        mc('Encuentras una falla grave en un programa de recompensas. ¿Qué hace un profesional?',
           'El hallazgo se reporta por el canal del programa, con la evidencia mínima necesaria, sin copiar datos ni divulgarlo antes de que lo arreglen.',
           'La reporta por el canal oficial y no la divulga',
           'La publica en redes para alertar a los usuarios',
           'Descarga los datos para probar que es grave',
           'La vende a quien ofrezca más por ella',
           correct_at=3),
        act('Clasifica cada situación según si es trabajo ético o si podría ser delito.',
            'Lo que define cada caso es si hay autorización y si se respeta el alcance. Probar sin permiso, salirse del alcance o divulgar datos encaja en los delitos de la Ley 1273.',
            Activity(
                type='classify',
                title='¿Ético o delito?',
                instructions='Lee cada situación y ubícala en la categoría que corresponde. Piensa en dos preguntas: **¿hay permiso del dueño?** y **¿se respeta el alcance?**',
                success='¡Bien clasificado! Permiso, alcance y reporte: esas tres palabras separan un trabajo ético de un delito.',
                hint='Si el dueño del sistema no autorizó la prueba por escrito, o si la prueba se sale de lo autorizado, no es ético.',
                config={
                    'buckets': [{'id': 'etico', 'label': 'Trabajo ético'}, {'id': 'delito', 'label': 'Podría ser delito'}],
                    'items': [
                        {'id': 'a', 'text': 'Escanear una máquina virtual que instalaste en tu propio computador.'},
                        {'id': 'b', 'text': 'Probar la tienda en línea de un amigo "para hacerle el favor", sin que él lo sepa.'},
                        {'id': 'c', 'text': 'Atacar los servidores incluidos en el alcance de un programa de recompensas.'},
                        {'id': 'd', 'text': 'Capturar el tráfico de la wifi de la biblioteca para ver qué páginas visitan.'},
                        {'id': 'e', 'text': 'Hacer una auditoría con un contrato firmado que define sistemas y fechas.'},
                        {'id': 'f', 'text': 'Seguir probando un servidor el día siguiente a que terminó el permiso.'},
                    ],
                },
                solution={'answers': {'a': 'etico', 'b': 'delito', 'c': 'etico', 'd': 'delito', 'e': 'etico', 'f': 'delito'}},
            )),
    ],
)

HTTP = Lab(
    slug='http-en-10-minutos',
    title='Cómo habla la web: HTTP',
    content=r'''
## Objetivo

Al terminar podrás leer una petición y una respuesta HTTP, y entenderás por qué las cookies son la llave de una sesión.

## Todo es una conversación

Cuando abres **campus.rutseg.lab** en el navegador, tu computador le escribe una carta al servidor y el servidor le contesta. Esa carta sigue un formato llamado **HTTP**. Casi todos los ataques web que verás en RutSeg consisten en escribir esa carta de una forma que el servidor no esperaba.

## La petición

```http
GET /api/perfil HTTP/1.1
Host: campus.rutseg.lab
Cookie: sesion=estudiante2026
```

- **Método:** qué quieres hacer. `GET` pide algo, `POST` envía datos, `PUT` y `PATCH` los cambian, `DELETE` borra y `HEAD` pide solo las cabeceras.
- **Ruta:** qué recurso quieres (`/api/perfil`).
- **Cabeceras:** datos extra, como la cookie de tu sesión.
- **Cuerpo:** los datos que envías, por ejemplo los de un formulario. Un `GET` no lleva cuerpo.

## La respuesta

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"usuario": "estudiante", "rol": "alumno"}
```

El número del inicio es el **código de estado**:

| Código | Significa | Ejemplo |
|---|---|---|
| 200 | Todo bien | Te devuelve tu perfil |
| 301 / 302 | Está en otra parte | Te redirige a la página de inicio de sesión |
| 401 | No sé quién eres | Llegaste sin cookie de sesión |
| 403 | Sé quién eres, pero no puedes | Un alumno intenta entrar al panel de profesores |
| 404 | No existe | La ruta está mal escrita |
| 500 | El servidor falló | Un error del programa |

## HTTP no tiene memoria

Cada petición llega sola: el servidor no recuerda la anterior. Para saber que eres tú, al iniciar sesión te entrega una **cookie** con la cabecera `Set-Cookie`, y tu navegador la manda en cada petición siguiente con la cabecera `Cookie`. Por eso **robar una cookie de sesión equivale a robar la sesión**, y por eso se protegen con las banderas `HttpOnly` (JavaScript no puede leerla) y `Secure` (solo viaja por HTTPS).

## 🧪 Pruébalo tú

En el editor de peticiones pedirás tu perfil al servidor del Campus. Primero sin cookie, para ver qué contesta; luego con la cookie de tu sesión: `sesion=estudiante2026`.

## Idea clave

Una petición tiene método, ruta, cabeceras y cuerpo, y la respuesta trae un código de estado. **Quien controla la petición puede cambiar cualquiera de esas partes**: el servidor nunca debe confiar en lo que llega.
''',
    questions=[
        mc('¿Qué método HTTP se usa normalmente para enviar los datos de un formulario de registro?',
           'POST envía datos en el cuerpo de la petición. GET pide un recurso y no lleva cuerpo; DELETE borra y HEAD pide solo las cabeceras.',
           'POST', 'GET', 'HEAD', 'DELETE', correct_at=1),
        mc('Un alumno con la sesión iniciada intenta abrir el panel de profesores y el servidor responde 403. ¿Qué significa?',
           '403 Forbidden indica que el servidor sabe quién eres pero no tienes permiso. 401 sería que no te identificaste.',
           'Sabe quién es, pero no tiene permiso para entrar',
           'No sabe quién es porque no llegó ninguna cookie',
           'La ruta del panel de profesores no existe',
           'El servidor tuvo un error interno inesperado'),
        mc('¿Por qué el servidor necesita una cookie para reconocerte entre una página y otra?',
           'HTTP no guarda estado: cada petición es independiente. La cookie de sesión viaja en cada petición para que el servidor sepa quién la envía.',
           'Porque HTTP no recuerda las peticiones anteriores',
           'Porque así la conexión queda cifrada de punta a punta',
           'Porque el navegador no puede enviar el usuario',
           'Porque así las páginas cargan más rápido',
           correct_at=0),
        mc('Un atacante logra copiar la cookie de sesión de Ana. ¿Qué puede hacer con ella?',
           'La cookie de sesión es la prueba de identidad que el servidor acepta. Quien la envía es tratado como Ana mientras la sesión siga activa.',
           'Hacerse pasar por Ana mientras dure la sesión',
           'Ver la contraseña de Ana en texto plano',
           'Nada, porque la cookie está ligada a su equipo',
           'Solo leer la página que Ana tenía abierta',
           correct_at=2),
        mc('¿Qué bandera de una cookie impide que un script de la página la lea?',
           'HttpOnly hace que JavaScript no pueda acceder a la cookie, lo que limita el robo de sesiones mediante XSS. Secure obliga a enviarla solo por HTTPS.',
           'HttpOnly', 'Secure', 'SameSite', 'Expires', correct_at=0),
        act('Pide tu perfil al servidor del Campus con tu cookie de sesión.',
            'Sin cookie el servidor responde 401: no sabe quién eres. Con la cabecera Cookie correcta responde 200 con tus datos.',
            Activity(
                type='http',
                title='Pídele tu perfil al servidor',
                instructions=(
                    '1. Envía la petición tal como está y mira el código de estado.\n'
                    '2. Agrega la cabecera `Cookie` con el valor `sesion=estudiante2026` y vuelve a enviarla.\n\n'
                    'Fíjate en cómo cambia la respuesta.'
                ),
                success='Con la cookie, el servidor supo quién eras y respondió 200 con tu perfil. Eso es una sesión.',
                hint='En "Cabeceras", usa "+ Agregar cabecera": el nombre es Cookie y el valor es sesion=estudiante2026.',
                config={'host': 'https://campus.rutseg.lab', 'request': {'method': 'GET', 'path': '/api/perfil', 'headers': {}, 'body': ''},
                        'methods': ['GET', 'POST', 'HEAD']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/api/perfil', 'header': {'name': 'cookie', 'regex': r'(^|;\s*)sesion=estudiante2026(;|$)'}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{\n  "usuario": "estudiante",\n  "nombre": "Estudiante RutSeg",\n  "rol": "alumno"\n}'},
                         'success': True},
                        {'when': {'method': 'GET', 'path': '/api/perfil', 'header': {'name': 'cookie', 'regex': '.'}},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'}, 'body': '{ "error": "La sesión no es válida" }'},
                         'feedback': 'La cookie llegó, pero su valor no corresponde a una sesión válida. Revisa que diga sesion=estudiante2026.'},
                        {'when': {'method': 'GET', 'path': '/api/perfil'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json', 'WWW-Authenticate': 'Cookie'}, 'body': '{ "error": "No has iniciado sesión" }'},
                         'feedback': '401: el servidor no sabe quién eres porque no llegó ninguna cookie. Agrégala en las cabeceras.'},
                        {'when': {'method': 'HEAD', 'path': '/api/perfil'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'}, 'body': ''},
                         'feedback': 'HEAD devuelve solo las cabeceras, sin cuerpo. Para ver tus datos usa GET.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{ "error": "Ruta no encontrada" }'},
                },
            )),
    ],
)

REDES = Lab(
    slug='redes-ip-puertos-dns',
    title='Redes en 10 minutos: IP, puertos y DNS',
    content=r'''
## Objetivo

Al terminar sabrás qué es una dirección IP, qué es un puerto, qué hace el DNS y qué pasa en la red cuando abres una página.

## Direcciones: la IP

Cada equipo conectado a una red tiene una **dirección IP**, como `10.10.10.1`. Es su número de casa. Algunas direcciones son **privadas** y solo existen dentro de una red local:

- `10.0.0.0` a `10.255.255.255`
- `172.16.0.0` a `172.31.255.255`
- `192.168.0.0` a `192.168.255.255`

Por eso tu computador en la universidad puede ser `192.168.1.25` y el de tu casa también: son redes distintas.

## Puertas: los puertos

Un servidor puede ofrecer varios servicios a la vez. Cada servicio escucha en un **puerto**, un número del 0 al 65535. Si la IP es el edificio, el puerto es el apartamento.

| Puerto | Servicio | ¿Debería verse desde internet? |
|---|---|---|
| 22 | SSH (administración remota) | Solo si está muy protegido |
| 53 | DNS | Solo en servidores DNS |
| 80 | HTTP | Sí, en un servidor web |
| 443 | HTTPS | Sí, en un servidor web |
| 3306 | MySQL (base de datos) | No |
| 3389 | Escritorio remoto de Windows | No |

Un puerto de base de datos abierto a internet es un hallazgo grave: la base de datos debería hablar solo con la aplicación.

## Nombres: el DNS

Nadie recuerda `10.10.10.1`. Por eso existe el **DNS**, la guía telefónica de internet: traduce `campus.rutseg.lab` a una IP.

## Lo que pasa al abrir una página

1. **DNS:** el equipo pregunta la IP de `campus.rutseg.lab`.
2. **TCP:** abre una conexión con esa IP en el puerto 443 mediante un saludo de tres pasos (`SYN`, `SYN-ACK`, `ACK`).
3. **TLS:** cliente y servidor acuerdan el cifrado y el servidor muestra su certificado.
4. **HTTP:** ya cifrado, el navegador envía la petición `GET /`.
5. **Respuesta:** el servidor contesta con la página.

Cada paso es un lugar donde se puede atacar o defender: un DNS falso, un puerto que no debía estar abierto, un certificado que nadie revisa.

## 🧪 Pruébalo tú

Ordena los pasos que ocurren desde que escribes la dirección hasta que ves la página.

## Idea clave

IP para encontrar el equipo, puerto para encontrar el servicio, DNS para traducir nombres. **Reconocer un sistema es averiguar qué IP, qué puertos y qué servicios tiene**: eso harás con Nmap en el siguiente módulo.
''',
    questions=[
        mc('¿Cuál de estas direcciones IP es privada, es decir, solo existe dentro de una red local?',
           '192.168.0.0 a 192.168.255.255 es un rango privado, igual que 10.0.0.0/8 y 172.16.0.0/12. Las otras son direcciones públicas.',
           '192.168.1.25', '8.8.8.8', '200.21.5.10', '142.250.78.4', correct_at=2),
        mc('Un escaneo muestra que el servidor web del Campus tiene abierto a internet el puerto 3306. ¿Por qué preocupa?',
           'El 3306 es el puerto de MySQL. Una base de datos expuesta permite intentos de acceso directo; solo la aplicación debería poder hablarle.',
           'Expone la base de datos MySQL a cualquiera',
           'Permite administrar el servidor por SSH',
           'Es el puerto que usa la página por HTTPS',
           'Indica que el DNS del servidor está mal',
           correct_at=0),
        mc('¿Qué hace el DNS?',
           'El DNS traduce nombres de dominio a direcciones IP. Sin él habría que recordar la IP de cada sitio.',
           'Traduce nombres de dominio a direcciones IP',
           'Cifra el tráfico entre el navegador y el sitio',
           'Asigna una dirección IP a cada equipo nuevo',
           'Bloquea los puertos que no se están usando',
           correct_at=1),
        mc('Si la dirección IP es el edificio, ¿qué es el puerto?',
           'Un mismo equipo (edificio) ofrece varios servicios, cada uno en su puerto (apartamento).',
           'El apartamento donde atiende cada servicio',
           'La calle por la que viajan los paquetes',
           'El nombre del edificio en la guía telefónica',
           'La llave para entrar al edificio completo',
           correct_at=3),
        mc('¿En qué paso el servidor le muestra al navegador su certificado?',
           'El certificado se presenta durante el saludo TLS, después de abrir la conexión TCP y antes de enviar la petición HTTP.',
           'En el saludo TLS', 'En la consulta DNS', 'En el saludo TCP', 'En la respuesta HTTP', correct_at=0),
        act('Ordena lo que pasa desde que escribes la dirección hasta que ves la página.',
            'Primero se resuelve el nombre (DNS), luego se abre la conexión (TCP), se acuerda el cifrado (TLS), se envía la petición (HTTP) y llega la respuesta.',
            Activity(
                type='order',
                title='De la dirección a la página',
                instructions='Escribiste `https://campus.rutseg.lab` y presionaste Enter. Pon los pasos en orden: arrástralos o usa las flechas.',
                success='Ese es el viaje completo. Cada paso es un punto donde se puede atacar o proteger la comunicación.',
                hint='Antes de conectarse, el equipo necesita saber a qué IP ir. Y antes de enviar datos sensibles, la conexión debe estar cifrada.',
                config={'steps': [
                    {'id': 'dns', 'text': 'El equipo pregunta al DNS la IP de campus.rutseg.lab'},
                    {'id': 'tcp', 'text': 'Se abre una conexión TCP con la IP en el puerto 443'},
                    {'id': 'tls', 'text': 'Se acuerda el cifrado TLS y el servidor muestra su certificado'},
                    {'id': 'http', 'text': 'El navegador envía la petición GET / ya cifrada'},
                    {'id': 'resp', 'text': 'El servidor responde con la página y el navegador la dibuja'},
                ]},
                solution={'order': ['dns', 'tcp', 'tls', 'http', 'resp']},
            )),
    ],
)

LINUX = Lab(
    slug='linux-permisos-procesos',
    title='Linux para seguridad: permisos y procesos',
    content=r'''
## Objetivo

Al terminar sabrás leer los permisos de un archivo en Linux, corregir uno demasiado abierto y entender por qué un proceso no debe correr como `root`.

## Por qué Linux

La mayoría de los servidores web corren Linux, y la mayoría de las herramientas de este curso también. Saber quién puede leer qué es la mitad de la seguridad de un servidor.

## Leer los permisos

```bash
ls -l /var/www/campus
```

```
-rw-r--r-- 1 www-data www-data  1240 nov 20 10:14 index.php
-rw-rw-rw- 1 www-data www-data   312 nov 20 10:14 config.env
drwxr-xr-x 2 www-data www-data  4096 nov 20 10:14 uploads
```

Los primeros diez caracteres se leen así:

- El primero dice el tipo: `-` archivo, `d` directorio.
- Luego vienen tres grupos de tres: **dueño**, **grupo** y **otros**.
- En cada grupo: `r` leer, `w` escribir, `x` ejecutar, y `-` cuando no hay permiso.

`config.env` tiene `rw-rw-rw-`: **cualquier usuario del servidor puede leerlo y modificarlo**. Si guarda la contraseña de la base de datos, es un problema serio.

## Los números de chmod

Cada permiso vale un número: `r` = 4, `w` = 2, `x` = 1. Se suman por grupo:

| Permisos | Número | Uso típico |
|---|---|---|
| `rw-------` | 600 | Archivos con secretos: solo el dueño |
| `rw-r--r--` | 644 | Archivos que todos pueden leer |
| `rwxr-xr-x` | 755 | Programas y directorios |
| `rwxrwxrwx` | 777 | Casi nunca: todos pueden todo |

## Usuarios y procesos

Cada programa que corre es un **proceso** y pertenece a un usuario. `whoami` dice quién eres y `ps aux` lista los procesos con su dueño. El usuario `root` puede hacer cualquier cosa, por eso el servidor web corre como un usuario limitado (`www-data`): si alguien lo ataca, queda encerrado en lo poco que ese usuario puede hacer. Eso es el **principio de mínimo privilegio**.

## 🧪 Pruébalo tú

Corrige los permisos de `config.env` para que solo su dueño pueda leerlo y escribirlo.

## Errores comunes

- Usar `chmod 777` "para que funcione". Funciona, y también funciona para el atacante.
- Correr la aplicación como `root` porque así no aparecen errores de permisos.

## Idea clave

Permisos de dueño, grupo y otros, y procesos con el **mínimo privilegio** posible. Un archivo con secretos debería quedar en `600`.
''',
    questions=[
        mc('¿Qué significan los permisos -rw-r--r-- en un archivo?',
           'El dueño lee y escribe (rw-), el grupo solo lee (r--) y los demás solo leen (r--). Equivale a 644.',
           'El dueño lee y escribe; los demás solo leen',
           'Todos pueden leer, escribir y ejecutar',
           'Solo el dueño puede leer el archivo',
           'El grupo puede escribir y los demás no',
           correct_at=0),
        mc('En el servidor del Campus, config.env tiene permisos rw-rw-rw- y guarda la contraseña de la base de datos. ¿Cuál es el riesgo?',
           'Con rw- en "otros", cualquier usuario del servidor, incluido un proceso comprometido, puede leer y cambiar la contraseña.',
           'Cualquier usuario del servidor puede leerlo y cambiarlo',
           'Cualquier visitante de la web puede descargarlo',
           'El archivo se puede ejecutar como un programa',
           'Solo el administrador del servidor puede abrirlo',
           correct_at=1),
        mc('¿Qué permisos deja el comando chmod 600 config.env?',
           '6 = 4 + 2 (leer y escribir) para el dueño, y 0 para grupo y otros: rw-------.',
           'rw------- (solo el dueño lee y escribe)',
           'rw-r--r-- (el dueño escribe, todos leen)',
           'rwxrwxrwx (todos pueden hacer todo)',
           'r-------- (solo el dueño puede leer)',
           correct_at=0),
        mc('¿Por qué el servidor web corre como www-data y no como root?',
           'Si atacan el servidor web, el atacante queda con los permisos de www-data, que son pocos. Con root controlaría todo el equipo.',
           'Para limitar el daño si alguien compromete la web',
           'Porque root no puede abrir puertos menores a 1024',
           'Porque así el servidor web responde más rápido',
           'Porque root no tiene permiso de leer /var/www',
           correct_at=2),
        mc('¿Qué comando te muestra los procesos que corren en el equipo y su dueño?',
           'ps aux lista todos los procesos con el usuario dueño. whoami solo dice tu usuario y ls -l lista archivos.',
           'ps aux', 'whoami', 'ls -l', 'chmod', correct_at=1),
        act('Corrige los permisos de config.env para que solo su dueño pueda leerlo y escribirlo.',
            'chmod 600 deja rw------- : el dueño lee y escribe, y nadie más tiene acceso. También vale la forma simbólica u=rw,go=.',
            Activity(
                type='terminal',
                title='Cerrar un archivo con secretos',
                instructions=(
                    '## Escenario\n\n'
                    'Estás en `/var/www/campus`. Así está hoy el archivo de configuración:\n\n'
                    '`-rw-rw-rw- 1 www-data www-data 312 nov 20 10:14 config.env`\n\n'
                    '## Tu tarea\n\n'
                    'Usa `chmod` para que **solo el dueño** pueda leer y escribir `config.env`.'
                ),
                expected='chmod 600 config.env',
                accepted=['chmod 0600 config.env', 'chmod u=rw,go= config.env', 'chmod u=rw,g=,o= config.env', 'chmod go-rw config.env',
                          'chmod 600 ./config.env', 'chmod 600 /var/www/campus/config.env', 'sudo chmod 600 config.env'],
                hint='Suma los valores para el dueño: leer (4) + escribir (2) = 6. Para grupo y otros, 0.',
                config={'output': SALIDA_CHMOD},
                success='Listo: ahora config.env aparece como -rw------- y solo www-data puede leerlo.',
            )),
    ],
)

MODULO_1 = Module(
    slug='bases-etica-web-redes',
    title='Antes de empezar: ética, la web y la red',
    description='Las reglas del hacking ético y la ley colombiana, cómo funcionan HTTP, las redes y los permisos en Linux. La base que usan todos los demás cursos.',
    labs=[ETICA, HTTP, REDES, LINUX],
)
