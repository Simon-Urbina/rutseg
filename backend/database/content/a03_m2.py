from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A03 · Módulo 2 — El pipeline y la integridad de lo que se publica
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

WORKFLOW = '''name: pruebas-del-pr
on:
  pull_request_target:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: ${{ github.event.pull_request.head.sha }}
      - run: npm ci
      - run: npm test
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}'''

PIPELINE = Lab(
    slug='asegurando-el-pipeline-cicd',
    title='Asegurar el pipeline de CI/CD',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás por qué el pipeline de CI/CD es parte de la cadena de suministro, qué configuraciones lo exponen (permisos de más, *actions* sin fijar, código de terceros con secretos) y cómo endurecerlo.

## El escenario

El Campus usa GitHub Actions: con cada PR corren las pruebas y con cada *merge* a `main` se construye y se despliega. El pipeline tiene acceso a los secretos de la base de datos, de la nube y de npm.

## Por qué el pipeline es un blanco

Quien controla el pipeline controla **lo que se despliega**, sin tocar el código revisado (así fue SolarWinds). Y el pipeline guarda los secretos más valiosos del proyecto.

## Lo que hay que proteger

| Elemento | Riesgo | Defensa |
|---|---|---|
| Rama `main` | Que alguien suba código sin revisión | Protección de rama, PR obligatorio y aprobación de otra persona |
| Permisos del token del CI | Que un paso pueda escribir en el repo o publicar | `permissions:` mínimos (por defecto `contents: read`) |
| *Actions* de terceros | Que la versión cambie y se vuelva maliciosa | Fijar a un **commit SHA**, no a `@main` ni solo a una etiqueta |
| Secretos | Que un paso cualquiera los lea | Solo en el *job* que los necesita; OIDC en lugar de claves fijas de la nube |
| PR de forks | Que código ajeno corra con tus secretos | Usar `pull_request`, no `pull_request_target`, para probar código del PR |

## La trampa de `pull_request_target`

Con `pull_request` el código de un fork corre **sin secretos**. Con `pull_request_target` el workflow corre **con los secretos y permisos del repositorio**. Si además hace *checkout* del código del PR y lo ejecuta (`npm ci`, `npm test`), cualquiera puede abrir un PR que robe esos secretos.

## Firmar y revisar

- **Commits firmados** (`git log --show-signature`) para saber quién escribió qué.
- Revisión obligatoria también de los cambios al propio workflow (`.github/workflows/`), con un archivo `CODEOWNERS`.
- Registro de quién aprobó cada despliegue.

## 🧪 Pruébalo tú

1. Revisa el workflow de pruebas del Campus y encuentra la configuración que entrega los secretos a código ajeno.
2. Ordena las defensas del pipeline de la más general a la más específica.

## Idea clave

El pipeline merece **la misma o más seguridad** que lo que despliega: permisos mínimos, dependencias fijadas, secretos donde hacen falta y nada de código ajeno con llaves de la casa.
''',
    questions=[
        mc('¿Por qué el pipeline de CI/CD es un blanco atractivo?',
           'Controla lo que se despliega y guarda los secretos más valiosos. Comprometerlo permite alterar el software sin tocar el código revisado.',
           'Controla lo que se despliega y guarda los secretos',
           'Porque siempre está expuesto a internet sin contraseña',
           'Porque es donde se guardan los datos de los usuarios',
           'Porque los atacantes no pueden llegar al código fuente',
           correct_at=0),
        mc('¿Qué diferencia hay entre usar uses: org/action@main y uses: org/action@<SHA>?',
           'Una rama o etiqueta puede apuntar a código nuevo en cualquier momento; un commit SHA fija exactamente el código que se revisó.',
           'El SHA fija el código exacto; main puede cambiar en cualquier momento',
           'El SHA hace que la action corra más rápido en el runner',
           'main es más seguro porque siempre trae los últimos parches',
           'No hay diferencia: GitHub resuelve los dos al mismo commit',
           correct_at=2),
        mc('¿Qué riesgo tiene pull_request_target combinado con hacer checkout del código del PR?',
           'El workflow corre con los secretos del repositorio y ejecuta código que escribió cualquiera desde un fork: puede robarlos.',
           'Ejecuta código ajeno con los secretos del repositorio',
           'Impide que se ejecuten las pruebas de los forks',
           'Hace que el PR se fusione sin aprobación',
           'Borra la rama main cuando el PR se cierra',
           correct_at=1),
        mc('¿Qué permisos debería tener por defecto el token del CI?',
           'Mínimo privilegio: solo lectura del contenido, y permisos adicionales únicamente en el job que los necesite.',
           'Solo lectura, y más permisos solo donde haga falta',
           'Escritura en todo, para no bloquear ningún paso',
           'Los mismos permisos que el dueño del repositorio',
           'Permisos de administrador solo los fines de semana',
           correct_at=3),
        mc('¿Qué ventaja tiene OIDC frente a guardar claves fijas de la nube en los secretos del CI?',
           'Con OIDC el CI obtiene credenciales temporales en cada ejecución; no hay una clave permanente que se pueda robar y reutilizar.',
           'Da credenciales temporales en lugar de una clave permanente',
           'Permite que el CI corra sin conexión a internet',
           'Hace innecesario revisar los permisos en la nube',
           'Cifra el código fuente antes de construirlo',
           correct_at=0),
        act('Revisa el workflow de pruebas del Campus y encuentra la configuración que entrega los secretos a código ajeno.',
            'La línea 3 usa pull_request_target: el workflow corre con los secretos del repositorio, y luego hace checkout del código del PR y lo ejecuta. Con pull_request, el código del fork corre sin secretos.',
            Activity(
                type='code_review',
                title='Pruebas con las llaves de la casa',
                instructions='Este workflow corre las pruebas de cada PR, incluidos los que vienen de forks. **Haz clic en la línea** que hace que el código ajeno corra con secretos y elige el arreglo.',
                success='Exacto: pull_request_target + checkout del PR = código de cualquiera con DATABASE_URL y NPM_TOKEN. Con pull_request, el fork corre sin secretos.',
                hint='Mira el disparador del workflow: ¿con qué contexto corre cuando el PR viene de un fork?',
                config={'language': 'yaml', 'code': WORKFLOW, 'fixes': [
                    {'id': 'pr', 'text': 'Usar on: pull_request para probar el código del PR, sin secretos del repositorio'},
                    {'id': 'pin', 'text': 'Fijar actions/checkout a un commit SHA y dejar el resto igual'},
                    {'id': 'mask', 'text': 'Enmascarar los secretos en los registros del job'},
                    {'id': 'branch', 'text': 'Limitar el disparador a la rama develop en vez de main'},
                ]},
                solution={'line': 3, 'fix': 'pr',
                          'lineFeedback': 'Esa es la línea. Pero ese arreglo deja los secretos al alcance del código del PR. Busca el que cambia el contexto en que corre.'},
            )),
        act('Ordena las defensas del pipeline desde la base (quién puede cambiar qué) hasta el detalle de cada paso.',
            'Primero se controla quién puede cambiar el código y el workflow, luego los permisos del token, después las dependencias del pipeline y por último dónde viven los secretos.',
            Activity(
                type='order',
                title='Endurecer el pipeline paso a paso',
                instructions='El Campus va a endurecer su CI. Pon las medidas en el orden en que conviene aplicarlas, de la más general a la más específica.',
                success='Así se construye por capas: quién cambia, con qué permisos, con qué piezas y con qué secretos.',
                hint='Antes de afinar un paso del workflow, asegúrate de que nadie pueda cambiar el workflow sin revisión.',
                config={'steps': [
                    {'id': 'rama', 'text': 'Proteger main: PR obligatorio y aprobación de otra persona'},
                    {'id': 'owners', 'text': 'Exigir revisión de CODEOWNERS en .github/workflows/'},
                    {'id': 'perm', 'text': 'Poner permissions: contents: read por defecto en todos los workflows'},
                    {'id': 'sha', 'text': 'Fijar cada action de terceros a un commit SHA'},
                    {'id': 'oidc', 'text': 'Cambiar las claves fijas de la nube por OIDC solo en el job de despliegue'},
                ]},
                solution={'order': ['rama', 'owners', 'perm', 'sha', 'oidc']},
            )),
    ],
)

SALIDA_SHA = '''campus-backend-2.4.0.tar.gz: FAILED
sha256sum: WARNING: 1 computed checksum did NOT match'''

INTEGRIDAD = Lab(
    slug='verificacion-de-integridad-y-despliegues-escalonados',
    title='Verificar lo que se instala y desplegar por etapas',
    content=r'''
## Objetivo

Al terminar sabrás verificar que un artefacto es el que se publicó (checksums y firmas), qué es la procedencia de un build (SLSA) y por qué desplegar por etapas limita el daño cuando algo sale mal.

## El escenario

El servidor del Campus descarga cada noche el paquete `campus-backend-2.4.0.tar.gz` de un almacenamiento compartido y lo despliega. ¿Cómo sabe que es exactamente el que construyó el CI?

## Checksum: la huella del archivo

Un hash (SHA-256) cambia por completo si cambia un solo byte. El CI publica el hash junto al artefacto y quien lo descarga lo comprueba:

```bash
sha256sum -c campus-backend-2.4.0.tar.gz.sha256
```

Si el resultado es `OK`, el archivo no cambió. Si es `FAILED`, **no se usa**.

## Checksum o firma

| Mecanismo | Qué confirma | Límite |
|---|---|---|
| Checksum | Que el archivo no cambió respecto al hash publicado | Si el atacante cambia el archivo **y** el hash, no lo detecta |
| Firma digital | Que lo publicó quien tiene la clave privada, y que no cambió | Hay que proteger la clave (o usar firmas sin clave larga, como Sigstore) |

Para imágenes de contenedor, **cosign** (Sigstore) firma y verifica: `cosign verify`.

## Procedencia: ¿de dónde salió este binario?

**SLSA** (*Supply-chain Levels for Software Artifacts*) define niveles de garantía sobre cómo se construyó un artefacto: en un sistema controlado, desde un commit concreto y con un registro firmado (*provenance*). La idea: poder demostrar que el binario que corre en producción salió de **ese** código, en **ese** pipeline.

## Desplegar por etapas

Aunque todo esté firmado, una actualización puede venir mal (por error o por ataque). En julio de 2024, una actualización defectuosa de un producto de seguridad llegó **al mismo tiempo** a millones de equipos Windows y los dejó sin arrancar. Desplegar por etapas habría limitado el daño:

1. **Canario**: un porcentaje pequeño de servidores (o usuarios).
2. Vigilar errores y métricas.
3. Ampliar por anillos solo si todo va bien.
4. Tener listo el **rollback** automático.

## 🧪 Pruébalo tú

1. Verifica el paquete que descargó el servidor del Campus.
2. Ordena un despliegue por etapas.

## Idea clave

Antes de ejecutar, **verifica** (hash, firma, procedencia). Al desplegar, **avanza por etapas** para que un error no le llegue a todos a la vez.
''',
    questions=[
        mc('El hash publicado no coincide con el del archivo descargado. ¿Qué haces?',
           'Un hash distinto significa que el archivo cambió. No se usa; se investiga y se vuelve a descargar de la fuente oficial.',
           'No usarlo e investigar de dónde salió el cambio',
           'Usarlo, porque el nombre del archivo es correcto',
           'Calcular otro hash con MD5 y usarlo si coincide',
           'Usarlo solo en el ambiente de pruebas',
           correct_at=0),
        mc('¿Qué confirma una firma digital que un checksum solo no confirma?',
           'La firma confirma quién lo publicó (quien tiene la clave privada) además de la integridad. Un checksum solo dice que coincide con el hash publicado.',
           'Quién publicó el artefacto, además de que no cambió',
           'Que el artefacto no tiene vulnerabilidades conocidas',
           'Que el artefacto se descargó más rápido',
           'Que el artefacto se puede descomprimir sin errores',
           correct_at=3),
        mc('¿Qué busca demostrar la procedencia (provenance) de SLSA?',
           'Que el artefacto salió de un commit concreto en un sistema de construcción controlado, con un registro firmado de cómo se construyó.',
           'De qué código y con qué pipeline salió el artefacto',
           'Cuántas personas descargaron el artefacto',
           'Qué licencia tiene cada dependencia del artefacto',
           'En qué país está el servidor que lo construyó',
           correct_at=1),
        mc('¿Qué es un despliegue canario?',
           'Se entrega la versión nueva primero a una parte pequeña de servidores o usuarios, se vigila y luego se amplía.',
           'Entregar primero a una parte pequeña y luego ampliar',
           'Desplegar a todos los servidores al mismo tiempo',
           'Desplegar solo en horario nocturno',
           'Desplegar una versión vieja para comparar',
           correct_at=2),
        mc('¿Qué enseña el incidente de julio de 2024 con la actualización defectuosa de seguridad?',
           'Llegó a millones de equipos a la vez. Desplegar por etapas habría detectado el fallo en un grupo pequeño antes de afectar a todos.',
           'Que las actualizaciones deben llegar por etapas',
           'Que nunca hay que actualizar el software de seguridad',
           'Que las firmas digitales no sirven para nada',
           'Que Windows no debe usarse en servidores',
           correct_at=0),
        act('Verifica el paquete que descargó el servidor del Campus contra el hash que publicó el CI.',
            'sha256sum -c compara el archivo con el hash publicado. FAILED significa que el archivo no es el que construyó el CI: no se despliega.',
            Activity(
                type='terminal',
                title='¿Es el mismo archivo?',
                instructions=(
                    '## Escenario\n\n'
                    'En la carpeta están el paquete `campus-backend-2.4.0.tar.gz` y el archivo `campus-backend-2.4.0.tar.gz.sha256` '
                    'que publicó el CI.\n\n'
                    '## Tu tarea\n\n'
                    'Verifica el paquete contra ese hash con `sha256sum` y la opción de comprobar (`-c`).'
                ),
                expected='sha256sum -c campus-backend-2.4.0.tar.gz.sha256',
                accepted=['sha256sum --check campus-backend-2.4.0.tar.gz.sha256', 'sha256sum -c ./campus-backend-2.4.0.tar.gz.sha256'],
                hint='La opción -c recibe el archivo .sha256, no el paquete.',
                config={'output': SALIDA_SHA},
                success='FAILED: el archivo no es el que construyó el CI. Alguien lo cambió en el almacenamiento compartido. No se despliega y se abre un incidente.',
            )),
        act('Ordena un despliegue por etapas de la versión 2.5 del Campus.',
            'Se verifica el artefacto, se entrega a un grupo pequeño, se vigila, se amplía por anillos y se mantiene el rollback listo en todo momento.',
            Activity(
                type='order',
                title='Desplegar sin apostar todo',
                instructions='Pon los pasos del despliegue de la versión 2.5 en orden.',
                success='Ese orden limita el daño: si algo sale mal, lo ve el 5 % y no el 100 %.',
                hint='Lo primero es saber que el artefacto es legítimo; lo último, llegar a todos.',
                config={'steps': [
                    {'id': 'verificar', 'text': 'Verificar la firma y la procedencia del artefacto 2.5'},
                    {'id': 'canario', 'text': 'Desplegar en el 5 % de los servidores (canario)'},
                    {'id': 'vigilar', 'text': 'Vigilar errores, latencia y alertas durante una hora'},
                    {'id': 'anillo', 'text': 'Ampliar al 50 % si las métricas están sanas'},
                    {'id': 'todos', 'text': 'Desplegar al 100 % y mantener el rollback disponible'},
                ]},
                solution={'order': ['verificar', 'canario', 'vigilar', 'anillo', 'todos']},
            )),
    ],
)

MODULO_2 = Module(
    slug='endurecimiento-del-pipeline',
    title='El pipeline y la integridad de lo que se publica',
    description='Cómo se protege el CI/CD (permisos, actions fijadas, secretos, forks) y cómo se verifica y despliega lo que sale de él.',
    labs=[PIPELINE, INTEGRIDAD],
)
