from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# Módulo 3 — Primer contacto con vulnerabilidades web
# ═════════════════════════════════════════════════════════════════════════════

SQLI_CODIGO = '''@app.post("/login")
def login():
    usuario = request.form["usuario"]
    clave = hash_clave(request.form["clave"])
    sql = f"SELECT * FROM usuarios WHERE usuario = '{usuario}' AND clave_hash = '{clave}'"
    fila = db.execute(sql).fetchone()
    if fila:
        session["usuario"] = fila["usuario"]
        return redirect("/inicio")
    return "Usuario o clave incorrectos", 401'''

SQLI = Lab(
    slug='sql-injection-basico',
    title='SQL Injection: cuando el dato se vuelve código',
    ethics=True,
    content=r'''
## Objetivo

Al terminar entenderás por qué una consulta armada pegando texto es vulnerable, podrás demostrarlo en un inicio de sesión simulado y sabrás la forma correcta de escribirla.

## El escenario

El portal del Campus tiene un formulario de inicio de sesión. Detrás, el programa arma una consulta a la base de datos con lo que escribes:

```python
sql = f"SELECT * FROM usuarios WHERE usuario = '{usuario}' AND clave_hash = '{clave}'"
```

Si escribes `estudiante`, la consulta queda así:

```sql
SELECT * FROM usuarios WHERE usuario = 'estudiante' AND clave_hash = '9f86d0…'
```

## El problema: la comilla

¿Y si el usuario que escribes es `admin'-- `?

```sql
SELECT * FROM usuarios WHERE usuario = 'admin'-- ' AND clave_hash = '9f86d0…'
```

- La comilla `'` **cierra** el texto antes de tiempo.
- `--` inicia un **comentario** en SQL: todo lo que sigue se ignora, incluida la revisión de la clave.

La base de datos recibe *"dame el usuario admin"* y nada más. Entraste sin saber la clave. El dato que escribiste **dejó de ser un dato y se volvió parte del código**. Eso es una inyección SQL.

Otra entrada clásica es `' OR '1'='1`: convierte la condición en algo que siempre es verdadero.

## La primera señal: un error

Antes de intentar entrar, un auditor escribe una sola comilla. Si el servidor responde con un error de SQL, la consulta se rompió: **el dato está entrando sin control**. Muchos hallazgos empiezan así.

## La defensa correcta: consultas parametrizadas

```python
sql = "SELECT * FROM usuarios WHERE usuario = ? AND clave_hash = ?"
fila = db.execute(sql, (usuario, clave)).fetchone()
```

La consulta y los datos viajan **por separado**. La base de datos sabe que lo que llega en `?` es solo un valor, aunque tenga comillas o guiones. Esto se llama consulta parametrizada (o *prepared statement*) y existe en todos los lenguajes.

Lo que **no** sirve como defensa principal: quitar comillas a mano, validar solo en el navegador o esconder los mensajes de error. Ayudan, pero no cierran la puerta.

## Herramientas

En auditorías reales se usa **sqlmap**, que automatiza la detección y la extracción. Lo verás en los cursos de OWASP; aquí lo importante es entender qué está pasando por debajo.

## 🧪 Pruébalo tú

1. En el formulario simulado, entra como `admin` sin conocer su clave.
2. Encuentra en el código la línea vulnerable y elige cómo corregirla.

## Idea clave

Una inyección ocurre cuando **un dato se mezcla con el código**. La solución es no mezclarlos: consultas parametrizadas, siempre.
''',
    questions=[
        mc('¿Qué hace la secuencia -- dentro de una consulta SQL?',
           'En SQL, -- inicia un comentario: todo lo que sigue en la línea se ignora. En una inyección sirve para anular el resto de la condición, como la revisión de la clave.',
           'Inicia un comentario y anula el resto de la línea',
           'Resta uno al valor del campo anterior',
           'Separa dos consultas distintas en una sola',
           'Marca el final de la cadena de texto',
           correct_at=0),
        mc('Escribes una sola comilla (\') en el usuario y el portal responde con un error de sintaxis SQL. ¿Qué indica?',
           'El error muestra que la comilla rompió la consulta: el dato está entrando directamente en el SQL. Es la primera señal de una posible inyección.',
           'Que tu dato entra sin control dentro de la consulta',
           'Que el portal bloqueó tu intento de inyección',
           'Que la base de datos está caída en este momento',
           'Que las comillas no se permiten en los usuarios',
           correct_at=1),
        mc('¿Por qué una consulta parametrizada evita la inyección SQL?',
           'La consulta y los datos viajan por separado: la base de datos trata lo que llega en cada parámetro como un valor, nunca como parte del código.',
           'Porque envía la consulta y los datos por separado',
           'Porque borra las comillas de lo que escribe el usuario',
           'Porque cifra la consulta antes de mandarla a la base',
           'Porque solo deja usuarios con letras y números',
           correct_at=0),
        mc('Un compañero propone corregir el login quitando las comillas con replace("\'", ""). ¿Qué le dices?',
           'Filtrar caracteres a mano es frágil: hay codificaciones, otros caracteres y campos numéricos sin comillas. La corrección de fondo es la consulta parametrizada.',
           'Que es frágil; lo correcto es parametrizar la consulta',
           'Que es suficiente porque sin comillas no hay inyección',
           'Que es mejor hacerlo con JavaScript en el navegador',
           'Que basta con agregarlo también al campo de clave',
           correct_at=2),
        mc('La entrada \' OR \'1\'=\'1 se usa en inyecciones porque…',
           'Agrega una condición que siempre es verdadera, así que la consulta devuelve filas aunque el usuario o la clave no coincidan.',
           'Agrega una condición que siempre se cumple',
           'Borra la tabla de usuarios de la base de datos',
           'Cambia la clave del primer usuario de la tabla',
           'Hace que la base de datos se reinicie sola',
           correct_at=3),
        act('Entra al portal simulado como admin sin conocer su clave.',
            'Con un usuario como admin\'-- la comilla cierra el texto y el comentario anula la revisión de la clave, así que la consulta solo busca al usuario admin.',
            Activity(
                type='http',
                title='Saltarse el inicio de sesión',
                instructions=(
                    'Este es el formulario de inicio de sesión del Campus, en un entorno simulado.\n\n'
                    '1. Envía la petición tal como está: verás que la clave es incorrecta.\n'
                    '2. Prueba a poner una sola comilla en el usuario y mira qué responde el servidor.\n'
                    '3. Ahora modifica el campo `usuario` para entrar como **admin** sin conocer su clave.'
                ),
                success='Entraste como admin sin la clave. La consulta recibió tu comilla y tu comentario como parte del código.',
                hint="Cierra el texto del usuario con una comilla y luego comenta el resto de la consulta: usuario=admin'-- (con un espacio al final).",
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/login', 'headers': {'Content-Type': 'application/x-www-form-urlencoded'},
                    'body': 'usuario=admin&clave=no-la-se'}, 'methods': ['POST', 'GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/login', 'bodyRegex': r"'\s*(or\b|\|\||--|#)"},
                         'response': {'status': 302, 'headers': {'Location': '/inicio', 'Set-Cookie': 'sesion=admin-7c1e; HttpOnly'},
                                      'body': 'Bienvenido, admin. Redirigiendo al panel de administración…'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/login', 'bodyIncludes': "'"},
                         'response': {'status': 500, 'headers': {'Content-Type': 'text/plain'},
                                      'body': "sqlite3.OperationalError: near \"no\": syntax error\nSELECT * FROM usuarios WHERE usuario = 'admin'' AND clave_hash = '…'"},
                         'feedback': 'La comilla rompió la consulta y el servidor mostró el error. Eso confirma que tu dato entra dentro del SQL. Ahora anula el resto con un comentario.'},
                        {'when': {'method': 'POST', 'path': '/login', 'bodyRegex': r'%27'},
                         'response': {'status': 500, 'headers': {'Content-Type': 'text/plain'}, 'body': 'sqlite3.OperationalError: syntax error'},
                         'feedback': 'La comilla rompió la consulta. Ahora anula el resto con un comentario.'},
                        {'when': {'method': 'POST', 'path': '/login'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'text/plain'}, 'body': 'Usuario o clave incorrectos'},
                         'feedback': 'Credenciales incorrectas, como era de esperarse. Prueba a meter una comilla en el usuario.'},
                        {'when': {'method': 'GET', 'path': '/login'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/html'},
                                      'body': '<form method="post" action="/login">\n  <input name="usuario">\n  <input name="clave" type="password">\n  <button>Entrar</button>\n</form>'},
                         'feedback': 'Este es el formulario. Los datos se envían con POST a /login.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'text/plain'}, 'body': 'No encontrado'},
                },
            )),
        act('Encuentra la línea vulnerable del inicio de sesión y elige cómo corregirla.',
            'La línea 5 arma la consulta pegando el usuario dentro del texto. La corrección es una consulta parametrizada que envía los datos aparte.',
            Activity(
                type='code_review',
                title='Revisar el código del login',
                instructions='Este es el código del inicio de sesión que acabas de saltarte. **Haz clic en la línea vulnerable** y elige el arreglo que la corrige de verdad.',
                success='Exacto: la línea 5 mezcla datos y código. Con parámetros, admin\'-- sería solo un nombre de usuario raro que no existe.',
                hint='Busca la línea donde el texto que escribió el usuario se pega dentro de la consulta.',
                config={'language': 'python', 'code': SQLI_CODIGO, 'fixes': [
                    {'id': 'param', 'text': 'Usar una consulta con parámetros: db.execute("… WHERE usuario = ? AND clave_hash = ?", (usuario, clave))'},
                    {'id': 'replace', 'text': "Quitar las comillas del usuario antes de armar la consulta: usuario.replace(\"'\", \"\")"},
                    {'id': 'js', 'text': 'Validar en el navegador con JavaScript que el usuario no tenga comillas'},
                    {'id': 'error', 'text': 'Ocultar el mensaje de error para que no se vea la consulta'},
                ]},
                solution={'line': 5, 'fix': 'param',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo no separa los datos del código: se puede saltar. Busca el que envía los datos por aparte.'},
            )),
    ],
)

