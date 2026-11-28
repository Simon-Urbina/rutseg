from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A10 · Módulo 3 — Manejo centralizado y pruebas
# (en cada mc(), el primer texto después de la explicación es la opción CORRECTA)
# ═════════════════════════════════════════════════════════════════════════════

CENTRALIZADO = Lab(
    slug='manejo-centralizado-de-errores-leccion-de-un-caso-real',
    title='Manejo centralizado de errores, y el error que parecía CORS',
    content=r'''
## Objetivo

Al terminar sabrás por qué conviene un **manejador central** de errores, qué tipos de error distinguir, cómo debe responder ante lo inesperado y qué enseña un caso real en el que el mensaje de error apuntaba a la causa equivocada.

## El escenario

El panel de administración del Campus empezó a mostrar en el navegador: *"bloqueado por la política de origen cruzado (CORS)"*. Lo fácil era tocar la configuración de CORS. El equipo prefirió verificar.

## Un solo lugar para lo inesperado

Si cada endpoint maneja los errores a su manera, unos devuelven trazas, otros se cuelgan y otros responden 200 con un error adentro. Un **manejador central** (middleware o `errorhandler` global) garantiza que **toda** excepción no prevista:

1. Se **registra** completa, con el request id.
2. Recibe una respuesta **genérica** y un código HTTP correcto.
3. Lleva las **mismas cabeceras** que una respuesta normal (CORS, seguridad), para que el navegador la pueda leer.
4. Cuenta para una **alerta** si la tasa de errores sube.

## Tipos de error

| Tipo | Ejemplo | Respuesta |
|---|---|---|
| Del usuario (esperado) | Dato inválido, recurso que no existe | 400, 404 con un mensaje útil |
| De permisos | Sin sesión, sin permiso | 401, 403 genérico |
| Temporal | Servicio caído, tiempo de espera | 503 con `Retry-After` |
| Inesperado | Un error del código | 500 genérico con request id |

Cada uno se modela como una clase de error propia (`DatoInvalido`, `NoEncontrado`, `ServicioNoDisponible`), y el manejador central decide la respuesta según el tipo.

## El caso real

El equipo comprobó que el backend sí enviaba las cabeceras CORS, también en las respuestas de error. Reprodujo el problema en local (allí funcionaba) e instrumentó las **doce consultas** que la página lanzaba a la vez.

La causa: esas doce consultas en paralelo **agotaban el límite de conexiones** a la base de datos. Algunas peticiones nunca recibían una respuesta HTTP completa, y el navegador, que no puede distinguir *"el servidor la bloqueó por CORS"* de *"el servidor nunca respondió"*, reportaba lo primero.

La solución no tocó CORS: las consultas se hicieron en tandas más pequeñas y se agregó un **tiempo de espera explícito**, para que una petición fallara rápido, con un 503 legible, en vez de colgarse.

## La lección

Un mensaje de error puede señalar la causa equivocada si el sistema no fue diseñado para **fallar de forma legible**. Verificar cada hipótesis con evidencia, en vez de arreglar lo primero que parece el problema, es lo que hace confiable el manejo de errores.

## 🧪 Pruébalo tú

1. Ordena lo que hace el manejador central ante una excepción inesperada.
2. Clasifica las respuestas de error del Campus: ¿adecuadas o a corregir?

## Idea clave

Toda excepción imprevista pasa por un mismo lugar que la registra, responde genérico y legible, y avisa si se repite. Y antes de arreglar un error, se verifica su causa.
''',
    questions=[
        mc('¿Qué garantiza un manejador central de errores?',
           'Que toda excepción no prevista se registre completa, reciba una respuesta genérica con el código correcto y las mismas cabeceras, y cuente para las alertas.',
           'Que todo error imprevisto se trate seguro',
           'Que nunca ocurran errores en el servidor',
           'Que los errores se muestren completos al usuario',
           'Que la base de datos se reinicie sola',
           correct_at=0),
        mc('¿Por qué la respuesta de error debe llevar las mismas cabeceras CORS que una normal?',
           'Si no las lleva, el navegador no deja que la página lea la respuesta y muestra un error de CORS, que esconde el error real.',
           'Porque sin ellas el navegador esconde el error',
           'Porque las cabeceras CORS cifran el error',
           'Porque así el error se guarda en la caché',
           'Porque el servidor no puede responder sin ellas',
           correct_at=2),
        mc('El servicio de correo está caído. ¿Qué respuesta conviene?',
           'Un 503 (no disponible temporalmente) con Retry-After y un mensaje genérico: indica que es temporal y que se puede reintentar.',
           'Un 503 con Retry-After y un mensaje genérico',
           'Un 200 con el error dentro del cuerpo',
           'Un 404, porque el servicio no se encontró',
           'Un 500 con la traza del cliente de correo',
           correct_at=1),
        mc('En el caso real, ¿cuál era la causa del error que el navegador reportaba como CORS?',
           'Doce consultas en paralelo agotaban el límite de conexiones a la base de datos: algunas peticiones nunca recibían respuesta y el navegador lo reportaba como CORS.',
           'Se agotaba el límite de conexiones a la base de datos',
           'La configuración de CORS estaba mal escrita',
           'El certificado TLS del panel había vencido',
           'El navegador del administrador estaba desactualizado',
           correct_at=3),
        mc('¿Qué enseña el caso del error que parecía CORS?',
           'Que un mensaje de error puede apuntar a la causa equivocada: hay que verificar cada hipótesis con evidencia antes de arreglar, y diseñar el sistema para fallar de forma legible.',
           'Verificar la causa antes de arreglar',
           'Que los errores de CORS siempre son del servidor',
           'Que conviene desactivar CORS en producción',
           'Que los navegadores nunca se equivocan',
           correct_at=0),
        act('Ordena lo que hace el manejador central del Campus ante una excepción inesperada.',
            'Primero se captura en el manejador global, luego se registra con la traza y el request id, se arma una respuesta genérica, se le ponen las cabeceras de siempre y se envía; la tasa de errores alimenta la alerta.',
            Activity(
                type='order',
                title='Cuando algo explota',
                instructions='Pon en orden lo que pasa desde que un endpoint lanza una excepción que nadie previó.',
                success='Así lo inesperado queda registrado, contestado de forma legible y vigilado.',
                hint='Primero se atrapa y se registra; luego se responde; al final se vigila.',
                config={'steps': [
                    {'id': 'capturar', 'text': 'El manejador global captura la excepción'},
                    {'id': 'registrar', 'text': 'Registrar la traza completa con el request id y el usuario'},
                    {'id': 'respuesta', 'text': 'Armar un 500 genérico con el request id, sin detalles internos'},
                    {'id': 'cabeceras', 'text': 'Agregar las mismas cabeceras de una respuesta normal (CORS, seguridad) y enviarla'},
                    {'id': 'alerta', 'text': 'Sumar el error a la métrica que dispara la alerta si la tasa de 500 sube'},
                ]},
                solution={'order': ['capturar', 'registrar', 'respuesta', 'cabeceras', 'alerta']},
            )),
        act('Clasifica las respuestas de error del Campus: ¿adecuadas o a corregir?',
            'Son adecuadas las genéricas con código correcto, mensaje útil y request id. Hay que corregir las que filtran detalles internos (SQL, versión del servidor) y las que se vuelven ilegibles para el navegador.',
            Activity(
                type='classify',
                title='Revisión de respuestas de error',
                instructions='Estas respuestas aparecieron en las pruebas del Campus. Decide si cada una es **adecuada** o hay que **corregirla**.',
                success='Bien. Con el manejador central, todas las respuestas a corregir pasan a ser como las adecuadas.',
                hint='Pregúntate: ¿cuenta algo interno? ¿El navegador y el usuario la pueden entender?',
                config={'buckets': [
                    {'id': 'ok', 'label': 'Adecuada'},
                    {'id': 'corregir', 'label': 'A corregir'},
                ], 'items': [
                    {'id': 'a', 'text': '500 {"error":"Ocurrió un error inesperado","request_id":"req-3c10de"}'},
                    {'id': 'b', 'text': '500 {"error":"relation \\"usuarios_v2\\" does not exist"}'},
                    {'id': 'c', 'text': '404 con la página por defecto "nginx/1.18.0 (Ubuntu)"'},
                    {'id': 'd', 'text': '400 {"error":"La cantidad debe ser un número entre 1 y 10"}'},
                    {'id': 'e', 'text': '500 sin cabeceras CORS: el navegador solo muestra "bloqueado por CORS"'},
                    {'id': 'f', 'text': '503 con Retry-After: 30 y "El servicio está ocupado, intenta en un momento"'},
                ]},
                solution={'answers': {'a': 'ok', 'b': 'corregir', 'c': 'corregir', 'd': 'ok', 'e': 'corregir', 'f': 'ok'}},
            )),
    ],
)

