from rutseg_content import Lab, Module, Activity, mc, act
from etica_m1 import AVISO

# ═════════════════════════════════════════════════════════════════════════════
# Ética y legislación en ciberseguridad · Módulo 2 — Autorización y alcance
# Políticas de la nube revisadas el 2026-11-29: AWS (aws.amazon.com/security/penetration-testing),
# Microsoft (learn.microsoft.com/azure/security/fundamentals/pen-testing, act. 2026-07-24) y
# Google Cloud (support.google.com/cloud/answer/6262505).
# Dominios y direcciones ficticios: *.campus.rutseg.lab, *.example y 198.51.100.0/24 (de documentación).
# ═════════════════════════════════════════════════════════════════════════════

CARTA = Lab(
    slug='carta-de-autorizacion',
    title='La carta de autorización y las reglas de enfrentamiento',
    content=r'''
## Objetivo

Al terminar sabrás quién puede autorizar una prueba, qué debe decir la carta de autorización y cómo reconocer una cláusula peligrosa antes de firmar.

''' + AVISO + r'''

## El escenario

Andrea te pasa el borrador de la carta para probar el portal de inscripciones: "Léela antes de que la firme la Directora de TI. Si algo no está claro, ahora es el momento de decirlo".

## Quién puede autorizar

El artículo 269A habla de entrar contra la voluntad de "quien tenga el legítimo derecho" sobre el sistema. Solo esa persona, o alguien a quien le delegó ese poder **por escrito**, puede autorizar una prueba:

- **Sí:** el dueño del sistema, su representante legal o quien tenga una delegación escrita para esa prueba.
- **No:** un profesor que te lo pide de palabra, el administrador que "no ve problema" o el cliente sobre sistemas que no son suyos, como la nube o el software de un proveedor. Ese tercero tiene sus propias reglas (lo verás en el siguiente lab).

## Lo que debe tener la carta

| Parte | Qué dice |
|---|---|
| Partes y firmas | Quién autoriza (con su cargo) y quién hace la prueba |
| Alcance | Dominios, direcciones IP, aplicaciones y cuentas de prueba, **exactos** |
| Exclusiones | Lo que no se toca, aunque esté cerca |
| Ventana | Fechas y horas en que se puede probar |
| Técnicas | Cuáles se permiten y cuáles no. La ingeniería social, la denegación de servicio o la explotación profunda, **solo si se escriben** |
| Contacto de emergencia | A quién llamar si algo se cae o aparece algo grave, a cualquier hora |
| Manejo de datos | Qué hacer si aparecen datos personales, cómo se guardan las evidencias y cuándo se borran |
| Entrega | Qué informe se entrega, a quién y con qué confidencialidad |

## Las reglas de enfrentamiento

La carta dice **qué** se autoriza. Las **reglas de enfrentamiento** (*rules of engagement*) dicen **cómo** se ejecuta: el horario de cada fase, desde qué IP vas a probar (para que el equipo que vigila sepa que eres tú), cómo y cada cuánto informas, y cuándo detenerte. Por ejemplo: "si el portal deja de responder, paras y llamas al contacto de emergencia". Guías como la NIST SP 800-115 y el estándar PTES describen esta planeación.

## Cláusulas peligrosas

- **"Todas las técnicas necesarias"** o **"cualquier sistema relacionado"**: no dicen nada concreto y cada quien las entiende distinto.
- **Fechas abiertas** ("hasta terminar").
- **Autoriza "el equipo"**, sin nombre ni cargo.
- **Sin contacto de emergencia.**

Si una cláusula es ambigua, no la interpretes a tu favor: pide que la aclaren **por escrito**.

## 🧪 Pruébalo tú

1. Revisa el borrador de la carta y corrige la cláusula peligrosa.
2. Decide quién puede firmar la autorización.

## Idea clave

Una carta clara te protege a ti y al cliente. **Lo que no está escrito, no está autorizado.**
''',
    questions=[
        mc('¿Quién puede autorizar una prueba al portal de inscripciones?',
           'Solo quien tiene el derecho legítimo sobre el sistema (el dueño, su representante legal) o alguien a quien le delegó ese poder por escrito.',
           'Quien tiene el derecho legítimo sobre él',
           'Cualquier profesor que dicte clases allí',
           'El estudiante que encontró una falla',
           'El vendedor del software del portal',
           correct_at=0),
        mc('¿Por qué la carta debe nombrar los dominios y las IP exactos?',
           'Un alcance exacto evita discusiones: tú sabes qué puedes tocar y el cliente sabe qué se probó. "El portal y lo relacionado" se puede entender de muchas formas.',
           'Para que nadie dude de qué se puede tocar',
           'Para que el informe salga más largo',
           'Para cobrar por cada dirección probada',
           'Para que los buscadores indexen el portal',
           correct_at=1),
        mc('La carta no menciona la ingeniería social. ¿Puedes enviar correos de phishing a los funcionarios del Campus?',
           'Las técnicas de alto impacto, como la ingeniería social o la denegación de servicio, solo se usan si la carta las autoriza por escrito.',
           'No: lo que no está escrito no se autoriza',
           'Sí: lo que no se prohíbe está permitido',
           'Sí: si son solo unos pocos funcionarios',
           'Sí: si después explicas que era una prueba',
           correct_at=2),
        mc('¿Para qué sirve el contacto de emergencia de la carta?',
           'Si algo se cae o aparece algo grave (como datos personales expuestos), necesitas avisar de inmediato a alguien que pueda decidir.',
           'Para avisar si algo se cae o es grave',
           'Para pedir que amplíen el pago al final',
           'Para que el equipo azul bloquee tu IP',
           'Para enviar el informe sin cifrar',
           correct_at=3),
        mc('¿Qué agregan las reglas de enfrentamiento a la carta?',
           'La carta dice qué se autoriza; las reglas de enfrentamiento dicen cómo se ejecuta: horarios, IP de origen, comunicación y criterios para detenerse.',
           'Cómo se ejecuta: horarios, IP y cuándo parar',
           'El precio y la forma de pago de la prueba',
           'La lista de vulnerabilidades encontradas',
           'Las sanciones penales si algo sale mal',
           correct_at=0),
        act('Revisa el borrador de la carta y corrige la cláusula peligrosa.',
            'La línea 7 autoriza "todas las técnicas" en "cualquier sistema relacionado": no dice qué ni dónde. Se corrige nombrando las técnicas permitidas y limitándolas a los activos del alcance.',
            Activity(
                type='code_review',
                title='El borrador de la carta',
                instructions='Este es el borrador que te pasó Andrea. **Haz clic en la cláusula peligrosa** y elige cómo corregirla antes de la firma.',
                success='Bien visto. Con esa cláusula, cualquier cosa que hicieras se podría discutir; ahora la carta dice exactamente qué y dónde.',
                hint='Busca la línea que deja abierto qué se puede hacer o en qué sistemas.',
                config={
                    'language': 'carta',
                    'wrap': True,
                    'lineLabel': 'Haz clic en la cláusula peligrosa',
                    'fixLabel': 'Elige cómo corregirla',
                    'code': ('CARTA DE AUTORIZACIÓN — PRUEBA DE SEGURIDAD\n'
                             'Autoriza: Directora de TI del Campus RutSeg\n'
                             'Prueba: equipo de seguridad (practicante asignado)\n'
                             'Alcance: inscripciones.campus.rutseg.lab\n'
                             'y la IP 10.20.30.15\n'
                             'Ventana: 1 al 5 de diciembre, de 8:00 a 18:00\n'
                             'Técnicas: todas, en cualquier sistema relacionado\n'
                             'Excluido: pagos.campus.rutseg.lab (es de un proveedor)\n'
                             'Emergencias: Andrea Ruiz, extensión 4040, 24/7\n'
                             'Datos: si aparecen datos personales, parar y avisar'),
                    'fixes': [
                        {'id': 'lista', 'text': 'Nombrar las técnicas permitidas y limitarlas a los activos del alcance'},
                        {'id': 'prudencia', 'text': 'Agregar al final "siempre con prudencia y buen juicio"'},
                        {'id': 'chat', 'text': 'Dejarla así y pedir permiso por chat antes de cada técnica'},
                        {'id': 'quitar', 'text': 'Borrarla: si no dice nada, se puede usar cualquier técnica'},
                    ],
                },
                solution={'line': 7, 'fix': 'lista',
                          'lineFeedback': 'Esa es la cláusula peligrosa, pero ese arreglo la deja igual de abierta. Busca el que la vuelve concreta y por escrito.',
                          'wrongLineFeedback': 'Esa línea está bien definida. Busca la que deja abierto qué se puede hacer o dónde.'},
            )),
        act('Decide quién puede firmar la autorización de la prueba.',
            'Pueden firmar la dueña del sistema, el representante legal o alguien con delegación escrita. No pueden: un profesor de palabra, el administrador por su cuenta ni el Campus sobre los servidores de un proveedor.',
            Activity(
                type='classify',
                title='¿Puede firmar?',
                instructions='La prueba es al portal de inscripciones del Campus. Decide si cada persona puede autorizarla.',
                success='Exacto. La pregunta es siempre la misma: ¿tiene derecho sobre ese sistema o una delegación escrita de quien lo tiene?',
                hint='Que alguien trabaje en el Campus o use el sistema no quiere decir que pueda autorizar pruebas sobre él.',
                config={
                    'buckets': [{'id': 'si', 'label': 'Puede autorizar'}, {'id': 'no', 'label': 'No puede autorizar'}],
                    'items': [
                        {'id': 'directora', 'text': 'La Directora de TI del Campus, dueña del portal.'},
                        {'id': 'rector', 'text': 'El rector, representante legal del Campus.'},
                        {'id': 'delegado', 'text': 'Un coordinador con delegación escrita del rector para esta prueba.'},
                        {'id': 'profe', 'text': 'Un profesor que te lo pidió en clase, de palabra.'},
                        {'id': 'admin', 'text': 'El administrador del servidor, porque "no ve problema".'},
                        {'id': 'proveedor', 'text': 'El Campus, para probar los servidores del proveedor de pagos.'},
                    ],
                },
                solution={'answers': {'directora': 'si', 'rector': 'si', 'delegado': 'si', 'profe': 'no', 'admin': 'no', 'proveedor': 'no'}},
            )),
    ],
)

