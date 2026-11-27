from rutseg_content import Lab, Module, Activity, mc, act
from paquetes import pkt, tcp_layer, ip_layer

# ═════════════════════════════════════════════════════════════════════════════
# Redes y criptografía — Módulo 2: Análisis de tráfico
# ═════════════════════════════════════════════════════════════════════════════

EST, SRV = '10.10.10.23', '10.10.10.80'

CAPTURA_LOGIN = [
    pkt(1, '0.000000', EST, '10.10.10.53', 'DNS', 79, 'Standard query 0x21aa A notas.rutseg.lab', sport=50311, dport=53),
    pkt(2, '0.003180', '10.10.10.53', EST, 'DNS', 95, 'Standard query response 0x21aa A notas.rutseg.lab A 10.10.10.80', sport=53, dport=50311),
    pkt(3, '0.004020', EST, SRV, 'TCP', 74, '51022 → 80 [SYN] Seq=0', sport=51022, dport=80, layers=[ip_layer(EST, SRV), tcp_layer(51022, 80, 'SYN')]),
    pkt(4, '0.004410', SRV, EST, 'TCP', 74, '80 → 51022 [SYN, ACK] Seq=0 Ack=1', sport=80, dport=51022, layers=[ip_layer(SRV, EST), tcp_layer(80, 51022, 'SYN, ACK', ack='1')]),
    pkt(5, '0.004470', EST, SRV, 'TCP', 66, '51022 → 80 [ACK] Seq=1 Ack=1', sport=51022, dport=80, layers=[ip_layer(EST, SRV), tcp_layer(51022, 80, 'ACK', seq='1', ack='1')]),
    pkt(6, '0.005112', EST, SRV, 'HTTP', 412, 'GET /login HTTP/1.1', sport=51022, dport=80,
        layers=[ip_layer(EST, SRV), tcp_layer(51022, 80, 'PSH, ACK', seq='1', ack='1'),
                ('Hypertext Transfer Protocol', [('Método', 'GET'), ('Ruta', '/login'), ('Host', 'notas.rutseg.lab')])],
        payload='GET /login HTTP/1.1\\r\\nHost: notas.rutseg.lab\\r\\nUser-Agent: Mozilla/5.0\\r\\n\\r\\n'),
    pkt(7, '0.009880', SRV, EST, 'HTTP', 1514, 'HTTP/1.1 200 OK  (text/html)', sport=80, dport=51022),
    pkt(8, '4.218760', EST, SRV, 'HTTP', 538, 'POST /login HTTP/1.1  (application/x-www-form-urlencoded)', sport=51022, dport=80,
        layers=[ip_layer(EST, SRV), tcp_layer(51022, 80, 'PSH, ACK', seq='347', ack='1449'),
                ('Hypertext Transfer Protocol', [('Método', 'POST'), ('Ruta', '/login'), ('Host', 'notas.rutseg.lab'),
                                                 ('Content-Type', 'application/x-www-form-urlencoded'), ('Content-Length', '40')]),
                ('HTML Form URL Encoded', [('usuario', 'dbarrera'), ('clave', 'Tunja%232026')])],
        payload='POST /login HTTP/1.1\\r\\nHost: notas.rutseg.lab\\r\\nContent-Type: application/x-www-form-urlencoded\\r\\n'
                'Content-Length: 40\\r\\n\\r\\nusuario=dbarrera&clave=Tunja%232026'),
    pkt(9, '4.230115', SRV, EST, 'HTTP', 389, 'HTTP/1.1 302 Found  (Location: /inicio)', sport=80, dport=51022),
    pkt(10, '5.001200', EST, '10.10.10.1', 'TLS', 583, 'Client Hello (SNI=campus.rutseg.lab)', sport=51030, dport=443),
    pkt(11, '5.004415', '10.10.10.1', EST, 'TLS', 1424, 'Server Hello, Change Cipher Spec, Application Data', sport=443, dport=51030),
    pkt(12, '5.020771', EST, '10.10.10.1', 'TLS', 612, 'Application Data', sport=51030, dport=443,
        layers=[('Transport Layer Security', [('Tipo', 'Application Data'), ('Contenido', '(cifrado — no se puede leer)')])]),
]

