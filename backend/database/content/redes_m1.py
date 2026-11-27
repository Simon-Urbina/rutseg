from rutseg_content import Lab, Module, Activity, mc, act
from paquetes import pkt, tcp_layer, ip_layer

# ═════════════════════════════════════════════════════════════════════════════
# Redes y criptografía — Módulo 1: Protocolos por dentro
# ═════════════════════════════════════════════════════════════════════════════

ATK, OBJ = '10.10.10.5', '10.10.10.1'


def _syn(no, t, port, sport):
    return pkt(no, t, ATK, OBJ, 'TCP', 58, f'{sport} → {port} [SYN] Seq=0', sport=sport, dport=port,
               layers=[ip_layer(ATK, OBJ), tcp_layer(sport, port, 'SYN')])


def _resp(no, t, port, sport, flags):
    info = f'{port} → {sport} [{flags}] Seq=0 Ack=1'
    return pkt(no, t, OBJ, ATK, 'TCP', 58 if 'SYN' in flags else 54, info, sport=port, dport=sport,
               layers=[ip_layer(OBJ, ATK), tcp_layer(port, sport, flags, ack='1')])


ESCANEO = [
    _syn(1, '0.000000', 21, 40001), _syn(2, '0.000081', 22, 40002), _syn(3, '0.000140', 23, 40003),
    _syn(4, '0.000197', 80, 40004), _syn(5, '0.000255', 3306, 40005),
    _resp(6, '0.000911', 21, 40001, 'RST, ACK'),
    _resp(7, '0.001022', 22, 40002, 'SYN, ACK'),
    pkt(8, '0.001030', ATK, OBJ, 'TCP', 54, '40002 → 22 [RST] Seq=1', sport=40002, dport=22,
        layers=[ip_layer(ATK, OBJ), tcp_layer(40002, 22, 'RST', seq='1')]),
    _resp(9, '0.001103', 23, 40003, 'RST, ACK'),
    _resp(10, '0.001240', 80, 40004, 'SYN, ACK'),
    pkt(11, '0.001248', ATK, OBJ, 'TCP', 54, '40004 → 80 [RST] Seq=1', sport=40004, dport=80,
        layers=[ip_layer(ATK, OBJ), tcp_layer(40004, 80, 'RST', seq='1')]),
    pkt(12, '1.002113', ATK, OBJ, 'TCP', 58, '40005 → 3306 [SYN] Seq=0 (retransmisión)', sport=40005, dport=3306,
        layers=[ip_layer(ATK, OBJ), tcp_layer(40005, 3306, 'SYN')]),
]

