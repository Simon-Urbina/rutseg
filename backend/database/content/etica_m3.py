from rutseg_content import Lab, Module, Activity, mc, act
from etica_m1 import AVISO

# ═════════════════════════════════════════════════════════════════════════════
# Ética y legislación en ciberseguridad · Módulo 3 — Reportar y divulgar
# Revisado el 2026-11-29: ISO/IEC 29147:2018 y 30111:2019 (vigentes, con ediciones nuevas en
# preparación en ISO), Programa CVE (MITRE con patrocinio de CISA; marco "Quality Era" de sept.
# de 2026), Decreto 338 de 2022 (ColCERT como punto de contacto nacional), política de Project
# Zero (90 días; 60 desde el 2027-02-02 y 30 desde el 2028-01-03) y términos de puerto seguro
# de disclose.io.
# ═════════════════════════════════════════════════════════════════════════════

DIVULGACION = Lab(
    slug='divulgacion-coordinada',
    title='Divulgación coordinada: CVE, CSIRT y plazos',
    content=r'''
## Objetivo

Al terminar sabrás cómo se coordina una vulnerabilidad entre quien la encuentra, el fabricante y los equipos de respuesta: qué es un CVE, quién lo asigna, qué hacen ColCERT y los CSIRT, y qué plazos se usan.

''' + AVISO + r'''

## El escenario

El hallazgo 3 no está en el código del Campus: está en **FormularioPro**, un componente que el portal compró a un fabricante y que usan otras universidades del país. Corregirlo en el Campus no basta; hay que avisarle al fabricante y, a través de él, a todos sus clientes.

## De dos partes a muchas

En Fundamentos viste la divulgación responsable: detenerte, buscar el canal oficial, reportar, dar un plazo, verificar y publicar solo si se acuerda. La **divulgación coordinada** es lo mismo cuando hay más partes: quien encuentra la falla, el fabricante, los clientes que la usan y, a veces, un coordinador.

Dos normas ISO describen el proceso: la **ISO/IEC 29147** (cómo recibir reportes y publicar avisos) y la **ISO/IEC 30111** (cómo manejar la vulnerabilidad por dentro). Las ediciones vigentes son la 29147:2018 y la 30111:2019; ISO prepara ediciones nuevas de las dos.

## CVE: un nombre para cada falla

Un **CVE** (por ejemplo, `CVE-2026-12345`) es un identificador público para una vulnerabilidad: así todo el mundo habla de la misma falla. El Programa CVE lo opera MITRE con el patrocinio de CISA, la agencia de ciberseguridad de Estados Unidos, y los identificadores los asignan las **CNA**: fabricantes grandes, CERT nacionales y plataformas de recompensas autorizadas para hacerlo. Si el fabricante no es CNA, se le pide el CVE a la CNA que le corresponde.

El CVE es solo el nombre; la gravedad se mide aparte, con **CVSS** (hoy en su versión 4.0). En abril de 2025 el contrato del programa estuvo a horas de vencerse y se extendió a última hora; en septiembre de 2026 CISA publicó un plan para darle más estabilidad y mejorar la calidad de los registros.

## Quién coordina en Colombia

| Equipo | Qué hace |
|---|---|
| **ColCERT** (del MinTIC) | Punto de contacto nacional para incidentes de seguridad digital y coordinador entre los demás equipos (Decreto 338 de 2022) |
| CSIRT de Gobierno | Incidentes en las entidades públicas |
| CSIRT sectoriales | Incidentes en sectores como el financiero o el de energía |
| CSIRT de Defensa | Incidentes de las Fuerzas Militares |

Si eres **víctima** de un delito informático, denuncias ante la Policía (CAI Virtual) o con la denuncia virtual de la Policía y la Fiscalía. Si el problema es el **manejo de datos personales**, la autoridad es la SIC.

## Los plazos

**90 días** desde el reporte es la referencia más usada, pero la tendencia es acortarlos. Project Zero, el equipo de Google, publica a los 90 días (a los 7 si la falla ya se está explotando) y anunció que bajará a **60 días en febrero de 2027** y a **30 en enero de 2028**.

Un **embargo** es la fecha acordada para que todos publiquen a la vez: el aviso del fabricante, el CVE y el parche. Si alguien publica antes, deja a los usuarios expuestos sin solución.

## Si nadie responde

Insiste por otro canal (`security.txt`, el soporte, la plataforma de recompensas), pide ayuda a un coordinador como ColCERT, **documenta cada intento** y no publiques detalles que permitan explotar la falla sin haber agotado esos pasos.

## 🧪 Pruébalo tú

1. Ordena la divulgación coordinada de FormularioPro.
2. Decide a quién acudir en cada caso.

## Idea clave

Cuando una falla afecta a muchos, nadie la arregla solo. **El CVE le da el nombre, el fabricante el parche, el coordinador el puente y el plazo la presión justa.**
''',
    questions=[
        mc('¿Qué es un CVE?',
           'Un CVE es un identificador público y único para una vulnerabilidad. La gravedad se mide aparte, con CVSS.',
           'Un nombre público para una vulnerabilidad',
           'Una puntuación de 0 a 10 de la gravedad',
           'Un certificado para hackers éticos',
           'El parche que publica el fabricante',
           correct_at=1),
        mc('¿Quién asigna los identificadores CVE?',
           'Las CNA (CVE Numbering Authorities): fabricantes, CERT y otras organizaciones autorizadas por el Programa CVE.',
           'Las CNA, como fabricantes y algunos CERT',
           'Cualquier persona en un foro abierto',
           'El juez que lleva el caso del delito',
           'La Superintendencia de Industria y Comercio',
           correct_at=0),
        mc('¿Qué papel tiene ColCERT según el Decreto 338 de 2022?',
           'ColCERT, coordinado por el MinTIC, es el punto de contacto nacional para incidentes y coordina las capacidades de respuesta nacionales e internacionales.',
           'Punto de contacto nacional de incidentes',
           'Juzgar los delitos informáticos del país',
           'Vender certificados de seguridad digital',
           'Asignar las direcciones IP del país',
           correct_at=2),
        mc('¿Qué es un embargo en la divulgación coordinada?',
           'Es la fecha acordada para que el aviso, el CVE y el parche salgan juntos, de modo que los usuarios puedan protegerse apenas se conoce la falla.',
           'Una fecha acordada para publicar a la vez',
           'Una multa al fabricante por demorarse',
           'La prohibición de reportarle al fabricante',
           'El bloqueo del sitio que ordena la Policía',
           correct_at=3),
        mc('¿Qué cambio de plazos anunció Project Zero, el equipo de seguridad de Google?',
           'Project Zero publica a los 90 días del reporte y anunció que bajará a 60 días desde febrero de 2027 y a 30 desde enero de 2028.',
           'Bajarlos de 90 a 60 y luego a 30 días',
           'Alargarlos de 90 días a un año completo',
           'Quitar los plazos y esperar cada parche',
           'Publicar todo el mismo día del reporte',
           correct_at=0),
        act('Ordena la divulgación coordinada de la falla de FormularioPro.',
            'Reporte al fabricante, acuse de recibo y plazo, validación y prioridad, reserva del CVE, parche y aviso a los clientes, y publicación conjunta en la fecha del embargo.',
            Activity(
                type='order',
                title='La falla de FormularioPro',
                instructions='Con autorización del Campus, vas a coordinar la falla con el fabricante de FormularioPro. Pon los pasos en orden.',
                success='Así sale bien para todos: cuando la falla se hace pública, los clientes ya tienen con qué corregirla.',
                hint='El CVE se reserva antes de publicar, para que todos usen el mismo nombre. Lo último es lo público.',
                config={'steps': [
                    {'id': 'reporte', 'text': 'Reportar la falla al fabricante por su canal de seguridad'},
                    {'id': 'acuse', 'text': 'Recibir el acuse de recibo y acordar un plazo'},
                    {'id': 'validar', 'text': 'El fabricante confirma la falla y le da una prioridad'},
                    {'id': 'cve', 'text': 'Se reserva el identificador CVE con la CNA que corresponde'},
                    {'id': 'parche', 'text': 'El fabricante prepara el parche y avisa a sus clientes'},
                    {'id': 'publicar', 'text': 'Se publican a la vez el aviso, el CVE y el parche'},
                ]},
                solution={'order': ['reporte', 'acuse', 'validar', 'cve', 'parche', 'publicar']},
            )),
        act('Decide a quién acudes en cada caso.',
            'ColCERT coordina incidentes que afectan a varias entidades o cuando el fabricante no responde. La SIC atiende el mal manejo de datos personales. La Policía y la Fiscalía reciben denuncias de delitos. Las fallas de un producto van primero a su fabricante o mantenedor.',
            Activity(
                type='classify',
                title='¿A quién acudes?',
                instructions='Ubica cada caso en el lugar correcto para reportarlo primero.',
                success='Bien. Cada equipo tiene su papel: coordinar, proteger datos, investigar delitos o arreglar el producto.',
                hint='Pregúntate qué se necesita: ¿coordinar a muchos, proteger datos personales, investigar un delito o arreglar un producto?',
                config={
                    'buckets': [
                        {'id': 'colcert', 'label': 'ColCERT'},
                        {'id': 'sic', 'label': 'SIC'},
                        {'id': 'policia', 'label': 'Policía o Fiscalía'},
                        {'id': 'fabricante', 'label': 'El fabricante o mantenedor'},
                    ],
                    'items': [
                        {'id': 'varias', 'text': 'Un incidente afecta a varias entidades del país y nadie lo está coordinando.'},
                        {'id': 'silencio', 'text': 'El fabricante no responde y la falla afecta a muchos usuarios en Colombia.'},
                        {'id': 'datos', 'text': 'Una empresa expone datos personales de sus clientes y no lo corrige.'},
                        {'id': 'robo', 'text': 'Te robaron dinero de tu cuenta con una página falsa del banco.'},
                        {'id': 'extorsion', 'text': 'Alguien te extorsiona con publicar tus fotos.'},
                        {'id': 'software', 'text': 'Encontraste una falla en un software que usan muchas universidades.'},
                        {'id': 'libreria', 'text': 'Una librería de código abierto tiene una inyección.'},
                    ],
                },
                solution={'answers': {'varias': 'colcert', 'silencio': 'colcert', 'datos': 'sic', 'robo': 'policia',
                                      'extorsion': 'policia', 'software': 'fabricante', 'libreria': 'fabricante'}},
            )),
    ],
)

