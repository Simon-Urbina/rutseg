from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A04 · Módulo 1 — Cifrado, hashing y datos guardados
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

SALIDA_SHA = '''8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92  -'''

FUNDAMENTOS = Lab(
    slug='cifrado-simetrico-asimetrico-y-hashing',
    title='Codificar, cifrar y hashear: tres cosas distintas',
    ethics=True,
    content=r'''
## Objetivo

Al terminar distinguirás codificación, cifrado simétrico, cifrado asimétrico y hashing, sabrás cuál usar en cada caso y por qué confundirlos es la raíz de muchas **fallas criptográficas** (A04 del OWASP Top 10:2025).

## El escenario

Revisando la base de datos del Campus encuentras tres columnas "protegidas": `documento` en Base64, `clave` con un hash SHA-256 y `tarjeta` cifrada con AES. ¿Cuál está protegida de verdad?

## Cuatro operaciones

| Operación | ¿Se revierte? | Para qué sirve | Ejemplo |
|---|---|---|---|
| **Codificación** | Sí, sin clave | Representar datos (transporte, formato) | Base64, URL encoding |
| **Cifrado simétrico** | Sí, con la **misma** clave | Proteger datos que hay que volver a leer | AES-256-GCM |
| **Cifrado asimétrico** | Sí, con la clave **privada** | Intercambiar claves, firmar, cifrar sin secreto compartido | RSA, curvas elípticas |
| **Hash** | No | Verificar integridad o comparar sin guardar el dato | SHA-256, y para claves: Argon2id |

La **codificación no protege nada**: Base64 lo decodifica cualquiera. Llamarlo "cifrado" es un error frecuente.

## ¿Qué usar?

- ¿Necesitas **volver a leer** el dato (el documento de un estudiante)? → **cifrado**.
- ¿Solo necesitas **comprobar** que coincide (la contraseña)? → **hash** (lento y con sal, lo verás en el siguiente lab).
- ¿Dos partes que no comparten secreto? → **asimétrico** para acordar una clave y luego simétrico para los datos (así funciona TLS).

## El hash de una contraseña débil

Un hash no se revierte, pero se puede **adivinar**: si alguien calcula el hash de `123456` y coincide con el de la base, ya sabe la clave. Por eso un SHA-256 simple **no basta** para contraseñas.

```bash
echo -n 123456 | sha256sum
```

## Qué es una falla criptográfica

A04 agrupa: datos sensibles sin cifrar (en tránsito o guardados), algoritmos débiles u obsoletos (MD5, SHA-1, DES, ECB), claves mal guardadas o reutilizadas, aleatoriedad predecible y **usar la herramienta equivocada** (codificar en vez de cifrar, hash rápido para contraseñas).

## 🧪 Pruébalo tú

1. Decide qué operación corresponde en cada caso del Campus.
2. Calcula el hash de una contraseña común y compáralo con el de la base.

## Idea clave

Codificar no es proteger. Cifra lo que debes volver a leer, hashea (bien) lo que solo debes comprobar.
''',
    questions=[
        mc('La columna documento del Campus está en Base64. ¿Está protegida?',
           'Base64 es una codificación: cualquiera la revierte sin clave. Solo cambia la forma de representar el dato.',
           'No: Base64 es codificación y se revierte sin clave',
           'Sí: Base64 es un cifrado simétrico estándar',
           'Sí, siempre que la base de datos tenga contraseña',
           'Solo si el documento tiene más de 10 dígitos',
           correct_at=0),
        mc('¿Qué caracteriza al cifrado simétrico?',
           'Usa la misma clave para cifrar y descifrar. Es rápido y sirve para grandes volúmenes; el reto es compartir la clave de forma segura.',
           'Usa la misma clave para cifrar y descifrar',
           'Usa una clave pública y otra privada',
           'No se puede revertir de ninguna forma',
           'No necesita ninguna clave para funcionar',
           correct_at=2),
        mc('El Campus necesita volver a mostrar el número de documento de cada estudiante. ¿Qué usa para guardarlo?',
           'Si hay que volver a leer el dato, se cifra. Un hash no se revierte y la codificación no protege.',
           'Cifrado, porque hay que poder leerlo de nuevo',
           'Un hash SHA-256, porque no se puede revertir',
           'Base64, porque ocupa menos espacio',
           'Ninguno: el documento no es un dato sensible',
           correct_at=1),
        mc('¿Cómo usa TLS el cifrado asimétrico y el simétrico?',
           'El asimétrico sirve para autenticar al servidor y acordar una clave; luego los datos viajan con cifrado simétrico, que es mucho más rápido.',
           'Asimétrico para acordar la clave y simétrico para los datos',
           'Solo asimétrico, para todos los datos de la sesión',
           'Solo simétrico, con una clave escrita en el navegador',
           'Ninguno: TLS solo codifica los datos en Base64',
           correct_at=3),
        mc('Si un hash no se puede revertir, ¿por qué SHA-256 simple no basta para contraseñas?',
           'Es muy rápido: un atacante calcula miles de millones de hashes de contraseñas comunes por segundo y compara. No revierte, adivina.',
           'Porque se puede adivinar probando claves comunes muy rápido',
           'Porque SHA-256 se descifra con la clave del servidor',
           'Porque SHA-256 produce resultados distintos cada vez',
           'Porque SHA-256 ya no existe en los lenguajes modernos',
           correct_at=0),
        act('Decide qué operación corresponde en cada caso del Campus.',
            'Lo que hay que volver a leer se cifra; lo que solo hay que comprobar se hashea; la codificación solo da formato; y el intercambio sin secreto previo usa asimétrico.',
            Activity(
                type='classify',
                title='¿Cifrar, hashear o codificar?',
                instructions='Ubica cada necesidad del Campus en la operación correcta.',
                success='Bien. Elegir la operación es el primer paso; el segundo es elegir bien el algoritmo.',
                hint='Pregúntate: ¿hay que volver a leer el dato original? ¿Solo comprobarlo? ¿O solo cambiar su formato?',
                config={
                    'buckets': [
                        {'id': 'cifrar', 'label': 'Cifrar'},
                        {'id': 'hash', 'label': 'Hashear'},
                        {'id': 'codificar', 'label': 'Solo codificar'},
                    ],
                    'items': [
                        {'id': 'a', 'text': 'Guardar la contraseña de cada estudiante para comprobarla al iniciar sesión.'},
                        {'id': 'b', 'text': 'Guardar el número de documento, que se muestra en el certificado.'},
                        {'id': 'c', 'text': 'Poner una imagen pequeña dentro de un JSON para enviarla a la API.'},
                        {'id': 'd', 'text': 'Comprobar que el archivo descargado es el mismo que se publicó.'},
                        {'id': 'e', 'text': 'Guardar el token de acceso a la API de pagos, que el backend debe usar.'},
                        {'id': 'f', 'text': 'Meter un texto con tildes en un parámetro de una URL.'},
                    ],
                },
                solution={'answers': {'a': 'hash', 'b': 'cifrar', 'c': 'codificar', 'd': 'hash', 'e': 'cifrar', 'f': 'codificar'}},
            )),
        act('Calcula el hash SHA-256 de la contraseña 123456 y compáralo con los de la base.',
            'Un SHA-256 sin sal de 123456 siempre da el mismo valor. Basta con calcularlo una vez para reconocer en la base a todos los que usan esa clave.',
            Activity(
                type='terminal',
                title='La contraseña detrás del hash',
                instructions=(
                    '## Escenario\n\n'
                    'En la tabla de usuarios del Campus aparece varias veces este valor en la columna `clave`:\n\n'
                    '```\n8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92\n```\n\n'
                    '## Tu tarea\n\n'
                    'Calcula el SHA-256 de `123456` con `echo -n` (sin salto de línea) y `sha256sum`.'
                ),
                expected='echo -n 123456 | sha256sum',
                accepted=['echo -n "123456" | sha256sum', "echo -n '123456' | sha256sum", 'printf 123456 | sha256sum',
                          'printf "123456" | sha256sum', 'echo -n 123456 | openssl dgst -sha256'],
                hint='La forma es: echo -n TEXTO | sha256sum',
                config={'output': SALIDA_SHA},
                success='Coincide: esos usuarios tienen la contraseña 123456. Un hash rápido y sin sal no protegió nada. En el siguiente lab: cómo se guarda bien.',
            )),
    ],
)

