from rutseg_content import Lab, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# A01 · Lab de entrada — Del Top 10:2021 al 2025 (§7 "Qué cambió de 2021 a 2025")
# Fuente: OWASP Top 10:2025, Introducción (top10.owasp.org/2025/0x00_2025-Introduction/)
# ═════════════════════════════════════════════════════════════════════════════

CAMBIOS_2025 = Lab(
    slug='que-cambio-del-2021-al-2025',
    title='Del Top 10:2021 al 2025: qué cambió',
    content=r'''
## Objetivo

Al terminar sabrás leer material escrito con el OWASP Top 10:2021 y ubicar cada riesgo en la lista de 2025: cuáles son nuevos, cuáles se movieron y cuáles cambiaron de nombre o de alcance.

## El escenario

En la biblioteca del **Campus RutSeg** encuentras una guía de seguridad muy buena… de 2021. Dice cosas como *"A03: Inyección"* o *"A10: SSRF"*. Antes de estudiarla, conviene saber a qué corresponde cada número hoy, porque en 2025 la lista cambió.

## Qué es el Top 10

El OWASP Top 10 es un documento para **crear conciencia y priorizar**: los diez riesgos más importantes en aplicaciones web. No es una lista de verificación completa (para eso OWASP tiene otro proyecto, ASVS).

Se arma así: **ocho** categorías salen de datos de aplicaciones probadas y **dos** de una encuesta a la comunidad, porque los datos no alcanzan a ver todo. En 2025, las dos que llegaron por la encuesta fueron la cadena de suministro (A03) y el registro y las alertas (A09).

## La lista 2025 frente a la de 2021

| 2025 | Categoría | En 2021 |
|---|---|---|
| A01 | Control de acceso roto | A01, y ahora incluye SSRF |
| A02 | Configuración de seguridad incorrecta | A05 |
| A03 | Fallos en la cadena de suministro de software | Amplía A06, componentes vulnerables y desactualizados |
| A04 | Fallos criptográficos | A02 |
| A05 | Inyección | A03 |
| A06 | Diseño inseguro | A04 |
| A07 | Fallos de autenticación | A07, antes "de identificación y autenticación" |
| A08 | Fallos de integridad del software o de los datos | A08 |
| A09 | Fallos de registro y alertas | A09, antes "de registro y monitoreo" |
| A10 | Manejo inadecuado de condiciones excepcionales | Nueva |

## Los cambios, en cuatro grupos

- **Nuevas:** A03, que lleva los componentes vulnerables a toda la cadena (dependencias, sistemas de compilación y distribución), y A10, errores manejados mal, lógica que falla y sistemas que "fallan abiertos".
- **Fusión:** SSRF, que era A10 en 2021, ahora es parte de **A01**. No desapareció: se estudia dentro del control de acceso.
- **Nombres:** A07 se llama solo "Fallos de autenticación", y A09 cambió "monitoreo" por **alertas**: no basta con guardar registros, alguien tiene que enterarse a tiempo.
- **Puestos:** la configuración incorrecta sube del 5 al **2**; criptografía, inyección y diseño inseguro bajan dos puestos cada una. Que bajen no quiere decir que importen menos: siguen en la lista.

## 🧪 Pruébalo tú

Clasifica cada categoría según lo que le pasó entre 2021 y 2025.

## Idea clave

El número cambia, el riesgo no. Cuando leas *"A03"* o *"A10"*, fíjate de qué año es la lista: en 2025 la inyección es A05 y SSRF vive dentro de A01.
''',
    questions=[
        mc('¿Cuáles son las dos categorías nuevas del OWASP Top 10:2025?',
           'A03 (Fallos en la cadena de suministro de software) y A10 (Manejo inadecuado de condiciones excepcionales) son las dos nuevas. SSRF no es nueva: se unió a A01.',
           'Cadena de suministro (A03) y excepciones (A10)',
           'Inyección (A05) y diseño inseguro (A06)',
           'SSRF (A10) y configuración incorrecta (A02)',
           'Autenticación (A07) y registro y alertas (A09)',
           correct_at=0),
        mc('Tu guía de 2021 dedica un capítulo a "A10: SSRF". ¿Dónde está SSRF en la lista de 2025?',
           'En 2025, SSRF pasó a formar parte de A01, Control de acceso roto. El puesto A10 ahora es el manejo inadecuado de condiciones excepcionales.',
           'Dentro de A01, Control de acceso roto',
           'Sigue en A10, con el mismo nombre',
           'Dentro de A05, Inyección',
           'Salió de la lista porque ya no es común',
           correct_at=1),
        mc('¿Qué categoría tuvo la mayor subida entre 2021 y 2025?',
           'La configuración de seguridad incorrecta pasó del puesto 5 en 2021 al 2 en 2025.',
           'Configuración incorrecta, del puesto 5 al 2',
           'Inyección, del puesto 5 al 1',
           'Fallos criptográficos, del puesto 4 al 2',
           'Diseño inseguro, del puesto 6 al 4',
           correct_at=2),
        mc('¿Cómo se eligen las diez categorías del Top 10?',
           'OWASP toma ocho categorías de los datos de aplicaciones probadas y dos de una encuesta a la comunidad, porque los datos no alcanzan a mostrar todos los riesgos.',
           'Ocho salen de datos y dos de una encuesta a la comunidad',
           'Las diez salen de una votación abierta en internet',
           'Las diez salen del número de CVE de cada año',
           'Las define un comité sin usar datos de aplicaciones',
           correct_at=3),
        mc('La guía dice "A03: Inyección". ¿Qué categoría es la inyección en 2025?',
           'La inyección bajó dos puestos: de A03 en 2021 a A05 en 2025. Sigue siendo un riesgo importante.',
           'A05:2025, Inyección',
           'A03:2025, Inyección',
           'A01:2025, Inyección',
           'Ya no está en la lista',
           correct_at=0),
        mc('¿Por qué A09 cambió "monitoreo" por "alertas"?',
           'El cambio subraya que guardar registros no basta: tienen que generar alertas para que alguien reaccione a tiempo.',
           'Porque registrar sin avisar a nadie no sirve',
           'Porque ya no hace falta guardar registros',
           'Porque ahora solo cuenta el monitoreo de red',
           'Porque se unió con la categoría de autenticación',
           correct_at=1),
        act('Clasifica cada categoría según lo que le pasó entre el Top 10:2021 y el 2025.',
            'Nuevas: A03 y A10. Cambiaron de nombre o de alcance: A01 (suma SSRF), A07 y A09. Cambiaron de puesto: configuración incorrecta, criptografía, inyección y diseño inseguro. Igual: integridad del software o de los datos, en A08.',
            Activity(
                type='classify',
                title='¿Qué le pasó a cada una?',
                instructions='Ubica cada categoría de 2025 según su cambio frente a 2021. Si cambió de nombre o de alcance, va en esa columna aunque también se haya movido.',
                success='Con esto puedes leer cualquier material de 2021 y saber dónde queda cada riesgo hoy.',
                hint='Revisa la tabla de la lección: la columna "En 2021" dice si la categoría es nueva, si se movió o si cambió de nombre.',
                config={
                    'buckets': [
                        {'id': 'nueva', 'label': 'Nueva en 2025'},
                        {'id': 'alcance', 'label': 'Cambió de nombre o de alcance'},
                        {'id': 'puesto', 'label': 'Solo cambió de puesto'},
                        {'id': 'igual', 'label': 'Igual que en 2021'},
                    ],
                    'items': [
                        {'id': 'a10', 'text': 'Manejo inadecuado de condiciones excepcionales (A10)'},
                        {'id': 'a03', 'text': 'Fallos en la cadena de suministro de software (A03)'},
                        {'id': 'a01', 'text': 'Control de acceso roto (A01), que ahora incluye SSRF'},
                        {'id': 'a07', 'text': 'Fallos de autenticación (A07)'},
                        {'id': 'a02', 'text': 'Configuración de seguridad incorrecta (A02)'},
                        {'id': 'a05', 'text': 'Inyección (A05)'},
                        {'id': 'a06', 'text': 'Diseño inseguro (A06)'},
                        {'id': 'a08', 'text': 'Fallos de integridad del software o de los datos (A08)'},
                    ],
                },
                solution={'answers': {'a10': 'nueva', 'a03': 'nueva', 'a01': 'alcance', 'a07': 'alcance',
                                      'a02': 'puesto', 'a05': 'puesto', 'a06': 'puesto', 'a08': 'igual'}},
            )),
    ],
)