TCP = Lab(
    slug='tcp-saludo-y-escaneo',
    title='TCP por dentro: el saludo de tres pasos y los escaneos',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás leer las banderas de TCP, explicar el saludo de tres pasos y deducir, con solo mirar los paquetes, si un puerto está abierto, cerrado o filtrado.

## El encabezado que importa

Cada segmento TCP lleva puertos de origen y destino, números de secuencia y unas **banderas** que dicen qué está pasando:

| Bandera | Significa |
|---|---|
| `SYN` | Quiero abrir una conexión |
| `ACK` | Confirmo lo que recibí |
| `FIN` | Terminé de enviar, cierro con calma |
| `RST` | Corto ya: no hay conexión o algo salió mal |
| `PSH` | Entrega los datos a la aplicación sin esperar |

## El saludo de tres pasos

Antes de enviar un solo byte de HTTP, cliente y servidor se ponen de acuerdo:

1. Cliente → servidor: `SYN` (con su número de secuencia inicial).
2. Servidor → cliente: `SYN, ACK` (acepta y propone el suyo).
3. Cliente → servidor: `ACK`. La conexión queda **establecida**.

Para cerrar se usa `FIN` y `ACK` de cada lado, o un `RST` si hay que cortar de golpe.

## Por qué esto sirve para escanear

Un escaneo SYN (`nmap -sS`) aprovecha el saludo sin completarlo. Envía un `SYN` a cada puerto y mira la respuesta:

| Respuesta del objetivo | Conclusión |
|---|---|
| `SYN, ACK` | **Abierto**: un servicio aceptó. El escáner responde `RST` y no termina el saludo |
| `RST, ACK` | **Cerrado**: el equipo existe, pero nada escucha ahí |
| Nada (y retransmisiones) | **Filtrado**: un firewall descartó el paquete |

Por eso se le llama escaneo "medio abierto": nunca se establece la conexión, aunque los firewalls y sistemas de detección modernos lo registran igual.

## Qué ve el defensor

Desde el lado del servidor, un escaneo se reconoce porque **una sola IP** toca **muchos puertos** en muy poco tiempo, casi todos con `SYN` y sin conexiones completas. Un IDS como Suricata o las alertas del firewall detectan ese patrón.

## 🧪 Pruébalo tú

Abre la captura de un escaneo SYN contra `10.10.10.1` y averigua el estado de cada puerto.

## Idea clave

Las banderas cuentan la historia: **`SYN, ACK` es abierto, `RST` es cerrado y el silencio es filtrado**. Eso es todo lo que hace Nmap por debajo.
''',
    questions=[
        mc('¿Cuál es el orden correcto del saludo de tres pasos de TCP?',
           'El cliente pide abrir con SYN, el servidor acepta con SYN, ACK y el cliente confirma con ACK.',
           'SYN → SYN, ACK → ACK',
           'SYN → ACK → FIN',
           'ACK → SYN → SYN, ACK',
           'SYN → RST → ACK',
           correct_at=1),
        mc('En un escaneo SYN, el puerto 23 responde con RST, ACK. ¿Qué concluyes?',
           'RST, ACK significa que el equipo recibió el SYN pero no hay ningún servicio escuchando en ese puerto: está cerrado.',
           'Que está cerrado: el equipo responde, pero no hay servicio',
           'Que está abierto y aceptó la conexión del escáner',
           'Que está filtrado por un firewall intermedio',
           'Que el equipo está apagado o no existe en la red',
           correct_at=0),
        mc('Un puerto no responde nada y el escáner tiene que retransmitir el SYN. ¿Qué estado le asigna Nmap?',
           'La ausencia de respuesta suele significar que un firewall descartó el paquete en silencio: Nmap lo marca como filtered.',
           'Filtrado', 'Cerrado', 'Abierto', 'Establecido', correct_at=0),
        mc('¿Por qué al escaneo SYN se le llama "medio abierto"?',
           'El escáner recibe el SYN, ACK pero responde con RST en vez de ACK, así que la conexión nunca llega a establecerse.',
           'Porque no completa el saludo: corta con RST tras el SYN, ACK',
           'Porque solo revisa la mitad de los 65535 puertos',
           'Porque solo funciona con puertos que están abiertos',
           'Porque envía la mitad de los paquetes cifrados',
           correct_at=2),
        mc('Desde el servidor, ¿qué patrón delata un escaneo de puertos?',
           'Una misma IP enviando SYN a muchos puertos en segundos, sin conexiones completas, es la firma típica de un escaneo.',
           'Una IP que envía SYN a muchos puertos en pocos segundos',
           'Muchas IP distintas que piden la página de inicio',
           'Conexiones largas a un solo puerto que transfieren datos',
           'Paquetes con la bandera FIN al terminar cada descarga',
           correct_at=3),
        act('¿Qué puerto quedó filtrado en el escaneo?',
            'El 3306 nunca respondió y el escáner tuvo que retransmitir el SYN: un firewall lo está descartando. 22 y 80 están abiertos (SYN, ACK); 21 y 23, cerrados (RST, ACK).',
            Activity(
                type='packets',
                title='Leer un escaneo SYN',
                instructions=(
                    'Esta es la captura de un escaneo SYN autorizado desde `10.10.10.5` contra `10.10.10.1`. '
                    'Filtra con `tcp` o por puerto (por ejemplo `tcp.port == 22`) y abre los paquetes para ver sus banderas.\n\n'
                    'Escribe el **puerto que quedó filtrado**.'
                ),
                success='Exacto: el 3306 no respondió. En el reporte iría como "filtrado", distinto de los cerrados 21 y 23.',
                hint='Busca el puerto al que se le envió SYN y que nunca devolvió SYN, ACK ni RST.',
                config={'packets': ESCANEO, 'answerLabel': 'Puerto filtrado'},
                solution={'answer': '3306', 'accept': ['3306/tcp'], 'mode': 'ci'},
            )),
    ],
)

DNS_CAPTURA = [
    pkt(1, '0.000', '10.10.10.23', '10.10.10.53', 'DNS', 78, 'Standard query 0x1a2b A campus.rutseg.lab', sport=53001, dport=53),
    pkt(2, '0.004', '10.10.10.53', '10.10.10.23', 'DNS', 94, 'Standard query response 0x1a2b A campus.rutseg.lab A 10.10.10.1', sport=53, dport=53001),
    pkt(3, '2.110', '10.10.10.23', '10.10.10.53', 'DNS', 81, 'Standard query 0x3c4d A correo.rutseg.lab', sport=53002, dport=53),
    pkt(4, '2.113', '10.10.10.53', '10.10.10.23', 'DNS', 97, 'Standard query response 0x3c4d A correo.rutseg.lab A 10.10.10.25', sport=53, dport=53002),
    pkt(5, '5.402', '10.10.10.41', '10.10.10.53', 'DNS', 121, 'Standard query 0x7e01 TXT 4d5a90000300000004000000ffff.sync-cdn-update.net', sport=53110, dport=53,
        layers=[('Domain Name System (consulta)', [('Nombre', '4d5a90000300000004000000ffff.sync-cdn-update.net'), ('Tipo', 'TXT'), ('Longitud del nombre', '49')])]),
    pkt(6, '5.461', '10.10.10.41', '10.10.10.53', 'DNS', 121, 'Standard query 0x7e02 TXT b80000000000000040000000000.sync-cdn-update.net', sport=53111, dport=53),
    pkt(7, '5.519', '10.10.10.41', '10.10.10.53', 'DNS', 121, 'Standard query 0x7e03 TXT 0000000000000000000000000080.sync-cdn-update.net', sport=53112, dport=53),
    pkt(8, '6.020', '10.10.10.23', '10.10.10.53', 'DNS', 80, 'Standard query 0x5f10 AAAA www.google.com', sport=53003, dport=53),
    pkt(9, '6.031', '10.10.10.53', '10.10.10.23', 'DNS', 108, 'Standard query response 0x5f10 AAAA www.google.com AAAA 2800:3f0:4005:80e::2004', sport=53, dport=53003),
    pkt(10, '6.577', '10.10.10.41', '10.10.10.53', 'DNS', 121, 'Standard query 0x7e04 TXT 0e1fba0e00b409cd21b8014ccd21.sync-cdn-update.net', sport=53113, dport=53),
    pkt(11, '6.630', '10.10.10.41', '10.10.10.53', 'DNS', 121, 'Standard query 0x7e05 TXT 5468697320707267726160206361.sync-cdn-update.net', sport=53114, dport=53),
]

DIG_SALIDA = ''';; QUESTION SECTION:
;campus.rutseg.lab.             IN      MX

;; ANSWER SECTION:
campus.rutseg.lab.      3600    IN      MX      10 correo.rutseg.lab.

;; ADDITIONAL SECTION:
correo.rutseg.lab.      3600    IN      A       10.10.10.25

;; Query time: 4 msec
;; SERVER: 10.10.10.53#53(10.10.10.53) (UDP)'''

DNS = Lab(
    slug='dns-por-dentro',
    title='DNS por dentro: registros, resolución y ataques',
    content=r'''
## Objetivo

Al terminar sabrás qué registros guarda el DNS, cómo se resuelve un nombre paso a paso, cómo se ataca y cómo un analista detecta que alguien lo usa para sacar datos.

## Los registros más comunes

| Registro | Guarda | Ejemplo |
|---|---|---|
| `A` / `AAAA` | Dirección IPv4 / IPv6 | `campus.rutseg.lab → 10.10.10.1` |
| `CNAME` | Un alias hacia otro nombre | `www → campus.rutseg.lab` |
| `MX` | El servidor de correo del dominio | `10 correo.rutseg.lab` |
| `TXT` | Texto libre: SPF, verificaciones | `v=spf1 ip4:10.10.10.25 -all` |
| `NS` | Qué servidores mandan sobre el dominio | `ns1.rutseg.lab` |

## Cómo se resuelve un nombre

1. Tu equipo le pregunta al **resolvedor** de la red (por ejemplo `10.10.10.53`).
2. Si no lo tiene en caché, el resolvedor pregunta a un **servidor raíz**, que lo manda al servidor de `.lab`.
3. El de `.lab` lo manda al **servidor autoritativo** de `rutseg.lab`, que da la respuesta.
4. El resolvedor la guarda en caché el tiempo que diga el **TTL** y te la entrega.

Con `dig` puedes hacer la consulta tú mismo: `dig campus.rutseg.lab A`, `dig rutseg.lab MX` o `dig +short campus.rutseg.lab`.

## Cómo se ataca

- **Suplantación y envenenamiento de caché:** el DNS clásico viaja por UDP sin firma. Si un atacante logra que el resolvedor acepte una respuesta falsa, todos los que usen ese resolvedor van a la IP equivocada mientras dure el TTL.
- **Dominios parecidos:** `rutseg-lab.co` o `rutsseg.lab` para engañar a quien escribe rápido.
- **Túneles DNS:** un programa malicioso esconde datos en los nombres que consulta (`<datos-en-hex>.dominio-del-atacante.net`). Como casi ninguna red bloquea el DNS, la información sale sin pasar por el proxy.

## Cómo se defiende

- **DNSSEC** firma las respuestas: el resolvedor puede comprobar que no fueron alteradas.
- **DNS sobre HTTPS o TLS** (DoH, DoT) cifra las consultas entre tu equipo y el resolvedor.
- **Vigilar el DNS:** nombres muy largos y aleatorios, muchas consultas `TXT` a un mismo dominio desconocido o un volumen raro desde un solo equipo son señales de túnel.

## 🧪 Pruébalo tú

1. Consulta con `dig` el servidor de correo de `campus.rutseg.lab`.
2. Revisa una captura de DNS y encuentra el dominio que se está usando para sacar datos.

## Idea clave

El DNS es la guía telefónica de la red y **casi nadie lo vigila**. Por eso se envenena, se suplanta y se usa como túnel: conocer sus registros es el primer paso para leerlo con ojo de analista.
''',
    questions=[
        mc('¿Qué registro DNS indica el servidor de correo de un dominio?',
           'El registro MX (mail exchanger) apunta al servidor que recibe el correo del dominio, con una prioridad.',
           'MX', 'CNAME', 'AAAA', 'NS', correct_at=1),
        mc('¿Qué hace el TTL de una respuesta DNS?',
           'El TTL dice cuántos segundos puede guardarse la respuesta en caché antes de volver a preguntar.',
           'Dice cuánto tiempo se puede guardar en caché',
           'Cifra la respuesta durante el tiempo indicado',
           'Limita cuántos saltos puede dar el paquete',
           'Marca la prioridad entre varios servidores',
           correct_at=0),
        mc('Un atacante logra que el resolvedor de la empresa guarde una IP falsa para el portal de nómina. ¿Qué ataque es?',
           'Es envenenamiento de caché DNS: el resolvedor entrega la IP falsa a todos los que pregunten hasta que venza el TTL.',
           'Envenenamiento de caché DNS',
           'Túnel DNS para sacar datos',
           'Escaneo SYN de puertos',
           'Suplantación de ARP en la red',
           correct_at=2),
        mc('¿Qué protege DNSSEC?',
           'DNSSEC firma las respuestas para que se pueda comprobar que vienen del servidor autoritativo y no fueron alteradas. No las cifra.',
           'La autenticidad de las respuestas mediante firmas',
           'La privacidad de las consultas cifrándolas',
           'El servidor DNS frente a ataques de denegación',
           'Los nombres de dominio frente a dominios parecidos',
           correct_at=0),
        mc('Un equipo hace cientos de consultas TXT a nombres como 4d5a9000….sync-cdn-update.net. ¿Qué sospechas?',
           'Subdominios largos con aspecto de datos codificados, muchas consultas TXT y un dominio desconocido son la firma de un túnel DNS para sacar información.',
           'Un túnel DNS que está sacando datos de la red',
           'Una actualización normal del sistema operativo',
           'Un error de configuración del resolvedor local',
           'Un ataque de envenenamiento contra ese equipo',
           correct_at=3),
        act('Consulta con dig el servidor de correo de campus.rutseg.lab.',
            'dig campus.rutseg.lab MX pide el registro MX. La respuesta apunta a correo.rutseg.lab con prioridad 10.',
            Activity(
                type='terminal',
                title='Preguntarle al DNS',
                instructions=(
                    '## Tu tarea\n\n'
                    'Usa `dig` para consultar el registro **MX** del dominio `campus.rutseg.lab`.'
                ),
                expected='dig campus.rutseg.lab MX',
                accepted=['dig MX campus.rutseg.lab', 'dig -t MX campus.rutseg.lab', 'dig campus.rutseg.lab -t MX',
                          'dig campus.rutseg.lab mx', 'dig mx campus.rutseg.lab', 'dig @10.10.10.53 campus.rutseg.lab MX',
                          'dig campus.rutseg.lab MX +short', 'dig +short campus.rutseg.lab MX', 'dig +short MX campus.rutseg.lab'],
                hint='La forma es: dig <dominio> <tipo de registro>.',
                success='El correo del Campus lo recibe correo.rutseg.lab (10.10.10.25), con prioridad 10.',
                config={'output': DIG_SALIDA},
            )),
        act('¿Qué dominio se está usando como túnel para sacar datos?',
            'sync-cdn-update.net recibe consultas TXT con subdominios larguísimos en hexadecimal, todas desde 10.10.10.41. Es un túnel DNS.',
            Activity(
                type='packets',
                title='Cazar un túnel DNS',
                instructions=(
                    'Esta es una captura del tráfico DNS del Campus. La mayoría son consultas normales. '
                    'Filtra con `dns`, mira los nombres que se consultan y fíjate en quién pregunta.\n\n'
                    'Escribe el **dominio** (sin los subdominios) que está recibiendo los datos.'
                ),
                success='Correcto: sync-cdn-update.net. El siguiente paso sería aislar 10.10.10.41 y bloquear ese dominio.',
                hint='Busca nombres muy largos que parezcan datos codificados. ¿A qué dominio terminan todos?',
                config={'packets': DNS_CAPTURA, 'answerLabel': 'Dominio del túnel'},
                solution={'answer': 'sync-cdn-update.net', 'accept': ['sync-cdn-update.net.', '*.sync-cdn-update.net'], 'mode': 'ci'},
            )),
    ],
)

TLS = Lab(
    slug='tls-saludo-certificados',
    title='TLS: el saludo y los certificados',
    content=r'''
## Objetivo

Al terminar sabrás qué ocurre en el saludo de TLS 1.3, cómo el navegador decide si confía en un certificado y qué protege TLS y qué no.

## Lo que TLS promete

- **Confidencialidad:** nadie en el camino puede leer los datos.
- **Integridad:** nadie puede cambiarlos sin que se note.
- **Autenticación del servidor:** hablas con `campus.rutseg.lab` de verdad, no con un impostor.

## El saludo de TLS 1.3

1. **ClientHello:** el navegador propone versiones y algoritmos, envía su parte del intercambio de claves y el nombre del sitio que busca (**SNI**).
2. **ServerHello:** el servidor elige algoritmos y envía su parte del intercambio. Desde aquí, todo va cifrado.
3. **Certificado y CertificateVerify:** el servidor muestra su certificado y prueba, con su llave privada, que es el dueño.
4. **Finished** de ambos lados: los dos confirman que vieron el mismo saludo.
5. Empiezan los datos de la aplicación (HTTP) cifrados.

El intercambio de claves es efímero (ECDHE): cada conexión tiene claves nuevas. Eso da **secreto hacia adelante**: aunque mañana roben la llave privada del servidor, no podrán descifrar el tráfico que grabaron hoy.

## La cadena de confianza

El certificado de `campus.rutseg.lab` está firmado por una **autoridad certificadora (CA) intermedia**, que a su vez está firmada por una **CA raíz** que tu sistema ya trae instalada. El navegador revisa:

- Que la cadena llegue a una raíz de confianza.
- Que el nombre del certificado coincida con el sitio.
- Que no esté vencido ni revocado.

Si algo falla, aparece la advertencia roja. **Saltársela es justo lo que necesita un atacante en medio**.

## Lo que TLS no oculta

- La IP del servidor y el volumen de datos.
- El nombre del sitio en el SNI (salvo con ECH, que apenas empieza a usarse).
- Nada protege si el servidor mismo es malicioso o si el equipo del usuario está comprometido.

## 🧪 Pruébalo tú

1. Ordena los pasos del saludo de TLS 1.3.
2. Decide qué advertencias de certificado justifican detenerse.

## Idea clave

TLS cifra, protege la integridad y **autentica al servidor con su certificado**. La advertencia del navegador es la última defensa contra un atacante en medio: no se salta.
''',
    questions=[
        mc('¿En qué mensaje del saludo TLS envía el navegador el nombre del sitio que busca (SNI)?',
           'El SNI va en el ClientHello, el primer mensaje, para que el servidor sepa qué certificado mostrar.',
           'ClientHello', 'ServerHello', 'Finished', 'CertificateVerify', correct_at=0),
        mc('¿Qué significa que TLS 1.3 ofrezca secreto hacia adelante (forward secrecy)?',
           'Con claves efímeras por conexión, robar después la llave privada del servidor no permite descifrar el tráfico grabado antes.',
           'Que robar la llave del servidor no descifra tráfico ya grabado',
           'Que el certificado del servidor nunca se puede vencer',
           'Que el cliente también debe mostrar un certificado',
           'Que las conexiones viejas se reanudan sin cifrado',
           correct_at=1),
        mc('El navegador avisa: "El certificado es para www.otro-sitio.com". ¿Qué está fallando?',
           'El nombre del certificado no coincide con el sitio visitado. Puede ser un error de configuración o un atacante en medio; no se debe continuar.',
           'El nombre del certificado no coincide con el sitio',
           'El certificado del sitio venció hace pocos días',
           'La CA raíz del certificado no está en el sistema',
           'El servidor no soporta la versión 1.3 de TLS',
           correct_at=2),
        mc('Un empleado usa HTTPS en la wifi de un café. ¿Qué puede ver alguien que captura ese tráfico?',
           'Con TLS solo se ven metadatos: IP del servidor, el nombre en el SNI y el volumen. El contenido y las cookies van cifrados.',
           'La IP y el nombre del sitio, pero no el contenido',
           'Las páginas y los formularios que envía',
           'Las cookies de sesión del empleado',
           'Nada: TLS oculta incluso la IP del servidor',
           correct_at=0),
        mc('¿Por qué el navegador confía en el certificado de campus.rutseg.lab?',
           'Porque está firmado por una CA intermedia que a su vez está firmada por una CA raíz que el sistema ya tiene como de confianza.',
           'Porque su cadena de firmas llega a una CA raíz de confianza',
           'Porque el servidor responde con la bandera SYN, ACK',
           'Porque el certificado está cifrado con la llave privada',
           'Porque el dominio tiene un registro MX válido',
           correct_at=3),
        act('Ordena el saludo de TLS 1.3.',
            'ClientHello, ServerHello, certificado y prueba de la llave, Finished, y luego los datos cifrados.',
            Activity(
                type='order',
                title='El saludo de TLS 1.3',
                instructions='Abres `https://campus.rutseg.lab`. Pon en orden lo que pasa una vez abierta la conexión TCP.',
                success='Ese es el saludo. Fíjate que el certificado ya viaja cifrado en TLS 1.3.',
                hint='Primero se proponen y eligen algoritmos; después el servidor se identifica; al final ambos confirman.',
                config={'steps': [
                    {'id': 'ch', 'text': 'ClientHello: versiones, algoritmos, clave efímera y SNI'},
                    {'id': 'sh', 'text': 'ServerHello: el servidor elige algoritmos y envía su clave efímera'},
                    {'id': 'cert', 'text': 'El servidor envía su certificado y prueba que tiene la llave privada'},
                    {'id': 'fin', 'text': 'Ambos envían Finished para confirmar el saludo'},
                    {'id': 'data', 'text': 'El navegador envía la petición HTTP cifrada'},
                ]},
                solution={'order': ['ch', 'sh', 'cert', 'fin', 'data']},
            )),
        act('Decide qué hacer ante cada situación con un certificado.',
            'Nombre que no coincide, CA desconocida en un sitio público o certificado vencido son razones para detenerse. Un certificado válido de una CA reconocida o una CA interna instalada por la empresa en sus equipos son normales.',
            Activity(
                type='classify',
                title='¿Sigo o me detengo?',
                instructions='Estás en la red del Campus y te encuentras estas situaciones. Clasifica cada una.',
                success='Bien. Una advertencia de certificado se investiga; nunca se salta "porque sí".',
                hint='Pregúntate si el navegador puede comprobar quién es el servidor. Si no puede, detente.',
                config={
                    'buckets': [{'id': 'seguir', 'label': 'Normal, puedo seguir'}, {'id': 'parar', 'label': 'Me detengo e informo'}],
                    'items': [
                        {'id': 'a', 'text': 'campus.rutseg.lab muestra un certificado válido emitido por Let\'s Encrypt.'},
                        {'id': 'b', 'text': 'El banco muestra un certificado emitido para "www.bancco-seguro.co".'},
                        {'id': 'c', 'text': 'El portal de notas dice que su certificado venció ayer.'},
                        {'id': 'd', 'text': 'En la wifi del café, gmail.com aparece con un certificado autofirmado.'},
                        {'id': 'e', 'text': 'Un servicio interno usa la CA de la universidad, que TI instaló en tu equipo.'},
                    ],
                },
                solution={'answers': {'a': 'seguir', 'b': 'parar', 'c': 'parar', 'd': 'parar', 'e': 'seguir'}},
            )),
    ],
)

MODULO_1 = Module(
    slug='protocolos-por-dentro',
    title='Protocolos por dentro',
    description='TCP, DNS y TLS más allá de lo básico: banderas y escaneos, registros y túneles DNS, el saludo de TLS y la cadena de confianza.',
    labs=[TCP, DNS, TLS],
)