TABLA_USUARIOS = [
    ['ana', '$argon2id$v=19$m=65536,t=3,p=4$Qm9sYS…$7Hc2…', '2026-11-02'],
    ['bruno', '5f4dcc3b5aa765d61d8327deb882cf99', '2021-03-15'],
    ['carla', '$argon2id$v=19$m=65536,t=3,p=4$cGFsbW…$1aK9…', '2026-10-21'],
    ['diego', 'e10adc3949ba59abbe56e057f20f883e', '2021-04-02'],
    ['elena', '5f4dcc3b5aa765d61d8327deb882cf99', '2021-05-11'],
    ['fabio', 'e10adc3949ba59abbe56e057f20f883e', '2021-06-30'],
    ['gina', '$argon2id$v=19$m=65536,t=3,p=4$ZmxvcmV…$Zp0x…', '2026-09-14'],
    ['hugo', 'e10adc3949ba59abbe56e057f20f883e', '2022-01-19'],
]

REGISTRO_CODIGO = '''import hashlib

def registrar(usuario: str, clave: str):
    if len(clave) < 8:
        raise ValueError("La clave debe tener al menos 8 caracteres")
    clave_hash = hashlib.md5(clave.encode()).hexdigest()
    db.execute(
        "INSERT INTO usuarios (usuario, clave_hash) VALUES (?, ?)",
        (usuario, clave_hash),
    )'''

