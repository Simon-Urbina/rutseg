from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# Redes y criptografía — Módulo 3: Criptografía aplicada
# ═════════════════════════════════════════════════════════════════════════════

HASHING = Lab(
    slug='fundamentos-hashing',
    title='Hashing: la huella digital de los datos',
    content=r'''
## Objetivo

Al terminar sabrás qué propiedades tiene un hash criptográfico, verás el efecto avalancha, reconocerás un hash por su forma y sabrás para qué sirve cada algoritmo.

## Qué es un hash

Una función hash convierte datos de cualquier tamaño en una **huella de tamaño fijo**. Un hash criptográfico cumple cuatro propiedades:

- **Determinista:** la misma entrada da siempre la misma huella.
- **De una vía:** con la huella no se puede reconstruir la entrada.
- **Resistente a colisiones:** es inviable encontrar dos entradas con la misma huella.
- **Efecto avalancha:** un cambio mínimo cambia toda la huella.

## El efecto avalancha, en vivo

```bash
echo -n "ciberseguridad" | sha256sum
99c823f773917cb7bc439d9b75917de996e0c6c4741e676addace75057d1e277

echo -n "Ciberseguridad" | sha256sum
7dc44520181a8c617093d471b8d34cb88890205159fbf258f15eccd0504a2e9d
```

Solo cambió una mayúscula y no queda nada parecido. El `-n` evita que `echo` agregue un salto de línea, que también cambiaría la huella.

## Reconocer un hash por su forma

| Forma | Suele ser | Estado |
|---|---|---|
| 32 caracteres hexadecimales | MD5 (o NTLM en Windows) | Roto: hay colisiones |
| 40 hexadecimales | SHA-1 | Obsoleto: hay colisiones prácticas |
| 64 hexadecimales | SHA-256 | Seguro para integridad |
| Empieza por `$2b$` | bcrypt | Diseñado para contraseñas |
| Empieza por `$argon2id$` | Argon2id | Recomendado para contraseñas |

## Para qué se usa

- **Integridad:** el sitio de descarga publica el SHA-256 del instalador; tú lo calculas y comparas. Si no coincide, el archivo fue alterado.
- **Firmas digitales:** se firma la huella, no el documento entero (lo verás dos labs más adelante).
- **Contraseñas:** nunca con SHA-256 a secas, porque es demasiado rápido de probar. Se usan funciones lentas con sal como bcrypt o Argon2id. El curso **OWASP A04: Fallos criptográficos** profundiza en cómo se guardan bien.

## 🧪 Pruébalo tú

1. Calcula en la terminal el SHA-256 de la palabra `ciberseguridad`.
2. Identifica varios hashes por su forma.

## Idea clave

Un hash es una **huella que cambia por completo con el menor cambio**. Sirve para comprobar integridad; para contraseñas se usan funciones lentas y con sal.
''',
    questions=[
        mc('Cambias una sola letra de un documento y vuelves a calcular su SHA-256. ¿Qué pasa con la huella?',
           'Por el efecto avalancha, un cambio mínimo produce una huella completamente distinta, sin parecido con la anterior.',
           'Cambia por completo, sin parecido con la anterior',
           'Cambia solo uno de los 64 caracteres de la huella',
           'No cambia, porque el tamaño del archivo es igual',
           'Se vuelve más larga para incluir la nueva letra',
           correct_at=1),
        mc('Encuentras en una base de datos la cadena 5f4dcc3b5aa765d61d8327deb882cf99. ¿Qué es lo más probable?',
           'Tiene 32 caracteres hexadecimales: por su forma es MD5 (o NTLM). De hecho es el MD5 de "password".',
           'Un hash MD5 de 32 caracteres hexadecimales',
           'Un hash SHA-256 truncado a la mitad',
           'Una contraseña cifrada con AES-256',
           'Un hash bcrypt sin el prefijo $2b$',
           correct_at=0),
        mc('¿Por qué no se deben guardar contraseñas con SHA-256 a secas?',
           'SHA-256 es muy rápido: un atacante con la base robada prueba miles de millones de contraseñas por segundo. Para contraseñas se usan funciones lentas con sal.',
           'Porque es tan rápido que permite probar millones de claves',
           'Porque SHA-256 tiene colisiones prácticas conocidas',
           'Porque la huella revela el largo de la contraseña',
           'Porque solo acepta contraseñas de hasta 64 caracteres',
           correct_at=2),
        mc('¿Para qué sirve el SHA-256 que publica un sitio junto a un instalador?',
           'Para verificar integridad: si el SHA-256 que calculas del archivo descargado no coincide con el publicado, el archivo fue alterado o se dañó.',
           'Para comprobar que el archivo descargado no fue alterado',
           'Para descifrar el instalador antes de ejecutarlo',
           'Para registrar la licencia del programa',
           'Para comprimir el archivo y descargarlo más rápido',
           correct_at=0),
        mc('¿Por qué se usa echo -n al calcular el hash de una palabra en la terminal?',
           'Sin -n, echo agrega un salto de línea al final y el hash corresponde a "palabra\\n", no a la palabra sola.',
           'Para no agregar un salto de línea al final',
           'Para que el hash salga en letras mayúsculas',
           'Para ocultar la palabra del historial de bash',
           'Para que la salida quede en hexadecimal',
           correct_at=3),
        act('Calcula el SHA-256 de la palabra ciberseguridad.',
            'echo -n "ciberseguridad" | sha256sum calcula la huella sin el salto de línea final.',
            Activity(
                type='terminal',
                title='Tu primera huella',
                instructions='## Tu tarea\n\nCalcula el hash **SHA-256** de la palabra `ciberseguridad`, sin el salto de línea final.',
                expected='echo -n "ciberseguridad" | sha256sum',
                accepted=["echo -n 'ciberseguridad' | sha256sum", 'echo -n ciberseguridad | sha256sum',
                          'printf "ciberseguridad" | sha256sum', "printf 'ciberseguridad' | sha256sum", 'printf ciberseguridad | sha256sum',
                          'echo -n "ciberseguridad" | shasum -a 256', 'echo -n ciberseguridad | shasum -a 256'],
                hint='Encadena echo -n con sha256sum usando una tubería (|).',
                success='Esa es la huella SHA-256 de "ciberseguridad". Prueba mentalmente con "Ciberseguridad": sería totalmente distinta.',
                config={'output': '99c823f773917cb7bc439d9b75917de996e0c6c4741e676addace75057d1e277  -'},
            )),
        act('Identifica cada hash por su forma.',
            'MD5 tiene 32 hexadecimales, SHA-1 40, SHA-256 64, y bcrypt empieza por $2b$ seguido del costo.',
            Activity(
                type='classify',
                title='¿Qué hash es?',
                instructions='Encontraste estos valores en una auditoría. Clasifica cada uno por su forma: cuenta los caracteres y mira el prefijo.',
                success='Bien. Reconocer el algoritmo es el primer paso para saber si está bien usado.',
                hint='Cuenta los caracteres: 32, 40 o 64. Y si empieza por $2b$, ya sabes qué es.',
                config={
                    'buckets': [{'id': 'md5', 'label': 'MD5'}, {'id': 'sha1', 'label': 'SHA-1'}, {'id': 'sha256', 'label': 'SHA-256'}, {'id': 'bcrypt', 'label': 'bcrypt'}],
                    'items': [
                        {'id': 'a', 'text': '5f4dcc3b5aa765d61d8327deb882cf99'},
                        {'id': 'b', 'text': 'cb88571b74ffd50e874afb227a8b28cdcb9cada9'},
                        {'id': 'c', 'text': 'b221d9dbb083a7f33428d7c2a3c3198ae925614d70210e28716ccaa7cd4ddb79'},
                        {'id': 'd', 'text': '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5ZxZx6p2bQ0sQxkJ6m3U0Qf1Yb9mJbO'},
                        {'id': 'e', 'text': '7d2ce74f4315609cd18878c920625ee9'},
                    ],
                },
                solution={'answers': {'a': 'md5', 'b': 'sha1', 'c': 'sha256', 'd': 'bcrypt', 'e': 'md5'}},
            )),
    ],
)

