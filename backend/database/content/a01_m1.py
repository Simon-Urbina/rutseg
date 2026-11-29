from rutseg_content import Lab, Module, Activity, mc, act
from a01_cambios import CAMBIOS_2025

# ═════════════════════════════════════════════════════════════════════════════
# A01 · Módulo 1 — Fundamentos del control de acceso
# ═════════════════════════════════════════════════════════════════════════════

SALIDA_ADMIN = '''HTTP/1.1 200 OK
Content-Type: application/json

[
  {"usuario": "ana",     "correo": "ana@campus.rutseg.lab",     "rol": "estudiante"},
  {"usuario": "bruno",   "correo": "bruno@campus.rutseg.lab",   "rol": "estudiante"},
  {"usuario": "carla",   "correo": "carla@campus.rutseg.lab",   "rol": "docente"},
  {"usuario": "rectoria","correo": "rectoria@campus.rutseg.lab","rol": "admin"}
]'''

AUTENTICACION = Lab(
    slug='autenticacion-vs-autorizacion',
    title='Autenticación vs. autorización: la diferencia crítica',
    ethics=True,
    content=r'''
## Objetivo

Al terminar distinguirás autenticación de autorización, sabrás por qué el control de acceso tiene que vivir en el servidor y comprobarás en un caso simulado qué pasa cuando solo se esconde un botón.

## El escenario

**Campus RutSeg** es una plataforma ficticia de la universidad. Iniciaste sesión como **ana**, estudiante. En tu perfil ves tus notas y tus cursos; no ves el botón *Administrar usuarios*, que solo aparece a quienes tienen rol `admin`.

¿Eso significa que ana no puede administrar usuarios? Depende de **dónde** se tomó esa decisión.

## Dos preguntas distintas

| Concepto | Pregunta | Ejemplo en el Campus |
|---|---|---|
| **Autenticación** | ¿Quién eres? | ana escribe su clave y recibe una sesión |
| **Autorización** | ¿Qué puedes hacer? | ¿Puede ana ver la lista de todos los usuarios? |

Un sistema puede **autenticar** perfecto (clave fuerte, MFA, sesión segura) y aun así **autorizar** mal: deja que una persona identificada haga cosas que no le corresponden. Eso es el **Control de Acceso Roto**, la categoría **A01 del OWASP Top 10:2025**, la más frecuente de toda la lista.

## Dónde se toma la decisión

La interfaz (botones, menús, campos ocultos) se ejecuta en el navegador, y el navegador lo controla el usuario. Cualquiera puede:

- leer el JavaScript y encontrar rutas como `/api/admin/usuarios`,
- llamar a la API con `curl` o con las herramientas del navegador,
- cambiar un campo oculto o un parámetro de la URL.

Por eso **esconder el botón no es control de acceso**. La pregunta *"¿puede este usuario hacer esto?"* tiene que responderla **el servidor**, en cada petición.

```python
# ❌ El servidor solo revisa que haya sesión (autenticación)
@app.get("/api/admin/usuarios")
@requiere_sesion
def listar_usuarios(): ...

# ✅ Revisa también el rol (autorización)
@app.get("/api/admin/usuarios")
@requiere_sesion
@requiere_rol("admin")
def listar_usuarios(): ...
```

## Errores comunes

- Proteger la página `/admin` pero no los endpoints de la API que esa página usa.
- Confiar en datos que manda el cliente: `rol=admin` en una cookie, `es_admin: true` en el cuerpo.
- Revisar el permiso en un endpoint y olvidarlo en el endpoint "hermano" (el de exportar, el de borrar).

## 🧪 Pruébalo tú

1. Clasifica cada situación: ¿falla la autenticación o la autorización?
2. Con la sesión de ana, llama directamente al endpoint de administración y mira qué responde el servidor.

## Idea clave

Autenticar dice **quién eres**; autorizar decide **qué puedes hacer**. La segunda decisión se toma en el servidor, en cada petición, nunca en la interfaz.
''',
    questions=[
        mc('¿Qué pregunta responde la autorización?',
           'La autorización decide qué puede hacer un usuario ya identificado. La autenticación es la que responde quién es.',
           '¿Qué puede hacer este usuario?',
           '¿Quién es este usuario?',
           '¿Desde qué red se conecta?',
           '¿Cuándo inició su sesión?',
           correct_at=0),
        mc('¿En qué puesto está el Control de Acceso Roto en el OWASP Top 10:2025?',
           'Es la categoría A01, la primera de la lista: la falla más frecuente en las aplicaciones analizadas por OWASP.',
           'En el puesto 1 (A01)',
           'En el puesto 2 (A02)',
           'En el puesto 5 (A05)',
           'En el puesto 7 (A07)',
           correct_at=1),
        mc('Campus RutSeg esconde el botón "Administrar usuarios" a los estudiantes. ¿Por qué eso no basta?',
           'El navegador lo controla el usuario: puede leer el JavaScript y llamar a la API directamente. La decisión tiene que tomarla el servidor.',
           'Porque cualquiera puede llamar a la API sin usar el botón',
           'Porque el botón se puede ver con el modo oscuro activo',
           'Porque los estudiantes podrían hacer clic varias veces',
           'Porque los buscadores pueden indexar el botón escondido',
           correct_at=0),
        mc('Un endpoint tiene @requiere_sesion pero no revisa el rol. ¿Qué controla y qué no?',
           'Revisar la sesión es autenticación: confirma quién eres. Sin revisar el rol, cualquier usuario con sesión puede usar el endpoint.',
           'Controla quién eres, pero no qué puedes hacer',
           'Controla qué puedes hacer, pero no quién eres',
           'Controla las dos cosas, porque la sesión trae el rol',
           'No controla nada, porque la sesión es solo una cookie',
           correct_at=2),
        mc('Una app protege la página /admin, pero la API /api/admin/exportar no revisa el rol. ¿Qué pasa?',
           'Proteger la página no protege la API que la página usa. Un usuario sin permiso puede llamar a /api/admin/exportar directamente.',
           'Cualquier usuario con sesión puede exportar los datos',
           'Nadie puede exportar, porque la página está protegida',
           'Solo los administradores pueden exportar los datos',
           'La exportación falla porque no tiene botón visible',
           correct_at=3),
        act('Clasifica cada situación: ¿es una falla de autenticación o de autorización?',
            'Si el problema es confirmar quién es la persona, es autenticación. Si la persona ya está identificada y hace algo que no le corresponde, es autorización (control de acceso).',
            Activity(
                type='classify',
                title='¿Quién eres o qué puedes hacer?',
                instructions='Lee cada situación del Campus y ubícala según lo que falló: **confirmar quién es** la persona o **decidir qué puede hacer**.',
                success='Bien separado. El curso A01 se enfoca en la segunda columna: personas identificadas haciendo lo que no les corresponde.',
                hint='Pregúntate: ¿la persona ya inició sesión correctamente? Si sí, el problema es de autorización.',
                config={
                    'buckets': [{'id': 'authn', 'label': 'Falla de autenticación'}, {'id': 'authz', 'label': 'Falla de autorización'}],
                    'items': [
                        {'id': 'a', 'text': 'El login acepta la clave 123456 y no tiene límite de intentos.'},
                        {'id': 'b', 'text': 'bruno, con su sesión de estudiante, descarga las notas de carla cambiando un número en la URL.'},
                        {'id': 'c', 'text': 'Un enlace para recuperar la clave nunca vence y sirve para entrar meses después.'},
                        {'id': 'd', 'text': 'Un docente puede borrar cursos de otros docentes desde la API.'},
                        {'id': 'e', 'text': 'Cualquier estudiante con sesión puede llamar a /api/admin/usuarios.'},
                        {'id': 'f', 'text': 'La sesión sigue activa después de cerrar sesión en otro equipo.'},
                    ],
                },
                solution={'answers': {'a': 'authn', 'b': 'authz', 'c': 'authn', 'd': 'authz', 'e': 'authz', 'f': 'authn'}},
            )),
        act('Con tu sesión de estudiante, llama al endpoint de administración y comprueba si el servidor verifica tu rol.',
            'ana estaba autenticada pero no autorizada. La interfaz escondía el botón, pero el servidor no verificaba el rol: el control de acceso debe estar en el backend, en cada endpoint, con denegación por defecto.',
            Activity(
                type='terminal',
                title='El panel de administración que nadie protegió',
                instructions=(
                    '## Escenario\n\n'
                    'Iniciaste sesión en **Campus RutSeg** como `ana` (rol: estudiante). Tu sesión va en la cookie `sesion=ana`.\n\n'
                    'Esta petición a tu propio perfil funciona, como es de esperar:\n\n'
                    '```bash\ncurl -b sesion=ana https://campus.rutseg.lab/api/mi-perfil\n```\n\n'
                    '```\nHTTP/1.1 200 OK\n{"usuario":"ana","rol":"estudiante"}\n```\n\n'
                    'En el JavaScript de la página encontraste el endpoint `/api/admin/usuarios`, que la interfaz solo muestra a administradores.\n\n'
                    '## Tu misión\n\n'
                    'Con **tu misma sesión de estudiante**, llama directamente a ese endpoint para comprobar si el servidor verifica tu rol.\n\n'
                    '> Usa el mismo formato del comando de ejemplo y cambia solo la ruta.'
                ),
                expected='curl -b sesion=ana https://campus.rutseg.lab/api/admin/usuarios',
                accepted=['curl -i -b sesion=ana https://campus.rutseg.lab/api/admin/usuarios',
                          'curl -b sesion=ana https://campus.rutseg.lab/api/admin/usuarios -i',
                          'curl --cookie sesion=ana https://campus.rutseg.lab/api/admin/usuarios',
                          'curl -b "sesion=ana" https://campus.rutseg.lab/api/admin/usuarios',
                          'curl -H "Cookie: sesion=ana" https://campus.rutseg.lab/api/admin/usuarios'],
                hint='Copia el comando de ejemplo y reemplaza /api/mi-perfil por /api/admin/usuarios.',
                config={'output': SALIDA_ADMIN},
                success='El servidor respondió 200 OK con la lista completa de usuarios, correos y roles. Estás autenticada (tu sesión es válida), pero nadie verificó si estabas AUTORIZADA para ver eso: control de acceso roto.',
            )),
    ],
)

