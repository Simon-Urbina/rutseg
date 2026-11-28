from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A05 · Módulo 1 — Inyección SQL
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

QUE_ES = Lab(
    slug='que-es-una-inyeccion',
    title='Qué es una inyección: cuando un dato se vuelve código',
    content=r'''
## Objetivo

Al terminar entenderás la idea que une a todas las inyecciones (SQL, comandos, XSS, LDAP, NoSQL, plantillas), sabrás reconocer dónde un dato del usuario llega a un **intérprete** y cómo se detecta un punto de inyección con una prueba mínima.

## El escenario

El buscador de cursos del Campus recibe lo que escribe el estudiante y lo pega dentro de una consulta SQL. Funciona bien con `redes`. ¿Y con `redes'`?

## La idea de fondo

Una aplicación arma instrucciones para otros programas: consultas para la base de datos, comandos para el sistema operativo, HTML para el navegador, filtros para el directorio LDAP. Esos programas son **intérpretes**: leen un texto y deciden qué parte es instrucción y qué parte es dato.

Hay **inyección** cuando un dato del usuario se pega en ese texto sin separarlo de las instrucciones, y el usuario logra que el intérprete lea su dato **como código**.

```python
# El dato del usuario termina siendo parte de la instrucción
consulta = "SELECT titulo FROM cursos WHERE titulo LIKE '%" + buscar + "%'"
```

Si `buscar` es `redes`, todo bien. Si es `redes'`, la comilla cierra el texto antes de tiempo y la consulta queda mal formada: el intérprete **obedeció** a la comilla del usuario.

## Intérpretes y sus inyecciones

| Intérprete | Inyección | Carácter que suele delatarla |
|---|---|---|
| Base de datos SQL | SQL injection | `'` comilla, `--` comentario |
| Shell del sistema | Command injection | `;` `&&` `\|` `$( )` |
| Navegador (HTML/JS) | XSS | `<` `>` `"` |
| Directorio LDAP | LDAP injection | `*` `(` `)` |
| Base NoSQL (MongoDB) | NoSQL injection | objetos como `{"$ne": ""}` |
| Motor de plantillas | SSTI | `{{ }}` `${ }` |

## Cómo se detecta

Se envía un carácter especial del intérprete y se mira si la respuesta **cambia de forma rara**: un error de sintaxis, un resultado vacío distinto, una demora. Un error como `syntax error at or near "'"` dice dos cosas: hay SQL detrás y el dato llega sin protección.

## Por qué sigue en el Top 10

En el OWASP Top 10:2025 la inyección es **A05**. Bajó de puesto porque los frameworks modernos parametrizan por defecto, pero sigue siendo la categoría con más CVE registrados: basta una consulta armada a mano para abrir la puerta.

## 🧪 Pruébalo tú

1. Decide a qué intérprete llega cada dato del Campus.
2. Prueba el buscador de cursos con una comilla y lee el error.

## Idea clave

Toda inyección es lo mismo: **un dato que el intérprete termina leyendo como instrucción**. La defensa también es la misma: mantener el dato separado del código.
''',
    questions=[
        mc('¿Qué tienen en común SQL injection, command injection y XSS?',
           'En las tres, un dato del usuario llega a un intérprete (la base, la shell, el navegador) mezclado con instrucciones, y el intérprete lo ejecuta como código.',
           'Un dato del usuario se ejecuta como código en un intérprete',
           'Las tres atacan solo a la base de datos del servidor',
           'Las tres necesitan una contraseña de administrador',
           'Las tres se evitan solo con usar HTTPS',
           correct_at=0),
        mc('El buscador del Campus responde "syntax error at or near \'" cuando escribes una comilla. ¿Qué indica?',
           'El error de sintaxis muestra que tu comilla rompió la consulta: el dato llega pegado al SQL sin separarse de las instrucciones.',
           'Que la comilla rompió una consulta SQL armada con tu dato',
           'Que el servidor bloqueó la comilla correctamente',
           'Que la base de datos está apagada en ese momento',
           'Que el navegador no soporta ese carácter',
           correct_at=2),
        mc('¿Qué carácter suele delatar una inyección de comandos del sistema?',
           'En la shell, ; && y | encadenan comandos. Si la aplicación pega tu dato en un comando, esos caracteres permiten agregar otro.',
           'El punto y coma ;',
           'La arroba @ de un correo',
           'El guion bajo _',
           'La letra ñ',
           correct_at=1),
        mc('¿Por qué la inyección bajó de puesto en el OWASP Top 10:2025?',
           'Los frameworks y ORM modernos parametrizan las consultas por defecto. Sigue siendo frecuente en código que arma consultas a mano.',
           'Porque los frameworks modernos parametrizan por defecto',
           'Porque ya no existen bases de datos SQL en la web',
           'Porque los navegadores bloquean todas las comillas',
           'Porque OWASP la unió con la criptografía',
           correct_at=3),
        mc('¿Cuál es la defensa de fondo contra cualquier inyección?',
           'Mantener separado el dato de la instrucción: consultas parametrizadas, argumentos en lista para comandos, codificación de salida para HTML.',
           'Mantener el dato separado de la instrucción',
           'Pedirle al usuario que no escriba comillas',
           'Ocultar los mensajes de error y nada más',
           'Cambiar la base de datos por otra marca',
           correct_at=0),
        act('Decide a qué intérprete llega cada dato del Campus.',
            'Cada dato se pega en el texto de un intérprete distinto: la consulta del buscador va a la base, el host del ping a la shell, el comentario al navegador y el usuario del login corporativo al directorio LDAP.',
            Activity(
                type='classify',
                title='¿Quién lee el dato?',
                instructions='Para cada función del Campus, decide **a qué intérprete** llega lo que escribe el usuario.',
                success='Bien. Saber quién lee el dato dice qué caracteres son peligrosos y qué defensa usar.',
                hint='Pregúntate qué programa recibe el texto armado: ¿una base de datos, la terminal, el navegador o un directorio?',
                config={'buckets': [
                    {'id': 'sql', 'label': 'Base de datos SQL'},
                    {'id': 'shell', 'label': 'Shell del sistema'},
                    {'id': 'html', 'label': 'Navegador (HTML/JS)'},
                    {'id': 'ldap', 'label': 'Directorio LDAP'},
                ], 'items': [
                    {'id': 'a', 'text': 'El buscador arma SELECT ... WHERE titulo LIKE con lo que escribes'},
                    {'id': 'b', 'text': 'La herramienta de diagnóstico ejecuta ping con el host que escribes'},
                    {'id': 'c', 'text': 'Tu comentario en el foro se muestra en la página de otros estudiantes'},
                    {'id': 'd', 'text': 'El login con la cuenta institucional busca (uid=tu_usuario) en el directorio'},
                    {'id': 'e', 'text': 'El filtro de notas arma ORDER BY con la columna que eliges'},
                    {'id': 'f', 'text': 'El generador de PDF llama a wkhtmltopdf con el nombre de archivo que das'},
                ]},
                solution={'answers': {'a': 'sql', 'b': 'shell', 'c': 'html', 'd': 'ldap', 'e': 'sql', 'f': 'shell'}},
            )),
        act('Prueba el buscador de cursos del Campus con una comilla y lee lo que responde.',
            'Al agregar una comilla, la consulta queda mal formada y el servidor responde con un error de SQL: el dato entra a la consulta sin protección. Ese es el punto de inyección.',
            Activity(
                type='http',
                title='Una comilla en el buscador',
                instructions=(
                    'Envía la búsqueda tal como está y mira la respuesta normal.\n\n'
                    'Luego agrega **una comilla simple** al final de `redes` (por ejemplo `buscar=redes\'`) y vuelve a enviar.'
                ),
                success='El servidor devolvió un error de sintaxis SQL con tu comilla adentro. Ya sabes que hay una consulta armada con tu dato: es el punto de inyección.',
                hint="Cambia la ruta a /api/cursos?buscar=redes' (con la comilla).",
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'GET', 'path': '/api/cursos?buscar=redes', 'headers': {'Cookie': 'sesion=ana'}, 'body': ''},
                    'methods': ['GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'pathRegex': r"^/api/cursos\?buscar=[^&]*('|%27)"},
                         'response': {'status': 500, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"syntax error at or near \\"\'\\"","consulta":"SELECT titulo FROM cursos WHERE titulo LIKE \'%redes\'%\'"}'},
                         'success': True},
                        {'when': {'method': 'GET', 'pathRegex': r'^/api/cursos\?buscar='},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"resultados":[{"titulo":"Redes y Criptografía"}]}'},
                         'feedback': 'Respuesta normal. Ahora agrega una comilla simple al final de la búsqueda.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
    ],
)

