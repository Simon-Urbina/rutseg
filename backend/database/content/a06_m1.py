from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A06 · Módulo 1 — Diseño inseguro y modelado de amenazas
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

DISENO = Lab(
    slug='diseno-inseguro-vs-implementacion-insegura',
    title='Diseño inseguro: cuando el plano ya venía mal',
    ethics=True,
    content=r'''
## Objetivo

Al terminar distinguirás un **fallo de diseño** de un **fallo de implementación**, entenderás por qué un diseño inseguro no se arregla programando mejor y reconocerás ejemplos típicos, empezando por las preguntas de seguridad.

## El escenario

El Campus permite recuperar la cuenta respondiendo una pregunta: *¿En qué colegio estudiaste?* El código está muy bien hecho: compara sin distinguir mayúsculas, limita los intentos por minuto y guarda la respuesta hasheada. Y aun así, cualquiera puede entrar a la cuenta de otro.

## Dos tipos de fallo

| | Fallo de implementación | Fallo de diseño |
|---|---|---|
| Qué es | El plan era bueno, el código lo cumplió mal | El plan mismo no protege |
| Ejemplo | Una consulta SQL armada con texto del usuario | Recuperar la cuenta con un dato que es público |
| Cómo se corrige | Arreglando esa línea | Cambiando la funcionalidad |

Un diseño inseguro **no tiene una línea vulnerable**: el control que hacía falta nunca se pensó. Por eso una implementación perfecta de un diseño inseguro sigue siendo insegura.

## Las preguntas de seguridad

El colegio, la ciudad de nacimiento o el nombre de la mascota están en redes sociales, en perfiles públicos o los sabe cualquier conocido. Además, las respuestas tienen pocas opciones posibles. Por eso **NIST SP 800-63B** prohíbe usarlas como mecanismo de autenticación.

El diseño correcto: un enlace de un solo uso al **correo verificado** (o un segundo factor), con vencimiento corto y sin revelar si la cuenta existe.

## Otros diseños inseguros frecuentes

- Confiar en que el **frontend** valida (el precio, el rol, los límites).
- Un flujo de varios pasos que no revisa que el paso anterior se hizo.
- Ningún límite a una acción costosa o abusable (envío de correos, cupones, inscripciones).
- Datos de varias organizaciones en las mismas tablas sin separación pensada desde el inicio.

## Por qué A06

En el OWASP Top 10:2025 el **diseño inseguro** es **A06**. Bajó dos puestos frente a 2021, no porque haya menos, sino porque otras categorías crecieron. Se previene antes de programar: con requisitos de seguridad y **modelado de amenazas** (el siguiente lab).

## 🧪 Pruébalo tú

1. Recupera la cuenta de un estudiante usando solo lo que publica en su perfil (entorno de práctica).
2. Clasifica cada problema: ¿de diseño o de implementación?

## Idea clave

Si el problema desaparece corrigiendo una línea, era de implementación. Si hay que cambiar **cómo funciona** la funcionalidad, era de diseño.
''',
    questions=[
        mc('¿Cuál es la diferencia central entre un fallo de diseño y uno de implementación?',
           'En un fallo de diseño el plan mismo no protege (el control nunca se pensó); en uno de implementación el plan era bueno pero el código lo cumplió mal.',
           'En el de diseño el plan mismo no protege',
           'El de diseño solo afecta a la interfaz gráfica',
           'El de implementación nunca se puede corregir',
           'No hay diferencia: son dos nombres de lo mismo',
           correct_at=0),
        mc('¿Por qué una implementación perfecta no corrige un diseño inseguro?',
           'Porque el código cumple fielmente un plan que no protege. No hay una línea que arreglar: hay que cambiar la funcionalidad.',
           'Porque cumple fielmente un plan que no protege',
           'Porque el código perfecto no existe en la práctica',
           'Porque los compiladores introducen errores',
           'Porque el diseño se borra al desplegar',
           correct_at=2),
        mc('¿Por qué NIST prohíbe las preguntas de seguridad para recuperar cuentas?',
           'Las respuestas suelen ser públicas o fáciles de averiguar (redes sociales, conocidos) y tienen pocas opciones posibles.',
           'Porque sus respuestas son públicas o fáciles de adivinar',
           'Porque ocupan mucho espacio en la base de datos',
           'Porque no se pueden escribir con tildes',
           'Porque obligan a usar HTTPS en el formulario',
           correct_at=1),
        mc('¿Cuál es un diseño adecuado para recuperar una cuenta?',
           'Un enlace de un solo uso, que vence pronto, enviado al correo verificado (o un segundo factor), sin revelar si la cuenta existe.',
           'Un enlace de un solo uso al correo verificado',
           'Una pregunta sobre la ciudad de nacimiento',
           'Mostrar la contraseña actual en pantalla',
           'Pedir el número de documento de identidad',
           correct_at=3),
        mc('¿Por qué el diseño inseguro bajó de puesto en el OWASP Top 10:2025?',
           'Porque otras categorías crecieron más (como la cadena de suministro), no porque el problema haya desaparecido.',
           'Porque otras categorías crecieron más',
           'Porque ya no existen fallos de diseño',
           'Porque se unió con la inyección SQL',
           'Porque los frameworks lo corrigen solos',
           correct_at=0),
        act('Recupera la cuenta de un estudiante usando solo lo que publica en su perfil.',
            'El perfil público de Bruno dice que es egresado del Colegio Boyacá, y esa es la respuesta a su pregunta de seguridad. El código no tiene errores: el diseño confía en un dato que no es secreto.',
            Activity(
                type='http',
                title='La pregunta que todos saben',
                instructions=(
                    'El perfil público de **bruno** en el Campus dice: *"Ingeniero de sistemas en formación. Egresado del Colegio Boyacá, Tunja."*\n\n'
                    'Envía la petición tal como está y luego cambia la `respuesta` por la que corresponde a su pregunta de seguridad.'
                ),
                success='El Campus te dio un enlace para cambiar la clave de bruno. Ninguna línea de código falló: la pregunta de seguridad es un diseño inseguro.',
                hint='La pregunta es "¿En qué colegio estudiaste?". La respuesta está en el perfil.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/recuperar-cuenta',
                    'headers': {'Content-Type': 'application/json'},
                    'body': '{"usuario": "bruno", "respuesta": "no sé"}'}, 'methods': ['POST', 'GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'POST', 'path': '/api/recuperar-cuenta', 'bodyRegex': r'"respuesta"\s*:\s*"[^"]*boyac'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"ok":true,"mensaje":"Respuesta correcta","cambiar_clave":"/cambiar-clave?t=6f1d9a2c"}'},
                         'success': True},
                        {'when': {'method': 'POST', 'path': '/api/recuperar-cuenta'},
                         'response': {'status': 403, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"ok":false,"pregunta":"¿En qué colegio estudiaste?","intentos_restantes":4}'},
                         'feedback': 'Respuesta incorrecta. Mira la pregunta en la respuesta y búscala en el perfil público.'},
                        {'when': {'method': 'GET', 'path': '/api/recuperar-cuenta'},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"pregunta":"¿En qué colegio estudiaste?"}'},
                         'feedback': 'Esa es la pregunta. Ahora envía la respuesta con POST.'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
        act('Clasifica cada problema del Campus: ¿de diseño o de implementación?',
            'Los de implementación se arreglan en una línea (una consulta, una cabecera, un hash). Los de diseño piden cambiar cómo funciona algo: preguntas de seguridad, confiar en el cliente, flujos sin límites.',
            Activity(
                type='classify',
                title='¿Plano o construcción?',
                instructions='Cada tarjeta es un hallazgo de una auditoría del Campus. Decide si es un **fallo de diseño** o de **implementación**.',
                success='Bien. Los de diseño no aparecen en un escáner de código: se encuentran revisando cómo debería funcionar el sistema.',
                hint='Pregúntate: ¿se arregla cambiando una línea, o hay que cambiar la funcionalidad?',
                config={'buckets': [
                    {'id': 'diseno', 'label': 'Fallo de diseño'},
                    {'id': 'impl', 'label': 'Fallo de implementación'},
                ], 'items': [
                    {'id': 'a', 'text': 'La cuenta se recupera respondiendo en qué colegio estudiaste'},
                    {'id': 'b', 'text': 'El buscador arma la consulta SQL con un f-string'},
                    {'id': 'c', 'text': 'El precio del certificado impreso lo envía el navegador y el servidor lo cobra tal cual'},
                    {'id': 'd', 'text': 'Las contraseñas se guardan con MD5'},
                    {'id': 'e', 'text': 'Cualquiera puede pedir mil códigos de inscripción gratis por minuto: nadie definió un límite'},
                    {'id': 'f', 'text': 'Falta la cabecera HttpOnly en la cookie de sesión'},
                ]},
                solution={'answers': {'a': 'diseno', 'b': 'impl', 'c': 'diseno', 'd': 'impl', 'e': 'diseno', 'f': 'impl'}},
            )),
    ],
)