MODELOS = Lab(
    slug='modelos-y-politicas-de-acceso',
    title='Modelos de acceso: roles, atributos y denegar por defecto',
    content=r'''
## Objetivo

Al terminar conocerás los modelos de control de acceso más usados, sabrás leer una matriz de permisos y aplicarás dos principios que evitan la mayoría de errores: **denegar por defecto** y **mínimo privilegio**.

## El escenario

El equipo del Campus quiere ordenar quién puede hacer qué. Hoy cada endpoint decide a su manera: unos revisan el rol, otros el correo, otros nada. Te piden proponer un modelo único.

## Los modelos

| Modelo | Quién decide | Ejemplo |
|---|---|---|
| **DAC** (discrecional) | El dueño del recurso | Compartir un archivo de Drive con alguien |
| **MAC** (obligatorio) | El sistema, por etiquetas | Documentos *reservado* / *secreto* en el Estado |
| **RBAC** (por roles) | Permisos asignados a roles | estudiante, docente, admin |
| **ABAC** (por atributos) | Reglas sobre atributos | "Un docente edita notas **de sus propios cursos** y **antes del cierre**" |

En la práctica las aplicaciones combinan **RBAC** (qué tipo de usuario eres) con reglas de **propiedad** (¿este recurso es tuyo?), que es una forma sencilla de ABAC.

## La matriz de permisos del Campus

| Acción | estudiante | docente | admin |
|---|---|---|---|
| Ver **sus** notas | ✅ | — | ✅ |
| Ver notas de **su** curso | ❌ | ✅ | ✅ |
| Editar notas de **su** curso | ❌ | ✅ (antes del cierre) | ❌ |
| Listar todos los usuarios | ❌ | ❌ | ✅ |
| Borrar un curso | ❌ | ❌ | ✅ |

Fíjate: el admin **no** edita notas. Mínimo privilegio también aplica a los administradores.

## Dos principios que no se negocian

1. **Denegar por defecto.** Si no hay una regla que permita la acción, la respuesta es no. Un endpoint nuevo nace cerrado, no abierto.
2. **Mínimo privilegio.** Cada rol tiene solo lo que necesita para su trabajo, y nada más.

```python
PERMISOS = {
    "estudiante": {"ver_mis_notas"},
    "docente":    {"ver_notas_curso", "editar_notas_curso"},
    "admin":      {"ver_mis_notas", "ver_notas_curso", "listar_usuarios", "borrar_curso"},
}

def puede(usuario, accion):
    return accion in PERMISOS.get(usuario.rol, set())   # rol desconocido → conjunto vacío → no
```

## Dónde vive la política

En **un solo lugar** del servidor (un módulo o *middleware* de autorización) que todos los endpoints usan. Si cada endpoint reimplementa la regla, tarde o temprano uno se queda sin ella.

## 🧪 Pruébalo tú

Usa la matriz para decidir qué peticiones debe permitir el servidor y cuáles debe rechazar.

## Idea clave

Un modelo claro (roles + propiedad), aplicado en un único lugar, que **niega todo lo que no está permitido**.
''',
    questions=[
        mc('¿Qué modelo asigna permisos a roles como estudiante, docente y admin?',
           'RBAC (Role-Based Access Control) agrupa permisos en roles y asigna roles a los usuarios. Es el modelo más común en aplicaciones web.',
           'RBAC, control de acceso basado en roles',
           'MAC, control de acceso obligatorio',
           'DAC, control de acceso discrecional',
           'ACL, lista de control por archivo',
           correct_at=1),
        mc('"Un docente edita notas solo de sus cursos y antes del cierre." ¿Qué tipo de regla es?',
           'La regla depende de atributos del usuario, del recurso (de quién es el curso) y del contexto (la fecha). Eso es ABAC.',
           'Una regla por atributos (ABAC)',
           'Una regla obligatoria por etiquetas (MAC)',
           'Una regla discrecional del dueño (DAC)',
           'Una regla de autenticación multifactor',
           correct_at=0),
        mc('Se crea un endpoint nuevo y nadie le asignó permisos. Con "denegar por defecto", ¿qué pasa?',
           'Sin una regla que lo permita, la respuesta es no. Así un olvido deja algo cerrado en lugar de abierto.',
           'Nadie puede usarlo hasta que se defina quién puede',
           'Todos los usuarios con sesión pueden usarlo',
           'Solo lo pueden usar los usuarios recién creados',
           'Queda abierto hasta la siguiente revisión',
           correct_at=2),
        mc('¿Por qué en la matriz del Campus el admin no puede editar notas?',
           'Mínimo privilegio: cada rol tiene solo lo que su trabajo necesita. Editar notas es tarea del docente, no del administrador de la plataforma.',
           'Por mínimo privilegio: no lo necesita para su trabajo',
           'Porque el admin no tiene una sesión válida',
           'Porque las notas están cifradas para el admin',
           'Porque el admin ya puede borrar el curso entero',
           correct_at=3),
        mc('¿Cuál es el riesgo de que cada endpoint implemente su propia revisión de permisos?',
           'Con la regla repetida en muchos sitios, tarde o temprano un endpoint se queda sin ella o con una versión distinta. Centralizarla evita esos huecos.',
           'Que algún endpoint se quede sin la revisión',
           'Que el servidor responda un poco más lento',
           'Que los usuarios tengan que iniciar sesión dos veces',
           'Que la base de datos guarde permisos repetidos',
           correct_at=1),
        act('Usa la matriz de permisos para decidir qué peticiones debe permitir el servidor.',
            'La matriz combina el rol con la propiedad del recurso: un docente ve y edita solo su curso, un estudiante solo sus notas, y lo que no está en la matriz se niega.',
            Activity(
                type='classify',
                title='Aplicar la matriz de permisos',
                instructions=(
                    'Eres el módulo de autorización del Campus. Para cada petición, decide si se **permite** o se **niega** '
                    'según la matriz de la lección. Recuerda: lo que no está permitido, se niega.'
                ),
                success='Así razona un buen módulo de autorización: rol, propiedad del recurso y, si no hay regla, no.',
                hint='Fíjate en dos cosas: el rol de quien pide y si el recurso es suyo (su nota, su curso).',
                config={
                    'buckets': [{'id': 'si', 'label': 'Permitir'}, {'id': 'no', 'label': 'Negar'}],
                    'items': [
                        {'id': 'a', 'text': 'ana (estudiante) pide GET /api/notas/ana'},
                        {'id': 'b', 'text': 'ana (estudiante) pide GET /api/notas/bruno'},
                        {'id': 'c', 'text': 'carla (docente de Redes) edita una nota de Redes antes del cierre'},
                        {'id': 'd', 'text': 'carla (docente de Redes) edita una nota del curso de Bases de Datos'},
                        {'id': 'e', 'text': 'rectoria (admin) pide GET /api/admin/usuarios'},
                        {'id': 'f', 'text': 'rectoria (admin) cambia una nota de Redes'},
                        {'id': 'g', 'text': 'Un usuario con rol "invitado" (no está en la matriz) pide ver un curso'},
                    ],
                },
                solution={'answers': {'a': 'si', 'b': 'no', 'c': 'si', 'd': 'no', 'e': 'si', 'f': 'no', 'g': 'no'}},
            )),
    ],
)

MODULO_1 = Module(
    slug='fundamentos-control-acceso',
    title='Fundamentos del control de acceso',
    description='Qué es autorizar, por qué la decisión se toma en el servidor y cómo se organiza una política de permisos que niega por defecto.',
    labs=[CAMBIOS_2025, AUTENTICACION, MODELOS],
)
