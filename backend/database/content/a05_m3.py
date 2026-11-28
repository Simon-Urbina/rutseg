from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A05 · Módulo 3 — XSS y defensa contra inyecciones
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

BUSCADOR_JS = '''const params = new URLSearchParams(location.search)
const q = params.get("q") ?? ""
const titulo = document.querySelector("#titulo-resultados")

titulo.innerHTML = "Resultados para: " + q

fetch("/api/cursos?buscar=" + encodeURIComponent(q))
  .then(r => r.json())
  .then(mostrarResultados)'''

XSS = Lab(
    slug='xss-cross-site-scripting',
    title='XSS: cuando el navegador ejecuta lo que escribió otro',
    ethics=True,
    content=r'''
## Objetivo

Al terminar distinguirás XSS reflejado, almacenado y basado en el DOM, entenderás por qué XSS ataca a **los usuarios** y no al servidor, y sabrás cómo se corrige con codificación de salida, `textContent` y cabeceras como CSP.

## El escenario

La página de búsqueda del Campus muestra "Resultados para: *lo que buscaste*". El texto sale de la URL: `https://campus.rutseg.lab/buscar?q=redes`.

## Qué es XSS

*Cross-Site Scripting*: un dato del usuario llega a una página como **HTML o JavaScript** que el navegador de otra persona ejecuta. El script corre **con la sesión de la víctima** en el sitio: puede leer lo que ella ve, enviar formularios en su nombre o robar cookies que no sean `HttpOnly`.

## Tres tipos

| Tipo | Dónde vive la carga | Ejemplo |
|---|---|---|
| **Reflejado** | En la petición (la URL) y vuelve en la respuesta | Un enlace `…/buscar?q=<script>…` enviado por correo |
| **Almacenado** | Se guarda en el servidor y se muestra a todos | Un comentario del foro con `<img src=x onerror=…>` |
| **DOM** | El JavaScript de la página lo inserta sin pasar por el servidor | `innerHTML = location.hash` |

El almacenado es el más peligroso: no hay que engañar a nadie con un enlace, basta con que la víctima abra la página.

## Cargas típicas

```html
<script>alert(1)</script>
<img src=x onerror=alert(document.domain)>
<svg onload=alert(1)>
```

`alert` solo **prueba** que el código corre. Un atacante real envía los datos a su servidor.

## La corrección

1. **Codificar la salida según el contexto.** En HTML, `<` se convierte en `&lt;` y el navegador lo muestra como texto. Los motores de plantillas modernos (React, Jinja2, Blade) lo hacen solos; el peligro es saltárselo con `dangerouslySetInnerHTML`, `|safe` o `{!! !!}`.
2. **En JavaScript, `textContent` en vez de `innerHTML`** cuando insertas texto.
3. Si de verdad hay que aceptar HTML (un editor enriquecido), **sanitizarlo** con una librería probada como DOMPurify.
4. **Capas extra**: cookies `HttpOnly`, y la cabecera **Content-Security-Policy** que solo permite scripts propios y bloquea los en línea.

## 🧪 Pruébalo tú

1. Haz que la página de búsqueda ejecute un script tuyo.
2. Encuentra la línea del buscador que lo permite y elige la corrección.

## Idea clave

Lo que el usuario escribe se muestra como **texto**, nunca como código. Codifica la salida, usa `textContent` y deja a CSP como red de seguridad.
''',
    questions=[
        mc('¿A quién ataca principalmente un XSS?',
           'El script se ejecuta en el navegador de otros usuarios, con su sesión en el sitio. El servidor solo sirve de vehículo.',
           'A los usuarios que abren la página',
           'Al disco duro del servidor web',
           'A la base de datos directamente',
           'Al proveedor de internet del sitio',
           correct_at=0),
        mc('¿Qué diferencia al XSS almacenado del reflejado?',
           'El almacenado queda guardado en el servidor (un comentario, un perfil) y se ejecuta a todos los que lo vean; el reflejado viaja en cada petición, por ejemplo en un enlace.',
           'El almacenado queda guardado y afecta a todos los que lo ven',
           'El reflejado solo funciona en teléfonos móviles',
           'El almacenado necesita la clave del administrador',
           'El reflejado se ejecuta en el servidor, no en el navegador',
           correct_at=2),
        mc('¿Qué hace la codificación de salida con un texto como <script>?',
           'Convierte los caracteres especiales en entidades (&lt;script&gt;), así el navegador los muestra como texto en vez de interpretarlos.',
           'Lo muestra como texto, sin ejecutarlo',
           'Lo borra de la base de datos',
           'Lo cifra con la clave del servidor',
           'Lo ejecuta en un entorno aislado',
           correct_at=1),
        mc('¿Qué atributo de una cookie impide que un script la lea con document.cookie?',
           'HttpOnly hace que la cookie solo viaje en las peticiones HTTP y no sea accesible desde JavaScript. Mitiga el robo de sesión, no el XSS en sí.',
           'HttpOnly',
           'Expires',
           'SameSite',
           'Max-Age',
           correct_at=3),
        mc('¿Qué aporta la cabecera Content-Security-Policy frente a XSS?',
           'Le dice al navegador qué fuentes de scripts se permiten; con una política estricta, los scripts en línea inyectados no se ejecutan. Es una capa extra, no reemplaza la codificación.',
           'Bloquea scripts de fuentes no permitidas',
           'Cifra todo el HTML de la página',
           'Obliga a usar contraseñas más largas',
           'Codifica automáticamente las bases de datos',
           correct_at=0),
        act('Haz que la página de búsqueda del Campus ejecute un script tuyo.',
            'Poniendo una etiqueta como <script> o <img onerror> en el parámetro q, la página la inserta como HTML y el navegador la ejecuta: XSS reflejado.',
            Activity(
                type='http',
                title='Resultados para: <script>',
                instructions=(
                    'Envía la búsqueda tal como está y mira cómo vuelve tu texto en el HTML.\n\n'
                    'Luego cambia el valor de `q` por una **etiqueta HTML que ejecute JavaScript**.'
                ),
                success='Tu etiqueta volvió dentro del HTML sin codificar: el navegador la ejecutaría. Un enlace así enviado por correo corre en la sesión de quien lo abra.',
                hint='Prueba con /buscar?q=<script>alert(1)</script> o con /buscar?q=<img src=x onerror=alert(1)>',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/buscar?q=redes', 'headers': {'Cookie': 'sesion=ana'}, 'body': ''},
                    'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'pathRegex': r'^/buscar\?q=[^&]*(<|%3C|%3c)\s*(script|img|svg|iframe|body|SCRIPT|IMG|SVG)'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/html; charset=utf-8'},
                                      'body': '<h1 id="titulo-resultados">Resultados para: <script>alert(1)</script></h1>\n<ul></ul>'},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'^/buscar\?q='},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/html; charset=utf-8'},
                                      'body': '<h1 id="titulo-resultados">Resultados para: redes</h1>\n<ul><li>Redes y Criptografía</li></ul>'},
                         'feedback': 'Tu texto vuelve tal cual dentro del <h1>. ¿Y si el texto fuera una etiqueta HTML?'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'text/html'}, 'body': '<h1>No encontrado</h1>'},
                },
            )),
        act('Encuentra la línea del buscador que permite el XSS y elige la corrección.',
            'La línea 5 inserta q con innerHTML, que interpreta etiquetas. Con textContent el navegador lo muestra como texto.',
            Activity(
                type='code_review',
                title='El título de los resultados',
                instructions='Este es el JavaScript de la página de búsqueda. **Haz clic en la línea** que convierte tu texto en HTML y elige el arreglo.',
                success='Exacto: innerHTML interpreta las etiquetas. Con titulo.textContent = "Resultados para: " + q, <script> se ve como texto y no se ejecuta.',
                hint='Busca dónde se mete el valor de q en la página.',
                config={'language': 'javascript', 'code': BUSCADOR_JS, 'fixes': [
                    {'id': 'text', 'text': 'Usar titulo.textContent en vez de titulo.innerHTML'},
                    {'id': 'script', 'text': 'Quitar la palabra "script" de q con q.replace("script", "")'},
                    {'id': 'encode', 'text': 'Aplicar encodeURIComponent a q solo en el fetch'},
                    {'id': 'upper', 'text': 'Pasar q a mayúsculas antes de mostrarlo'},
                ]},
                solution={'line': 5, 'fix': 'text',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo filtra una palabra: <img onerror> o <ScRiPt> pasan igual. Busca el que muestra el dato como texto.'},
            )),
    ],
)

