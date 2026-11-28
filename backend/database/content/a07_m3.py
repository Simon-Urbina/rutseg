from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A07 · Módulo 3 — MFA, monitoreo y respuesta
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

MFA = Lab(
    slug='mfa-recuperacion-y-monitoreo',
    title='MFA: factores, fatiga, bypass y códigos de recuperación',
    ethics=True,
    content=r'''
## Objetivo

Al terminar distinguirás los tipos de segundo factor y cuáles resisten el phishing, entenderás los ataques que saltan el MFA (fatiga, SIM swapping, proxy en tiempo real, pasos que no se verifican) y sabrás cómo se diseñan los códigos de recuperación.

## El escenario

El Campus activó MFA para docentes. Una semana después, una docente recibe a las 3 a. m. quince notificaciones de "¿Eres tú?" seguidas. A la decimosexta, medio dormida, toca **Aprobar**.

## Los factores

| Factor | Ejemplo | ¿Resiste el phishing? |
|---|---|---|
| Algo que sabes | Contraseña, PIN | No |
| Algo que tienes: código | SMS, correo, app TOTP (Google Authenticator) | No: el código se puede pedir en una página falsa y reenviar al instante |
| Algo que tienes: notificación push | "¿Eres tú? Aprobar / Rechazar" | No, y es vulnerable a la fatiga |
| **Llave criptográfica atada al sitio** | **Passkeys**, llaves FIDO2/WebAuthn | **Sí**: la firma solo funciona en el dominio real |

Las passkeys resisten el phishing porque el navegador firma un desafío **para el dominio real**. En `campus-rutseg.co.login-seguro.net` simplemente no hay nada que firmar.

## Cómo se salta un MFA

- **Fatiga**: enviar notificaciones hasta que la víctima apruebe. Defensa: **número coincidente** (escribir el número que muestra la pantalla), límite de solicitudes y alerta.
- **SIM swapping**: el atacante convence al operador de pasar el número a otra SIM y recibe los SMS. Defensa: no usar SMS para cuentas críticas.
- **Proxy en tiempo real** (*adversary-in-the-middle*): una página falsa reenvía usuario, clave y código al sitio real y se queda con la cookie de sesión. Defensa: passkeys.
- **Paso que no se verifica**: el servidor emite una sesión después de la contraseña y **confía** en que el cliente irá a la pantalla del código. Si los otros endpoints no comprueban que el MFA se completó, basta con no ir.

## Códigos de recuperación

Si el usuario pierde el celular, necesita volver a entrar sin abrir una puerta trasera:

- 8 a 10 códigos **aleatorios**, de **un solo uso**, guardados **hasheados**, que se muestran una sola vez.
- Usar uno avisa por correo y sugiere generar otros.
- Desactivar el MFA o cambiar el factor pide **reautenticación** y genera alerta.
- El soporte que "quita el MFA por teléfono" es la recuperación más débil: necesita verificación fuerte de identidad.

## 🧪 Pruébalo tú

1. Clasifica cada factor según si resiste el phishing.
2. Entra al panel de docentes del Campus sin poner el código de MFA (entorno de práctica).

## Idea clave

MFA no es todo igual: las passkeys resisten el phishing, los códigos no. Y un MFA solo protege si **cada** endpoint comprueba que se completó.
''',
    questions=[
        mc('¿Por qué un código TOTP no resiste el phishing?',
           'La víctima escribe el código en una página falsa y el atacante lo reenvía al sitio real antes de que venza (unos 30 segundos).',
           'Porque se reenvía desde una página falsa',
           'Porque se envía por correo sin cifrar',
           'Porque el código no cambia nunca',
           'Porque solo funciona en computadores de escritorio',
           correct_at=0),
        mc('¿Por qué una passkey resiste el phishing?',
           'El navegador firma un desafío atado al dominio real; en un dominio falso no hay credencial que usar, así que no hay nada que robar.',
           'Porque la firma está atada al dominio real',
           'Porque tiene 12 dígitos en vez de 6',
           'Porque se envía por SMS cifrado',
           'Porque la escribe un operador del Campus',
           correct_at=2),
        mc('¿Qué defensa frena la fatiga de MFA con notificaciones push?',
           'El número coincidente (el usuario escribe el número que muestra la pantalla de inicio de sesión), junto con un límite de solicitudes y una alerta.',
           'El número coincidente y un límite de solicitudes',
           'Enviar más notificaciones para que el usuario se dé cuenta',
           'Aprobar automáticamente después de diez intentos',
           'Cambiar el sonido de la notificación',
           correct_at=1),
        mc('¿Por qué el SMS es un segundo factor débil para cuentas críticas?',
           'Por el SIM swapping: el atacante logra que el operador pase el número a otra SIM y recibe los códigos. Además, los códigos se pueden pedir por phishing.',
           'Porque el número se puede pasar a otra SIM',
           'Porque los SMS llegan siempre tarde',
           'Porque los SMS no admiten números',
           'Porque el operador lee la contraseña',
           correct_at=3),
        mc('¿Cómo deben ser los códigos de recuperación del MFA?',
           'Aleatorios, de un solo uso, guardados hasheados y mostrados una sola vez; usar uno genera un aviso al usuario.',
           'Aleatorios, de un uso y hasheados',
           'Iguales para todos los docentes del Campus',
           'La fecha de nacimiento del usuario',
           'Un único código que nunca cambia',
           correct_at=0),
        act('Clasifica cada factor según si resiste el phishing.',
            'Solo resisten el phishing los factores criptográficos atados al dominio (passkeys, llaves FIDO2). Los códigos y las notificaciones se pueden obtener con una página falsa o por fatiga.',
            Activity(
                type='classify',
                title='¿Qué factor aguanta una página falsa?',
                instructions='El Campus quiere elegir el segundo factor para administradores. Clasifica cada opción según si **resiste el phishing**.',
                success='Bien. Para administradores, el Campus exige passkey o llave FIDO2; para estudiantes, TOTP es un buen comienzo.',
                hint='Pregúntate: si el usuario está en una página falsa, ¿el factor igual le sirve al atacante?',
                config={'buckets': [
                    {'id': 'resiste', 'label': 'Resiste el phishing'},
                    {'id': 'no', 'label': 'No resiste el phishing'},
                ], 'items': [
                    {'id': 'a', 'text': 'Passkey guardada en el celular'},
                    {'id': 'b', 'text': 'Código de 6 dígitos por SMS'},
                    {'id': 'c', 'text': 'Código TOTP de una app de autenticación'},
                    {'id': 'd', 'text': 'Llave de seguridad FIDO2 por USB'},
                    {'id': 'e', 'text': 'Notificación push de Aprobar o Rechazar'},
                    {'id': 'f', 'text': 'Código de un solo uso enviado al correo'},
                ]},
                solution={'answers': {'a': 'resiste', 'b': 'no', 'c': 'no', 'd': 'resiste', 'e': 'no', 'f': 'no'}},
            )),
        act('Entra al panel de docentes del Campus sin poner el código de MFA.',
            'Después de la contraseña, el servidor ya emitió una sesión y el panel no comprueba si el MFA se completó. Basta con no ir a la pantalla del código y pedir el panel directamente.',
            Activity(
                type='http',
                title='El paso que nadie revisa',
                instructions=(
                    'Ya enviaste el usuario y la contraseña de la docente (de práctica) y el servidor te dio una cookie. Ahora espera el código de MFA, '
                    'que no tienes. Envía la petición tal como está.\n\n'
                    'Luego, **con la misma cookie**, salta ese paso y pide directamente `GET /api/docentes/panel`.'
                ),
                success='El panel respondió con las notas de los cursos. La sesión que se emitió tras la contraseña ya servía para todo: el MFA solo existía en la interfaz.',
                hint='Cambia el método a GET y la ruta a /api/docentes/panel, sin tocar la cookie.',
                config={'host': 'https://campus.rutseg.lab', 'request': {
                    'method': 'POST', 'path': '/api/mfa/verificar',
                    'headers': {'Cookie': 'sesion=pre-7c21d9', 'Content-Type': 'application/json'},
                    'body': '{"codigo": "000000"}'}, 'methods': ['POST', 'GET']},
                solution={
                    'routes': [
                        {'when': {'method': 'GET', 'path': '/api/docentes/panel', 'header': {'name': 'Cookie', 'regex': r'sesion=pre-7c21d9'}},
                         'response': {'status': 200, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"docente":"lucia.mora","cursos":[{"curso":"Redes y Criptografía","estudiantes":34,"notas_pendientes":12}]}'},
                         'success': True},
                        {'when': {'method': 'GET', 'path': '/api/docentes/panel'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"error":"No has iniciado sesión"}'},
                         'feedback': 'Sin la cookie no hay sesión. Usa la misma que tenías.'},
                        {'when': {'method': 'POST', 'path': '/api/mfa/verificar'},
                         'response': {'status': 401, 'headers': {'Content-Type': 'application/json'},
                                      'body': '{"verificado":false,"error":"Código incorrecto"}'},
                         'feedback': 'Sin el código no pasas por aquí. ¿Y si no pasas por aquí?'},
                    ],
                    'fallback': {'status': 404, 'headers': {'Content-Type': 'application/json'}, 'body': '{"error":"No existe"}'},
                },
            )),
    ],
)

