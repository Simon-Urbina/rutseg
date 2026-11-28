from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A04 · Módulo 2 — TLS, aleatoriedad y gestión de claves
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

SALIDA_TLS11 = '''CONNECTED(00000003)
---
New, TLSv1/SSLv3, Cipher is ECDHE-RSA-AES128-SHA
Server public key is 2048 bit
Protocol  : TLSv1.1
Cipher    : ECDHE-RSA-AES128-SHA
Verify return code: 0 (ok)
---'''

CLIENTE_CODIGO = '''import requests

PASARELA = "https://api.pagos-ejemplo.co/v1/cobros"

def cobrar(token_tarjeta: str, valor: int):
    respuesta = requests.post(
        PASARELA,
        json={"token": token_tarjeta, "valor": valor},
        headers={"Authorization": f"Bearer {CLAVE_PASARELA}"},
        verify=False,
        timeout=10,
    )
    return respuesta.json()'''

TLS = Lab(
    slug='tls-certificados-y-downgrade',
    title='TLS: versiones, certificados y ataques de degradación',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué protege TLS, qué versiones se deben aceptar hoy, por qué validar el certificado no es opcional y cómo un atacante intenta degradar una conexión.

## El escenario

El Campus atiende en HTTPS, pero el servidor se configuró hace años. Además, el backend se conecta a una pasarela de pagos externa.

## Qué protege TLS

- **Confidencialidad**: nadie en el camino (la wifi de la biblioteca) lee los datos.
- **Integridad**: nadie los cambia sin que se note.
- **Autenticidad**: hablas con el servidor de verdad, gracias a su **certificado**.

Si falla cualquiera de las tres, el cifrado sirve de poco: cifrar la conexión con el servidor del atacante no protege nada.

## Versiones

| Versión | Estado |
|---|---|
| SSL 2.0 / 3.0 | ❌ Rotas |
| TLS 1.0 / 1.1 | ❌ Obsoletas desde 2021 (RFC 8996) |
| TLS 1.2 | ✅ Con suites modernas (ECDHE + AES-GCM o ChaCha20) |
| TLS 1.3 | ✅ La recomendada: más simple y sin suites débiles |

Un servidor que todavía acepta TLS 1.0 o 1.1 permite que un atacante intente forzar esa versión: es un **ataque de degradación** (*downgrade*). Lo mismo pasa si el sitio acepta HTTP y no envía **HSTS**: el atacante quita la "s" en la primera visita.

Para probar si un servidor acepta una versión vieja:

```bash
openssl s_client -connect campus.rutseg.lab:443 -tls1_1
```

Si conecta, el servidor la acepta.

## El certificado se valida, siempre

Validar el certificado es comprobar que lo firmó una autoridad de confianza, que no venció y que es **para ese dominio**. Desactivar la validación "porque daba error" (`verify=False`, `rejectUnauthorized: false`, `-k` en curl) convierte TLS en un cifrado con cualquiera, incluido un atacante en medio.

## Configuración recomendada

- Solo TLS 1.2 y 1.3, con suites modernas.
- HSTS con `max-age` largo.
- Certificados automáticos que se renuevan solos (Let's Encrypt) para que nunca venzan.
- TLS también **entre servicios internos** (backend ↔ base de datos), no solo hacia el usuario.

## 🧪 Pruébalo tú

1. Comprueba si el servidor del Campus acepta TLS 1.1.
2. Revisa el cliente de la pasarela de pagos y encuentra el error.

## Idea clave

TLS solo protege si la versión es actual **y** el certificado se valida. Una conexión cifrada con el servidor equivocado no es segura.
''',
    questions=[
        mc('¿Qué tres cosas protege TLS?',
           'Confidencialidad (nadie lee), integridad (nadie modifica) y autenticidad del servidor (gracias al certificado).',
           'Confidencialidad, integridad y autenticidad del servidor',
           'Velocidad, compresión y almacenamiento en caché',
           'Solo que los datos viajen comprimidos',
           'Que el servidor no reciba peticiones repetidas',
           correct_at=0),
        mc('¿Qué versiones de TLS debería aceptar hoy un servidor?',
           'TLS 1.2 con suites modernas y TLS 1.3. TLS 1.0 y 1.1 están obsoletas desde 2021 y SSL está roto.',
           'Solo TLS 1.2 y TLS 1.3',
           'Desde SSL 3.0 para ser compatible con todo',
           'Solo TLS 1.0, que es la más probada',
           'Cualquiera, mientras use un certificado válido',
           correct_at=3),
        mc('¿Qué es un ataque de degradación (downgrade)?',
           'El atacante manipula la negociación para que la conexión use una versión más débil (o HTTP sin cifrar), aunque las dos partes soporten algo mejor.',
           'Forzar una versión más débil del protocolo en la negociación',
           'Bajar la velocidad de la conexión hasta cortarla',
           'Reemplazar el certificado por uno vencido',
           'Enviar peticiones con versiones viejas del navegador',
           correct_at=1),
        mc('Un desarrollador pone verify=False porque la conexión a la pasarela daba un error de certificado. ¿Qué pasa?',
           'La conexión se cifra con quien responda, sin comprobar que sea la pasarela. Un atacante en medio puede leer y cambiar todo, incluida la clave de la API.',
           'Cualquiera en medio puede hacerse pasar por la pasarela',
           'La conexión queda más rápida y igual de segura',
           'El certificado se renueva automáticamente',
           'La pasarela rechaza todas las peticiones',
           correct_at=2),
        mc('¿Por qué conviene usar TLS también entre servicios internos (backend y base de datos)?',
           'La red interna no es de confianza por sí sola: un equipo comprometido adentro podría leer el tráfico sin cifrar, con contraseñas y datos.',
           'Porque un equipo comprometido adentro podría leer el tráfico',
           'Porque sin TLS la base de datos no acepta conexiones',
           'Porque TLS hace las consultas más rápidas',
           'Porque así no hace falta contraseña en la base',
           correct_at=0),
        act('Comprueba si el servidor del Campus acepta una conexión con TLS 1.1.',
            'openssl s_client con -tls1_1 intenta conectarse solo con esa versión. Si conecta, el servidor la acepta y es susceptible a degradación: hay que desactivarla.',
            Activity(
                type='terminal',
                title='¿Acepta versiones viejas?',
                instructions=(
                    '## Tu tarea\n\n'
                    'Usa `openssl s_client` para conectarte a `campus.rutseg.lab` en el puerto `443` '
                    'forzando **TLS 1.1** (opción `-tls1_1`).'
                ),
                expected='openssl s_client -connect campus.rutseg.lab:443 -tls1_1',
                accepted=['openssl s_client -tls1_1 -connect campus.rutseg.lab:443',
                          'openssl s_client -connect campus.rutseg.lab:443 -tls1_1 -servername campus.rutseg.lab',
                          'openssl s_client -servername campus.rutseg.lab -connect campus.rutseg.lab:443 -tls1_1'],
                hint='La forma es: openssl s_client -connect host:puerto -tls1_1',
                config={'output': SALIDA_TLS11},
                success='Conectó con TLSv1.1 y una suite sin AEAD. El servidor acepta una versión obsoleta: hallazgo para el informe, con la recomendación de dejar solo TLS 1.2 y 1.3.',
            )),
        act('Revisa el cliente de la pasarela de pagos y encuentra la línea que anula la seguridad de TLS.',
            'La línea 10, verify=False, desactiva la validación del certificado. La corrección es dejar la validación activa y, si falta una autoridad, configurar la correcta.',
            Activity(
                type='code_review',
                title='HTTPS sin validar',
                instructions='Este es el código que cobra las donaciones. **Haz clic en la línea** que hace inútil el HTTPS y elige el arreglo.',
                success='Exacto: verify=False acepta cualquier certificado. Se quita (o se apunta verify al certificado de la autoridad correcta) y el error de certificado se resuelve en su causa.',
                hint='Busca el parámetro que controla la validación del certificado.',
                config={'language': 'python', 'code': CLIENTE_CODIGO, 'fixes': [
                    {'id': 'verify', 'text': 'Quitar verify=False (o apuntar verify al certificado de la autoridad correcta)'},
                    {'id': 'http', 'text': 'Cambiar la URL a http:// para evitar el error de certificado'},
                    {'id': 'timeout', 'text': 'Subir el timeout a 60 segundos'},
                    {'id': 'header', 'text': 'Enviar la clave de la pasarela en la URL en vez de la cabecera'},
                ]},
                solution={'line': 10, 'fix': 'verify',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo no recupera la validación del certificado. Busca el que la mantiene activa.'},
            )),
    ],
)

TOKEN_CODIGO = '''function generarTokenRecuperacion(usuarioId) {
  const token = Math.random().toString(36).slice(2, 10)
  guardarToken(usuarioId, token, { venceEnMinutos: 1440 })
  return token
}'''

ALEATORIEDAD = Lab(
    slug='aleatoriedad-criptografica-y-gestion-de-claves',
    title='Aleatoriedad criptográfica: tokens que no se puedan adivinar',
    content=r'''
## Objetivo

Al terminar sabrás por qué `Math.random()` no sirve para seguridad, qué generador usar en cada lenguaje y qué características debe tener un token de seguridad.

## El escenario

El Campus envía por correo un enlace para recuperar la contraseña: `/recuperar?token=k3j9x2ab`. ¿Qué tan difícil es adivinar ese token?

## Dos tipos de aleatoriedad

| Tipo | Ejemplos | Para qué |
|---|---|---|
| Pseudoaleatorio general (PRNG) | `Math.random()`, `random.random()`, `rand()` | Juegos, barajar una lista, colores |
| **Criptográficamente seguro (CSPRNG)** | `crypto.randomBytes()`, `crypto.randomUUID()`, `secrets.token_urlsafe()`, `openssl rand` | Tokens, claves, sales, nonces, códigos |

Un PRNG general es **predecible**: con algunas salidas observadas se puede reconstruir su estado interno y calcular las siguientes. Un CSPRNG está diseñado para que eso sea inviable.

## Qué hace bueno a un token de seguridad

- **Generado con un CSPRNG.**
- **Suficientemente largo**: al menos 128 bits de aleatoriedad (por ejemplo, 32 caracteres hexadecimales o `secrets.token_urlsafe(32)`).
- **Vence pronto**: un enlace de recuperación, en 15–60 minutos.
- **De un solo uso**: se invalida al usarlo.
- Se guarda **hasheado** en la base (si se filtra la tabla, los tokens no sirven).
- Sin datos predecibles adentro: nada de `md5(correo + fecha)`.

```bash
openssl rand -hex 16     # 128 bits en hexadecimal
```

## Errores que se ven en la práctica

- Tokens con `Math.random()` o con la hora actual.
- Códigos de 4 dígitos sin límite de intentos (10.000 combinaciones se prueban en minutos).
- Sales o IV fijos "para simplificar".
- Semillas fijas en el generador.

## 🧪 Pruébalo tú

1. Clasifica cada forma de generar valores: ¿sirve para seguridad o no?
2. Corrige la función que genera el token de recuperación del Campus.

## Idea clave

Si el valor protege algo (una sesión, una cuenta, una clave), sale de un **CSPRNG**, es largo, vence pronto y se usa una vez.
''',
    questions=[
        mc('¿Por qué Math.random() no sirve para generar tokens de seguridad?',
           'Es un generador pseudoaleatorio general: con algunas salidas se puede reconstruir su estado y predecir las siguientes.',
           'Porque sus resultados se pueden predecir',
           'Porque solo genera números enteros',
           'Porque es demasiado lento para un servidor',
           'Porque no funciona en el navegador',
           correct_at=0),
        mc('¿Cuál de estas funciones es adecuada para generar un token de sesión?',
           'secrets.token_urlsafe() usa el generador criptográficamente seguro del sistema. Las demás son generadores generales o valores predecibles.',
           'secrets.token_urlsafe(32) en Python',
           'random.randint(1000, 9999) en Python',
           'Date.now().toString(36) en JavaScript',
           'Math.floor(Math.random() * 1e8) en JavaScript',
           correct_at=1),
        mc('¿Cuánta aleatoriedad debería tener como mínimo un token de seguridad?',
           'Al menos 128 bits: con eso, probar todas las combinaciones es inviable aunque el atacante tenga mucho poder de cómputo.',
           'Al menos 128 bits',
           'Exactamente 8 caracteres',
           '4 dígitos, si el usuario los escribe',
           'No importa la longitud si es aleatorio',
           correct_at=2),
        mc('¿Por qué un enlace de recuperación de contraseña debe vencer pronto y usarse una sola vez?',
           'Si el correo se filtra o el enlace queda en un historial, un token que no vence o que se puede reutilizar sigue abriendo la cuenta.',
           'Para que un enlace filtrado no siga abriendo la cuenta',
           'Para que el correo llegue más rápido al usuario',
           'Para ahorrar espacio en la base de datos',
           'Porque los navegadores borran los enlaces viejos',
           correct_at=3),
        mc('¿Por qué conviene guardar los tokens de recuperación hasheados en la base?',
           'Si se filtra la tabla, los tokens hasheados no sirven para recuperar cuentas; el servidor solo compara el hash del token que llega.',
           'Para que una tabla filtrada no sirva para entrar',
           'Para que el token sea más corto en el correo',
           'Para poder descifrarlos si el usuario los pierde',
           'Porque la base no acepta textos aleatorios',
           correct_at=0),
        act('Clasifica cada forma de generar valores: ¿sirve para seguridad o no?',
            'Solo los generadores criptográficamente seguros (crypto, secrets, openssl rand) sirven para tokens, claves y sales. Los generales y los valores derivados de la hora o de datos del usuario son predecibles.',
            Activity(
                type='classify',
                title='¿Aleatorio de verdad?',
                instructions='Ubica cada forma de generar un valor según si sirve para un token, una clave o una sal.',
                success='Bien. La regla corta: si protege algo, sale de crypto, secrets u openssl rand.',
                hint='Desconfía de todo lo que use Math.random, random.*, la hora actual o datos del usuario.',
                config={
                    'buckets': [{'id': 'si', 'label': 'Sirve para seguridad'}, {'id': 'no', 'label': 'No sirve'}],
                    'items': [
                        {'id': 'a', 'text': 'crypto.randomBytes(32).toString("hex") en Node'},
                        {'id': 'b', 'text': 'Math.random().toString(36) en JavaScript'},
                        {'id': 'c', 'text': 'secrets.token_urlsafe(32) en Python'},
                        {'id': 'd', 'text': 'md5(correo + fecha_actual)'},
                        {'id': 'e', 'text': 'openssl rand -hex 16 en la terminal'},
                        {'id': 'f', 'text': 'random.seed(42) y luego random.getrandbits(128)'},
                        {'id': 'g', 'text': 'crypto.randomUUID() en el navegador o en Node'},
                    ],
                },
                solution={'answers': {'a': 'si', 'b': 'no', 'c': 'si', 'd': 'no', 'e': 'si', 'f': 'no', 'g': 'si'}},
            )),
        act('Corrige la función que genera el token de recuperación del Campus.',
            'La línea 2 usa Math.random(): predecible y de solo unos 41 bits. La corrección es crypto.randomBytes(32) (o randomUUID), además de bajar la vigencia de 24 horas.',
            Activity(
                type='code_review',
                title='El enlace de recuperación',
                instructions='Esta función genera el token que se envía por correo para recuperar la contraseña. **Haz clic en la línea** que lo hace adivinable y elige el arreglo.',
                success='Exacto: Math.random() no es un CSPRNG y 8 caracteres son muy pocos. Con crypto.randomBytes(32) son 256 bits imposibles de adivinar. (Y 1440 minutos de vigencia también hay que bajarlos.)',
                hint='Busca de dónde sale la aleatoriedad del token.',
                config={'language': 'javascript', 'code': TOKEN_CODIGO, 'fixes': [
                    {'id': 'crypto', 'text': "Usar crypto.randomBytes(32).toString('hex') para el token"},
                    {'id': 'largo', 'text': 'Tomar 16 caracteres de Math.random() en vez de 8'},
                    {'id': 'fecha', 'text': 'Concatenar Date.now() al resultado de Math.random()'},
                    {'id': 'mayus', 'text': 'Pasar el token a mayúsculas antes de guardarlo'},
                ]},
                solution={'line': 2, 'fix': 'crypto',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue usando un generador predecible. Busca el que usa un generador criptográfico.'},
            )),
    ],
)

SALIDA_GITLEAKS = [
    ['a91c3f2', '2025-03-14', 'backend/.env.example', 'generic-api-key', 'EJEMPLO_REEMPLAZAR'],
    ['5d02be7', '2025-06-02', 'backend/src/config.ts', 'jwt-secret', 'c4mpus-***'],
    ['5d02be7', '2025-06-02', 'docs/instalacion.md', 'generic-password', 'cambiar-esto'],
    ['e77a0d1', '2025-09-21', 'scripts/backup.sh', 'aws-access-key', 'AKIA***Q7XZ'],
    ['f310b9c', '2026-01-08', 'frontend/src/test/fixtures.ts', 'generic-api-key', 'test_key_000'],
]

CLAVES = Lab(
    slug='gestion-de-claves-y-secretos',
    title='Gestionar claves y secretos: dónde viven y cómo se rotan',
    content=r'''
## Objetivo

Al terminar sabrás dónde guardar claves y secretos, por qué un secreto subido a Git se considera filtrado para siempre, cómo detectarlos y qué hacer, en orden, cuando uno se filtra.

## El escenario

Un escáner de secretos revisó el historial del repositorio del Campus. Encontró varias coincidencias; algunas son ejemplos inofensivos y otras no.

## Dónde **no** van los secretos

- En el código fuente ni en archivos de configuración versionados.
- En la imagen del contenedor.
- En el frontend (todo lo que llega al navegador es público).
- En chats, correos o documentos compartidos.

## Dónde sí

| Opción | Cuándo |
|---|---|
| Variables de entorno del proveedor (Vercel, Railway) | Proyectos pequeños |
| **Gestor de secretos** (AWS Secrets Manager, Vault, Doppler) | Con varios servicios y entornos: control de acceso, auditoría, rotación |
| **KMS / HSM** | Claves de cifrado: la clave nunca sale del servicio; la aplicación pide "cifra esto" |

Cada entorno (desarrollo, pruebas, producción) con **sus propias** claves.

## Git no olvida

Borrar el secreto en un commit nuevo **no lo quita** del historial. Si el repositorio fue público (o lo clonó alguien), el secreto se considera **filtrado** y se **rota**. Reescribir el historial ayuda a limpiar, pero no reemplaza la rotación.

## Detectar antes de que llegue

- Escáneres de secretos (**gitleaks**, trufflehog, el *secret scanning* de GitHub) en un *pre-commit* y en el CI.
- Revisar los hallazgos: muchos son ejemplos o datos de prueba; los que parecen reales se tratan como incidente.

## Rotar

Rotar es emitir una clave nueva y revocar la vieja **sin cortar el servicio**:

1. Revocar o limitar la clave filtrada de inmediato si el riesgo es alto.
2. Crear la nueva en el gestor de secretos.
3. Desplegar los servicios con la nueva.
4. Revocar definitivamente la vieja.
5. Revisar los registros por usos de la clave filtrada.

Las claves que se rotan **periódicamente** (o son temporales, como con OIDC) hacen que una filtración dure poco.

## 🧪 Pruébalo tú

1. Revisa el resultado del escáner y encuentra el secreto real más peligroso.
2. Ordena la rotación de esa clave.

## Idea clave

Los secretos viven en un gestor, distintos por entorno, y se rotan. Uno que tocó Git **ya está filtrado**: se rota, no solo se borra.
''',
    questions=[
        mc('Un desarrollador borra la clave de AWS en un commit nuevo. ¿El problema quedó resuelto?',
           'No. La clave sigue en el historial de Git y cualquiera con una copia la tiene. Hay que rotarla.',
           'No: sigue en el historial y hay que rotarla',
           'Sí: Git elimina los commits anteriores al borrarla',
           'Sí, si el repositorio es privado ahora',
           'Sí, si se cambia el nombre de la variable',
           correct_at=0),
        mc('¿Qué ventaja tiene un KMS para las claves de cifrado?',
           'La clave nunca sale del servicio: la aplicación pide cifrar o descifrar y el KMS registra cada uso, sin exponer la clave.',
           'La clave no sale del servicio y cada uso queda registrado',
           'Permite escribir la clave directamente en el código',
           'Hace innecesario cifrar los datos sensibles',
           'Genera contraseñas para los usuarios finales',
           correct_at=3),
        mc('¿Por qué cada entorno (desarrollo, pruebas, producción) debe tener sus propias claves?',
           'Si se filtra la clave de desarrollo (que circula más), no compromete producción. Y se puede dar acceso a cada entorno por separado.',
           'Para que una filtración en desarrollo no alcance producción',
           'Para que los entornos funcionen más rápido',
           'Porque los proveedores no permiten repetir claves',
           'Para que cada desarrollador tenga una clave personal',
           correct_at=1),
        mc('Un secreto puesto en el frontend (por ejemplo en VITE_PAGOS_SECRET), ¿está protegido?',
           'No. Todo lo que se incluye en el frontend llega al navegador y cualquiera lo lee. En el frontend solo van claves públicas.',
           'No: todo el frontend llega al navegador',
           'Sí: Vite cifra todas las variables de entorno',
           'Sí, siempre que el sitio use HTTPS',
           'Sí, si el nombre empieza con VITE_',
           correct_at=2),
        mc('¿Qué es rotar una clave?',
           'Emitir una clave nueva, pasar los servicios a ella y revocar la vieja, idealmente sin cortar el servicio.',
           'Emitir otra, migrar y revocar la vieja',
           'Cambiarle el nombre a la variable que la guarda',
           'Moverla de un archivo a otro del repositorio',
           'Cifrarla con Base64 antes de guardarla',
           correct_at=0),
        act('Revisa el resultado del escáner de secretos: ¿en qué archivo está el secreto real más peligroso?',
            'scripts/backup.sh tiene una clave de acceso de AWS real (AKIA…). Los demás son ejemplos, datos de prueba o un secreto JWT que también debe rotarse, pero la clave de la nube da acceso a la infraestructura.',
            Activity(
                type='log',
                title='Lo que encontró gitleaks',
                instructions=(
                    'Este es el resultado del escáner de secretos sobre el historial del Campus. Algunos hallazgos son ejemplos o datos de prueba.\n\n'
                    'Escribe la **ruta del archivo** con el secreto real que da más acceso.'
                ),
                success='Correcto: scripts/backup.sh, con una clave de AWS. Va primero en la rotación. El JWT de config.ts también se rota, en segundo lugar.',
                hint='Descarta los valores que dicen EJEMPLO, cambiar-esto o test. Entre los reales, ¿cuál abre la nube?',
                config={
                    'columns': ['Commit', 'Fecha', 'Archivo', 'Regla', 'Valor'],
                    'rows': SALIDA_GITLEAKS,
                    'answerLabel': 'Archivo con el secreto más peligroso',
                },
                solution={'answer': 'scripts/backup.sh', 'accept': ['backup.sh', '/scripts/backup.sh'], 'mode': 'ci'},
            )),
        act('Ordena la rotación de la clave de AWS filtrada.',
            'Se limita de inmediato la clave filtrada, se crea la nueva en el gestor, se despliega, se revoca la vieja y se revisan los registros de uso.',
            Activity(
                type='order',
                title='Rotar sin apagar el Campus',
                instructions='La clave de AWS de `scripts/backup.sh` está filtrada. Pon los pasos de la rotación en orden.',
                success='Así se rota: contener, reemplazar, desplegar, revocar y revisar.',
                hint='Lo urgente es quitarle poder a la clave filtrada; lo último, mirar si alguien la usó.',
                config={'steps': [
                    {'id': 'limitar', 'text': 'Desactivar la clave filtrada o quitarle permisos de inmediato'},
                    {'id': 'nueva', 'text': 'Crear una clave nueva (o un rol temporal) y guardarla en el gestor de secretos'},
                    {'id': 'desplegar', 'text': 'Desplegar el script de respaldo leyendo la clave del gestor'},
                    {'id': 'revocar', 'text': 'Borrar definitivamente la clave vieja en AWS'},
                    {'id': 'revisar', 'text': 'Revisar en CloudTrail los usos de la clave filtrada desde septiembre'},
                ]},
                solution={'order': ['limitar', 'nueva', 'desplegar', 'revocar', 'revisar']},
            )),
    ],
)

MODULO_2 = Module(
    slug='tls-aleatoriedad-gestion-claves',
    title='TLS, aleatoriedad y gestión de claves',
    description='Versiones y validación de TLS, tokens que no se pueden adivinar, y dónde guardar, cómo detectar y cómo rotar claves y secretos.',
    labs=[TLS, ALEATORIEDAD, CLAVES],
)
