from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A08 · Módulo 3 — Deserialización insegura
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

XXD_SALIDA = '00000000: aced 0005 7400 0464 6174 61              ....t..data'

QUE_ES = Lab(
    slug='que-es-la-deserializacion-insegura',
    title='Deserialización insegura: cuando leer un dato ejecuta código',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué son la serialización y la deserialización, por qué los formatos **nativos** (pickle de Python, la serialización de Java, `unserialize` de PHP) pueden ejecutar código al leer un dato, qué es una **cadena de gadgets** y cómo reconocer estos formatos por sus primeros bytes.

## El escenario

El carrito de la tienda del Campus guarda su estado en una cookie, para no usar la base de datos. Un desarrollador revisa la cookie, la decodifica y ve que empieza por los bytes `ac ed 00 05`.

## Serializar y deserializar

**Serializar** es convertir un objeto del programa en bytes o texto para guardarlo o enviarlo. **Deserializar** es reconstruir el objeto a partir de esos bytes.

Con **JSON**, lo que se reconstruye son solo datos: textos, números, listas, objetos simples. Con los formatos **nativos**, se reconstruyen **objetos del lenguaje**, con su clase, y al hacerlo se pueden ejecutar métodos de esas clases.

## Por qué ejecuta código

- En **Python**, `pickle` permite que un objeto diga cómo se reconstruye (`__reduce__`), y esa receta puede ser *"llama a `os.system` con este comando"*. La documentación oficial lo advierte: nunca hagas `pickle.loads` de datos que no son de confianza.
- En **Java** y **PHP**, el atacante no trae código nuevo: combina clases que **ya existen** en la aplicación y sus librerías, cuyos métodos se ejecutan al deserializar (`readObject`, `__wakeup`, `__destruct`). Esa combinación es una **cadena de gadgets**, y hay herramientas públicas que las arman para librerías conocidas.
- **YAML** con cargadores completos (`yaml.load` sin `SafeLoader` en Python) también construye objetos arbitrarios.

Por eso la deserialización insegura suele terminar en **ejecución remota de código**, uno de los peores resultados posibles.

## Reconocer el formato

| Primeros bytes o texto | Formato |
|---|---|
| `ac ed 00 05` (en base64: `rO0AB…`) | Serialización nativa de Java |
| `80 04 95` o `80 05 95` (base64: `gASV…`, `gAWV…`) | pickle de Python |
| `O:8:"Carrito":2:{…}` o `a:2:{…}` | `serialize` de PHP |
| `!!python/object:…` | YAML con objetos de Python |
| `{"…": …}` | JSON (solo datos) |

Inspeccionar los bytes **no** ejecuta nada:

```bash
echo rO0ABXQABGRhdGE= | base64 -d | xxd
```

## 🧪 Pruébalo tú

1. Inspecciona los bytes de un dato serializado de ejemplo.
2. Reconoce el formato de cada dato encontrado en el Campus.

## Idea clave

Deserializar un formato nativo es **ejecutar instrucciones** del que creó los bytes. Si esos bytes vienen del usuario, el usuario decide qué se ejecuta.
''',
    questions=[
        mc('¿Qué hace la deserialización?',
           'Reconstruye un objeto del programa a partir de bytes o texto que antes se serializaron para guardarlos o enviarlos.',
           'Reconstruye un objeto a partir de bytes guardados',
           'Cifra un objeto para enviarlo por la red',
           'Comprime un archivo para que ocupe menos',
           'Firma un dato con la clave del servidor',
           correct_at=1),
        mc('¿Por qué pickle.loads con datos del usuario puede ejecutar código?',
           'pickle permite que el objeto indique cómo se reconstruye (por ejemplo con __reduce__), y esa receta puede llamar a cualquier función, como os.system.',
           'Porque el objeto elige qué función llamar',
           'Porque pickle descarga código de internet',
           'Porque pickle desactiva el antivirus',
           'Porque pickle solo funciona como administrador',
           correct_at=0),
        mc('¿Qué es una cadena de gadgets?',
           'Una combinación de clases que ya existen en la aplicación o sus librerías, cuyos métodos se ejecutan al deserializar y que, encadenados, logran ejecutar código.',
           'Clases existentes que se encadenan al leer',
           'Una lista de dispositivos conectados al servidor',
           'Un conjunto de cookies del mismo dominio',
           'Un tipo de firma digital para objetos',
           correct_at=3),
        mc('Una cookie decodificada empieza por los bytes ac ed 00 05. ¿Qué es?',
           'Es la firma de la serialización nativa de Java (en base64 empieza por rO0AB). Que llegue desde el cliente es una alarma.',
           'Serialización nativa de Java',
           'Un archivo JSON comprimido',
           'Una imagen PNG de la tienda',
           'Un pickle de Python',
           correct_at=2),
        mc('¿Inspeccionar los bytes con base64 -d y xxd ejecuta el contenido?',
           'No: solo se leen y se muestran en hexadecimal. Es una forma segura de identificar el formato antes de decidir qué hacer.',
           'No, solo los muestra en hexadecimal',
           'Sí, xxd ejecuta lo que decodifica',
           'Sí, si el dato es de Java',
           'Solo si se corre como administrador',
           correct_at=0),
        act('Inspecciona los bytes de un dato serializado de ejemplo.',
            'base64 -d decodifica la cadena y xxd muestra los bytes en hexadecimal: aced 0005 es la firma de la serialización nativa de Java.',
            Activity(
                type='terminal',
                title='Los primeros bytes',
                instructions=(
                    '## Escenario\n\nEsta es una cadena encontrada en una cookie de la tienda: `rO0ABXQABGRhdGE=`\n\n'
                    '## Tu tarea\n\nDecodifícala con `base64 -d` y muestra sus bytes en hexadecimal con `xxd`, sin ejecutar nada.'
                ),
                success='aced 0005: serialización nativa de Java. Si el servidor hace readObject con esta cookie, el cliente decide qué objetos se construyen.',
                hint='La forma es: echo CADENA | base64 -d | xxd',
                config={'output': XXD_SALIDA},
                expected='echo rO0ABXQABGRhdGE= | base64 -d | xxd',
                accepted=[
                    'echo "rO0ABXQABGRhdGE=" | base64 -d | xxd',
                    "echo 'rO0ABXQABGRhdGE=' | base64 -d | xxd",
                    'echo rO0ABXQABGRhdGE= | base64 -d | xxd | head -1',
                    'echo "rO0ABXQABGRhdGE=" | base64 -d | xxd | head -1',
                    'echo rO0ABXQABGRhdGE= | base64 --decode | xxd',
                    'echo -n rO0ABXQABGRhdGE= | base64 -d | xxd',
                    'echo rO0ABXQABGRhdGE= | base64 -d | hexdump -C',
                ],
            )),
        act('Reconoce el formato de cada dato encontrado en el Campus.',
            'Cada formato tiene una huella: rO0AB para Java, gASV para pickle, O:… para PHP, !!python/object para YAML con objetos y llaves con comillas para JSON.',
            Activity(
                type='classify',
                title='¿Qué formato es?',
                instructions='Estos datos aparecieron en cookies, campos ocultos y colas de mensajes del Campus. Ubica cada uno en su **formato**.',
                success='Bien. Todos menos el JSON son formatos que reconstruyen objetos: si llegan del cliente, son una alarma.',
                hint='Mira el comienzo de cada dato: rO0AB, gASV, O:, !!python, {"',
                config={'buckets': [
                    {'id': 'java', 'label': 'Java nativo'},
                    {'id': 'pickle', 'label': 'pickle de Python'},
                    {'id': 'php', 'label': 'PHP serialize'},
                    {'id': 'yaml', 'label': 'YAML con objetos'},
                    {'id': 'json', 'label': 'JSON (solo datos)'},
                ], 'items': [
                    {'id': 'a', 'text': 'rO0ABXNyABFqYXZhLnV0aWwuSGFzaE1hcA…'},
                    {'id': 'b', 'text': 'gASVKAAAAAAAAAB9lCiMB3Byb2R1Y3Rv…'},
                    {'id': 'c', 'text': 'O:7:"Carrito":1:{s:5:"items";a:1:{…}}'},
                    {'id': 'd', 'text': '!!python/object/apply:os.system ["id"]'},
                    {'id': 'e', 'text': '{"producto": "camiseta-rutseg", "cantidad": 1}'},
                    {'id': 'f', 'text': 'gAWVFQAAAAAAAACMCHN1Yi50ZXN0lC4='},
                ]},
                solution={'answers': {'a': 'java', 'b': 'pickle', 'c': 'php', 'd': 'yaml', 'e': 'json', 'f': 'pickle'}},
            )),
    ],
)

CARRITO_CODIGO = '''import base64, pickle
from flask import request, jsonify

@app.get("/api/tienda/carrito")
def ver_carrito():
    crudo = request.cookies.get("carrito")
    if not crudo:
        return jsonify(items=[])
    carrito = pickle.loads(base64.b64decode(crudo))
    return jsonify(items=carrito["items"], total=calcular_total(carrito))'''

PREVENIR = Lab(
    slug='previniendo-la-deserializacion-insegura',
    title='Prevenir la deserialización insegura',
    content=r'''
## Objetivo

Al terminar sabrás la defensa principal contra la deserialización insegura (no deserializar formatos nativos de fuentes no confiables), qué alternativas seguras existen en cada lenguaje y qué capas extra aplicar cuando no se puede evitar.

## El escenario

El equipo del Campus va a corregir el carrito que guardaba un pickle en la cookie, y aprovecha para revisar todo el código con una pregunta: *¿dónde deserializamos algo que viene de afuera?*

## La defensa principal

**No deserializar formatos nativos que vengan de una fuente no confiable.** Para intercambiar datos, usar un formato de **solo datos** (JSON, Protocol Buffers) y **validar** el resultado con un esquema: tipos, campos permitidos, rangos.

| En vez de… | Usar… |
|---|---|
| `pickle.loads(dato)` | `json.loads(dato)` + validación con un esquema (Pydantic, jsonschema) |
| `yaml.load(texto)` o `Loader=yaml.Loader` | `yaml.safe_load(texto)` |
| `ObjectInputStream.readObject()` en Java | JSON con Jackson **sin** tipado polimórfico por defecto |
| `unserialize($dato)` en PHP | `json_decode($dato, true)` |
| `eval()` para leer datos | Un parser del formato |

Y mejor aún: el estado importante (el carrito) vive **en el servidor**, y el cliente solo tiene un identificador.

## Cuando no se puede evitar

Si un sistema heredado obliga a deserializar un formato nativo:

- **Firmar** los datos serializados (HMAC) y verificar la firma **antes** de deserializar.
- **Lista blanca de clases**: en Java, `ObjectInputFilter` (JEP 290) para aceptar solo las clases esperadas.
- **Aislar** el proceso que deserializa, con mínimos privilegios y sin acceso a red.
- **Registrar y alertar** cuando falle la deserialización o aparezcan clases inesperadas.
- **Mantener al día** las librerías: muchas cadenas de gadgets dependen de versiones viejas.

## En la revisión de código

Buscar las funciones peligrosas: `pickle.loads`, `yaml.load`, `marshal.loads`, `readObject`, `unserialize`, `BinaryFormatter.Deserialize`. Los analizadores estáticos (Semgrep, CodeQL, Bandit) las marcan.

## 🧪 Pruébalo tú

1. Clasifica cada llamada del código del Campus: ¿segura o peligrosa con datos del usuario?
2. Corrige el carrito que leía un pickle desde la cookie.

## Idea clave

Con datos de afuera, solo formatos de datos (JSON) y validación con esquema. Los formatos nativos se quedan dentro de la frontera de confianza, o firmados y filtrados.
''',
    questions=[
        mc('¿Cuál es la defensa principal contra la deserialización insegura?',
           'No deserializar formatos nativos que vengan de fuentes no confiables: usar formatos de solo datos (JSON) y validar con un esquema.',
           'No deserializar formatos nativos de fuentes no confiables',
           'Comprimir los datos antes de deserializarlos',
           'Deserializar solo de noche, con poco tráfico',
           'Cambiar el nombre de la cookie que los lleva',
           correct_at=2),
        mc('¿Por qué JSON es más seguro que pickle frente a datos del usuario?',
           'JSON solo produce datos (textos, números, listas, objetos simples); no reconstruye clases ni ejecuta métodos al leerlo.',
           'Porque solo produce datos simples',
           'Porque JSON va cifrado por defecto',
           'Porque JSON es más rápido de leer',
           'Porque JSON no admite números',
           correct_at=0),
        mc('¿Qué función de PyYAML es la adecuada para leer un YAML que sube el usuario?',
           'yaml.safe_load solo construye tipos básicos. yaml.load con el cargador completo puede construir objetos de Python arbitrarios.',
           'yaml.safe_load',
           'yaml.load con yaml.Loader',
           'yaml.unsafe_load',
           'eval sobre el texto del archivo',
           correct_at=1),
        mc('En Java, ¿qué permite ObjectInputFilter (JEP 290)?',
           'Definir una lista blanca de clases que se aceptan al deserializar; las demás se rechazan antes de construirse, lo que corta las cadenas de gadgets.',
           'Aceptar solo clases de una lista blanca',
           'Cifrar los objetos antes de enviarlos',
           'Convertir automáticamente Java a JSON',
           'Acelerar la lectura de archivos grandes',
           correct_at=3),
        mc('Si un sistema heredado obliga a deserializar un formato nativo, ¿qué se hace con la firma?',
           'Se firman los datos (HMAC) al serializarlos y se verifica la firma antes de deserializar: así solo se leen bytes que produjo el propio sistema.',
           'Se verifica la firma antes de deserializar',
           'Se verifica la firma después de deserializar',
           'Se firma solo si el dato es pequeño',
           'No hace falta firma si se usa HTTPS',
           correct_at=0),
        act('Clasifica cada llamada del código del Campus: ¿segura o peligrosa con datos del usuario?',
            'Son seguras las que solo producen datos (json.loads, yaml.safe_load, JSON.parse, json_decode). Son peligrosas las que reconstruyen objetos arbitrarios (pickle.loads, yaml.load con Loader, readObject sin filtro, unserialize).',
            Activity(
                type='classify',
                title='La búsqueda en el código',
                instructions='Esto encontró la búsqueda en el código del Campus. Suponiendo que el dato **viene del usuario**, clasifica cada llamada.',
                success='Bien. Las peligrosas se cambian por su versión de solo datos, y la regla queda en Semgrep para que no vuelvan.',
                hint='Pregúntate: ¿esta función puede construir objetos de cualquier clase, o solo datos simples?',
                config={'buckets': [
                    {'id': 'segura', 'label': 'Segura con datos del usuario'},
                    {'id': 'peligrosa', 'label': 'Peligrosa con datos del usuario'},
                ], 'items': [
                    {'id': 'a', 'text': 'json.loads(request.data)'},
                    {'id': 'b', 'text': 'pickle.loads(base64.b64decode(cookie))'},
                    {'id': 'c', 'text': 'yaml.safe_load(archivo_subido)'},
                    {'id': 'd', 'text': 'yaml.load(archivo_subido, Loader=yaml.Loader)'},
                    {'id': 'e', 'text': 'new ObjectInputStream(entrada).readObject() sin filtro'},
                    {'id': 'f', 'text': 'JSON.parse(req.body.estado)'},
                    {'id': 'g', 'text': 'unserialize($_COOKIE["carrito"])'},
                ]},
                solution={'answers': {'a': 'segura', 'b': 'peligrosa', 'c': 'segura', 'd': 'peligrosa', 'e': 'peligrosa', 'f': 'segura', 'g': 'peligrosa'}},
            )),
        act('Corrige el carrito que leía un pickle desde la cookie.',
            'La línea 9 hace pickle.loads de una cookie que controla el usuario: puede ejecutar código en el servidor. La corrección es guardar el carrito en el servidor (o usar JSON validado con un esquema).',
            Activity(
                type='code_review',
                title='Un pickle en la cookie',
                instructions='Este es el endpoint del carrito. **Haz clic en la línea** que permite ejecutar código en el servidor y elige el arreglo.',
                success='Exacto: pickle.loads de una cookie es ejecutar lo que el usuario quiera. Con el carrito guardado en el servidor (o JSON validado), la cookie deja de ser código.',
                hint='Busca dónde se convierten los bytes de la cookie en un objeto.',
                config={'language': 'python', 'code': CARRITO_CODIGO, 'fixes': [
                    {'id': 'json', 'text': 'Guardar el carrito en el servidor, o usar json.loads con validación de esquema en vez de pickle'},
                    {'id': 'b64', 'text': 'Decodificar la cookie dos veces antes de llamar a pickle.loads'},
                    {'id': 'try', 'text': 'Envolver pickle.loads en try/except para que no falle'},
                    {'id': 'httponly', 'text': 'Marcar la cookie del carrito como HttpOnly'},
                ]},
                solution={'line': 9, 'fix': 'json',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue deserializando un pickle que controla el usuario. Busca el que lo reemplaza.'},
            )),
    ],
)

MODULO_3 = Module(
    slug='deserializacion-insegura',
    title='Deserialización insegura',
    description='Por qué leer un formato nativo (pickle, Java, PHP, YAML) puede ejecutar código, cómo reconocerlo por sus bytes y cómo reemplazarlo por datos validados.',
    labs=[QUE_ES, PREVENIR],
)