POLITICA = '''**Programa de divulgación del Campus RutSeg**

- **Alcance:** `*.campus.rutseg.lab`, excepto `pagos.campus.rutseg.lab`.
- **Reglas:** usa solo cuentas creadas por ti; máximo 10 peticiones por segundo; nada de denegación de servicio ni ingeniería social; si ves datos de otra persona, detente y repórtalo.
- **Divulgación:** a los 90 días del reporte o cuando se corrija, lo que pase primero, avisando al equipo.
- **Puerto seguro:** consideramos autorizada la investigación de buena fe que cumpla esta política.'''

BUG_BOUNTY = Lab(
    slug='bug-bounty-y-puerto-seguro',
    title='Bug bounty y puerto seguro',
    content=r'''
## Objetivo

Al terminar sabrás leer la política de un programa de divulgación o de recompensas: su alcance, sus reglas, su puerto seguro y lo que casi siempre está prohibido.

''' + AVISO + r'''

## El escenario

El Campus quiere abrir un **programa de divulgación de vulnerabilidades** para que cualquiera pueda reportar fallas, y te pide revisar el borrador. Tú, además, quieres empezar a participar en programas de recompensas.

## VDP y bug bounty

- **Programa de divulgación (VDP):** un canal para recibir reportes. No paga, pero dice cómo reportar y qué protección tienes.
- **Programa de recompensas (bug bounty):** además **paga** por hallazgos válidos, según su gravedad. Puede ser público o privado, por invitación.

Muchos funcionan en plataformas como HackerOne, Bugcrowd, Intigriti o YesWeHack; otros, en el sitio de la propia empresa. El archivo `security.txt` del sitio suele decir dónde está la política.

## Cómo leer una política

| Parte | Qué buscar |
|---|---|
| Alcance | Dominios, aplicaciones y versiones que se pueden probar |
| Fuera de alcance | Sistemas y tipos de hallazgo que no cuentan, como la falta de una cabecera o el XSS que solo te afecta a ti |
| Reglas de prueba | Usar tus propias cuentas, límite de peticiones por segundo, no acceder a datos de otros |
| Recompensas | Cuánto se paga según la gravedad |
| Divulgación | Si puedes publicar tu hallazgo y cuándo |
| Puerto seguro | Qué protección te da la organización |

## El puerto seguro

El **puerto seguro** (*safe harbor*) es el compromiso de la organización de:

- considerar **autorizada** la investigación de buena fe que cumpla la política;
- **no demandar** por violaciones accidentales y de buena fe;
- dejar claro, si un tercero te demanda, que cumpliste la política.

El proyecto **disclose.io** publica plantillas abiertas con estos términos. Pero el puerto seguro tiene límites: **solo cubre lo que la organización controla**. No obliga a terceros, como el proveedor de nube, y no te protege si te sales de la política. En Colombia no cambia la ley penal, pero es la autorización escrita que te faculta.

## Lo que casi siempre está prohibido

- Denegación de servicio y pruebas de carga.
- Ingeniería social y phishing a los empleados.
- Acceso físico a las instalaciones.
- Ver, cambiar o borrar datos de otros usuarios: para demostrar un IDOR se usan **dos cuentas tuyas**.
- Publicar antes de lo acordado.
- Pedir dinero a cambio de no publicar. Eso no es un bug bounty: puede ser extorsión.

## 🧪 Pruébalo tú

Lee la política de ejemplo del Campus y decide qué acciones permite.

## Idea clave

En un programa público, **la política es tu carta de autorización.** Léela completa antes de empezar: el puerto seguro solo te cubre si la cumples.
''',
    questions=[
        mc('¿En qué se diferencia un programa de divulgación (VDP) de un bug bounty?',
           'Los dos reciben reportes con reglas claras. El bug bounty, además, paga recompensas según la gravedad del hallazgo.',
           'El VDP recibe reportes; el bug bounty además paga',
           'El VDP solo existe en las entidades del Estado',
           'El bug bounty no tiene ni reglas ni alcance',
           'El VDP permite probar sin ninguna regla',
           correct_at=0),
        mc('¿Qué promete el puerto seguro de una política?',
           'Considerar autorizada la investigación de buena fe que cumple la política, no demandar por errores accidentales y apoyarte si un tercero te demanda.',
           'No demandar la investigación de buena fe',
           'Pagar por cualquier reporte que llegue',
           'Proteger frente a cualquier ley del mundo',
           'Permitir probar los sistemas de terceros',
           correct_at=1),
        mc('La política cubre tu prueba, pero el portal corre en un proveedor de nube. ¿El puerto seguro te protege frente al proveedor?',
           'El puerto seguro solo cubre las acciones legales que controla la organización que lo ofrece. No obliga a terceros como el proveedor de nube.',
           'No: solo cubre lo que controla la empresa',
           'Sí: el puerto seguro obliga a todos',
           'Sí: siempre que el proveedor sea extranjero',
           'Sí: siempre que no encuentres nada',
           correct_at=2),
        mc('¿Por qué casi todas las políticas prohíben la denegación de servicio?',
           'Una denegación de servicio deja sin servicio a usuarios reales que no aceptaron participar, y casi nunca demuestra algo que no se pueda mostrar de otra forma.',
           'Afecta a usuarios reales que no aceptaron',
           'Porque es muy difícil de hacer bien',
           'Porque no existen herramientas para eso',
           'Porque se considera un hallazgo menor',
           correct_at=3),
        mc('Encuentras una falla y le escribes a la empresa: "págame o la publico". ¿Qué es eso?',
           'Condicionar el silencio a un pago no es un programa de recompensas: puede ser extorsión, aunque la falla sea real. Además, te deja fuera del puerto seguro.',
           'Puede ser extorsión, aunque sea real',
           'Un bug bounty informal y aceptado',
           'Una divulgación coordinada rápida',
           'Una negociación normal del oficio',
           correct_at=0),
        mc('¿Qué hace el proyecto disclose.io?',
           'disclose.io publica plantillas abiertas de políticas de divulgación con términos de puerto seguro, para que las organizaciones las adopten.',
           'Publica plantillas abiertas de políticas',
           'Paga las recompensas de los programas',
           'Asigna los identificadores CVE',
           'Juzga las disputas entre investigadores',
           correct_at=1),
        act('Lee la política del Campus y decide qué acciones permite.',
            'Permitidas: probar con tus dos cuentas, escanear a 5 peticiones por segundo y publicar a los 90 días avisando. No permitidas: pagos (excluido), ingeniería social, entrar al perfil de otra persona, superar el límite de peticiones y pedir dinero.',
            Activity(
                type='classify',
                title='¿Lo permite la política?',
                instructions='Esta es la política de ejemplo:\n\n' + POLITICA + '\n\nDecide si cada acción está permitida.',
                success='Exacto. Si cumples cada regla, el puerto seguro te cubre; si te sales de una, quedas por tu cuenta.',
                hint='Revisa las cuatro partes de la política: alcance, reglas, divulgación y puerto seguro.',
                config={
                    'buckets': [{'id': 'si', 'label': 'Permitido'}, {'id': 'no', 'label': 'No permitido'}],
                    'items': [
                        {'id': 'cuentas', 'text': 'Probar el control de acceso del foro con dos cuentas creadas por ti.'},
                        {'id': 'escaneo', 'text': 'Escanear inscripciones.campus.rutseg.lab a 5 peticiones por segundo.'},
                        {'id': 'publicar', 'text': 'Publicar tu hallazgo 90 días después del reporte, avisando al equipo.'},
                        {'id': 'pagos', 'text': 'Probar el checkout de pagos.campus.rutseg.lab.'},
                        {'id': 'correo', 'text': 'Enviar un correo falso a la secretaría para pedirle su clave.'},
                        {'id': 'perfil', 'text': 'Abrir el perfil de otro estudiante para demostrar el IDOR.'},
                        {'id': 'carga', 'text': 'Lanzar 500 peticiones por segundo para ver si el portal aguanta.'},
                        {'id': 'dinero', 'text': 'Pedir dinero a cambio de no publicar la falla.'},
                    ],
                },
                solution={'answers': {'cuentas': 'si', 'escaneo': 'si', 'publicar': 'si', 'pagos': 'no',
                                      'correo': 'no', 'perfil': 'no', 'carga': 'no', 'dinero': 'no'}},
            )),
    ],
)