ORDEN_CODIGO = '''@app.get("/api/notas")
def listar_notas():
    curso = request.args["curso"]
    orden = request.args.get("orden", "fecha")
    consulta = (
        "SELECT estudiante, nota, fecha FROM notas WHERE curso_id = %s "
        f"ORDER BY {orden}"
    )
    filas = db.execute(consulta, (curso,)).fetchall()
    return jsonify([dict(f) for f in filas])'''

DEFENSA = Lab(
    slug='defensa-contra-inyecciones',
    title='Defensa contra inyecciones: una estrategia por capas',
    content=r'''
## Objetivo

Al terminar sabrás elegir la defensa principal para cada tipo de inyección, qué hacer en los casos donde no se puede parametrizar (nombres de columnas, `ORDER BY`), y qué capas extra (mínimo privilegio, CSP, WAF) limitan el daño cuando algo falla.

## El escenario

El equipo del Campus quiere una guía corta para los PR: "si tu código lleva datos del usuario a X, haz Y". Y en la revisión aparece un caso que parece imposible: ordenar las notas por la columna que elige el docente.

## La defensa principal, por intérprete

| Si el dato va a… | Defensa principal |
|---|---|
| Una consulta SQL | **Consulta parametrizada** (o un ORM sin SQL armado a mano) |
| Un comando del sistema | **Argumentos en lista, sin shell**, y validar con lista blanca |
| Una página HTML | **Codificar la salida** según el contexto (o el escape automático de la plantilla) |
| Un filtro LDAP | **Escapar** con la función de la librería |
| Una consulta NoSQL | **Validar el tipo** con un esquema |
| Una plantilla | Pasar el dato como **variable**, no dentro del texto |

## Cuando no se puede parametrizar

Los parámetros sirven para **valores**, no para **identificadores**: no se puede escribir `ORDER BY %s` ni `FROM %s`. Ahí la defensa es una **lista blanca**: un diccionario con las opciones permitidas.

```python
COLUMNAS = {"fecha": "fecha", "nota": "nota", "estudiante": "estudiante"}
orden = COLUMNAS.get(request.args.get("orden"), "fecha")
```

El usuario elige una **clave**; el SQL siempre usa un valor escrito por el equipo.

## Validar la entrada (sí, pero no basta)

Validar con **lista blanca** (lo que sí se permite: un número, una fecha, un correo) reduce la superficie. Las listas negras (prohibir `'`, `<script>`, `OR`) fallan siempre: hay otras escrituras, codificaciones y mayúsculas. La validación ayuda, pero **no reemplaza** la defensa del intérprete.

## Capas que limitan el daño

- **Mínimo privilegio**: el usuario de la base de la aplicación no es dueño de las tablas, no puede borrar el esquema ni leer otras bases.
- **Content-Security-Policy**: si se cuela un XSS, el script en línea no corre.
- **WAF**: bloquea ataques conocidos y automáticos; útil como capa, no como arreglo.
- **Errores genéricos** al usuario y detalle solo en los registros.
- **Pruebas**: análisis estático (Semgrep, CodeQL) que marca SQL armado con f-strings, y pruebas dinámicas en el CI.

## 🧪 Pruébalo tú

1. Elige la defensa principal para cada caso de la guía del Campus.
2. Corrige el ordenamiento de notas que no se puede parametrizar.

## Idea clave

Una defensa principal por intérprete (parámetros, lista de argumentos, codificación de salida), lista blanca donde no se puede parametrizar, y capas que limiten el daño si algo se escapa.
''',
    questions=[
        mc('¿Por qué no se puede escribir ORDER BY %s con un parámetro?',
           'Los parámetros reemplazan valores, no identificadores como nombres de columnas o tablas. Para eso se usa una lista blanca.',
           'Porque los parámetros son para valores, no para columnas',
           'Porque ORDER BY no existe en PostgreSQL',
           'Porque el parámetro haría la consulta muy lenta',
           'Porque solo se permite un parámetro por consulta',
           correct_at=1),
        mc('¿Por qué las listas negras (prohibir comillas, <script>, OR) fallan como defensa?',
           'Siempre hay otra forma de escribir el ataque: mayúsculas, codificaciones, otras etiquetas o funciones. La lista negra nunca está completa.',
           'Porque siempre hay otra forma de escribir el ataque',
           'Porque los navegadores no permiten filtrar texto',
           'Porque hacen que la aplicación deje de funcionar',
           'Porque solo sirven en bases de datos NoSQL',
           correct_at=3),
        mc('¿Qué logra el mínimo privilegio en el usuario de base de datos de la aplicación?',
           'Si hay una inyección, el atacante solo puede hacer lo que ese usuario puede: sin borrar el esquema, sin leer otras bases. Limita el daño.',
           'Limita lo que puede hacer una inyección exitosa',
           'Impide que exista cualquier inyección',
           'Hace que las consultas parametrizadas sobren',
           'Cifra las tablas de la base de datos',
           correct_at=0),
        mc('¿Qué papel cumple un WAF frente a las inyecciones?',
           'Es una capa extra: bloquea ataques conocidos y automáticos, pero se evade con otras escrituras. No reemplaza corregir el código.',
           'Es una capa extra que no reemplaza corregir el código',
           'Corrige las consultas vulnerables del servidor',
           'Reemplaza la necesidad de consultas parametrizadas',
           'Solo protege contra ataques de denegación de servicio',
           correct_at=2),
        mc('¿Qué herramienta ayuda a encontrar SQL armado con f-strings antes de llegar a producción?',
           'El análisis estático (Semgrep, CodeQL) revisa el código y marca patrones como consultas armadas con texto del usuario.',
           'Un analizador estático como Semgrep o CodeQL',
           'Un antivirus instalado en el servidor',
           'Un certificado TLS de mayor longitud',
           'Un balanceador de carga delante del sitio',
           correct_at=1),
        act('Elige la defensa principal para cada caso de la guía del Campus.',
            'Cada intérprete tiene su defensa principal: parámetros para SQL, lista de argumentos para la shell, codificación de salida para HTML, lista blanca para identificadores y validación de tipo para NoSQL.',
            Activity(
                type='classify',
                title='La guía para los PR',
                instructions='Para cada situación de un PR del Campus, elige la **defensa principal** que pide la guía.',
                success='Bien. Esa tabla, pegada en la plantilla de los PR, ahorra muchas revisiones.',
                hint='Primero identifica a qué intérprete llega el dato; luego, si es un valor o un identificador.',
                config={'buckets': [
                    {'id': 'param', 'label': 'Consulta parametrizada'},
                    {'id': 'lista', 'label': 'Lista blanca de opciones'},
                    {'id': 'args', 'label': 'Argumentos en lista, sin shell'},
                    {'id': 'salida', 'label': 'Codificar la salida'},
                    {'id': 'tipo', 'label': 'Validar el tipo con un esquema'},
                ], 'items': [
                    {'id': 'a', 'text': 'Buscar estudiantes por el correo que escribe el docente'},
                    {'id': 'b', 'text': 'Ordenar la tabla por la columna que el usuario elige'},
                    {'id': 'c', 'text': 'Convertir a PDF el archivo con el nombre que sube el usuario'},
                    {'id': 'd', 'text': 'Mostrar la biografía del perfil en la página pública'},
                    {'id': 'e', 'text': 'Recibir en la API móvil un JSON con usuario y clave para MongoDB'},
                    {'id': 'f', 'text': 'Filtrar las notas por el id de curso que llega en la URL'},
                    {'id': 'g', 'text': 'Elegir la tabla de reportes (mensual o anual) desde un menú'},
                ]},
                solution={'answers': {'a': 'param', 'b': 'lista', 'c': 'args', 'd': 'salida', 'e': 'tipo', 'f': 'param', 'g': 'lista'}},
            )),
        act('Corrige el ordenamiento de notas que no se puede parametrizar.',
            'La línea 7 pega orden dentro del ORDER BY. Como un nombre de columna no se puede parametrizar, la corrección es una lista blanca que traduce la opción del usuario a una columna permitida.',
            Activity(
                type='code_review',
                title='ORDER BY lo que digas',
                instructions=(
                    'El filtro por curso ya usa parámetro (bien). Pero el ordenamiento no. '
                    '**Haz clic en la línea** vulnerable y elige el arreglo que de verdad funciona.'
                ),
                success='Exacto: el ORDER BY recibe el texto del usuario. Con COLUMNAS.get(orden, "fecha"), el SQL solo puede llevar una columna escrita por el equipo.',
                hint='Busca dónde entra el valor de orden en el texto de la consulta.',
                config={'language': 'python', 'code': ORDEN_CODIGO, 'fixes': [
                    {'id': 'lista', 'text': 'Traducir orden con una lista blanca: COLUMNAS.get(orden, "fecha")'},
                    {'id': 'param', 'text': 'Cambiar a ORDER BY %s y pasar orden como parámetro'},
                    {'id': 'comillas', 'text': 'Quitar las comillas simples del valor de orden'},
                    {'id': 'largo', 'text': 'Limitar orden a 10 caracteres'},
                ]},
                solution={'line': 7, 'fix': 'lista',
                          'lineFeedback': 'Esa es la línea. Pero un parámetro no puede reemplazar un nombre de columna, y filtrar caracteres no alcanza. Busca la lista blanca.'},
            )),
    ],
)

MODULO_3 = Module(
    slug='xss-y-defensa',
    title='XSS y defensa contra inyecciones',
    description='Cross-Site Scripting reflejado, almacenado y en el DOM, y una estrategia completa: defensa principal por intérprete, lista blanca y capas que limitan el daño.',
    labs=[XSS, DEFENSA],
)