STRIDE = Lab(
    slug='modelado-de-amenazas-stride',
    title='Modelado de amenazas con STRIDE',
    content=r'''
## Objetivo

Al terminar sabrás hacer un modelado de amenazas sencillo: dibujar el flujo de datos, marcar los **límites de confianza**, buscar amenazas con **STRIDE** y decidir qué hacer con cada una.

## El escenario

El Campus va a lanzar los **certificados verificables**: cualquier empresa podrá entrar a una URL y comprobar que un certificado es real. Antes de programar, el equipo se reúne una hora a modelar las amenazas.

## Las cuatro preguntas

El modelado de amenazas se resume en cuatro preguntas (Adam Shostack):

1. **¿En qué estamos trabajando?** Un diagrama de flujo de datos: quién usa el sistema, qué componentes hay, por dónde viajan los datos y dónde se guardan.
2. **¿Qué puede salir mal?** Las amenazas, con una guía como STRIDE.
3. **¿Qué vamos a hacer al respecto?** Mitigar, aceptar, transferir o eliminar la funcionalidad.
4. **¿Lo hicimos bien?** Revisar que las mitigaciones existen y funcionan.

## Límites de confianza

Un **límite de confianza** es donde cambia el nivel de confianza: entre el navegador y la API, entre la API y la base, entre el Campus y un servicio externo. Casi todas las amenazas aparecen al cruzar uno.

## STRIDE

| Letra | Amenaza | Propiedad que rompe | En los certificados |
|---|---|---|---|
| **S** | Suplantación (*Spoofing*) | Autenticación | Alguien emite certificados haciéndose pasar por un docente |
| **T** | Manipulación (*Tampering*) | Integridad | Se cambia la nota de un certificado en el PDF |
| **R** | Repudio | No repudio | Un docente niega haber emitido un certificado y no hay registro |
| **I** | Divulgación de información | Confidencialidad | La URL de verificación muestra el documento de identidad |
| **D** | Denegación de servicio | Disponibilidad | Un bot consulta la verificación un millón de veces |
| **E** | Elevación de privilegios | Autorización | Un estudiante logra emitirse su propio certificado |

## De amenaza a requisito

Cada amenaza se convierte en un requisito: *"el certificado lleva una firma digital"* (T), *"cada emisión queda en un registro inmutable"* (R), *"la verificación muestra nombre, curso y fecha, pero no el documento"* (I), *"límite de 60 consultas por minuto por IP"* (D).

Lo que no se mitiga se **acepta** de forma explícita, con un responsable.

## 🧪 Pruébalo tú

1. Ubica cada amenaza de los certificados verificables en su categoría STRIDE.
2. Ordena los pasos de la sesión de modelado.

## Idea clave

Una hora de modelado antes de programar encuentra los fallos de diseño que ningún escáner verá después. STRIDE es la lista de chequeo para no olvidar ninguno.
''',
    questions=[
        mc('¿Qué amenaza de STRIDE es "cambiar la nota dentro del PDF de un certificado"?',
           'Es manipulación (Tampering): se altera un dato y se rompe su integridad. Se mitiga con una firma digital o un código de verificación.',
           'Manipulación (Tampering)',
           'Suplantación (Spoofing)',
           'Repudio (Repudiation)',
           'Denegación de servicio',
           correct_at=1),
        mc('¿Qué es un límite de confianza en un diagrama de flujo de datos?',
           'Es donde cambia el nivel de confianza entre dos partes (navegador y API, API y servicio externo). Las amenazas suelen aparecer al cruzarlo.',
           'El punto donde cambia el nivel de confianza',
           'El número máximo de usuarios del sistema',
           'La fecha en que vence un certificado TLS',
           'El tamaño máximo de un archivo subido',
           correct_at=0),
        mc('Un docente niega haber emitido un certificado y no hay forma de probarlo. ¿Qué amenaza es?',
           'Es repudio: falta un registro confiable de quién hizo qué. Se mitiga con registros de auditoría que no se puedan alterar.',
           'Repudio',
           'Divulgación de información',
           'Elevación de privilegios',
           'Manipulación',
           correct_at=3),
        mc('¿Cuál es la primera pregunta del modelado de amenazas?',
           '¿En qué estamos trabajando? Primero se entiende el sistema (diagrama de flujo de datos); sin eso no se puede razonar sobre lo que puede salir mal.',
           '¿En qué estamos trabajando?',
           '¿Quién es el atacante más famoso?',
           '¿Cuánto cuesta el servidor?',
           '¿Qué lenguaje vamos a usar?',
           correct_at=2),
        mc('Una amenaza de baja probabilidad no se va a mitigar. ¿Qué se hace?',
           'Se acepta de forma explícita: queda escrita, con su justificación y un responsable, para revisarla si cambian las condiciones.',
           'Se acepta por escrito, con un responsable',
           'Se borra del modelo para que no se vea',
           'Se espera a que un atacante la use',
           'Se le pasa al equipo de diseño gráfico',
           correct_at=0),
        act('Ubica cada amenaza de los certificados verificables en su categoría STRIDE.',
            'Cada amenaza rompe una propiedad: autenticación (S), integridad (T), no repudio (R), confidencialidad (I), disponibilidad (D) o autorización (E).',
            Activity(
                type='classify',
                title='STRIDE sobre los certificados',
                instructions='Estas amenazas salieron de la sesión de modelado de los **certificados verificables**. Ubica cada una en su letra de STRIDE.',
                success='Bien. Cada una ya se puede convertir en un requisito: firma digital, registro de emisiones, límite de consultas, permisos por rol…',
                hint='Pregúntate qué propiedad se rompe: ¿quién es (S), qué dice (T), quién lo hizo (R), quién lo ve (I), si funciona (D) o qué puede hacer (E)?',
                config={'buckets': [
                    {'id': 's', 'label': 'S · Suplantación'},
                    {'id': 't', 'label': 'T · Manipulación'},
                    {'id': 'r', 'label': 'R · Repudio'},
                    {'id': 'i', 'label': 'I · Divulgación'},
                    {'id': 'd', 'label': 'D · Denegación de servicio'},
                    {'id': 'e', 'label': 'E · Elevación de privilegios'},
                ], 'items': [
                    {'id': 'a', 'text': 'Alguien con el correo de un docente robado emite certificados en su nombre'},
                    {'id': 'b', 'text': 'Un estudiante edita el PDF y cambia su nota de 3,5 a 4,8'},
                    {'id': 'c', 'text': 'No queda registro de quién emitió cada certificado'},
                    {'id': 'd', 'text': 'La página de verificación muestra el número de documento del estudiante'},
                    {'id': 'e', 'text': 'Un bot consulta la verificación sin parar y la deja caída'},
                    {'id': 'f', 'text': 'Un estudiante llama al endpoint de emisión y se emite su propio certificado'},
                ]},
                solution={'answers': {'a': 's', 'b': 't', 'c': 'r', 'd': 'i', 'e': 'd', 'f': 'e'}},
            )),
        act('Ordena los pasos de la sesión de modelado de los certificados verificables.',
            'Primero se dibuja el sistema y sus límites, luego se buscan amenazas con STRIDE, se decide qué hacer con cada una, se convierten en requisitos y al final se verifica.',
            Activity(
                type='order',
                title='Una hora antes de programar',
                instructions='Pon en orden lo que hace el equipo del Campus en la sesión de modelado.',
                success='Así se modela: entender, buscar amenazas, decidir, escribir requisitos y comprobar.',
                hint='Las cuatro preguntas: ¿en qué trabajamos?, ¿qué puede salir mal?, ¿qué haremos?, ¿lo hicimos bien?',
                config={'steps': [
                    {'id': 'dfd', 'text': 'Dibujar el flujo de datos y marcar los límites de confianza'},
                    {'id': 'stride', 'text': 'Recorrer cada flujo y componente con STRIDE'},
                    {'id': 'decidir', 'text': 'Decidir para cada amenaza: mitigar, aceptar, transferir o eliminar'},
                    {'id': 'requisitos', 'text': 'Escribir las mitigaciones como requisitos en las historias de usuario'},
                    {'id': 'verificar', 'text': 'Antes del lanzamiento, comprobar que cada mitigación existe y funciona'},
                ]},
                solution={'order': ['dfd', 'stride', 'decidir', 'requisitos', 'verificar']},
            )),
    ],
)

MODULO_1 = Module(
    slug='amenazas-de-diseno-y-modelado',
    title='Diseño inseguro y modelado de amenazas',
    description='Qué distingue un fallo de diseño de uno de implementación, y cómo encontrarlos antes de programar con el modelado de amenazas y STRIDE.',
    labs=[DISENO, STRIDE],
)