PRUEBAS = Lab(
    slug='probar-condiciones-excepcionales',
    title='Probar lo inesperado: pruebas negativas, fuzzing e inyección de fallas',
    ethics=True,
    content=r'''
## Objetivo

Al terminar sabrás cómo se prueba que una aplicación maneja bien lo inesperado: con **pruebas negativas**, con **fuzzing** (miles de entradas generadas automáticamente) y con **inyección de fallas** (romper a propósito las dependencias en un entorno de pruebas).

## El escenario

Antes del lanzamiento del módulo de inscripciones, el equipo del Campus quiere saber qué pasa con las entradas raras y con las dependencias caídas, **antes** de que lo descubra un usuario o un atacante.

## Las pruebas de siempre no bastan

La mayoría de las pruebas comprueban el **camino feliz**: datos correctos, servicios disponibles. Los fallos de A10 viven en el resto: datos vacíos, enormes, de otro tipo; servicios lentos o caídos.

## Pruebas negativas

Pruebas escritas a mano para lo que **no** debería funcionar, con la respuesta esperada:

- `cantidad` = `-1`, `0`, `"diez"`, `null`, `1e309`, vacío → **400** con mensaje útil, nunca 500.
- Un archivo de 0 bytes y uno de 2 GB → rechazados con un mensaje claro.
- Un id que no existe, o de otro usuario → 404 o 403, nunca una traza.

## Fuzzing

Un **fuzzer** genera o muta entradas automáticamente (miles por minuto) y vigila qué rompe el sistema: un 500, un tiempo de respuesta enorme, un proceso que se cae. Herramientas como **Schemathesis** (a partir de la especificación OpenAPI), **RESTler**, **ffuf** o los fuzzers de la propia librería de pruebas. Cada 500 que encuentran es una excepción sin manejar.

## Inyección de fallas

En un entorno de pruebas se **rompen a propósito** las dependencias y se mira cómo responde la aplicación:

- La base de datos no responde → ¿503 legible o un proceso colgado?
- La pasarela tarda 30 segundos → ¿se respeta el tiempo de espera?
- El disco se llena → ¿la aplicación sigue o corrompe datos?

Hecho de forma continua y controlada, esto se llama **ingeniería del caos**.

## Siempre en entornos propios

El fuzzing y la inyección de fallas generan mucho tráfico y pueden tumbar servicios: se hacen en **entornos propios de prueba** o con **autorización escrita**, nunca contra sistemas ajenos (Ley 1273 de 2009).

## 🧪 Pruébalo tú

1. Revisa los resultados del fuzzer contra la API de inscripciones.
2. Clasifica cada prueba según la técnica que usa.

## Idea clave

Lo inesperado se puede ensayar. Pruebas negativas para lo conocido, fuzzing para lo que nadie imaginó, y fallas inyectadas para saber cómo se comporta el sistema cuando algo de lo que depende se cae.
''',
    questions=[
        mc('¿Qué comprueba una prueba negativa?',
           'Que una entrada o situación que no debería funcionar se rechace de forma controlada (por ejemplo, un 400 con mensaje útil) y no termine en un 500 o en un estado inválido.',
           'Que lo indebido se rechace controladamente',
           'Que la aplicación funcione con datos correctos',
           'Que la página cargue en menos de un segundo',
           'Que los usuarios califiquen mal la aplicación',
           correct_at=1),
        mc('¿Qué hace un fuzzer?',
           'Genera o muta entradas automáticamente, miles por minuto, y vigila cuáles provocan errores, demoras enormes o caídas.',
           'Genera miles de entradas y vigila',
           'Cifra las peticiones antes de enviarlas',
           'Revisa la ortografía de los mensajes de error',
           'Comprime las respuestas del servidor',
           correct_at=0),
        mc('El fuzzer encuentra una entrada que provoca un 500. ¿Qué indica?',
           'Una excepción sin manejar: esa entrada debería producir un error controlado (normalmente un 400), no un error interno.',
           'Una excepción sin manejar',
           'Que el fuzzer está mal configurado',
           'Que la entrada era correcta',
           'Que el servidor bloqueó el ataque',
           correct_at=3),
        mc('¿Qué es la inyección de fallas?',
           'Romper a propósito, en un entorno de pruebas, las dependencias de la aplicación (base, pasarela, disco) para ver si responde de forma controlada.',
           'Romper dependencias a propósito en pruebas',
           'Inyectar código SQL en los formularios',
           'Introducir errores de ortografía en el código',
           'Apagar el servidor de producción sin avisar',
           correct_at=2),
        mc('¿Dónde se puede hacer fuzzing de una API?',
           'En entornos propios de prueba o con autorización escrita del dueño. Contra sistemas ajenos sin permiso es un delito y puede tumbar el servicio.',
           'En entornos propios o con autorización escrita',
           'En cualquier API pública de internet',
           'Solo en el servidor de producción',
           'En la API de otro equipo, si es de la misma universidad',
           correct_at=0),
        act('Revisa los resultados del fuzzer contra la API de inscripciones y escribe cuántas entradas provocaron un 500.',
            'Tres entradas (cantidad "diez", cantidad 1e309 y un cuerpo con un JSON sin cerrar) devolvieron 500: son excepciones sin manejar. Las demás se rechazaron con 400, como debe ser.',
            Activity(
                type='log',
                title='Lo que encontró el fuzzer',
                instructions='Estos son resultados del fuzzer contra `POST /api/inscripciones` en el entorno de pruebas. Escribe **cuántas** entradas provocaron un **500**.',
                success='Tres 500: tres excepciones sin manejar, y una de ellas tardó 9 segundos. Cada una se vuelve una prueba negativa que debe dar 400 antes del lanzamiento.',
                hint='Filtra la columna de código por 500 y cuenta las filas.',
                config={'columns': ['Caso', 'Cuerpo enviado', 'Código', 'Tiempo (ms)'],
                        'rows': [
                            ['1', '{"curso":"redes","cantidad":1}', '201', '84'],
                            ['2', '{"curso":"redes","cantidad":-1}', '400', '12'],
                            ['3', '{"curso":"redes","cantidad":"diez"}', '500', '35'],
                            ['4', '{"curso":"redes"}', '400', '10'],
                            ['5', '{"curso":"redes","cantidad":1e309}', '500', '9120'],
                            ['6', '{"curso":"","cantidad":1}', '400', '11'],
                            ['7', '{"curso":"redes","cantidad":1', '500', '28'],
                            ['8', '{"curso":"redes","cantidad":null}', '400', '13'],
                        ],
                        'answerLabel': 'Entradas que dieron 500'},
                solution={'answer': '3', 'accept': ['tres'], 'mode': 'ci'},
            )),
        act('Clasifica cada prueba del plan del Campus según la técnica que usa.',
            'Las pruebas negativas son casos escritos a mano con la respuesta esperada; el fuzzing genera o muta entradas automáticamente; la inyección de fallas rompe a propósito una dependencia.',
            Activity(
                type='classify',
                title='El plan de pruebas',
                instructions='Este es el plan de pruebas del módulo de inscripciones. Clasifica cada prueba según la **técnica**.',
                success='Bien. Con las tres técnicas, el Campus llega al lanzamiento sabiendo cómo se comporta cuando algo sale mal.',
                hint='¿Es un caso escrito a mano, miles de entradas generadas, o una dependencia rota a propósito?',
                config={'buckets': [
                    {'id': 'negativa', 'label': 'Prueba negativa'},
                    {'id': 'fuzzing', 'label': 'Fuzzing'},
                    {'id': 'fallas', 'label': 'Inyección de fallas'},
                ], 'items': [
                    {'id': 'a', 'text': 'Enviar cantidad -1 y comprobar que la respuesta es 400'},
                    {'id': 'b', 'text': 'Generar desde el OpenAPI miles de cuerpos mutados con Schemathesis'},
                    {'id': 'c', 'text': 'Apagar la base de pruebas y comprobar que el Campus responde 503'},
                    {'id': 'd', 'text': 'Hacer que la pasarela de pruebas tarde 30 s y medir el tiempo de espera'},
                    {'id': 'e', 'text': 'Subir un archivo de 0 bytes y comprobar el mensaje de rechazo'},
                    {'id': 'f', 'text': 'Mutar automáticamente cabeceras y parámetros con ffuf durante una hora'},
                ]},
                solution={'answers': {'a': 'negativa', 'b': 'fuzzing', 'c': 'fallas', 'd': 'fallas', 'e': 'negativa', 'f': 'fuzzing'}},
            )),
    ],
)

MODULO_3 = Module(
    slug='manejo-centralizado-y-pruebas',
    title='Manejo centralizado y pruebas',
    description='Un manejador central que registra, responde genérico y legible y alerta; el caso real del error que parecía CORS; y cómo probar lo inesperado con pruebas negativas, fuzzing e inyección de fallas.',
    labs=[CENTRALIZADO, PRUEBAS],
)