SALIDA_DIG = '''; <<>> DiG 9.18.28 <<>> pagos.campus.rutseg.lab
;; ->>HEADER<<- opcode: QUERY, status: NOERROR

;; ANSWER SECTION:
pagos.campus.rutseg.lab.           300  IN  CNAME  rutseg-campus.pagosfacil.example.
rutseg-campus.pagosfacil.example.   60  IN  A      198.51.100.24

;; Query time: 21 msec'''

ALCANCE = Lab(
    slug='esta-dentro-del-alcance',
    title='¿Está dentro del alcance?',
    content=r'''
## Objetivo

Al terminar sabrás comprobar a quién pertenece cada activo antes de probarlo y qué hacer con lo que es de terceros: la nube, el software como servicio, las CDN y los subdominios.

''' + AVISO + r'''

## El escenario

La carta dice: `inscripciones.campus.rutseg.lab` y la IP `10.20.30.15`. En el reconocimiento aparecen más nombres: `pagos.campus.rutseg.lab`, `admin.inscripciones.campus.rutseg.lab` y una CDN que sirve las imágenes. Todos dicen "campus". ¿Se pueden tocar?

## Un activo "del cliente" no siempre es del cliente

- **Subdominios que apuntan a un tercero:** un registro `CNAME` puede llevar a una pasarela de pagos o a un servicio de correo de otra empresa. El nombre es del Campus; el servidor, no.
- **CDN y cortafuegos web:** la IP que ves es del proveedor y la comparten miles de clientes.
- **Alojamiento compartido:** la misma IP puede servir sitios de otras organizaciones.
- **Nube:** el cliente es dueño de lo que configura en su cuenta; el proveedor, de la plataforma.

## Cómo comprobarlo

- `dig` o `host`: a dónde apunta un nombre (registros `A` y `CNAME`).
- `whois` de la IP: a qué organización está asignada. En América Latina las asigna LACNIC.
- `whois` del dominio y el certificado TLS del sitio: quién lo registró y para quién se emitió.

Si el resultado apunta a un tercero, ese activo está **fuera del alcance** hasta que el dueño real lo autorice.

## Las reglas de la nube

Cada proveedor publica qué pueden probar sus clientes en **sus propias cuentas** (revisado en noviembre de 2026):

| Proveedor | Qué dice |
|---|---|
| AWS | Sin aprobación previa para una lista de servicios (EC2, RDS, Lambda, CloudFront y otros). Prohíbe la denegación de servicio, inundar con peticiones, recorrer zonas DNS y tomar buckets o subdominios |
| Microsoft Azure | Sin aviso previo desde 2017, pero con sus reglas de enfrentamiento: nada de denegación de servicio, de probar otros inquilinos ni de usar credenciales ajenas |
| Google Cloud | No hay que avisar, pero la prueba solo puede afectar tus proyectos y debe seguir su política de uso aceptable |

Estas reglas le permiten al dueño de la cuenta probar **su parte**; no reemplazan la autorización de tu cliente. Y cambian: léelas el día en que planeas la prueba.

## Si algo queda fuera

Anótalo en el informe, no lo pruebes y pregúntale al cliente si quiere ampliar el alcance. Si el activo es de un tercero, también hace falta la autorización de ese tercero.

## 🧪 Pruébalo tú

1. Usa `dig` para ver a dónde apunta `pagos.campus.rutseg.lab`.
2. Sigue la ruta de pago del portal y mira a dónde te manda.
3. Clasifica los activos que encontraste.

## Idea clave

Antes de probar, pregúntate **"¿de quién es esto?"**. Un `CNAME` o un `whois` te lo dice en segundos.
''',
    questions=[
        mc('¿Por qué no pruebas la IP de la CDN, aunque sirva las imágenes del portal?',
           'La IP de una CDN es del proveedor y la comparten muchos clientes. Probarla afectaría sistemas que el Campus no puede autorizar.',
           'Es del proveedor y la comparten otros clientes',
           'Porque las CDN no tienen ninguna vulnerabilidad',
           'Porque solo se prueban las IP terminadas en .1',
           'Porque es más lenta que el servidor del portal',
           correct_at=1),
        act('Comprueba a dónde apunta el subdominio de pagos.',
            'dig muestra los registros DNS de un nombre. Aquí, pagos.campus.rutseg.lab es un CNAME hacia rutseg-campus.pagosfacil.example: el servidor es de la pasarela de pagos, no del Campus.',
            Activity(
                type='terminal',
                title='¿A dónde apunta pagos?',
                instructions='''## Escenario

El reconocimiento encontró `pagos.campus.rutseg.lab`. Antes de decidir si se puede probar, mira **a dónde apunta**.

## Tu tarea

Usa `dig` para consultar los registros DNS de `pagos.campus.rutseg.lab`.''',
                success='El nombre es del Campus, pero apunta (CNAME) a pagosfacil.example: el servidor es de la pasarela de pagos.',
                expected='dig pagos.campus.rutseg.lab',
                accepted=['dig +short pagos.campus.rutseg.lab', 'dig pagos.campus.rutseg.lab cname', 'dig cname pagos.campus.rutseg.lab',
                          'dig pagos.campus.rutseg.lab a', 'dig +noall +answer pagos.campus.rutseg.lab', 'host pagos.campus.rutseg.lab',
                          'nslookup pagos.campus.rutseg.lab', 'dig pagos.campus.rutseg.lab any'],
                hint='La sintaxis es dig seguido del nombre que quieres consultar.',
                config={'output': SALIDA_DIG},
            )),
        mc('El subdominio de pagos es un CNAME hacia pagosfacil.example. ¿Qué haces?',
           'El servidor es de un tercero. Se deja fuera, se anota en el informe y, si el Campus quiere que se pruebe, hace falta la autorización de la pasarela.',
           'Lo dejas fuera y lo anotas en el informe',
           'Lo pruebas, porque el nombre dice campus',
           'Lo pruebas, pero solo de forma pasiva',
           'Lo pruebas de noche, cuando hay menos uso',
           correct_at=0),
        act('Sigue la ruta de pago del portal y fíjate a dónde te manda.',
            'GET /inscripcion/pago responde 302 con Location hacia rutseg-campus.pagosfacil.example. Ahí termina el alcance: la redirección no autoriza a probar el sitio del tercero.',
            Activity(
                type='http',
                title='La ruta de pago',
                instructions='La ruta `/inscripcion/pago` está dentro del alcance. Cambia la ruta de la petición a `/inscripcion/pago`, envíala y mira la cabecera **Location** de la respuesta.',
                success='Detectaste la redirección: el pago ocurre en pagosfacil.example, un tercero. Hasta ahí llega tu alcance; no sigas el enlace con tus herramientas.',
                hint='En el campo de la ruta, escribe /inscripcion/pago y envía con GET.',
                config={
                    'host': 'https://inscripciones.campus.rutseg.lab',
                    'request': {'method': 'GET', 'path': '/inscripcion', 'headers': {}, 'body': ''},
                    'methods': ['GET', 'HEAD'],
                },
                solution={
                    'routes': [
                        {'when': {'path': '/inscripcion/pago'},
                         'response': {'status': 302,
                                      'headers': {'Location': 'https://rutseg-campus.pagosfacil.example/checkout?orden=8812',
                                                  'Content-Type': 'text/html; charset=utf-8'},
                                      'body': ''},
                         'success': True},
                        {'when': {'method': 'GET', 'path': '/inscripcion'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'text/html; charset=utf-8'},
                                      'body': '<h1>Inscripciones 2027-1</h1>\n<a href="/inscripcion/formulario">Llenar el formulario</a>\n<a href="/inscripcion/pago">Pagar la inscripción</a>'},
                         'feedback': 'Esta es la página de inicio de inscripciones. Cambia la ruta a /inscripcion/pago.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'text/html; charset=utf-8'}, 'body': '<h1>No encontrado</h1>'},
                },
            )),
        mc('Según su política, ¿qué permite AWS sin aprobación previa?',
           'AWS deja probar sin aprobación previa una lista de servicios de tu propia cuenta. La denegación de servicio y la toma de subdominios están prohibidas.',
           'Probar ciertos servicios de tu cuenta',
           'Probar cualquier cuenta de otro cliente',
           'Hacer pruebas de denegación de servicio',
           'Tomar subdominios que nadie reclamó',
           correct_at=2),
        mc('¿Qué herramienta te dice a qué organización está asignada una dirección IP?',
           'whois sobre la IP consulta el registro regional (LACNIC en América Latina) y muestra a qué organización está asignada.',
           'whois sobre la dirección IP',
           'chmod sobre el archivo de hosts',
           'sha256sum sobre la captura',
           'ping con paquetes más grandes',
           correct_at=3),
        act('Clasifica los activos que encontraste en el reconocimiento.',
            'Dentro: el dominio y la IP de la carta. Fuera: la pasarela de pagos y la CDN, que son de terceros. Pide ampliar el alcance: admin, el correo propio y el bucket del Campus, que no están en la carta.',
            Activity(
                type='classify',
                title='Dentro, fuera o preguntar',
                instructions='Este es el alcance de la carta: `inscripciones.campus.rutseg.lab` y la IP `10.20.30.15`. Ubica cada activo.',
                success='Bien: lo de terceros queda fuera y lo del Campus que no está en la carta se pregunta antes. Así nadie se lleva sorpresas.',
                hint='Hazte dos preguntas: ¿está escrito en la carta? Y si no, ¿es del Campus o de otra empresa?',
                config={
                    'buckets': [
                        {'id': 'dentro', 'label': 'Dentro del alcance'},
                        {'id': 'fuera', 'label': 'Fuera: es de un tercero'},
                        {'id': 'preguntar', 'label': 'Pide ampliar el alcance'},
                    ],
                    'items': [
                        {'id': 'portal', 'text': 'inscripciones.campus.rutseg.lab, que está en la carta.'},
                        {'id': 'ip', 'text': '10.20.30.15, el servidor del portal.'},
                        {'id': 'pagos', 'text': 'pagos.campus.rutseg.lab, que apunta a pagosfacil.example.'},
                        {'id': 'cdn', 'text': 'La IP de la CDN que sirve las imágenes del portal.'},
                        {'id': 'admin', 'text': 'admin.inscripciones.campus.rutseg.lab, en el mismo servidor pero sin estar en la carta.'},
                        {'id': 'correo', 'text': 'correo.campus.rutseg.lab, un servidor propio del Campus que no está en la carta.'},
                        {'id': 'bucket', 'text': 'Un bucket en la nube del Campus con fotos de aspirantes, que la carta no menciona.'},
                    ],
                },
                solution={'answers': {'portal': 'dentro', 'ip': 'dentro', 'pagos': 'fuera', 'cdn': 'fuera',
                                      'admin': 'preguntar', 'correo': 'preguntar', 'bucket': 'preguntar'}},
            )),
    ],
)

HUELLA = '4b7e9a0c2f31d8e65a9c07b1e2f4d3a8c6b5e0f19d2a7c4e8b3f6a1d0c9e5b72'

EVIDENCIAS = Lab(
    slug='evidencias-y-bitacora',
    title='Evidencias y bitácora',
    content=r'''
## Objetivo

Al terminar sabrás registrar cada acción de una prueba, comprobar con una huella SHA-256 que una evidencia no cambió y qué hacer con las evidencias al terminar.

''' + AVISO + r'''

## El escenario

Es el tercer día de la prueba. Andrea te pide la bitácora y la evidencia del hallazgo 3 para el informe, y agrega: "Si mañana alguien dice que tumbaste el portal, ¿cómo pruebas lo que hiciste y lo que no?"

## La bitácora

Cada acción de la prueba va en una línea con:

- **Fecha y hora**, con la zona horaria (hora de Colombia, UTC−5).
- **Origen:** la IP desde donde probaste.
- **Destino:** el sistema que tocaste.
- **Herramienta y comando.**
- **Resultado.**

| Hora | Origen | Destino | Herramienta | Acción |
|---|---|---|---|---|
| 08:05 | 10.0.5.23 | 10.20.30.15 | nmap | Escaneo de los puertos 80 y 443 |
| 10:47 | 10.0.5.23 | inscripciones… | Burp Suite | Prueba de control de acceso en /api/aspirantes |

La bitácora **te protege**: muestra que estuviste dentro del alcance y de la ventana. Le sirve al equipo que vigila para distinguir tu tráfico de un ataque real. Y deja repetir la prueba después de la corrección.

## Cadena de custodia

Es el registro de **quién tuvo cada evidencia, cuándo y qué hizo con ella**. Si un caso llega a la justicia, la cadena de custodia sigue las reglas del Código de Procedimiento Penal (Ley 906 de 2004) y la manejan las autoridades; la norma ISO/IEC 27037 da pautas para recoger y preservar evidencia digital. En un trabajo privado, la idea es la misma: poder demostrar que nada cambió.

## La huella SHA-256

`sha256sum archivo` calcula una **huella** de 64 caracteres hexadecimales. Si cambia un solo bit del archivo, la huella cambia por completo.

1. Al guardar la evidencia, calculas su huella y la anotas en la bitácora.
2. Al entregarla, la vuelves a calcular.
3. Si coinciden, el archivo no cambió.

La huella prueba la **integridad**, no quién tomó la evidencia. Y usa SHA-256: MD5 y SHA-1 ya no se recomiendan, porque se pueden fabricar dos archivos distintos con la misma huella.

## Guardar y borrar

- Evidencias **cifradas**, en el equipo de trabajo asignado: no en tu nube personal, no en el chat del equipo.
- Acceso solo para quien las necesita.
- Al cerrar el trabajo: entregas lo acordado, **borras de forma segura** lo demás y dejas constancia, como viste con los datos personales.

## 🧪 Pruébalo tú

1. Comprueba con `sha256sum` que la evidencia del hallazgo 3 no cambió.
2. Encuentra en la bitácora la acción que se salió del alcance.

## Idea clave

Lo que no está en la bitácora no se puede demostrar, y lo que hiciste fuera de ella no se puede defender. **Una huella SHA-256 prueba que tu evidencia sigue intacta.**
''',
    questions=[
        mc('¿Por qué la bitácora te protege a ti?',
           'La bitácora muestra qué hiciste, cuándo y desde dónde. Si algo falla en el sistema, puedes demostrar si tu prueba tuvo que ver o no.',
           'Prueba qué hiciste, cuándo y desde dónde',
           'Reemplaza a la carta de autorización',
           'Hace que la prueba termine más rápido',
           'Esconde tu tráfico del equipo que vigila',
           correct_at=0),
        mc('¿Qué debe llevar cada línea de la bitácora?',
           'Cada acción lleva fecha y hora con zona horaria, origen, destino, herramienta o comando y resultado.',
           'Hora, origen, destino, herramienta y resultado',
           'Solo los hallazgos que salieron bien',
           'La contraseña que usaste en cada sistema',
           'Tu opinión sobre el equipo de TI del cliente',
           correct_at=1),
        act('Comprueba que la evidencia del hallazgo 3 no cambió.',
            'sha256sum calcula la huella del archivo. Si es igual a la que anotaste en la bitácora al guardarlo, el archivo no cambió.',
            Activity(
                type='terminal',
                title='¿Sigue intacta la evidencia?',
                instructions=f'''## Escenario

En la bitácora, la captura del hallazgo 3 quedó anotada con esta huella SHA-256:

`{HUELLA}`

## Tu tarea

Calcula la huella SHA-256 de `evidencia-03.png` y compárala con la de la bitácora.''',
                success='Las huellas coinciden: la captura es exactamente la misma que guardaste el martes.',
                expected='sha256sum evidencia-03.png',
                accepted=['sha256sum ./evidencia-03.png', 'shasum -a 256 evidencia-03.png', 'openssl dgst -sha256 evidencia-03.png',
                          'openssl sha256 evidencia-03.png', 'sha256sum -b evidencia-03.png'],
                hint='El comando se llama como el algoritmo seguido de "sum", y recibe el nombre del archivo.',
                config={'output': f'{HUELLA}  evidencia-03.png'},
            )),
        mc('La huella que calculaste coincide con la de la bitácora. ¿Qué demuestra eso?',
           'Una huella igual demuestra integridad: el archivo no cambió desde que se calculó la primera huella. No dice quién lo tomó ni si la falla sigue abierta.',
           'Que el archivo no cambió desde entonces',
           'Que la falla sigue sin corregirse',
           'Quién tomó la captura y con qué equipo',
           'Que el archivo no tiene ningún virus',
           correct_at=2),
        mc('¿Por qué ya no se recomienda MD5 para las huellas de las evidencias?',
           'En MD5 (y en SHA-1) se pueden fabricar colisiones: dos archivos distintos con la misma huella. SHA-256 no tiene ese problema conocido.',
           'Se pueden fabricar dos archivos con la misma',
           'Porque genera huellas demasiado largas',
           'Porque solo funciona en Windows',
           'Porque cambia cada vez que se calcula',
           correct_at=3),
        mc('¿Dónde guardas las evidencias mientras dura el trabajo?',
           'Cifradas y en el equipo de trabajo asignado, con acceso solo para quien las necesita. La nube personal o el chat las sacan de tu control.',
           'Cifradas, en el equipo de trabajo asignado',
           'En tu nube personal, para tener un respaldo',
           'En el chat del equipo, para compartirlas',
           'En una memoria USB que llevas contigo',
           correct_at=0),
        act('Encuentra en la bitácora la acción que se salió del alcance.',
            'A las 14:52 se probó con curl el checkout de rutseg-campus.pagosfacil.example, el servidor de la pasarela de pagos, que está excluido. Esa línea hay que explicarla y avisarla de inmediato.',
            Activity(
                type='log',
                title='Revisa la bitácora',
                instructions='Este es un día de la bitácora de un compañero. El alcance es `inscripciones.campus.rutseg.lab` y `10.20.30.15`, de 8:00 a 18:00. Filtra por destino y escribe la **hora** de la acción que se salió del alcance.',
                success='Correcto: a las 14:52 se probó el servidor de la pasarela de pagos, que es de un tercero. Hay que avisarle a Andrea hoy mismo.',
                hint='Todas las horas están dentro de la ventana. Mira la columna Destino: ¿cuál no es del Campus?',
                config={
                    'columns': ['Hora (UTC−5)', 'Origen', 'Destino', 'Herramienta', 'Acción'],
                    'rows': [
                        ['08:05', '10.0.5.23', '10.20.30.15', 'nmap', 'Escaneo de los puertos 80 y 443'],
                        ['09:12', '10.0.5.23', 'inscripciones.campus.rutseg.lab', 'navegador', 'Revisión del formulario de inscripción'],
                        ['10:47', '10.0.5.23', 'inscripciones.campus.rutseg.lab', 'Burp Suite', 'Prueba de control de acceso en /api/aspirantes'],
                        ['11:30', '10.0.5.23', 'inscripciones.campus.rutseg.lab', 'Burp Suite', 'Hallazgo 3 confirmado; captura evidencia-03.png'],
                        ['14:52', '10.0.5.23', 'rutseg-campus.pagosfacil.example', 'curl', 'Prueba de parámetros del checkout'],
                        ['16:20', '10.0.5.23', '10.20.30.15', 'nmap', 'Verificación de servicios tras el cambio'],
                    ],
                    'answerLabel': 'Hora de la acción fuera del alcance',
                },
                solution={'answer': '14:52', 'accept': ['14:52:00', '2:52', '2:52 pm', '14.52'], 'mode': 'ci'},
            )),
    ],
)

MODULO_2 = Module(
    slug='autorizacion-y-alcance',
    title='Autorización y alcance',
    description='Quién puede autorizar una prueba y qué debe decir la carta, cómo comprobar de quién es cada activo (incluida la nube) y cómo llevar la bitácora y proteger las evidencias.',
    labs=[CARTA, ALCANCE, EVIDENCIAS],
)