CONTRASENAS = Lab(
    slug='almacenamiento-seguro-de-contrasenas',
    title='Guardar contraseñas: sal, lentitud y Argon2id',
    content=r'''
## Objetivo

Al terminar sabrás por qué MD5 o SHA-256 no sirven para contraseñas, qué hacen la **sal** y un algoritmo **lento**, qué usar hoy (Argon2id, bcrypt, scrypt) y cómo migrar contraseñas viejas sin pedirle a todos que las cambien.

## El escenario

El Campus existe desde 2021. Las cuentas viejas se crearon con un código que usaba MD5; las nuevas, con Argon2id. Alguien filtró un respaldo de la tabla de usuarios.

## Por qué un hash rápido no sirve

MD5 y SHA-256 están hechos para ser **rápidos**. Una tarjeta gráfica calcula miles de millones por segundo. Con eso:

- **Diccionarios**: se hashean millones de contraseñas comunes y se comparan.
- **Tablas precalculadas** (*rainbow tables*): los hashes de claves comunes ya están calculados y publicados.
- **Hashes repetidos**: sin sal, dos usuarios con la misma clave tienen el mismo hash. Si descubres una, descubres todas.

## La sal

Un valor aleatorio **distinto por usuario**, guardado junto al hash. Así la misma clave produce hashes distintos, las tablas precalculadas dejan de servir y hay que atacar cada cuenta por separado.

## La lentitud

Un algoritmo de contraseñas es **lento a propósito** y configurable: tarda, por ejemplo, 50 ms y usa 64 MB de memoria por intento. Para el login no se nota; para quien prueba miles de millones de claves, es un muro.

| Algoritmo | ¿Para contraseñas? |
|---|---|
| MD5, SHA-1, SHA-256 | ❌ Rápidos y sin sal integrada |
| PBKDF2 | ✅ Aceptable con muchas iteraciones |
| bcrypt, scrypt | ✅ |
| **Argon2id** | ✅ La recomendación actual de OWASP |

El formato guarda todo junto: `$argon2id$v=19$m=65536,t=3,p=4$<sal>$<hash>`.

## Migrar sin molestar

Al próximo inicio de sesión exitoso de un usuario con hash viejo, ya tienes su clave en texto plano por un instante: la verificas con MD5, la vuelves a guardar con Argon2id y marcas la cuenta como migrada. A las cuentas que nunca vuelven, se les fuerza el cambio.

## 🧪 Pruébalo tú

1. Revisa el respaldo filtrado: ¿cuántas cuentas comparten la misma contraseña?
2. Corrige el código de registro.

## Idea clave

Para contraseñas: **sal única + algoritmo lento** (Argon2id). Nunca MD5 ni SHA "a secas".
''',
    questions=[
        mc('¿Por qué la rapidez de MD5 o SHA-256 es un problema para guardar contraseñas?',
           'Permite probar miles de millones de contraseñas por segundo contra un hash robado. Para contraseñas se quiere lo contrario: un cálculo lento.',
           'Permite probar miles de millones de claves por segundo',
           'Hace que el inicio de sesión sea demasiado rápido',
           'Hace que los hashes ocupen demasiado espacio',
           'Impide que se usen contraseñas largas',
           correct_at=0),
        mc('¿Qué logra la sal en el hash de una contraseña?',
           'Con una sal única por usuario, la misma contraseña da hashes distintos: no sirven las tablas precalculadas y cada cuenta se ataca por separado.',
           'Que la misma clave dé hashes distintos en cada cuenta',
           'Que el hash se pueda revertir con la clave del servidor',
           'Que la contraseña quede cifrada con AES',
           'Que el hash sea más corto y fácil de guardar',
           correct_at=3),
        mc('¿Qué algoritmo recomienda OWASP hoy para guardar contraseñas?',
           'Argon2id es la recomendación actual; bcrypt y scrypt siguen siendo aceptables. MD5 y SHA-256 solos no lo son.',
           'Argon2id',
           'SHA-256',
           'MD5 con dos vueltas',
           'Base64',
           correct_at=1),
        mc('¿Dónde se guarda la sal?',
           'La sal no es secreta: se guarda junto al hash (en Argon2id va dentro del mismo texto). Su valor es ser única, no estar escondida.',
           'Junto al hash, porque no necesita ser secreta',
           'En una variable de entorno compartida',
           'En la memoria del usuario, que debe recordarla',
           'En ningún lado: se genera de nuevo en cada login',
           correct_at=2),
        mc('¿Cómo se migran las contraseñas viejas en MD5 sin pedir a todos que las cambien?',
           'En el siguiente login exitoso se verifica con MD5 y, con la clave en mano, se vuelve a guardar con Argon2id.',
           'Rehasheando con Argon2id en el siguiente login exitoso',
           'Aplicando Argon2id directamente sobre el hash MD5 viejo',
           'Descifrando los MD5 con la clave del servidor',
           'Borrando todas las cuentas creadas antes de 2026',
           correct_at=0),
        act('Revisa el respaldo filtrado: ¿cuántas cuentas comparten el hash más repetido?',
            'e10adc3949ba59abbe56e057f20f883e (el MD5 de 123456) aparece en diego, fabio y hugo: tres cuentas. Sin sal, una sola contraseña adivinada abre las tres.',
            Activity(
                type='log',
                title='El respaldo filtrado',
                instructions=(
                    'Este es el respaldo de la tabla de usuarios. Agrupa por la columna `clave_hash` y escribe '
                    '**cuántas cuentas** comparten el hash que más se repite.'
                ),
                success='Tres cuentas con el mismo MD5: el de 123456. Las cuentas en Argon2id no se repiten aunque tuvieran la misma clave, gracias a la sal.',
                hint='Usa la agrupación por la columna del hash y mira el grupo más grande.',
                config={
                    'columns': ['usuario', 'clave_hash', 'creada'],
                    'rows': TABLA_USUARIOS,
                    'answerLabel': 'Cuentas con el hash más repetido',
                },
                solution={'answer': '3', 'accept': ['tres'], 'mode': 'ci'},
            )),
        act('Encuentra la línea del registro que guarda mal la contraseña y elige el arreglo.',
            'La línea 6 usa MD5, rápido y sin sal. La corrección es Argon2id (por ejemplo con argon2-cffi), que incluye sal y es lento a propósito.',
            Activity(
                type='code_review',
                title='El registro de 2021',
                instructions='Este es el código de registro que se usó hasta 2021. **Haz clic en la línea** que guarda mal la contraseña y elige cómo corregirla.',
                success='Exacto: MD5 sin sal. Con PasswordHasher().hash(clave) de Argon2id, cada cuenta tiene su sal y adivinar cuesta miles de veces más.',
                hint='Busca dónde se calcula clave_hash.',
                config={'language': 'python', 'code': REGISTRO_CODIGO, 'fixes': [
                    {'id': 'argon', 'text': 'Usar Argon2id: clave_hash = PasswordHasher().hash(clave)'},
                    {'id': 'sha', 'text': 'Cambiar md5 por sha256 en la misma línea'},
                    {'id': 'doble', 'text': 'Aplicar md5 dos veces seguidas para hacerlo más fuerte'},
                    {'id': 'b64', 'text': 'Codificar el hash en Base64 antes de guardarlo'},
                ]},
                solution={'line': 6, 'fix': 'argon',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue siendo un hash rápido y sin sal. Busca el algoritmo hecho para contraseñas.'},
            )),
    ],
)

CIFRADO_CODIGO = '''from Crypto.Cipher import AES
import os

CLAVE = bytes.fromhex(os.environ["CLAVE_DATOS"])   # 32 bytes, desde el gestor de secretos

def cifrar_documento(documento: str) -> bytes:
    relleno = documento.encode().ljust(16, b" ")
    cifrador = AES.new(CLAVE, AES.MODE_ECB)
    return cifrador.encrypt(relleno)'''

REPOSO = Lab(
    slug='datos-en-reposo-y-modos-de-cifrado',
    title='Datos guardados: qué cifrar y con qué modo',
    content=r'''
## Objetivo

Al terminar sabrás decidir qué datos cifrar, cuáles no guardar, por qué el modo ECB filtra patrones, qué aporta un modo autenticado como **AES-GCM** y por qué no se reutiliza un *nonce*.

## El escenario

El Campus guarda documentos de identidad, notas, correos y tokens de servicios externos. Una auditoría pregunta: ¿qué está cifrado y cómo?

## Primero: ¿hace falta guardarlo?

El dato más seguro es el que **no se guarda**. Antes de cifrar:

- **Clasificar**: público, interno, confidencial, sensible (datos personales, salud, finanzas).
- **No guardar** lo que no se necesita (el CVV de una tarjeta, nunca).
- Guardar **lo mínimo** (los últimos 4 dígitos en vez del número completo).
- Borrar cuando ya no se usa.

## Cifrado en reposo: capas

| Capa | Protege contra | No protege contra |
|---|---|---|
| Disco / base de datos (lo da el proveedor) | Robo del disco físico | Alguien con acceso a la aplicación o a la base |
| **Por campo, en la aplicación** | Un respaldo o una consulta filtrada | Quien tenga la clave de la aplicación |

Para datos sensibles, la capa por campo es la que importa: un respaldo robado no sirve sin la clave.

## Modos de cifrado

AES cifra bloques de 16 bytes. **Cómo** encadena los bloques es el *modo*:

- **ECB**: cada bloque se cifra igual. Mismo bloque de entrada → mismo bloque de salida. **Filtra patrones** (la famosa imagen del pingüino que se sigue viendo cifrada). ❌
- **CBC**: mejor, pero sin autenticación: alguien puede alterar el cifrado sin que se note.
- **GCM** (AES-GCM): cifra **y autentica**. Si alguien cambia un byte, el descifrado falla. ✅

AES-GCM usa un *nonce* (número de un solo uso) de 12 bytes que **nunca debe repetirse con la misma clave**: repetirlo rompe la confidencialidad y la autenticación.

## No inventar criptografía

Usar librerías probadas (`cryptography`, libsodium, la API de cripto del lenguaje) con modos autenticados. Nada de algoritmos propios, XOR "casero" ni modos sin autenticación.

## 🧪 Pruébalo tú

1. Decide qué hacer con cada dato del Campus.
2. Revisa la función que cifra los documentos y corrígela.

## Idea clave

Primero **no guardes** lo que no necesitas. Lo sensible que sí guardes, cífralo por campo con un modo autenticado (AES-GCM) y un nonce nuevo cada vez.
''',
    questions=[
        mc('¿Por qué el modo ECB es inseguro?',
           'En ECB bloques iguales producen cifrados iguales, así que los patrones del dato original se notan en el cifrado.',
           'Porque bloques iguales dan cifrados iguales',
           'Porque usa claves de solo 8 bits de largo',
           'Porque no se puede descifrar después',
           'Porque solo funciona con textos en inglés',
           correct_at=0),
        mc('¿Qué aporta AES-GCM que AES-CBC no aporta?',
           'GCM es un modo autenticado: además de cifrar, detecta si alguien modificó el cifrado, y el descifrado falla.',
           'Detecta si alguien modificó el dato cifrado',
           'Permite descifrar sin conocer la clave',
           'Comprime el dato antes de cifrarlo',
           'Usa la contraseña del usuario como clave',
           correct_at=2),
        mc('¿Qué pasa si se reutiliza el mismo nonce con la misma clave en AES-GCM?',
           'Se rompe la seguridad: se pueden deducir relaciones entre los mensajes y falsificar la autenticación. El nonce debe ser único por cifrado.',
           'Se rompe la confidencialidad y la autenticación',
           'El cifrado queda más fuerte por la repetición',
           'El descifrado tarda el doble de tiempo',
           'No pasa nada: el nonce es solo decorativo',
           correct_at=1),
        mc('La base de datos del proveedor ya está cifrada en disco. ¿Por qué cifrar además por campo los documentos?',
           'El cifrado de disco protege contra el robo del disco físico; si se filtra un respaldo o una consulta, los datos salen legibles. El cifrado por campo cubre eso.',
           'Porque un respaldo o una consulta filtrada saldría legible',
           'Porque el cifrado de disco se desactiva de noche',
           'Porque el proveedor puede leer el cifrado de disco',
           'No hace falta: el cifrado de disco cubre todo',
           correct_at=3),
        mc('El formulario de pagos pide el CVV de la tarjeta. ¿Qué se hace con él?',
           'El CVV nunca se guarda: se usa en la transacción y se descarta. El dato más seguro es el que no se almacena.',
           'Usarlo en el pago y no guardarlo nunca',
           'Guardarlo cifrado con AES-GCM',
           'Guardarlo con un hash Argon2id',
           'Guardarlo en Base64 junto a la tarjeta',
           correct_at=0),
        act('Decide qué hacer con cada dato que guarda el Campus.',
            'Lo que no se necesita no se guarda; lo sensible que se debe volver a leer se cifra por campo; las contraseñas se hashean; y lo público se guarda tal cual.',
            Activity(
                type='classify',
                title='¿Qué se hace con cada dato?',
                instructions='Ubica cada dato del Campus en lo que corresponde según la lección.',
                success='Bien. Clasificar primero evita cifrar de más… o de menos.',
                hint='Para cada dato pregúntate: ¿lo necesito? ¿Debo volver a leerlo? ¿Es público?',
                config={
                    'buckets': [
                        {'id': 'no', 'label': 'No guardarlo'},
                        {'id': 'cifrar', 'label': 'Cifrar por campo'},
                        {'id': 'hash', 'label': 'Hashear (Argon2id)'},
                        {'id': 'claro', 'label': 'Guardar en claro'},
                    ],
                    'items': [
                        {'id': 'a', 'text': 'El CVV de la tarjeta de una donación'},
                        {'id': 'b', 'text': 'El número de documento de identidad'},
                        {'id': 'c', 'text': 'La contraseña de la cuenta'},
                        {'id': 'd', 'text': 'El título público de un curso'},
                        {'id': 'e', 'text': 'El token de la API de la pasarela de pagos'},
                        {'id': 'f', 'text': 'La foto del documento, que ya no se usa tras verificar la cuenta'},
                    ],
                },
                solution={'answers': {'a': 'no', 'b': 'cifrar', 'c': 'hash', 'd': 'claro', 'e': 'cifrar', 'f': 'no'}},
            )),
        act('Revisa la función que cifra los documentos y encuentra la línea insegura.',
            'La línea 8 usa AES en modo ECB: documentos iguales dan cifrados iguales y no hay autenticación. La corrección es AES-GCM con un nonce aleatorio por cifrado.',
            Activity(
                type='code_review',
                title='Cifrado, pero mal',
                instructions='La clave sale del gestor de secretos (bien). Pero algo en el cifrado no está bien. **Haz clic en la línea** y elige el arreglo.',
                success='Exacto: ECB. Con AES.MODE_GCM y un nonce nuevo de 12 bytes por documento, dos documentos iguales dan cifrados distintos y cualquier alteración se detecta.',
                hint='Mira el modo con el que se crea el cifrador.',
                config={'language': 'python', 'code': CIFRADO_CODIGO, 'fixes': [
                    {'id': 'gcm', 'text': 'Usar AES.MODE_GCM con un nonce aleatorio de 12 bytes y guardar nonce y tag con el cifrado'},
                    {'id': 'clave', 'text': 'Escribir la clave directamente en el código en vez de leerla del entorno'},
                    {'id': 'pad', 'text': 'Rellenar con ceros en vez de espacios'},
                    {'id': 'doble', 'text': 'Cifrar dos veces seguidas con ECB'},
                ]},
                solution={'line': 8, 'fix': 'gcm',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja el modo ECB, que filtra patrones. Busca el modo autenticado.'},
            )),
    ],
)

MODULO_1 = Module(
    slug='fundamentos-cifrado-hashing',
    title='Cifrado, hashing y datos guardados',
    description='Codificar, cifrar y hashear; cómo guardar contraseñas con sal y Argon2id; y qué datos cifrar, con qué modo y cuáles no guardar.',
    labs=[FUNDAMENTOS, CONTRASENAS, REPOSO],
)