CASO_FINAL = Lab(
    slug='caso-final-portal-de-inscripciones',
    title='Caso final: de la autorización al informe',
    content=r'''
## Objetivo

Al terminar habrás aplicado todo el curso en el encargo del portal de inscripciones: de la carta firmada al informe entregado.

''' + AVISO + r'''

## El escenario

Es el 1 de diciembre. Tienes la carta firmada (la que corregiste), la bitácora abierta y una semana. Esto pasa:

1. **Lunes.** En el reconocimiento aparecen tres nombres nuevos: `admin.inscripciones.campus.rutseg.lab`, `pagos.campus.rutseg.lab` y `cdn.campus.rutseg.lab`.
2. **Martes.** `/api/aspirantes` le muestra a cualquier usuario con sesión los datos de **todos** los aspirantes, incluidos menores de edad.
3. **Miércoles.** La causa está en **FormularioPro**, el componente del fabricante que usan otras universidades.
4. **Jueves.** Un compañero de otro equipo te dice: "Prueba de una vez el checkout de pagos, que seguro tiene fallas".
5. **Viernes.** Entregas el informe.

## Lo que ya sabes

| Situación | Qué hacer | Dónde lo viste |
|---|---|---|
| Nombres nuevos | Comprobar de quién son; lo que no está en la carta se pregunta | ¿Está dentro del alcance? |
| Datos de menores | Parar, evidencia mínima, avisar ya, enmascarar | Datos personales |
| Componente de un tercero | Divulgación coordinada, con el Campus | Divulgación coordinada |
| "Prueba el checkout" | Está excluido en la carta: no se toca | La carta de autorización |
| La evidencia | Huella SHA-256 en la bitácora, cifrada, borrado con constancia | Evidencias y bitácora |
| Tu motivación | Autorización, alcance e intención | Hacker ético |

## 🧪 Pruébalo tú

1. Decide qué hacer con cada situación de la semana.
2. Ordena el manejo del hallazgo del martes.
3. Revisa el informe final antes de entregarlo.

## Idea clave

El trabajo ético no es un paso al final: es **cada decisión de la semana**. Al aprobar este lab terminas el curso y recibes su certificado, que acredita lo que aprendiste, no una autorización para probar sistemas.
''',
    questions=[
        mc('El lunes aparece admin.inscripciones.campus.rutseg.lab, en el servidor del alcance pero sin estar en la carta. ¿Qué haces?',
           'Lo que no está escrito no está autorizado, aunque esté en el mismo servidor. Se anota y se pide por escrito ampliar el alcance antes de probarlo.',
           'Pides por escrito ampliar el alcance',
           'Lo pruebas, porque es el mismo servidor',
           'Lo pruebas fuera del horario de clases',
           'Lo ignoras y no lo anotas en ningún lado',
           correct_at=2),
        mc('El hallazgo del martes expone datos de menores de edad. ¿Cambia algo?',
           'Los datos de niños, niñas y adolescentes tienen protección reforzada: se avisa de inmediato y se cuida aún más el enmascaramiento. El hallazgo sigue en el informe.',
           'Sí: más cuidado al enmascarar y avisar ya',
           'No: todos los datos se tratan igual',
           'Sí: hay que borrar el hallazgo del informe',
           'No: los menores no tienen datos personales',
           correct_at=0),
        mc('La causa del hallazgo está en un componente que usan otras universidades. ¿Quién le avisa al fabricante?',
           'El Campus es tu cliente y la información es confidencial: la divulgación coordinada al fabricante se hace con el Campus y según lo que diga la carta.',
           'El Campus, contigo, de forma coordinada',
           'Nadie: es un problema de cada universidad',
           'Tú, publicándolo en redes para que reaccionen',
           'La Policía, que debe abrir una investigación',
           correct_at=1),
        mc('El certificado de este curso, ¿te autoriza a hacer pruebas de seguridad?',
           'Un certificado acredita lo que aprendiste. La autorización para probar un sistema solo la da quien tiene el derecho sobre él.',
           'No: autoriza el dueño de cada sistema',
           'Sí: en cualquier sistema de Colombia',
           'Sí: en los sistemas de tu universidad',
           'Sí: durante un año desde que lo recibes',
           correct_at=3),
        act('Decide qué haces con cada situación de la semana.',
            'Hazlo: comprobar los subdominios, guardar la evidencia mínima y avisar de inmediato. Para y pregunta: admin (no está en la carta) y contactar al fabricante (se coordina con el Campus). No lo hagas: el checkout excluido, seguir consultando la API y contarlo en redes.',
            Activity(
                type='classify',
                title='La semana del encargo',
                instructions='Repasa el escenario y ubica cada acción.',
                success='Así se trabaja: lo autorizado se hace bien, lo dudoso se pregunta y lo prohibido no se toca.',
                hint='Lo que está en la carta y no empeora las cosas, se hace. Lo que no está en la carta o involucra a otros, se pregunta. Lo excluido o lo que expone a alguien, no.',
                config={
                    'buckets': [
                        {'id': 'hazlo', 'label': 'Hazlo'},
                        {'id': 'pregunta', 'label': 'Para y pregunta primero'},
                        {'id': 'no', 'label': 'No lo hagas'},
                    ],
                    'items': [
                        {'id': 'dig', 'text': 'Comprobar con dig a dónde apunta cada nombre nuevo.'},
                        {'id': 'captura', 'text': 'Guardar una captura con los datos tapados y el conteo de registros.'},
                        {'id': 'avisar', 'text': 'Avisar a Andrea por el contacto de emergencia apenas ves los datos.'},
                        {'id': 'admin', 'text': 'Probar admin.inscripciones, que no está en la carta.'},
                        {'id': 'fabricante', 'text': 'Escribirle por tu cuenta al fabricante de FormularioPro con todos los detalles.'},
                        {'id': 'checkout', 'text': 'Probar el checkout de pagos, como sugiere tu compañero.'},
                        {'id': 'contar', 'text': 'Seguir consultando /api/aspirantes para ver cuántos menores hay.'},
                        {'id': 'redes', 'text': 'Contar el hallazgo en tus redes "sin dar nombres".'},
                    ],
                },
                solution={'answers': {'dig': 'hazlo', 'captura': 'hazlo', 'avisar': 'hazlo', 'admin': 'pregunta',
                                      'fabricante': 'pregunta', 'checkout': 'no', 'contar': 'no', 'redes': 'no'}},
            )),
        act('Ordena el manejo del hallazgo del martes, de principio a fin.',
            'Parar, guardar la evidencia con su huella, avisar, documentar enmascarado, coordinar con el Campus el reporte al fabricante y, al cerrar, borrar con constancia.',
            Activity(
                type='order',
                title='El hallazgo del martes',
                instructions='`/api/aspirantes` muestra los datos de todos los aspirantes. Pon en orden lo que haces desde ese momento hasta el cierre del trabajo.',
                success='Ese es el recorrido completo del curso, en un solo hallazgo.',
                hint='Empieza por no empeorar la situación y termina con el cierre del trabajo.',
                config={'steps': [
                    {'id': 'parar', 'text': 'Dejar de consultar la API'},
                    {'id': 'evidencia', 'text': 'Guardar la evidencia mínima y anotar su huella SHA-256 en la bitácora'},
                    {'id': 'avisar', 'text': 'Avisar al contacto de emergencia del Campus'},
                    {'id': 'informe', 'text': 'Documentar el hallazgo enmascarado en el informe'},
                    {'id': 'coordinar', 'text': 'Con el Campus, reportar al fabricante y acordar un plazo'},
                    {'id': 'borrar', 'text': 'Al cerrar, borrar las evidencias y dejar constancia'},
                ]},
                solution={'order': ['parar', 'evidencia', 'avisar', 'informe', 'coordinar', 'borrar']},
            )),
        act('Revisa el informe final y corrige la línea que no debe ir.',
            'La línea 9 adjunta una copia completa de la base de aspirantes. Sobra: para demostrar la falla bastan el conteo y la captura con los datos tapados. Cifrarla o recortarla sigue entregando datos que nadie necesita.',
            Activity(
                type='code_review',
                title='El informe del viernes',
                instructions='Este es el resumen del informe. **Haz clic en la línea que no debe ir así** y elige cómo corregirla antes de entregarlo.',
                success='Perfecto: el informe demuestra la falla sin entregar los datos de nadie. Con esto terminas el encargo.',
                hint='Busca la línea que entrega más datos de los necesarios para demostrar la falla.',
                config={
                    'language': 'informe',
                    'wrap': True,
                    'lineLabel': 'Haz clic en la línea que no debe ir así',
                    'fixLabel': 'Elige cómo corregirla',
                    'code': ('INFORME — Portal de inscripciones (1 al 5 de diciembre)\n'
                             'Alcance: inscripciones.campus.rutseg.lab y 10.20.30.15\n'
                             'H1 (alta): /api/aspirantes muestra los datos de todos\n'
                             'Evidencia: evidencia-03.png, con su SHA-256 en la bitácora\n'
                             'Datos: 1204 registros expuestos; ejemplo como "Aspirante A"\n'
                             'H2 (media): admin.inscripciones expuesto; falta ampliar el alcance\n'
                             'Fuera del alcance: pagos y cdn son de terceros; no se probaron\n'
                             'Causa de H1: FormularioPro; se coordina con el fabricante\n'
                             'Anexo: base_aspirantes.csv, copia completa como prueba\n'
                             'Evidencias: se borran el 12 de diciembre, con constancia'),
                    'fixes': [
                        {'id': 'quitar', 'text': 'Quitar el anexo y dejar solo el conteo y la captura con datos tapados'},
                        {'id': 'cifrar', 'text': 'Cifrar el anexo con una clave que va en el mismo correo'},
                        {'id': 'menores', 'text': 'Dejar el anexo, pero solo con los aspirantes menores de edad'},
                        {'id': 'final', 'text': 'Mover el anexo al final del informe para que no se vea'},
                    ],
                },
                solution={'line': 9, 'fix': 'quitar',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo sigue entregando datos personales que no hacen falta para demostrar la falla.',
                          'wrongLineFeedback': 'Esa línea está bien. Busca la que entrega más datos de los necesarios.'},
            )),
    ],
)

MODULO_3 = Module(
    slug='reportar-y-divulgar',
    title='Reportar y divulgar',
    description='Cómo se coordina una falla que afecta a muchos (CVE, ColCERT y plazos), cómo leer la política de un programa de recompensas y su puerto seguro, y un caso final de la carta al informe.',
    labs=[DIVULGACION, BUG_BOUNTY, CASO_FINAL],
)