XSS_CODIGO = '''<h2 id="titulo"></h2>
<ul id="resultados"></ul>

<script>
  const params = new URLSearchParams(location.search)
  const q = params.get("q") ?? ""
  document.getElementById("titulo").innerHTML = "Resultados para: " + q
  buscarCursos(q).then(pintarResultados)
</script>'''

XSS = Lab(
    slug='xss-basico',
    title='XSS: cuando el dato se vuelve script',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué es un Cross-Site Scripting (XSS), reconocerás sus tres tipos y sabrás cómo mostrar datos en una página sin que se ejecuten.

## El escenario

El buscador de cursos del Campus muestra lo que escribiste: `Resultados para: redes`. La página toma el texto de la dirección (`?q=redes`) y lo pone en el título. ¿Qué pasa si lo que escribes no es una palabra sino código?

```
https://campus.rutseg.lab/buscar?q=<img src=x onerror=alert(document.domain)>
```

Si la página inserta ese texto como HTML, el navegador crea una imagen que falla al cargar y ejecuta el `onerror`. **El dato se volvió script**, igual que en la inyección SQL el dato se volvía consulta. La diferencia: aquí el código corre en el navegador de otra persona.

## Qué puede hacer un atacante

Si logra que una víctima abra ese enlace, su script corre **con la sesión de la víctima** en el Campus:

- Leer información de la página, como las notas o los mensajes.
- Hacer acciones en su nombre: cambiar su correo, enviar mensajes.
- Robar la cookie de sesión, si no tiene la bandera `HttpOnly`.

## Los tres tipos

| Tipo | Dónde está el script | Ejemplo |
|---|---|---|
| **Reflejado** | En la petición; el servidor lo devuelve en la respuesta | Un enlace de búsqueda con el script en `?q=` |
| **Almacenado** | Guardado en la base de datos; le llega a todo el que vea la página | Un comentario del foro con un script |
| **DOM** | Nunca pasa por el servidor; lo inserta el JavaScript de la página | `innerHTML` con un dato de `location.hash` |

El almacenado suele ser el más grave: no hace falta engañar a nadie con un enlace.

## La defensa

1. **Insertar texto como texto.** En JavaScript, `textContent` en vez de `innerHTML`. Los frameworks como React ya lo hacen por defecto.
2. **Codificar la salida** en el servidor: `<` se convierte en `&lt;` y el navegador lo muestra en vez de interpretarlo.
3. **Content-Security-Policy**, como segunda capa: limita qué scripts pueden correr.
4. **Cookies `HttpOnly`**, para que un script no pueda leer la sesión.

Filtrar la palabra `<script>` no sirve: hay decenas de formas de ejecutar código sin ella, como la de `onerror`.

## 🧪 Pruébalo tú

1. Encuentra en el código del buscador la línea vulnerable y elige el arreglo correcto.
2. Clasifica varios casos según el tipo de XSS.

## Idea clave

XSS es una inyección en el navegador: **un dato se inserta como HTML**. La regla es la misma que con SQL: los datos van como datos.
''',
    questions=[
        mc('¿Qué es un XSS?',
           'En un XSS, un dato controlado por el atacante termina insertado como HTML o JavaScript en la página y se ejecuta en el navegador de quien la ve.',
           'Un script del atacante que corre en el navegador de otro',
           'Un ataque que borra la base de datos de un sitio web',
           'Un programa que adivina contraseñas por fuerza bruta',
           'Un fallo que deja el servidor web sin responder',
           correct_at=0),
        mc('Un atacante publica un comentario con un script en el foro del Campus y se ejecuta a cada persona que abre el hilo. ¿Qué tipo de XSS es?',
           'Es almacenado: el script quedó guardado en el servidor y se entrega a todos los que ven la página, sin que haga falta enviarles un enlace.',
           'Almacenado', 'Reflejado', 'Basado en DOM', 'Inyección SQL', correct_at=1),
        mc('¿Qué bandera evita que un script inyectado lea la cookie de sesión?',
           'HttpOnly impide que JavaScript acceda a la cookie. No evita el XSS, pero limita su daño.',
           'HttpOnly', 'Secure', 'SameSite', 'Domain', correct_at=0),
        mc('Un desarrollador "arregla" el buscador bloqueando la palabra <script>. ¿Por qué no basta?',
           'Hay muchas formas de ejecutar código sin <script>, como atributos de evento (onerror, onload) en otras etiquetas. La defensa es tratar los datos como texto.',
           'Porque se puede ejecutar código con onerror y otras etiquetas',
           'Porque el bloqueo hace que el buscador deje de funcionar',
           'Porque los navegadores modernos ignoran esa palabra',
           'Porque solo funcionaría si el sitio usara HTTPS',
           correct_at=2),
        mc('¿Cuál es la forma correcta de mostrar en la página un texto que escribió el usuario?',
           'Insertarlo como texto (textContent) o codificarlo antes de ponerlo en el HTML, para que el navegador lo muestre y no lo interprete.',
           'Insertarlo como texto o codificar sus caracteres especiales',
           'Insertarlo con innerHTML después de quitarle los espacios',
           'Pedirle al usuario que no escriba símbolos raros',
           'Mostrarlo solo a usuarios que hayan iniciado sesión',
           correct_at=3),
        act('Encuentra la línea vulnerable del buscador y elige cómo corregirla.',
            'La línea 7 pone el texto de la URL con innerHTML. Con textContent el navegador lo muestra como texto y no ejecuta nada.',
            Activity(
                type='code_review',
                title='Revisar el buscador de cursos',
                instructions='Este es el código del buscador. El valor de `q` viene de la dirección y cualquiera puede escribirlo. **Haz clic en la línea vulnerable** y elige el arreglo correcto.',
                success='Correcto: con textContent, <img onerror=…> aparece escrito en el título en vez de ejecutarse.',
                hint='Busca la línea donde el valor de q se mete en la página. ¿Se inserta como texto o como HTML?',
                config={'language': 'html', 'code': XSS_CODIGO, 'fixes': [
                    {'id': 'text', 'text': 'Usar textContent en vez de innerHTML para poner el título'},
                    {'id': 'script', 'text': 'Quitar la palabra "<script>" de q antes de insertarlo'},
                    {'id': 'length', 'text': 'Limitar q a 30 caracteres para que no quepa un script'},
                    {'id': 'https', 'text': 'Servir el buscador solo por HTTPS'},
                ]},
                solution={'line': 7, 'fix': 'text',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo se puede saltar: hay scripts sin la palabra <script> y muy cortos. Busca el que trata el dato como texto.'},
            )),
        act('Clasifica cada caso según el tipo de XSS.',
            'Reflejado: el script viaja en la petición. Almacenado: queda guardado y le llega a todos. DOM: lo inserta el JavaScript de la página sin pasar por el servidor.',
            Activity(
                type='classify',
                title='¿Reflejado, almacenado o DOM?',
                instructions='Ubica cada caso en su tipo. Pregúntate **dónde vive el script** y **si pasa por el servidor**.',
                success='Bien clasificado. El tipo cambia quién resulta afectado, pero la defensa es la misma: los datos van como texto.',
                hint='Si el script queda guardado, es almacenado. Si va en el enlace y el servidor lo devuelve, reflejado. Si solo lo usa el JavaScript del navegador, DOM.',
                config={
                    'buckets': [{'id': 'reflejado', 'label': 'Reflejado'}, {'id': 'almacenado', 'label': 'Almacenado'}, {'id': 'dom', 'label': 'DOM'}],
                    'items': [
                        {'id': 'a', 'text': 'Un enlace de búsqueda con el script en ?q= que el servidor repite en la página de resultados.'},
                        {'id': 'b', 'text': 'Un nombre de perfil con un script que se ejecuta a todo el que ve la lista de estudiantes.'},
                        {'id': 'c', 'text': 'Una página que lee location.hash y lo pone con innerHTML, sin enviarlo al servidor.'},
                        {'id': 'd', 'text': 'Un mensaje de error del login que muestra el usuario escrito, sin codificar.'},
                        {'id': 'e', 'text': 'Un comentario del foro con <img onerror=…> guardado en la base de datos.'},
                        {'id': 'f', 'text': 'Un script del sitio que copia un parámetro de la URL a document.write().'},
                    ],
                },
                solution={'answers': {'a': 'reflejado', 'b': 'almacenado', 'c': 'dom', 'd': 'reflejado', 'e': 'almacenado', 'f': 'dom'}},
            )),
    ],
)

REPORTE = Lab(
    slug='reportar-hallazgos',
    title='Del hallazgo al reporte: divulgación responsable',
    content=r'''
## Objetivo

Al terminar sabrás qué hacer cuando encuentras una vulnerabilidad, cómo escribir un reporte útil y cómo asignar una prioridad a cada hallazgo.

## Encontrar es la mitad del trabajo

En este curso encontraste un puerto de base de datos expuesto, un panel visible, una copia de seguridad descargable, versiones sin soporte, una inyección SQL y un XSS. Ninguno sirve de nada si no llega, bien explicado, a **quien lo puede arreglar**.

## Qué hacer cuando encuentras algo

1. **Detente.** Toma la evidencia mínima que demuestra el problema (una captura, la petición y la respuesta) y no sigas explorando: no descargues datos ni pruebes hasta dónde llega.
2. **Busca el canal oficial.** El programa de recompensas, el correo de seguridad o el archivo `/.well-known/security.txt` del sitio. En Colombia, si no hay canal, se puede acudir a **ColCERT**, el equipo nacional de respuesta a incidentes.
3. **Envía el reporte**, sin hacerlo público.
4. **Da un plazo razonable** para que lo corrijan. En la industria es común hablar de 90 días.
5. **Verifica la corrección** cuando el equipo te avise.
6. **Publica solo si se acuerda**, sin datos personales ni detalles que permitan atacar a otros.

## Un buen reporte

Un reporte se escribe para alguien ocupado que no estuvo ahí. Tiene estas partes:

| Parte | Ejemplo |
|---|---|
| Título | Inyección SQL en el inicio de sesión del portal |
| Dónde | `POST https://campus.rutseg.lab/login`, campo `usuario` |
| Cómo reproducirlo | Pasos numerados, con la petición exacta |
| Impacto | Cualquiera puede entrar como cualquier usuario, incluido admin |
| Prioridad | Crítica |
| Recomendación | Usar consultas parametrizadas en la línea 5 de `login.py` |

## Cómo priorizar

La prioridad combina **qué tan fácil es explotarlo** y **qué tan grave es el daño**. En la industria se usa la escala CVSS; para empezar basta con preguntarse:

- **Crítica / alta:** permite entrar, leer datos de otros o tomar control, y es fácil de explotar.
- **Media:** abre la puerta a un ataque, pero necesita condiciones o pasos adicionales.
- **Baja:** da información útil a un atacante, pero no causa daño por sí sola.

## 🧪 Pruébalo tú

1. Ordena los pasos de una divulgación responsable.
2. Asigna la prioridad de los hallazgos que encontraste en este curso.

## Idea clave

El valor de un hallazgo está en el reporte. **Evidencia mínima, canal oficial, reporte claro y paciencia**: así se trabaja con permiso y se mantiene la confianza.
''',
    questions=[
        mc('Encuentras por accidente una falla en el portal de una empresa que no te contrató. ¿Qué es lo primero?',
           'Lo primero es detenerse y no seguir explorando. Luego se documenta lo mínimo y se busca un canal oficial para reportarla.',
           'Detenerte y no seguir explorando el sistema',
           'Probar hasta dónde llega para medir el daño',
           'Publicarla para que la empresa reaccione rápido',
           'Descargar una muestra de datos como evidencia',
           correct_at=0),
        mc('¿Para qué sirve el archivo /.well-known/security.txt de un sitio?',
           'security.txt (RFC 9116) publica el contacto y las reglas para reportar vulnerabilidades a esa organización.',
           'Indica a quién y cómo reportarle una vulnerabilidad',
           'Lista las vulnerabilidades conocidas del sitio',
           'Guarda las contraseñas cifradas del servidor',
           'Le pide a los buscadores que no indexen el sitio',
           correct_at=1),
        mc('¿Qué debe tener la sección "Cómo reproducirlo" de un reporte?',
           'Pasos concretos y la petición exacta, para que el equipo vea el problema por sí mismo sin tener que adivinar.',
           'Pasos numerados y la petición exacta que se envió',
           'Una opinión sobre la calidad del equipo de desarrollo',
           'Todos los datos que se pudieron extraer del sistema',
           'El nombre de la herramienta que encontró la falla',
           correct_at=2),
        mc('¿Qué entidad atiende en Colombia reportes e incidentes de ciberseguridad a nivel nacional?',
           'ColCERT es el Grupo de Respuesta a Emergencias Cibernéticas de Colombia.',
           'ColCERT', 'La DIAN', 'La Registraduría', 'El ICFES', correct_at=0),
        mc('Pasó el plazo acordado y la empresa ya corrigió la falla. ¿Qué se puede publicar?',
           'Si se acordó publicar, se describe el problema y la corrección sin datos personales ni detalles que permitan atacar a otros sistemas parecidos.',
           'El caso, sin datos personales ni detalles peligrosos',
           'Los datos que se vieron durante la prueba original',
           'El nombre de los desarrolladores que cometieron el error',
           'Nada, nunca se puede hablar de una falla corregida',
           correct_at=3),
        act('Ordena los pasos de una divulgación responsable.',
            'Primero se detiene la exploración y se documenta lo mínimo; luego se busca el canal, se reporta, se da un plazo, se verifica la corrección y, si se acuerda, se publica.',
            Activity(
                type='order',
                title='Divulgación responsable, paso a paso',
                instructions='Encontraste una inyección SQL en un sitio que tiene programa de seguridad. Pon los pasos en orden.',
                success='Ese es el camino profesional: nadie sale perjudicado y la falla se corrige.',
                hint='Antes de reportar hay que saber a dónde reportar, y antes de publicar hay que confirmar que ya se corrigió.',
                config={'steps': [
                    {'id': 'parar', 'text': 'Detenerte y guardar la evidencia mínima, sin extraer datos'},
                    {'id': 'canal', 'text': 'Buscar el canal oficial: programa, correo de seguridad o security.txt'},
                    {'id': 'reporte', 'text': 'Enviar el reporte con pasos, impacto y recomendación'},
                    {'id': 'plazo', 'text': 'Dar un plazo razonable para que lo corrijan'},
                    {'id': 'verificar', 'text': 'Verificar la corrección cuando el equipo avise'},
                    {'id': 'publicar', 'text': 'Publicar el caso, si se acordó, sin datos sensibles'},
                ]},
                solution={'order': ['parar', 'canal', 'reporte', 'plazo', 'verificar', 'publicar']},
            )),
        act('Asigna la prioridad de cada hallazgo de este curso.',
            'Alta: lo que deja entrar o descargar datos (SQLi, respaldo, XSS almacenado). Media: lo que abre una puerta (MySQL expuesto, versión sin soporte). Baja: lo que solo informa (cabecera Server, falta de una cabecera).',
            Activity(
                type='classify',
                title='Priorizar los hallazgos',
                instructions='Estos son hallazgos del servidor del Campus. Asigna a cada uno una prioridad. Pregúntate: **¿causa daño por sí solo o necesita algo más?**',
                success='Bien priorizado. Con esta tabla, el equipo del Campus sabe qué arreglar primero.',
                hint='Si permite entrar o sacar datos sin más, es alta. Si solo le da información a un atacante, es baja.',
                config={
                    'buckets': [{'id': 'alta', 'label': 'Alta'}, {'id': 'media', 'label': 'Media'}, {'id': 'baja', 'label': 'Baja'}],
                    'items': [
                        {'id': 'sqli', 'text': 'Inyección SQL que permite entrar como admin sin clave.'},
                        {'id': 'zip', 'text': 'Copia de seguridad /backup.zip descargable por cualquiera.'},
                        {'id': 'xss', 'text': 'XSS almacenado en los comentarios del foro.'},
                        {'id': 'mysql', 'text': 'Puerto 3306 de MySQL accesible desde toda la red.'},
                        {'id': 'php', 'text': 'PHP 7.4.3, una versión sin soporte de seguridad.'},
                        {'id': 'server', 'text': 'La cabecera Server muestra la versión exacta de Apache.'},
                        {'id': 'nosniff', 'text': 'Falta la cabecera X-Content-Type-Options.'},
                    ],
                },
                solution={'answers': {'sqli': 'alta', 'zip': 'alta', 'xss': 'alta', 'mysql': 'media', 'php': 'media', 'server': 'baja', 'nosniff': 'baja'}},
            )),
    ],
)

MODULO_3 = Module(
    slug='vulnerabilidades-web',
    title='Primer contacto con vulnerabilidades web',
    description='Las dos inyecciones más conocidas, SQL y XSS, entendidas desde el código, y cómo convertir un hallazgo en un reporte responsable.',
    labs=[SQLI, XSS, REPORTE],
)