MONITOREO = Lab(
    slug='monitoreo-y-respuesta-a-ataques-de-cuenta',
    title='Detectar y responder a una toma de cuenta',
    content=r'''
## Objetivo

Al terminar sabrás qué señales indican que una cuenta fue tomada (*account takeover*), qué eventos de autenticación conviene registrar y qué hacer, en orden, cuando una cuenta está comprometida.

## El escenario

Un viernes en la tarde, una estudiante escribe a soporte: no puede entrar, y le llegó un correo diciendo que su dirección de correo se cambió. Ella no cambió nada.

## Qué registrar

Cada evento de autenticación, con **fecha, usuario, IP, país aproximado, dispositivo y resultado**:

- Inicios de sesión exitosos y fallidos.
- Bloqueos y desbloqueos.
- Cambios de contraseña, de correo, de teléfono y de MFA.
- Uso de códigos de recuperación y de enlaces de restablecimiento.
- Cierre de sesión en todos los dispositivos.

Nunca se registran contraseñas ni tokens completos.

## Señales de una toma de cuenta

| Señal | Qué sugiere |
|---|---|
| Muchos fallos y luego un éxito, desde el mismo origen | Fuerza bruta o spraying que acertó |
| Éxito desde un país o dispositivo nunca visto | Credenciales robadas |
| **Viaje imposible**: Tunja a las 10:00 y Moscú a las 10:20 | Dos personas usando la cuenta |
| Cambio de correo o de MFA justo después de un inicio nuevo | El atacante asegura la cuenta para sí |
| Muchas cuentas con éxito desde la misma IP | Relleno de credenciales |

## Avisar al usuario

Un correo o notificación por **nuevo inicio de sesión**, **cambio de correo** (a la dirección **anterior**, con un enlace para revertirlo) y **cambio de MFA**. El usuario suele ser el primero en notar que algo no es suyo.

## Responder

1. **Contener**: revocar todas las sesiones y tokens de la cuenta.
2. **Recuperar el control**: restaurar el correo original, forzar el cambio de contraseña y revisar el MFA.
3. **Investigar**: qué hizo el atacante con la cuenta (datos vistos, cambios, mensajes enviados).
4. **Avisar** a la persona y, si hay datos personales expuestos, evaluar el reporte que exige la ley (en Colombia, la Ley 1581 de 2012).
5. **Mejorar**: la regla de detección o el control que faltó.

## 🧪 Pruébalo tú

1. Lee el registro del viernes y encuentra la cuenta tomada.
2. Ordena la respuesta del equipo del Campus.

## Idea clave

Registra cada evento de autenticación, avisa al usuario de los cambios importantes y, si una cuenta cae, contén primero: revoca sesiones antes de investigar.
''',
    questions=[
        mc('¿Qué es un "viaje imposible" en el monitoreo de inicios de sesión?',
           'Dos inicios de sesión de la misma cuenta desde lugares tan lejanos que nadie podría viajar entre ellos en ese tiempo: sugiere que otra persona usa la cuenta.',
           'Dos inicios demasiado lejos en poco tiempo',
           'Un viaje de estudios registrado en el Campus',
           'Un inicio de sesión desde una VPN corporativa',
           'Un usuario que nunca cierra sesión',
           correct_at=1),
        mc('¿A qué dirección se debe avisar un cambio de correo de la cuenta?',
           'A la dirección anterior, con un enlace para revertir el cambio. Si el atacante cambió el correo, el aviso al nuevo le llegaría a él.',
           'A la dirección anterior',
           'Solo a la dirección nueva',
           'A todos los usuarios del Campus',
           'A ninguna: el cambio es privado',
           correct_at=3),
        mc('¿Qué no se debe guardar nunca en los registros de autenticación?',
           'Contraseñas ni tokens completos: un registro filtrado no debe convertirse en una lista de credenciales.',
           'Contraseñas ni tokens completos',
           'La IP desde la que se conectó',
           'La fecha y hora del intento',
           'Si el intento fue exitoso o no',
           correct_at=0),
        mc('Una cuenta está comprometida. ¿Qué se hace primero?',
           'Contener: revocar todas las sesiones y tokens de la cuenta para sacar al atacante. Investigar viene después.',
           'Revocar todas las sesiones y tokens de la cuenta',
           'Escribir el informe del incidente',
           'Esperar a ver qué más hace el atacante',
           'Borrar los registros para empezar limpio',
           correct_at=2),
        mc('¿Qué señal sugiere relleno de credenciales contra el Campus?',
           'Muchas cuentas distintas con inicios exitosos desde la misma IP: el atacante prueba pares usuario/clave filtrados de otro sitio.',
           'Muchas cuentas con éxito desde la misma IP',
           'Un estudiante que olvida su contraseña',
           'Un docente que entra todos los días',
           'Un cambio de foto de perfil',
           correct_at=1),
        act('Lee el registro del viernes y escribe el usuario de la cuenta tomada.',
            'carla tuvo varios fallos desde 91.214.6.88 (Rusia), luego un éxito desde esa misma IP con un dispositivo nuevo, y minutos después se cambió el correo. Las demás actividades son normales.',
            Activity(
                type='log',
                title='El viernes de carla',
                instructions='Este es el registro de eventos de autenticación del viernes. Escribe el **usuario** de la cuenta que fue tomada.',
                success='Es carla: fallos desde Rusia, un éxito desde la misma IP con un dispositivo nuevo y, siete minutos después, cambio de correo. Una alerta por esa secuencia habría avisado antes que ella.',
                hint='Busca una secuencia: fallos, éxito desde el mismo origen y un cambio importante en la cuenta.',
                config={'columns': ['Hora', 'Usuario', 'Evento', 'IP', 'País', 'Dispositivo'],
                        'rows': [
                            ['14:02', 'ana', 'login_ok', '181.49.10.3', 'CO', 'Chrome / Windows'],
                            ['14:10', 'carla', 'login_fallo', '91.214.6.88', 'RU', 'python-requests'],
                            ['14:10', 'carla', 'login_fallo', '91.214.6.88', 'RU', 'python-requests'],
                            ['14:11', 'carla', 'login_fallo', '91.214.6.88', 'RU', 'python-requests'],
                            ['14:12', 'carla', 'login_ok', '91.214.6.88', 'RU', 'Firefox / Linux (nuevo)'],
                            ['14:15', 'bruno', 'login_fallo', '190.24.7.51', 'CO', 'Safari / iPhone'],
                            ['14:16', 'bruno', 'login_ok', '190.24.7.51', 'CO', 'Safari / iPhone'],
                            ['14:19', 'carla', 'cambio_correo', '91.214.6.88', 'RU', 'Firefox / Linux (nuevo)'],
                            ['14:30', 'diego', 'cambio_clave', '181.49.10.3', 'CO', 'Chrome / Windows'],
                        ],
                        'answerLabel': 'Cuenta tomada'},
                solution={'answer': 'carla', 'mode': 'ci'},
            )),
        act('Ordena la respuesta del equipo del Campus a la toma de la cuenta de carla.',
            'Primero se contiene revocando sesiones, luego se recupera el control de la cuenta, se investiga qué hizo el atacante, se avisa a la persona y al final se mejora la detección.',
            Activity(
                type='order',
                title='Recuperar la cuenta de carla',
                instructions='Pon en orden lo que hace el equipo del Campus desde que confirma que la cuenta de carla fue tomada.',
                success='Así se responde: contener, recuperar, investigar, avisar y mejorar.',
                hint='Lo urgente es sacar al atacante; lo último, que no vuelva a pasar igual.',
                config={'steps': [
                    {'id': 'revocar', 'text': 'Revocar todas las sesiones y tokens activos de carla'},
                    {'id': 'recuperar', 'text': 'Restaurar su correo original y forzar el cambio de contraseña'},
                    {'id': 'investigar', 'text': 'Revisar en los registros qué vio y qué cambió el atacante'},
                    {'id': 'avisar', 'text': 'Contarle a carla lo ocurrido y ayudarla a activar MFA'},
                    {'id': 'mejorar', 'text': 'Crear la alerta "fallos + éxito desde origen nuevo + cambio de correo"'},
                ]},
                solution={'order': ['revocar', 'recuperar', 'investigar', 'avisar', 'mejorar']},
            )),
    ],
)

MODULO_3 = Module(
    slug='sesiones-mfa-y-prevencion',
    title='MFA, monitoreo y respuesta',
    description='Factores que resisten el phishing y ataques que saltan el MFA; y cómo detectar una toma de cuenta y responder en orden.',
    labs=[MFA, MONITOREO],
)