TCPDUMP_SALIDA = '''tcpdump: listening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes
^C
1248 packets captured
1251 packets received by filter
0 packets dropped by kernel'''

WIRESHARK = Lab(
    slug='wireshark-tcpdump',
    title='Capturar y leer tráfico: tcpdump y Wireshark',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás capturar tráfico con `tcpdump`, distinguir filtros de captura de filtros de visualización y encontrar en una captura lo que nunca debió viajar sin cifrar.

## Para qué se captura tráfico

- Encontrar datos sensibles que viajan **en claro** (contraseñas, cookies, documentos).
- Ver con qué servidores habla un equipo infectado.
- Depurar problemas de red y entender protocolos.

Capturar el tráfico de otras personas sin autorización es **interceptación de datos** (Ley 1273, art. 269C). En una auditoría se hace solo en las redes y equipos que el alcance permite.

## Cada paquete es un sobre dentro de otro

Wireshark abre las capas una por una:

| Capa | Qué trae | Ejemplo |
|---|---|---|
| Enlace (Ethernet) | Direcciones MAC | `08:00:27:c3:66:01` |
| Red (IP) | Direcciones IP | `10.10.10.23 → 10.10.10.80` |
| Transporte (TCP/UDP) | Puertos y banderas | `51022 → 80 [PSH, ACK]` |
| Aplicación | Lo que dijo el programa | `POST /login` y el formulario |

Si la aplicación usa TLS, la última capa aparece como *Application Data*: cifrada, ilegible.

## tcpdump: capturar desde la terminal

```bash
tcpdump -i eth0 -w captura.pcap          # captura todo y lo guarda para Wireshark
tcpdump -i eth0 port 80                  # solo lo que va o viene del puerto 80
tcpdump -i eth0 -A host 10.10.10.80      # muestra el contenido en texto
```

## Dos tipos de filtro

- **Filtro de captura** (sintaxis BPF, el de `tcpdump`): decide qué se guarda. Ejemplo: `port 80 and host 10.10.10.80`.
- **Filtro de visualización** (el de Wireshark): decide qué se muestra de lo ya capturado. Ejemplos: `http`, `ip.addr == 10.10.10.80`, `tcp.port == 21`, `frame contains "clave"`.

Se escriben distinto: `port 80` es de captura, `tcp.port == 80` es de visualización.

## 🧪 Pruébalo tú

1. Captura el tráfico de `eth0` y guárdalo en `captura.pcap`.
2. Abre una captura del portal de notas y encuentra la contraseña que viajó sin cifrar.

## Idea clave

Lo que viaja sin TLS **lo puede leer cualquiera en el camino**. Capturar enseña rápido por qué todo login debe ir por HTTPS.
''',
    questions=[
        mc('¿Qué hace el comando tcpdump -i eth0 -w captura.pcap?',
           '-i elige la interfaz y -w guarda los paquetes en un archivo pcap, que después se puede abrir en Wireshark.',
           'Captura en eth0 y guarda los paquetes en captura.pcap',
           'Muestra en pantalla solo el tráfico web de eth0',
           'Bloquea el tráfico de eth0 y lo registra en un log',
           'Abre captura.pcap y lo filtra por la interfaz eth0',
           correct_at=0),
        mc('¿Cuál de estos es un filtro de visualización de Wireshark (y no de captura)?',
           'tcp.port == 80 usa la sintaxis de Wireshark para mostrar paquetes ya capturados. port 80 y host x son filtros BPF de captura.',
           'tcp.port == 80', 'port 80', 'host 10.10.10.80', 'src net 10.10.10.0/24', correct_at=1),
        mc('En una captura, el tráfico a campus.rutseg.lab aparece como "Application Data". ¿Por qué no se lee el contenido?',
           'Va por TLS: después del saludo, el contenido de la aplicación está cifrado y Wireshark solo ve registros cifrados.',
           'Porque viaja cifrado con TLS',
           'Porque Wireshark no entiende HTTP',
           'Porque el paquete llegó incompleto',
           'Porque se capturó con el filtro equivocado',
           correct_at=2),
        mc('Un compañero quiere capturar la wifi del salón "para ver qué páginas visitan". ¿Qué le dices?',
           'Capturar el tráfico de otros sin autorización encaja en la interceptación de datos informáticos (art. 269C de la Ley 1273). Solo se hace dentro de un alcance autorizado.',
           'Que sería interceptación de datos sin autorización',
           'Que solo es ilegal si guarda la captura en un archivo',
           'Que está bien mientras no use la información',
           'Que basta con avisar a los compañeros después',
           correct_at=0),
        mc('¿En qué capa de una captura ves las direcciones MAC?',
           'Las MAC están en la capa de enlace (Ethernet), el sobre más externo del paquete.',
           'En la capa de enlace (Ethernet)',
           'En la capa de red (IP)',
           'En la capa de transporte (TCP)',
           'En la capa de aplicación (HTTP)',
           correct_at=3),
        act('Captura el tráfico de la interfaz eth0 y guárdalo en captura.pcap.',
            'tcpdump -i eth0 -w captura.pcap captura todos los paquetes de eth0 y los guarda en un archivo que se abre luego en Wireshark.',
            Activity(
                type='terminal',
                title='Grabar el tráfico',
                instructions=(
                    '## Escenario\n\n'
                    'Estás en el equipo de pruebas del laboratorio, autorizado para capturar el tráfico del segmento.\n\n'
                    '## Tu tarea\n\n'
                    'Captura el tráfico de la interfaz `eth0` y guárdalo en el archivo `captura.pcap`.'
                ),
                expected='tcpdump -i eth0 -w captura.pcap',
                accepted=['sudo tcpdump -i eth0 -w captura.pcap', 'tcpdump -w captura.pcap -i eth0', 'sudo tcpdump -w captura.pcap -i eth0',
                          'tcpdump -i eth0 -w ./captura.pcap', 'tcpdump -nn -i eth0 -w captura.pcap', 'tcpdump -i eth0 -nn -w captura.pcap'],
                hint='Necesitas dos opciones: -i para la interfaz y -w para el archivo.',
                success='Captura guardada. Ahora toca abrirla y leerla.',
                config={'output': TCPDUMP_SALIDA},
            )),
        act('¿Qué contraseña viajó sin cifrar en la captura?',
            'El POST a /login fue por HTTP en el puerto 80. El formulario trae clave=Tunja%232026, que decodificado es Tunja#2026 (%23 es el carácter #).',
            Activity(
                type='packets',
                title='Una contraseña en claro',
                instructions=(
                    'Esta es una captura del equipo `10.10.10.23` mientras inicia sesión en el portal de notas. '
                    'Filtra con `http` o con `frame contains "clave"` y abre el paquete del formulario.\n\n'
                    'Escribe la **contraseña** tal como la escribió el usuario (recuerda que en un formulario `%23` es `#`).'
                ),
                success='Ahí está: Tunja#2026. El portal de notas necesita HTTPS ya, y ese usuario debe cambiar su contraseña.',
                hint='El login es la petición POST. Mira la capa "HTML Form URL Encoded".',
                config={'packets': CAPTURA_LOGIN, 'answerLabel': 'Contraseña capturada'},
                solution={'answer': 'Tunja#2026', 'accept': ['Tunja%232026'], 'mode': 'exact'},
            )),
    ],
)

GW, GW_MAC = '10.10.10.254', '00:50:56:aa:10:fe'
VIC, VIC_MAC = '10.10.10.23', '00:0c:29:4f:8e:23'
ATK, ATK_MAC = '10.10.10.66', '08:00:27:c3:66:01'
BCAST = 'ff:ff:ff:ff:ff:ff'


def _arp(no, t, src_mac, dst_mac, info, fields):
    return pkt(no, t, src_mac, dst_mac, 'ARP', 42, info, eth_src=src_mac, eth_dst=dst_mac,
               layers=[('Ethernet II', [('Origen', src_mac), ('Destino', dst_mac)]),
                       ('Address Resolution Protocol', fields)])


CAPTURA_ARP = [
    _arp(1, '0.000000', VIC_MAC, BCAST, f'Who has {GW}? Tell {VIC}',
         [('Opcode', 'request (1)'), ('MAC del emisor', VIC_MAC), ('IP del emisor', VIC), ('IP buscada', GW)]),
    _arp(2, '0.000412', GW_MAC, VIC_MAC, f'{GW} is at {GW_MAC}',
         [('Opcode', 'reply (2)'), ('MAC del emisor', GW_MAC), ('IP del emisor', GW), ('IP destino', VIC)]),
    pkt(3, '0.000900', VIC, '142.250.78.4', 'TLS', 583, 'Client Hello (SNI=www.google.com)', sport=51100, dport=443, eth_src=VIC_MAC, eth_dst=GW_MAC),
    _arp(4, '12.004101', ATK_MAC, VIC_MAC, f'{GW} is at {ATK_MAC}',
         [('Opcode', 'reply (2)'), ('MAC del emisor', ATK_MAC), ('IP del emisor', GW), ('IP destino', VIC),
          ('Aviso del analizador', f'duplicate use of {GW} detected! (también en {GW_MAC})')]),
    _arp(5, '12.004377', ATK_MAC, GW_MAC, f'{VIC} is at {ATK_MAC}',
         [('Opcode', 'reply (2)'), ('MAC del emisor', ATK_MAC), ('IP del emisor', VIC), ('IP destino', GW)]),
    _arp(6, '14.005002', ATK_MAC, VIC_MAC, f'{GW} is at {ATK_MAC}',
         [('Opcode', 'reply (2)'), ('MAC del emisor', ATK_MAC), ('IP del emisor', GW), ('IP destino', VIC)]),
    _arp(7, '14.005230', ATK_MAC, GW_MAC, f'{VIC} is at {ATK_MAC}',
         [('Opcode', 'reply (2)'), ('MAC del emisor', ATK_MAC), ('IP del emisor', VIC), ('IP destino', GW)]),
    pkt(8, '15.210450', VIC, '10.10.10.80', 'HTTP', 488, 'POST /login HTTP/1.1', sport=51122, dport=80, eth_src=VIC_MAC, eth_dst=ATK_MAC,
        layers=[('Ethernet II', [('Origen', VIC_MAC), ('Destino', f'{ATK_MAC}  ← ¡va al atacante, no al gateway!')]),
                ip_layer(VIC, '10.10.10.80')]),
    pkt(9, '15.210601', VIC, '10.10.10.80', 'HTTP', 488, 'POST /login HTTP/1.1 (reenviado)', sport=51122, dport=80, eth_src=ATK_MAC, eth_dst=GW_MAC),
    _arp(10, '16.006118', ATK_MAC, VIC_MAC, f'{GW} is at {ATK_MAC}',
         [('Opcode', 'reply (2)'), ('MAC del emisor', ATK_MAC), ('IP del emisor', GW), ('IP destino', VIC)]),
]

ARP = Lab(
    slug='envenenamiento-arp',
    title='ARP spoofing: el atacante en medio de la red local',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por qué ARP se puede engañar, cómo un atacante se pone en medio de dos equipos, cómo se detecta en una captura y qué defensas sirven.

## Qué hace ARP

En una red local los equipos se hablan por **dirección MAC**, no por IP. Cuando `10.10.10.23` quiere salir a internet por el gateway `10.10.10.254`, pregunta a todos:

> ¿Quién tiene `10.10.10.254`? Dímelo a mí, `10.10.10.23`.

El gateway responde con su MAC y la víctima la guarda en su **tabla ARP** (`arp -a`) por un rato.

## La falla: nadie verifica

ARP no tiene autenticación. Cualquier equipo puede enviar respuestas que nadie pidió, y los sistemas las aceptan. Un atacante en la misma red envía:

- A la víctima: "`10.10.10.254` está en **mi** MAC".
- Al gateway: "`10.10.10.23` está en **mi** MAC".

Desde ese momento, el tráfico entre ambos pasa por el atacante. Si activa el reenvío de paquetes, nadie nota el corte: es un **atacante en medio** (*man-in-the-middle*). Lo que no vaya cifrado queda expuesto.

## Cómo se detecta

- En la tabla ARP de la víctima, **dos IP distintas con la misma MAC** (el gateway y el atacante).
- En una captura, **muchas respuestas ARP no solicitadas** y repetidas cada pocos segundos.
- Wireshark avisa: *duplicate use of 10.10.10.254 detected!*
- Herramientas como `arpwatch` alertan cuando cambia la MAC de una IP.

## Cómo se defiende

- **Dynamic ARP Inspection (DAI)** en los switches administrados: descarta respuestas ARP que no coinciden con lo que asignó el DHCP.
- **Entradas ARP estáticas** para el gateway en equipos críticos.
- **Segmentar la red** y controlar quién se conecta (802.1X).
- **Cifrar todo** (HTTPS, SSH, VPN): aunque el atacante esté en medio, no puede leer ni cambiar el contenido sin que salte la advertencia del certificado.

## 🧪 Pruébalo tú

1. Encuentra en la captura la MAC del equipo que está envenenando la red.
2. Clasifica qué medidas detectan o frenan el ataque.

## Idea clave

ARP confía en todo el que responda. **En una red local, cualquiera puede ponerse en medio**: por eso se vigila con DAI y alertas, y por eso todo debe ir cifrado.
''',
    questions=[
        mc('¿Por qué es posible el envenenamiento ARP?',
           'ARP no autentica las respuestas: los equipos aceptan respuestas que no pidieron, aunque digan que una IP está en otra MAC.',
           'Porque ARP acepta respuestas sin verificar quién las envía',
           'Porque ARP viaja cifrado y nadie puede revisarlo',
           'Porque el DNS entrega direcciones MAC falsas',
           'Porque los switches reenvían todo a todos los puertos',
           correct_at=1),
        mc('En la tabla ARP de un equipo, 10.10.10.254 (gateway) y 10.10.10.66 tienen la misma MAC. ¿Qué indica?',
           'Dos IP con la misma MAC, una de ellas el gateway, es la señal clásica de que 10.10.10.66 está suplantando al gateway.',
           'Que 10.10.10.66 probablemente suplanta al gateway',
           'Que el gateway tiene dos tarjetas de red activas',
           'Que el DHCP asignó la misma IP dos veces',
           'Que la tabla ARP está vacía y se debe reiniciar',
           correct_at=0),
        mc('¿Para qué activa el atacante el reenvío de paquetes (ip_forward) durante el ataque?',
           'Con el reenvío, el tráfico que le llega lo pasa al destino real: la víctima no pierde conexión y no nota que hay alguien en medio.',
           'Para que la víctima no pierda conexión y no lo note',
           'Para cifrar el tráfico que pasa por su equipo',
           'Para cambiar su propia dirección MAC',
           'Para que el switch bloquee al gateway real',
           correct_at=2),
        mc('¿Qué control del switch descarta respuestas ARP que no coinciden con lo asignado por DHCP?',
           'Dynamic ARP Inspection (DAI) compara las respuestas ARP con la tabla de asignaciones de DHCP snooping y descarta las falsas.',
           'Dynamic ARP Inspection (DAI)',
           'Spanning Tree Protocol (STP)',
           'Calidad de servicio (QoS)',
           'Agregación de enlaces (LACP)',
           correct_at=0),
        mc('Un atacante logra ponerse en medio, pero la víctima solo usa sitios con HTTPS válido. ¿Qué consigue?',
           'Ve metadatos (con quién habla y cuánto), pero no puede leer ni alterar el contenido sin romper el certificado y disparar la advertencia.',
           'Ver con quién habla, pero no leer el contenido',
           'Leer todas las contraseñas que la víctima escribe',
           'Cambiar las páginas sin que el navegador lo note',
           'Nada, porque HTTPS impide el envenenamiento ARP',
           correct_at=3),
        act('¿Cuál es la MAC del equipo que está envenenando la red?',
            '08:00:27:c3:66:01 envía respuestas ARP no solicitadas diciendo que es el gateway (y que es la víctima ante el gateway), y después el POST de la víctima llega a esa MAC.',
            Activity(
                type='packets',
                title='Encontrar al que está en medio',
                instructions=(
                    'Esta captura es del equipo `10.10.10.23`. Su gateway es `10.10.10.254`. '
                    'Filtra con `arp`, mira quién responde sin que le pregunten y abre los paquetes para ver los avisos del analizador.\n\n'
                    'Escribe la **dirección MAC** del atacante.'
                ),
                success='Correcto: 08:00:27:c3:66:01. Con esa MAC se ubica el puerto del switch donde está conectado.',
                hint='La respuesta legítima del gateway llega una sola vez. Las falsas se repiten cada dos segundos.',
                config={'packets': CAPTURA_ARP, 'answerLabel': 'MAC del atacante'},
                solution={'answer': ATK_MAC, 'accept': [ATK_MAC.upper(), ATK_MAC.replace(':', '-'), ATK_MAC.replace(':', '-').upper()], 'mode': 'ci'},
            )),
        act('Clasifica cada medida según si detecta o frena el ARP spoofing.',
            'DAI, las entradas estáticas, arpwatch y HTTPS en todo detectan o limitan el ataque. Ocultar el SSID o bloquear el ping no impiden que un equipo ya conectado a la red envíe respuestas ARP falsas.',
            Activity(
                type='classify',
                title='¿Sirve contra ARP spoofing?',
                instructions='Eres parte del equipo de redes del Campus. Clasifica cada propuesta.',
                success='Bien. Contra ARP spoofing sirven los controles de la red local y el cifrado de punta a punta.',
                hint='Pregúntate si la medida impide que un equipo ya conectado a la red envíe respuestas ARP falsas, o si las hace inútiles.',
                config={
                    'buckets': [{'id': 'si', 'label': 'Detecta o frena el ataque'}, {'id': 'no', 'label': 'No ayuda contra este ataque'}],
                    'items': [
                        {'id': 'dai', 'text': 'Activar Dynamic ARP Inspection en los switches.'},
                        {'id': 'static', 'text': 'Fijar con una entrada estática la MAC del gateway en los servidores.'},
                        {'id': 'watch', 'text': 'Instalar arpwatch para alertar cuando cambie la MAC de una IP.'},
                        {'id': 'https', 'text': 'Exigir HTTPS y SSH en todos los servicios internos.'},
                        {'id': 'ssid', 'text': 'Ocultar el nombre (SSID) de la red wifi.'},
                        {'id': 'ping', 'text': 'Bloquear el ping (ICMP) en el firewall perimetral.'},
                    ],
                },
                solution={'answers': {'dai': 'si', 'static': 'si', 'watch': 'si', 'https': 'si', 'ssid': 'no', 'ping': 'no'}},
            )),
    ],
)

MODULO_2 = Module(
    slug='analisis-trafico-red',
    title='Análisis de tráfico',
    description='Capturar y leer tráfico con tcpdump y Wireshark, y detectar un ataque de envenenamiento ARP en la red local.',
    labs=[WIRESHARK, ARP],
)
