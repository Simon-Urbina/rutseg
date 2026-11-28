from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A03 · Módulo 3 — Responder y gobernar la cadena de suministro
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

LOG_CI = [
    ['#1418', 'lun 08:02', 'main', 'campus-utils@1.4.0', 'npm ci', 'ok'],
    ['#1419', 'lun 15:40', 'feat/foro', 'campus-utils@1.4.0', 'npm ci', 'ok'],
    ['#1420', 'mar 09:11', 'main', 'tiny-color@3.2.1', 'npm install', 'ok'],
    ['#1421', 'mar 09:58', 'fix/login', 'tiny-color@3.2.2', 'npm install', 'ok'],
    ['#1422', 'mar 10:30', 'main', 'tiny-color@3.2.2', 'npm install', 'ok'],
    ['#1423', 'mar 16:05', 'main', 'tiny-color@3.2.1', 'npm ci', 'ok'],
    ['#1424', 'mié 08:20', 'feat/ligas', 'tiny-color@3.2.1', 'npm ci', 'ok'],
]

RESPUESTA = Lab(
    slug='responder-a-una-dependencia-comprometida',
    title='Responder cuando una dependencia se compromete',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás qué hacer, y en qué orden, cuando se anuncia que una dependencia que usas fue comprometida: saber si te afecta, contener, limpiar y aprender.

## El escenario

Miércoles, 9 a. m. Un aviso de seguridad: *"tiny-color 3.2.2 publicada el martes contiene malware: al instalarse roba variables de entorno. La 3.2.1 está limpia."* El Campus usa `tiny-color` en el frontend.

## Las preguntas, en orden

1. **¿La tenemos?** El SBOM y el lockfile responden en segundos: ¿qué versión está en `main`?
2. **¿Se instaló la versión mala en algún lado?** Aquí importa el **CI y las máquinas de los desarrolladores**, no solo producción: el malware corre al **instalar**.
3. **¿Qué secretos estaban disponibles** donde se instaló? Variables del runner, tokens npm, claves de la nube.

## Contener y limpiar

- Fijar la versión limpia (o quitar la dependencia) y regenerar el lockfile.
- **Rotar** todos los secretos que estuvieron expuestos en esos builds, aunque no haya evidencia de uso.
- Revisar los registros de la nube y del registro de paquetes por accesos con esas credenciales.
- Limpiar las cachés del CI que pudieran tener la versión mala.

## Por qué `npm ci` ayuda

`npm ci` instala **exactamente** lo del lockfile. Un job con `npm install` puede traer una versión nueva dentro del rango (`^3.2.0` acepta 3.2.2) apenas se publica. Por eso los builds con `npm install` son los primeros sospechosos.

## Aprender

- ¿Por qué un job usaba `npm install`? → corregirlo.
- ¿Teníamos los secretos disponibles en la etapa de instalación? → separarlos.
- ¿Nos enteramos tarde? → alertas automáticas de los avisos de seguridad.

## 🧪 Pruébalo tú

1. Revisa el registro del CI y encuentra los builds que instalaron la versión comprometida.
2. Ordena la respuesta al incidente.

## Idea clave

Con SBOM, lockfile y registros del CI, *"¿nos afecta?"* se responde en minutos. Y si te afectó: **rota los secretos** aunque no veas el robo.
''',
    questions=[
        mc('Se anuncia que una dependencia que usas fue comprometida. ¿Qué preguntas primero?',
           'Lo primero es saber si la tienes y en qué versión: el SBOM y el lockfile lo responden en segundos.',
           '¿La tenemos y en qué versión?',
           '¿Quién publicó la dependencia?',
           '¿Cuántas estrellas tiene en GitHub?',
           '¿Qué licencia tiene la dependencia?',
           correct_at=0),
        mc('¿Por qué hay que revisar el CI y no solo producción?',
           'Este tipo de malware se ejecuta al instalar el paquete. Cualquier lugar donde se instaló (runners, equipos de desarrollo) quedó expuesto.',
           'Porque el malware corre al instalar, también en el CI',
           'Porque producción nunca instala dependencias',
           'Porque el CI guarda copias de la base de datos',
           'Porque los atacantes solo apuntan al CI',
           correct_at=2),
        mc('No hay evidencia de que usaran los secretos expuestos en los builds afectados. ¿Los rotas?',
           'Sí. Si estuvieron al alcance del malware, hay que asumir que se filtraron; esperar evidencia da ventaja al atacante.',
           'Sí: se asume que se filtraron y se rotan',
           'No: sin evidencia no hace falta',
           'Solo si el atacante avisa que los tiene',
           'Solo los de producción, no los del CI',
           correct_at=3),
        mc('¿Por qué un job con npm install es más riesgoso que uno con npm ci en este caso?',
           'npm install puede traer una versión nueva dentro del rango permitido apenas se publica; npm ci instala solo lo del lockfile.',
           'Puede traer una versión nueva apenas se publica',
           'Porque npm install no descarga las transitivas',
           'Porque npm ci corre sin conexión a internet',
           'Porque npm install borra el lockfile al final',
           correct_at=1),
        mc('Después de contener el incidente, ¿qué cambio evita que se repita igual?',
           'Usar npm ci en todos los jobs y separar los secretos de la etapa de instalación ataca la causa: versiones nuevas sin revisar y secretos al alcance.',
           'npm ci en todos los jobs y sin secretos al instalar',
           'Prohibir todas las dependencias de terceros',
           'Cambiar de npm a otro gestor de paquetes',
           'Desactivar las alertas de seguridad',
           correct_at=0),
        act('Revisa el registro del CI: ¿cuántos builds instalaron la versión comprometida tiny-color 3.2.2?',
            'Los builds #1421 y #1422 instalaron 3.2.2, los dos con npm install. Los secretos disponibles en esos dos builds se deben rotar.',
            Activity(
                type='log',
                title='¿Dónde se instaló?',
                instructions=(
                    'Este es el registro de dependencias instaladas por build en el CI del Campus. '
                    'Filtra por `3.2.2` y escribe **cuántos builds** instalaron la versión comprometida.'
                ),
                success='Dos builds: #1421 y #1422, ambos con npm install. Se rotan los secretos de esos runners y esos jobs pasan a npm ci.',
                hint='Filtra la columna de la dependencia por 3.2.2 y cuenta las filas.',
                config={
                    'columns': ['Build', 'Fecha', 'Rama', 'Dependencia instalada', 'Comando', 'Estado'],
                    'rows': LOG_CI,
                    'answerLabel': 'Número de builds afectados',
                },
                solution={'answer': '2', 'accept': ['dos'], 'mode': 'ci'},
            )),
        act('Ordena la respuesta al incidente de tiny-color.',
            'Primero se confirma el alcance, luego se contiene fijando la versión limpia, se rotan los secretos expuestos, se revisan accesos y al final se corrige la causa.',
            Activity(
                type='order',
                title='Respuesta paso a paso',
                instructions='Pon en orden lo que hace el equipo del Campus desde que llega el aviso.',
                success='Así se responde: alcance, contención, rotación, revisión y lección aprendida.',
                hint='Antes de rotar nada, hay que saber dónde se instaló. Y corregir la causa va al final.',
                config={'steps': [
                    {'id': 'alcance', 'text': 'Buscar en el SBOM y en los registros del CI dónde se instaló 3.2.2'},
                    {'id': 'fijar', 'text': 'Fijar tiny-color 3.2.1, regenerar el lockfile y limpiar la caché del CI'},
                    {'id': 'rotar', 'text': 'Rotar los secretos disponibles en los builds #1421 y #1422'},
                    {'id': 'revisar', 'text': 'Revisar en la nube y en npm accesos con esas credenciales'},
                    {'id': 'causa', 'text': 'Cambiar npm install por npm ci y sacar los secretos de la etapa de instalación'},
                ]},
                solution={'order': ['alcance', 'fijar', 'rotar', 'revisar', 'causa']},
            )),
    ],
)

GOBIERNO = Lab(
    slug='politicas-de-dependencias',
    title='Gobernar las dependencias: cuáles entran y cómo se mantienen',
    content=r'''
## Objetivo

Al terminar sabrás qué revisar antes de aceptar una dependencia nueva, cómo mantener las que ya tienes al día sin romper nada y qué señales indican que un proyecto es de confianza.

## El escenario

El equipo del Campus quiere una regla clara para los PR que agregan dependencias, porque cada mes llegan varios y nadie sabe con qué criterio aprobarlos.

## Antes de agregar: ¿la necesitamos?

Cada dependencia es código de otros que se ejecuta con tus permisos. Primero: **¿la función cabe en 20 líneas propias?** Para *left-pad* sí; para criptografía o un parser de JWT, **no** (ahí se usa una librería probada).

## Señales de un proyecto confiable

| Señal | Dónde mirarla |
|---|---|
| Mantenimiento activo | Commits y versiones recientes, issues atendidos |
| Varios mantenedores | Un solo mantenedor es un punto único de falla |
| Prácticas de seguridad | **OpenSSF Scorecard**: revisión de código, CI, firmas, política de seguridad |
| Popularidad real | Descargas y proyectos que dependen de él (sin confiar solo en esto) |
| Pocas dependencias propias | Menos árbol transitivo, menos superficie |
| Licencia compatible | Que el equipo legal la acepte |

## Mantener al día sin romper

- **Dependabot o Renovate** abren PR automáticos con las actualizaciones, con su changelog.
- El CI corre las pruebas en esos PR; se agrupan las de bajo riesgo (parches) y se revisan con calma las mayores.
- Las actualizaciones de seguridad van **primero** y con plazo (por ejemplo, críticas en 7 días).
- Un pequeño retraso deliberado (no instalar versiones publicadas hace menos de 1–3 días) evita caer en paquetes secuestrados que se detectan rápido.

## La política, escrita

1. Toda dependencia nueva pasa por PR con justificación.
2. Se revisan las señales de la tabla.
3. Se agrega con lockfile y se registra en el SBOM.
4. Se retira lo que ya no se usa.

## 🧪 Pruébalo tú

Aplica la política del Campus a varias dependencias propuestas.

## Idea clave

Cada dependencia es una relación de confianza a largo plazo. Se elige con criterio, se mantiene con automatización y se retira cuando sobra.
''',
    questions=[
        mc('Antes de agregar una dependencia, ¿cuál es la primera pregunta?',
           'Si la función es pequeña y simple, escribirla evita sumar código ajeno con tus permisos. Si es compleja o delicada (cripto), se usa una librería probada.',
           '¿De verdad la necesitamos o cabe en pocas líneas?',
           '¿Tiene un logo profesional en su página?',
           '¿Está escrita en el mismo lenguaje que el proyecto?',
           '¿La recomendó alguien en redes sociales?',
           correct_at=0),
        mc('¿Por qué un proyecto con un solo mantenedor es un riesgo?',
           'Si esa persona abandona el proyecto o su cuenta es secuestrada, nadie más revisa ni responde: es un punto único de falla.',
           'Porque es un punto único de falla si se va o lo atacan',
           'Porque los proyectos individuales no tienen licencia',
           'Porque npm no permite publicar a un solo mantenedor',
           'Porque siempre tienen más vulnerabilidades',
           correct_at=3),
        mc('¿Qué mide OpenSSF Scorecard?',
           'Revisa prácticas de seguridad del proyecto: revisión de código, CI, firmas, protección de ramas y política de seguridad, entre otras.',
           'Las prácticas de seguridad del proyecto',
           'La velocidad del código de la librería',
           'Cuántas descargas tuvo el último mes',
           'Si la licencia permite uso comercial',
           correct_at=1),
        mc('¿Para qué sirve esperar 1 a 3 días antes de instalar una versión recién publicada?',
           'Muchos paquetes secuestrados se detectan y retiran en horas o días. Un pequeño retraso evita instalarlos justo en ese intervalo.',
           'Para no caer en versiones maliciosas recientes',
           'Para que la versión se descargue más rápido',
           'Para que el registro calcule su checksum',
           'Para que la licencia entre en vigencia',
           correct_at=2),
        mc('¿Qué hacen Dependabot o Renovate?',
           'Abren pull requests automáticos con las actualizaciones de dependencias, para que el CI las pruebe y el equipo las revise.',
           'Abren PR automáticos con las actualizaciones',
           'Bloquean cualquier dependencia nueva del proyecto',
           'Reescriben las dependencias en código propio',
           'Firman los paquetes que publica el equipo',
           correct_at=0),
        act('Aplica la política del Campus a cada dependencia propuesta: ¿se aprueba o se rechaza?',
            'Se aprueban las librerías mantenidas, con varios responsables y buenas prácticas, para problemas que no conviene resolver a mano. Se rechazan las abandonadas, las innecesarias y las de origen dudoso.',
            Activity(
                type='classify',
                title='¿Entra o no entra?',
                instructions='Estos son PR que proponen dependencias nuevas. Aplica la política de la lección y decide.',
                success='Bien. La pregunta de fondo siempre es la misma: ¿vale la pena confiarle a este código los permisos del Campus?',
                hint='Fíjate en mantenimiento, número de mantenedores, Scorecard y si de verdad hace falta.',
                config={
                    'buckets': [{'id': 'si', 'label': 'Se aprueba'}, {'id': 'no', 'label': 'Se rechaza'}],
                    'items': [
                        {'id': 'a', 'text': 'Una librería de JWT con 12 mantenedores, versiones mensuales y Scorecard 8,5.'},
                        {'id': 'b', 'text': 'Un paquete de 3 líneas para saber si un número es par, con 40 dependencias propias.'},
                        {'id': 'c', 'text': 'Un parser de fechas sin commits desde 2019 y con issues de seguridad abiertos.'},
                        {'id': 'd', 'text': 'Argon2 para hashear contraseñas, mantenido por varios autores y auditado.'},
                        {'id': 'e', 'text': 'Un paquete publicado ayer por una cuenta nueva que "acelera express un 300 %".'},
                        {'id': 'f', 'text': 'El cliente oficial de PostgreSQL para Node, con historial largo y CI público.'},
                    ],
                },
                solution={'answers': {'a': 'si', 'b': 'no', 'c': 'no', 'd': 'si', 'e': 'no', 'f': 'si'}},
            )),
    ],
)

MODULO_3 = Module(
    slug='respuesta-y-gobierno',
    title='Responder y gobernar la cadena de suministro',
    description='Qué hacer cuando una dependencia se compromete y qué reglas evitan llegar ahí: criterios para aceptar dependencias y mantenerlas al día.',
    labs=[RESPUESTA, GOBIERNO],
)