AES_CODIGO = '''from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

def cifrar(clave: bytes, datos: bytes) -> bytes:
    # clave de 32 bytes (AES-256)
    cifrador = Cipher(algorithms.AES(clave), modes.ECB()).encryptor()
    relleno = datos + b"\\0" * (16 - len(datos) % 16)
    return cifrador.update(relleno) + cifrador.finalize()'''

SIMETRICO = Lab(
    slug='cifrado-simetrico-openssl',
    title='Cifrado simétrico: AES y sus modos',
    content=r'''
## Objetivo

Al terminar sabrás qué es AES, para qué sirven la clave y el IV, por qué el modo ECB filtra información y por qué hoy se prefiere un modo autenticado como GCM.

## Una sola clave

En el cifrado **simétrico** la misma clave cifra y descifra. Es muy rápido, por eso protege casi todo: discos, bases de datos y el tráfico de TLS después del saludo. El estándar es **AES**, con claves de 128, 192 o 256 bits.

AES cifra bloques de 16 bytes. Lo que decide cómo se encadenan esos bloques es el **modo de operación**, y ahí está la diferencia entre algo seguro y algo que filtra.

## Los modos que vas a encontrar

| Modo | Cómo trabaja | ¿Usarlo? |
|---|---|---|
| **ECB** | Cifra cada bloque por separado, siempre igual | **No**: bloques iguales dan resultados iguales |
| **CBC** | Mezcla cada bloque con el anterior; necesita un IV aleatorio | Aceptable, pero no detecta alteraciones por sí solo |
| **CTR** | Convierte AES en un cifrado de flujo; necesita un contador único | Aceptable si nunca se repite el contador |
| **GCM** | Como CTR, y además agrega una etiqueta de autenticación | **Sí**: cifra y detecta cualquier cambio |

## El problema de ECB

Si cifras una imagen con ECB, las zonas del mismo color producen bloques cifrados idénticos: el contorno del dibujo se sigue viendo. Lo mismo pasa con datos: dos registros iguales se ven iguales cifrados. ECB **no oculta los patrones**.

## IV y nonce: nunca repetirlos

CBC necesita un **IV** aleatorio por mensaje y GCM un **nonce** único (12 bytes). No son secretos: se guardan junto al texto cifrado. Lo que no se puede es repetirlos con la misma clave; en GCM, repetir un nonce rompe la confidencialidad y la autenticación.

## Con OpenSSL

```bash
# cifrar (la clave se deriva de la frase con PBKDF2)
openssl enc -aes-256-cbc -pbkdf2 -in secreto.txt -out secreto.enc

# descifrar
openssl enc -d -aes-256-cbc -pbkdf2 -in secreto.enc -out secreto.txt
```

`-pbkdf2` deriva la clave de la frase de forma lenta y con sal; sin esa opción OpenSSL usa un método antiguo y débil. Para programas, en vez de la terminal, se usan bibliotecas con modos autenticados (AES-GCM o ChaCha20-Poly1305).

## 🧪 Pruébalo tú

1. Cifra un archivo con AES-256-CBC y PBKDF2 desde la terminal.
2. Revisa una función que cifra con ECB y elige cómo corregirla.

## Idea clave

AES es seguro; **el modo es lo que se equivoca**. ECB filtra patrones, el IV o nonce nunca se repite y lo moderno es un modo autenticado como GCM.
''',
    questions=[
        mc('¿Por qué el modo ECB no se debe usar?',
           'ECB cifra cada bloque de forma independiente y siempre igual: bloques de entrada iguales producen bloques cifrados iguales, así que los patrones se ven.',
           'Porque bloques iguales producen bloques cifrados iguales',
           'Porque solo acepta claves de 64 bits o menos',
           'Porque es mucho más lento que los demás modos',
           'Porque no se puede descifrar sin el IV original',
           correct_at=0),
        mc('¿Qué agrega GCM que CBC no tiene?',
           'GCM es un modo autenticado: además de cifrar, produce una etiqueta que permite detectar si alguien alteró el texto cifrado.',
           'Una etiqueta que detecta si el texto cifrado fue alterado',
           'Una clave más larga, de 512 bits en lugar de 256',
           'La posibilidad de cifrar sin usar ninguna clave',
           'Compresión de los datos antes de cifrarlos',
           correct_at=1),
        mc('Un desarrollador usa el mismo nonce en todos los mensajes cifrados con AES-GCM y la misma clave. ¿Qué pasa?',
           'Repetir un nonce con la misma clave en GCM rompe la confidencialidad (se pueden combinar los textos) y permite falsificar etiquetas.',
           'Se rompen la confidencialidad y la autenticación',
           'Nada, porque el nonce no es un dato secreto',
           'Los mensajes quedan cifrados con más fuerza',
           'Solo se pierde rendimiento al descifrar',
           correct_at=2),
        mc('¿Qué hace la opción -pbkdf2 en openssl enc?',
           'Deriva la clave a partir de la frase con PBKDF2, que usa sal y muchas iteraciones. Sin ella, OpenSSL usa un método antiguo y débil.',
           'Deriva la clave de la frase de forma lenta y con sal',
           'Cambia el modo de cifrado de CBC a GCM',
           'Firma el archivo cifrado con una llave privada',
           'Comprime el archivo antes de cifrarlo',
           correct_at=0),
        mc('¿El IV de CBC o el nonce de GCM deben mantenerse en secreto?',
           'No son secretos: se guardan o envían junto al texto cifrado. Lo importante es que sean aleatorios (IV) o únicos (nonce) para cada mensaje.',
           'No; van junto al cifrado, pero deben ser únicos',
           'Sí, deben guardarse igual que la clave',
           'No; pueden ser siempre el mismo valor fijo',
           'Sí, porque con ellos se puede descifrar todo',
           correct_at=3),
        act('Cifra secreto.txt con AES-256-CBC y PBKDF2.',
            'openssl enc -aes-256-cbc -pbkdf2 -in secreto.txt -out secreto.enc cifra el archivo y pide la frase para derivar la clave.',
            Activity(
                type='terminal',
                title='Cifrar un archivo',
                instructions=(
                    '## Tu tarea\n\n'
                    'Cifra el archivo `secreto.txt` con **AES-256 en modo CBC**, derivando la clave con **PBKDF2**, '
                    'y guarda el resultado en `secreto.enc`.'
                ),
                expected='openssl enc -aes-256-cbc -pbkdf2 -in secreto.txt -out secreto.enc',
                accepted=['openssl enc -aes-256-cbc -in secreto.txt -out secreto.enc -pbkdf2',
                          'openssl enc -aes-256-cbc -salt -pbkdf2 -in secreto.txt -out secreto.enc',
                          'openssl enc -aes-256-cbc -pbkdf2 -salt -in secreto.txt -out secreto.enc',
                          'openssl aes-256-cbc -pbkdf2 -in secreto.txt -out secreto.enc',
                          'openssl enc -aes-256-cbc -pbkdf2 -iter 100000 -in secreto.txt -out secreto.enc',
                          'openssl enc -e -aes-256-cbc -pbkdf2 -in secreto.txt -out secreto.enc',
                          'openssl enc -aes-256-cbc -in secreto.txt -out secreto.enc -k "mi_clave_segura" -pbkdf2'],
                hint='La estructura es: openssl enc -<algoritmo> -pbkdf2 -in <entrada> -out <salida>.',
                success='Archivo cifrado. Sin la frase, secreto.enc es ruido.',
                config={'output': 'enter AES-256-CBC encryption password: ********\nVerifying - enter AES-256-CBC encryption password: ********\nroot@rutseg:~# ls -l secreto.*\n-rw-r--r-- 1 root root 1208 nov 27 10:14 secreto.enc\n-rw-r--r-- 1 root root 1187 nov 27 10:02 secreto.txt'},
            )),
        act('Encuentra el problema de la función que cifra y elige cómo corregirlo.',
            'La línea 5 usa modes.ECB(), que filtra patrones y no detecta alteraciones. Lo correcto es AES-GCM con un nonce aleatorio de 12 bytes por mensaje, guardado junto al resultado.',
            Activity(
                type='code_review',
                title='Revisar una función de cifrado',
                instructions='Esta función cifra las notas de los estudiantes antes de guardarlas. **Haz clic en la línea con el problema** y elige la corrección.',
                success='Exacto: con AES-GCM y un nonce nuevo por mensaje, dos notas iguales ya no se ven iguales y cualquier cambio se detecta.',
                hint='Mira qué modo de operación se le pasa a Cipher.',
                config={'language': 'python', 'code': AES_CODIGO, 'fixes': [
                    {'id': 'gcm', 'text': 'Usar AES-GCM con un nonce aleatorio de 12 bytes por mensaje y guardarlo junto al resultado'},
                    {'id': 'key', 'text': 'Usar una clave de 64 bytes para tener AES-512'},
                    {'id': 'cbc0', 'text': 'Cambiar a CBC con un IV fijo de ceros para todos los mensajes'},
                    {'id': 'b64', 'text': 'Codificar el resultado en base64 antes de guardarlo'},
                ]},
                solution={'line': 5, 'fix': 'gcm',
                          'lineFeedback': 'Es la línea correcta, pero ese cambio no arregla el problema: AES-512 no existe y un IV fijo repite patrones. Busca un modo autenticado con nonce único.'},
            )),
    ],
)