LOGIN_CODIGO = '''def iniciar_sesion(usuario: str, clave: str):
    clave_hash = hashear(clave)
    consulta = (
        "SELECT id, rol FROM usuarios "
        f"WHERE usuario = '{usuario}' AND clave_hash = '{clave_hash}'"
    )
    fila = db.execute(consulta).fetchone()
    if fila is None:
        raise Credenciales("Usuario o clave incorrectos")
    return crear_sesion(fila.id, fila.rol)'''

SQLI_BASICO = Lab(
    slug='sql-injection-basico',
    title='SQL injection: del login saltado a la extracción con UNION',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás cómo una comilla y un comentario saltan un inicio de sesión, cómo `UNION SELECT` saca datos de otras tablas y por qué la **consulta parametrizada** corrige las dos cosas de raíz.

## El escenario

Un servidor viejo del Campus, el de las **notas de 2023**, todavía tiene su propio inicio de sesión. El código arma la consulta pegando el usuario y la clave.

## Saltar el login

```sql
SELECT id, rol FROM usuarios
WHERE usuario = 'admin' AND clave_hash = '...'
```

Si en *usuario* escribes `admin'--`:

```sql
SELECT id, rol FROM usuarios
WHERE usuario = 'admin'--' AND clave_hash = '...'
```

La comilla cierra el texto y `--` convierte el resto en comentario: **desaparece la condición de la clave**. La base devuelve al admin y la aplicación abre la sesión.

Otra variante clásica es `' OR '1'='1`: la condición queda siempre verdadera y devuelve el primer usuario de la tabla, que muchas veces es el administrador.

## Sacar datos con UNION

Cuando la consulta muestra resultados (un buscador, un listado), `UNION SELECT` pega las filas de otra consulta a las de la original:

```sql
' UNION SELECT usuario, clave_hash FROM usuarios--
```

Para que funcione, las dos consultas deben tener **el mismo número de columnas**. Por eso primero se prueba `ORDER BY 1`, `ORDER BY 2`… hasta que da error, o `UNION SELECT NULL, NULL…`.

## Tipos de SQL injection

| Tipo | Cómo se ve el resultado |
|---|---|
| **Con error** | El mensaje de la base aparece en la respuesta |
| **UNION** | Los datos robados salen junto a los normales |
| **Ciega por respuesta** | La página cambia según una condición verdadera o falsa |
| **Ciega por tiempo** | La respuesta tarda si la condición es verdadera |

Las ciegas las verás en el siguiente lab.

## La corrección

```python
db.execute(
    "SELECT id, rol FROM usuarios WHERE usuario = %s AND clave_hash = %s",
    (usuario, clave_hash),
)
```

Con la consulta **parametrizada**, la base recibe la estructura y los datos **por separado**. `admin'--` se busca como un nombre de usuario literal, con comilla y todo, y no encuentra a nadie.

Escapar comillas a mano o filtrar palabras como `OR` no es una defensa: siempre hay otra forma de escribir lo mismo.

## 🧪 Pruébalo tú

1. Entra como admin al servidor de notas de 2023 sin saber la clave.
2. Encuentra la línea vulnerable y elige la corrección.

## Idea clave

La comilla del usuario no debe poder cerrar nada. Con parámetros, el dato **nunca** forma parte de la estructura de la consulta.
''',
    questions=[
        mc("¿Por qué admin'-- en el campo usuario salta la verificación de la clave?",
           'La comilla cierra el texto del usuario y los dos guiones comentan el resto de la consulta, incluida la condición de la clave.',
           'Porque -- comenta la condición de la clave',
           'Porque la base de datos ignora las comillas',
           'Porque admin no tiene clave en la base',
           'Porque los guiones borran la tabla de usuarios',
           correct_at=1),
        mc("¿Qué hace el payload ' OR '1'='1 en una condición WHERE?",
           'Agrega una condición que siempre es verdadera, así que la consulta devuelve filas sin importar el usuario o la clave.',
           'Vuelve la condición siempre verdadera',
           'Convierte la consulta en un DELETE',
           'Cifra la contraseña del usuario',
           'Obliga a la base a pedir la clave dos veces',
           correct_at=3),
        mc('¿Para qué se usa UNION SELECT en una SQL injection?',
           'UNION pega las filas de una segunda consulta (por ejemplo, de la tabla de usuarios) a los resultados que la aplicación ya muestra.',
           'Para sacar datos de otras tablas',
           'Para unir dos bases de datos en una sola',
           'Para cerrar la sesión de los demás usuarios',
           'Para acelerar las consultas lentas',
           correct_at=0),
        mc('¿Qué condición debe cumplir un UNION SELECT para funcionar?',
           'Las dos consultas deben devolver el mismo número de columnas (y tipos compatibles). Por eso primero se averigua cuántas columnas tiene la original.',
           'Tener el mismo número de columnas',
           'Usar solo tablas que empiecen por la letra u',
           'Ejecutarse con un usuario administrador',
           'Ir siempre al final de un comando DELETE',
           correct_at=2),
        mc('¿Por qué la consulta parametrizada corrige la SQL injection?',
           'La base recibe la estructura de la consulta y los datos por separado: el dato se trata como valor literal y nunca cambia la estructura.',
           'Porque el dato viaja separado y no cambia la estructura',
           'Porque borra las comillas del texto del usuario',
           'Porque cifra la consulta antes de enviarla',
           'Porque bloquea las palabras OR y UNION',
           correct_at=1),
        act('Entra como admin al servidor de notas de 2023 sin conocer su clave.',
            "Con admin'-- en el usuario, el comentario elimina la condición de la clave y la base devuelve al admin. También funciona ' OR '1'='1 en la clave.",
            Activity(
                type='http',
                title='El login de las notas de 2023',
                instructions=(
                    'Este es el formulario de inicio de sesión del servidor viejo. Envíalo tal como está: la clave es incorrecta.\n\n'
                    'Cambia el **usuario** para que la consulta ignore la condición de la clave.'
                ),
                success='La respuesta trae "rol":"admin" y una cookie de sesión. Entraste sin clave: la consulta se armó con tu comilla y tu comentario.',
                hint="Prueba con el usuario admin'-- (comilla y dos guiones). En un formulario se puede escribir tal cual.",
                config={'host': 'https://notas2023.campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/login',
                    'headers': {'Content-Type': 'application/x-www-form-urlencoded'},
                    'body': 'usuario=admin&clave=1234'}, 'methods': ['POST']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/login',
                                  'bodyRegex': r"'\s*(--|#)|'\s*or\s+'?\w+'?\s*=\s*'?\w+"},
                         'response': {'status': 200,
                                      'headers': {'Content-Type': 'application/json', 'Set-Cookie': 'sesion=9f2c41ab; HttpOnly'},
                                      'body': '{"bienvenido":"admin","rol":"admin"}'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/login', 'bodyRegex': r"'"},
                         'response': {'status': 500, 'headers': {'Content-Type': 'text/plain'},
                                      'body': 'ERROR: unterminated quoted string at or near "\'"'},
                         'feedback': 'La comilla rompió la consulta. Ahora comenta lo que sigue con dos guiones.'},
                        {'when': {'method': 'POST', 'path': '/login'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"Usuario o clave incorrectos"}'},
                         'feedback': 'Clave incorrecta, como era de esperar. Cambia el usuario.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'text/plain'}, 'body': 'Not Found'},
                },
            )),
        act('Encuentra la línea del login que permite la inyección y elige la corrección.',
            'La línea 5 pega usuario y clave_hash dentro del texto SQL con un f-string. La corrección es una consulta parametrizada con %s y los valores aparte.',
            Activity(
                type='code_review',
                title='La consulta del login',
                instructions='Este es el código del login que acabas de saltar. **Haz clic en la línea** donde el dato entra a la consulta y elige el arreglo.',
                success='Exacto: el f-string mete el usuario dentro del SQL. Con parámetros, admin\'-- se busca como un nombre literal y no encuentra a nadie.',
                hint='Busca dónde se construye el texto de la consulta con los datos del formulario.',
                config={'language': 'python', 'code': LOGIN_CODIGO, 'fixes': [
                    {'id': 'param', 'text': 'Usar parámetros: WHERE usuario = %s AND clave_hash = %s, con (usuario, clave_hash) aparte'},
                    {'id': 'replace', 'text': "Quitar las comillas del usuario con usuario.replace(\"'\", \"\")"},
                    {'id': 'upper', 'text': 'Pasar el usuario a mayúsculas antes de armar la consulta'},
                    {'id': 'error', 'text': 'Ocultar el mensaje de error de la base de datos'},
                ]},
                solution={'line': 5, 'fix': 'param',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue pegando el dato en el SQL; siempre hay otra forma de escribir el ataque. Busca el que separa el dato de la consulta.'},
            )),
    ],
)

SQLMAP_SALIDA = '''[*] starting @ 10:14:02 /2026-11-27/
[INFO] testing connection to the target URL
[INFO] GET parameter 'buscar' appears to be 'PostgreSQL AND boolean-based blind - WHERE or HAVING clause' injectable
[INFO] GET parameter 'buscar' appears to be 'PostgreSQL > 8.1 AND time-based blind' injectable
[INFO] the back-end DBMS is PostgreSQL
back-end DBMS: PostgreSQL
[INFO] fetching database (schema) names
available databases [3]:
[*] campus
[*] information_schema
[*] public'''

SQLI_CIEGA = Lab(
    slug='sqli-ciega-y-sqlmap',
    title='SQL injection ciega: sacar datos sin verlos, y sqlmap',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás cómo se extraen datos cuando la aplicación **no muestra** el resultado de la consulta (inyección ciega por respuesta y por tiempo), cómo automatiza eso **sqlmap** y por qué ocultar los errores no corrige nada.

## El escenario

Después del susto con el login, alguien en el Campus "arregló" el buscador: ya no muestra errores de SQL, solo una lista vacía. ¿Quedó seguro?

## Ciega por respuesta (boolean-based)

La página no muestra datos de la base, pero sí **cambia** según la condición:

```
buscar=redes' AND 1=1--   → aparece "Redes y Criptografía"
buscar=redes' AND 1=2--   → lista vacía
```

Con eso se hacen preguntas de sí o no: *¿la primera letra de la clave del admin es `a`?* Letra por letra, se reconstruye el dato.

## Ciega por tiempo (time-based)

Si ni siquiera la página cambia, se usa el **tiempo**: la condición verdadera hace que la base espere.

```sql
redes' AND (SELECT CASE WHEN SUBSTRING(clave,1,1)='k'
  THEN pg_sleep(5) ELSE pg_sleep(0) END FROM usuarios WHERE usuario='admin')--
```

Si la respuesta tarda 5 segundos, la letra es `k`. Es lento a mano, pero un programa lo hace en minutos.

## sqlmap

**sqlmap** automatiza la detección y la extracción: prueba cada parámetro con decenas de técnicas, identifica la base de datos y saca esquemas, tablas y filas.

```bash
sqlmap -u "https://campus.rutseg.lab/api/cursos?buscar=redes" --batch --dbs
```

- `-u` la URL con el parámetro a probar.
- `--batch` responde solo las preguntas con la opción por defecto.
- `--dbs` lista las bases de datos. Luego vienen `-D campus --tables` y `-T usuarios --dump`.

Solo se usa contra sistemas propios o con **autorización por escrito**: el escaneo genera miles de peticiones y en Colombia el acceso abusivo es delito (Ley 1273 de 2009).

## Lo que no es una corrección

- **Ocultar los errores**: la inyección sigue ahí, solo se vuelve ciega.
- **Un WAF** que bloquea `UNION` o `SLEEP`: ayuda a frenar ataques automáticos, pero se evade con otras escrituras.
- La corrección sigue siendo la misma: **consultas parametrizadas**.

## 🧪 Pruébalo tú

1. Lee el registro de tiempos de una inyección ciega y descubre la letra.
2. Lanza sqlmap contra el buscador del Campus (entorno de práctica).

## Idea clave

Que no veas el error no significa que no haya inyección. Si el dato cambia la consulta, se puede sacar información: con la respuesta o con el reloj.
''',
    questions=[
        mc('El buscador ya no muestra errores de SQL, pero con AND 1=1 aparecen resultados y con AND 1=2 no. ¿Qué significa?',
           'La condición inyectada sigue cambiando la consulta. Es una inyección ciega por respuesta: se pueden hacer preguntas de sí o no a la base.',
           'Que sigue habiendo inyección, ahora ciega',
           'Que el buscador quedó corregido del todo',
           'Que la base de datos está desconectada',
           'Que el navegador guarda los resultados en caché',
           correct_at=0),
        mc('¿Cómo se sabe la respuesta en una inyección ciega por tiempo?',
           'La condición verdadera hace esperar a la base (pg_sleep, SLEEP). Si la respuesta tarda, la condición se cumplió.',
           'Por cuánto tarda en llegar la respuesta',
           'Por el color de la página de resultados',
           'Por un correo que envía la base de datos',
           'Por el tamaño del certificado TLS',
           correct_at=2),
        mc('¿Qué hace la opción --dbs de sqlmap?',
           'Una vez confirmada la inyección, --dbs lista las bases de datos (esquemas) del servidor. Después se usan -D, --tables, -T y --dump.',
           'Lista las bases de datos del servidor',
           'Borra todas las bases de datos',
           'Desactiva la inyección encontrada',
           'Descarga el código fuente de la aplicación',
           correct_at=3),
        mc('¿Por qué ocultar los mensajes de error no corrige una SQL injection?',
           'El dato sigue cambiando la consulta. Solo se pierde una pista: el atacante pasa a técnicas ciegas y obtiene lo mismo, más despacio.',
           'Porque la consulta sigue armándose con el dato',
           'Porque los errores se siguen viendo en el navegador',
           'Porque la base de datos los envía por correo',
           'Porque el error queda guardado en la cookie',
           correct_at=1),
        mc('¿Cuándo es legítimo usar sqlmap contra un sitio?',
           'Solo contra sistemas propios o con autorización escrita del dueño. Sin permiso es acceso abusivo, delito según la Ley 1273 de 2009.',
           'Con autorización escrita o en sistemas propios',
           'Siempre que el sitio sea público en internet',
           'Si se usa la opción --batch para ir rápido',
           'Si se hace desde una red wifi pública',
           correct_at=0),
        act('Lee el registro de tiempos de la inyección ciega y escribe la letra que se descubrió.',
            'Solo la prueba con la letra k tardó unos 5 segundos (5034 ms). Las demás respondieron en menos de 200 ms: la condición solo fue verdadera con k.',
            Activity(
                type='log',
                title='El reloj delata la letra',
                instructions=(
                    'Cada fila es una prueba de inyección ciega por tiempo contra el buscador: pregunta si la **primera letra** de la clave '
                    'del admin es la letra probada, y si es verdad la base espera 5 segundos.\n\nEscribe la **letra** que se descubrió.'
                ),
                success='Es la k: solo esa prueba tardó 5 segundos. Repitiendo con la segunda letra, la tercera… sale la clave completa sin ver un solo error.',
                hint='Ordena por la columna de tiempo y mira la fila que se sale del resto.',
                config={'columns': ['Prueba', 'Letra probada', 'Inyección (resumida)', 'Tiempo (ms)', 'Estado'],
                        'rows': [
                            ['1', 'a', "SUBSTRING(clave,1,1)='a' → pg_sleep(5)", '142', '200'],
                            ['2', 'b', "SUBSTRING(clave,1,1)='b' → pg_sleep(5)", '138', '200'],
                            ['3', 'c', "SUBSTRING(clave,1,1)='c' → pg_sleep(5)", '151', '200'],
                            ['4', 'h', "SUBSTRING(clave,1,1)='h' → pg_sleep(5)", '147', '200'],
                            ['5', 'j', "SUBSTRING(clave,1,1)='j' → pg_sleep(5)", '139', '200'],
                            ['6', 'k', "SUBSTRING(clave,1,1)='k' → pg_sleep(5)", '5034', '200'],
                            ['7', 'm', "SUBSTRING(clave,1,1)='m' → pg_sleep(5)", '144', '200'],
                            ['8', 's', "SUBSTRING(clave,1,1)='s' → pg_sleep(5)", '156', '200'],
                        ],
                        'answerLabel': 'Primera letra de la clave'},
                solution={'answer': 'k', 'mode': 'ci'},
            )),
        act('Lanza sqlmap contra el buscador del Campus para listar las bases de datos.',
            'sqlmap -u con la URL, --batch para no detenerse en preguntas y --dbs para listar las bases. Confirma la inyección ciega y muestra los esquemas.',
            Activity(
                type='terminal',
                title='sqlmap contra el buscador',
                instructions=(
                    '## Escenario\n\nTienes autorización para probar el entorno de práctica del Campus.\n\n'
                    '## Tu tarea\n\nUsa `sqlmap` contra `https://campus.rutseg.lab/api/cursos?buscar=redes` '
                    '(entre comillas dobles), con `--batch` y `--dbs` para listar las bases de datos.'
                ),
                success='sqlmap confirmó la inyección ciega (por respuesta y por tiempo) en el parámetro buscar y listó tres esquemas. El "arreglo" de ocultar errores no sirvió.',
                hint='La forma es: sqlmap -u "URL" --batch --dbs',
                config={'output': SQLMAP_SALIDA},
                expected='sqlmap -u "https://campus.rutseg.lab/api/cursos?buscar=redes" --batch --dbs',
                accepted=[
                    'sqlmap -u "https://campus.rutseg.lab/api/cursos?buscar=redes" --dbs --batch',
                    "sqlmap -u 'https://campus.rutseg.lab/api/cursos?buscar=redes' --batch --dbs",
                    "sqlmap -u 'https://campus.rutseg.lab/api/cursos?buscar=redes' --dbs --batch",
                    'sqlmap --batch -u "https://campus.rutseg.lab/api/cursos?buscar=redes" --dbs',
                    'sqlmap -u https://campus.rutseg.lab/api/cursos?buscar=redes --batch --dbs',
                    'sqlmap --url "https://campus.rutseg.lab/api/cursos?buscar=redes" --batch --dbs',
                ],
            )),
    ],
)

MODULO_1 = Module(
    slug='inyeccion-sql',
    title='Inyección SQL',
    description='La idea que une a todas las inyecciones y la más conocida de ellas: saltar un login, extraer datos con UNION y a ciegas, y corregirlo con consultas parametrizadas.',
    labs=[QUE_ES, SQLI_BASICO, SQLI_CIEGA],
)