ASIMETRICO = Lab(
    slug='cifrado-asimetrico-firmas',
    title='Criptografía asimétrica: llaves públicas y firmas',
    content=r'''
## Objetivo

Al terminar sabrás qué llave se usa para cifrar, descifrar, firmar y verificar, por qué en la práctica se combina con el cifrado simétrico y qué hace un certificado.

## Un par de llaves

En la criptografía **asimétrica** cada persona tiene dos llaves que van juntas:

- La **pública**, que se comparte con cualquiera.
- La **privada**, que nunca sale de su dueño.

Lo que hace una, solo lo deshace la otra. Los algoritmos más usados son **RSA** (claves de 2048 bits o más) y los de **curvas elípticas** como ECDSA y Ed25519, que logran la misma seguridad con llaves mucho más cortas.

## Las dos operaciones

| Para… | Se usa | Resultado |
|---|---|---|
| **Cifrar** un mensaje para Ana | La llave **pública** de Ana | Solo Ana, con su privada, puede leerlo |
| **Firmar** un documento como Ana | La llave **privada** de Ana | Cualquiera, con la pública de Ana, comprueba que fue ella |

Una firma garantiza **autenticidad** (lo firmó quien tiene la privada) e **integridad** (no cambió). En realidad se firma el hash del documento, que es pequeño.

## Cifrado híbrido

La criptografía asimétrica es lenta. Por eso TLS, PGP o un correo cifrado hacen esto: usan la asimétrica para acordar o enviar una **clave simétrica** nueva, y con esa clave (AES) cifran los datos.

## Certificados

¿Cómo sabes que una llave pública es de verdad de `campus.rutseg.lab` y no de un impostor? Un **certificado** es un documento que dice "esta llave pública pertenece a este nombre", **firmado por una autoridad certificadora**. Es la cadena de confianza que viste en el lab de TLS.

## Firmar y verificar con OpenSSL

```bash
# firmar (con la privada)
openssl dgst -sha256 -sign privada.pem -out firma.bin contrato.pdf

# verificar (con la pública)
openssl dgst -sha256 -verify publica.pem -signature firma.bin contrato.pdf
```

## Lo que viene

Un computador cuántico suficientemente grande rompería RSA y las curvas elípticas. Por eso ya existen estándares **poscuánticos** (como ML-KEM, publicado por el NIST en 2024) que empiezan a combinarse con los actuales.

## 🧪 Pruébalo tú

1. Decide qué llave se usa en cada situación.
2. Verifica la firma de un contrato con OpenSSL.

## Idea clave

**Se cifra con la pública del destinatario y se firma con la privada propia.** La llave privada nunca se comparte, y un certificado es lo que une una llave pública con un nombre.
''',
    questions=[
        mc('Quieres enviarle a Ana un archivo que solo ella pueda abrir. ¿Con qué llave lo cifras?',
           'Se cifra con la llave pública de Ana: solo su llave privada, que nadie más tiene, puede descifrarlo.',
           'Con la llave pública de Ana',
           'Con la llave privada de Ana',
           'Con tu propia llave privada',
           'Con tu propia llave pública',
           correct_at=0),
        mc('¿Qué garantiza una firma digital válida?',
           'Que el documento lo firmó quien tiene la llave privada (autenticidad) y que no cambió después (integridad). No lo oculta.',
           'Que viene de quien tiene la privada y que no cambió',
           'Que nadie más que el destinatario puede leerlo',
           'Que el documento se envió por un canal cifrado',
           'Que el archivo no tiene virus ni código malicioso',
           correct_at=1),
        mc('¿Por qué TLS usa cifrado asimétrico solo al principio y luego AES?',
           'La asimétrica es lenta: se usa para acordar una clave simétrica nueva y con ella AES cifra los datos rápidamente. Es cifrado híbrido.',
           'Porque la asimétrica es lenta y se usa solo para acordar la clave',
           'Porque AES es más seguro que cualquier algoritmo asimétrico',
           'Porque la llave privada del servidor expira tras el saludo',
           'Porque el navegador no puede guardar llaves públicas',
           correct_at=2),
        mc('¿Qué hace un certificado digital?',
           'Asocia una llave pública con una identidad (un dominio, una persona) y lo respalda con la firma de una autoridad certificadora.',
           'Une una llave pública con un nombre, firmado por una CA',
           'Guarda la llave privada del servidor de forma segura',
           'Cifra el tráfico entre el navegador y el servidor',
           'Reemplaza la contraseña del usuario al iniciar sesión',
           correct_at=0),
        mc('Un compañero sube por error su llave privada a un repositorio público. ¿Qué debe hacer primero?',
           'La llave quedó comprometida: hay que revocarla (y su certificado si lo tiene), generar un par nuevo y reemplazarla en todos los servicios. Borrar el archivo no basta: ya pudo copiarse.',
           'Revocarla y generar un par de llaves nuevo',
           'Borrar el archivo del repositorio y seguir igual',
           'Cambiar la llave pública y dejar la privada',
           'Cifrar el repositorio con una contraseña',
           correct_at=3),
        act('Clasifica qué llave se usa en cada situación.',
            'Cifrar para Ana y verificar una firma de Ana usan la pública de Ana. Descifrar lo que te enviaron y firmar como Ana usan la privada de Ana.',
            Activity(
                type='classify',
                title='¿Pública o privada?',
                instructions='Todas las situaciones giran alrededor del par de llaves de **Ana**. Ubica cada una según la llave que se usa.',
                success='Exacto. Pública para cifrar y verificar; privada para descifrar y firmar.',
                hint='La privada solo la tiene Ana: se usa cuando la operación la hace Ana. Los demás solo tienen la pública.',
                config={
                    'buckets': [{'id': 'pub', 'label': 'Llave pública de Ana'}, {'id': 'priv', 'label': 'Llave privada de Ana'}],
                    'items': [
                        {'id': 'a', 'text': 'Luis cifra un mensaje para que solo Ana lo lea.'},
                        {'id': 'b', 'text': 'Ana descifra el mensaje que le envió Luis.'},
                        {'id': 'c', 'text': 'Ana firma el acta de la reunión.'},
                        {'id': 'd', 'text': 'Luis comprueba que el acta la firmó Ana y que no cambió.'},
                        {'id': 'e', 'text': 'Una CA emite un certificado que incluye la llave de Ana.'},
                    ],
                },
                solution={'answers': {'a': 'pub', 'b': 'priv', 'c': 'priv', 'd': 'pub', 'e': 'pub'}},
            )),
        act('Verifica la firma del contrato con la llave pública.',
            'openssl dgst -sha256 -verify publica.pem -signature firma.bin contrato.pdf recalcula el hash del contrato y lo compara con la firma usando la llave pública.',
            Activity(
                type='terminal',
                title='Verificar una firma',
                instructions=(
                    '## Escenario\n\n'
                    'Recibiste `contrato.pdf`, su firma `firma.bin` y la llave pública del firmante, `publica.pem`. La firma se hizo sobre el SHA-256 del documento.\n\n'
                    '## Tu tarea\n\n'
                    'Usa `openssl dgst` para **verificar** la firma.'
                ),
                expected='openssl dgst -sha256 -verify publica.pem -signature firma.bin contrato.pdf',
                accepted=['openssl dgst -verify publica.pem -sha256 -signature firma.bin contrato.pdf',
                          'openssl dgst -sha256 -signature firma.bin -verify publica.pem contrato.pdf',
                          'openssl dgst -verify publica.pem -signature firma.bin -sha256 contrato.pdf'],
                hint='Necesitas -sha256, -verify con la llave pública y -signature con el archivo de la firma, y al final el documento.',
                success='Verified OK: el contrato lo firmó el dueño de esa llave y no cambió ni un byte.',
                config={'output': 'Verified OK'},
            )),
    ],
)

MODULO_3 = Module(
    slug='criptografia-aplicada',
    title='Criptografía aplicada',
    description='Hashing e integridad, cifrado simétrico con AES y sus modos, y criptografía asimétrica con firmas y certificados.',
    labs=[HASHING, SIMETRICO, ASIMETRICO],
)
