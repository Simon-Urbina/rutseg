from rutseg_content import Lab, Module, Activity, mc, act

# ═════════════════════════════════════════════════════════════════════════════
# Ética y legislación en ciberseguridad · Módulo 1 — Las reglas del oficio
# Normas revisadas el 2026-11-29 contra el texto oficial (ver docs/plan-cursos-nuevos.md):
#   Ley 1273 de 2009 (arts. 269A a 269J, sin modificaciones), Ley 2502 de 2025 (art. 296 CP,
#   exequible en la C-212 de 2026), Ley 1928 de 2018 (Convenio de Budapest), Convención de la
#   ONU contra la Ciberdelincuencia (firmada por Colombia el 21-04-2026, aún no en vigor),
#   Ley 1581 de 2012, Decreto 1074 de 2015 (cap. 25) y Circular Externa 003 de 2018 de la SIC.
# ═════════════════════════════════════════════════════════════════════════════

AVISO = '> Este curso explica normas y buenas prácticas, pero **no es asesoría legal**. Para un caso real, consulta con un abogado.'

OFICIO = Lab(
    slug='oficio-codigos-y-zonas-grises',
    title='Hacker ético: oficio, códigos y zonas grises',
    content=r'''
## Objetivo

Al terminar sabrás qué separa a quien protege de quien ataca, qué piden los códigos de ética de la profesión y cómo decidir en los casos que no son blanco o negro.

''' + AVISO + r'''

## El escenario

Acabas de entrar como practicante al equipo de seguridad del **Campus RutSeg**. Andrea, la jefa del equipo, te da tu primer encargo: probar el **portal de inscripciones** de la Facultad antes de que abra la temporada. "Pero antes de tocar nada", te dice, "hablemos de reglas".

## Tres preguntas antes de cualquier prueba

En Fundamentos viste las tres reglas del hacking ético: permiso, alcance y reporte. En el trabajo diario se vuelven tres preguntas:

1. **¿Quién me autorizó?** Tiene que ser quien tiene el derecho sobre el sistema, y por escrito.
2. **¿Qué me autorizó?** Qué sistemas, qué técnicas y en qué fechas.
3. **¿Para qué lo hago?** Para que el dueño lo arregle. Si la respuesta es "para ver qué hay", "para probarme" o "para sacar algo", detente.

**Autorización, alcance e intención.** Si falla una de las tres, la técnica deja de ser ética, aunque sea la misma que usa un profesional.

## Los códigos de ética del oficio

Las asociaciones y certificaciones de seguridad tienen códigos que sus miembros se comprometen a cumplir. El de **ISC2**, la organización detrás de la certificación CISSP, tiene cuatro principios:

1. Proteger a la sociedad, el bien común, la confianza pública y la infraestructura.
2. Actuar con honor, honestidad, justicia, responsabilidad y dentro de la ley.
3. Prestar un servicio diligente y competente a quienes te contratan.
4. Hacer avanzar y proteger la profesión.

Los códigos de ISACA, de EC-Council o el de la ACM para la computación en general dicen cosas parecidas: **confidencialidad** con lo que veas, **no causar daño**, **no prometer lo que no sabes hacer** y **no aprovecharte** de lo que encuentres. Romper un código puede costarte la certificación y la confianza de tus clientes, aunque no sea delito.

## Las zonas grises

Hay casos que parecen inofensivos y no lo son:

| Situación | Por qué es un problema |
|---|---|
| "Pruebo la red del colegio para ayudar" | La buena intención no reemplaza la autorización |
| El wifi del vecino no tiene clave | Entrar sin permiso es acceso abusivo, haya clave o no |
| Un amigo te da su clave para "ver si su cuenta es segura" | Tu amigo no puede autorizar pruebas sobre la plataforma: no es suya |
| Compartir un exploit en un grupo de chat | Las herramientas de doble uso son legales en trabajo autorizado, pero distribuir software malicioso es delito |
| Ves una falla sin buscarla | No sigas explorando: detente y repórtala por el canal oficial |

## Cuando dudes

Una regla práctica: si no podrías mostrarle al dueño del sistema, **por escrito y antes de empezar**, lo que vas a hacer, no lo hagas. Pregunta primero.

## 🧪 Pruébalo tú

Clasifica nueve situaciones: lo que está permitido, lo que es zona gris y necesita autorización antes, y lo que sería delito.

## Idea clave

**Autorización, alcance e intención.** Los códigos de ética agregan lo que la ley no alcanza a decir: confidencialidad, no hacer daño y no aprovecharte de lo que encuentres.
''',
    questions=[
        mc('¿Qué tres preguntas se hace un profesional antes de cualquier prueba de seguridad?',
           'Autorización (quién), alcance (qué) e intención (para qué). Si falla una, la prueba deja de ser ética aunque la técnica sea la misma.',
           'Quién me autorizó, qué me autorizó y para qué',
           'Qué herramienta uso, cuánto tarda y cuánto cobro',
           'Si hay contraseña, si hay datos y si me van a ver',
           'Qué sistema es, en qué país está y a qué hora',
           correct_at=0),
        mc('Un compañero quiere probar la red de su colegio "para ayudar", sin pedir permiso. ¿Qué le dices?',
           'La intención de ayudar no hace legal una prueba. Sin autorización del colegio, entrar a su red puede ser acceso abusivo (art. 269A).',
           'Que la buena intención no reemplaza el permiso',
           'Que está bien si después reporta lo que encuentre',
           'Que está bien si lo hace fuera del horario de clase',
           'Que está bien si solo usa herramientas gratuitas',
           correct_at=1),
        mc('¿Qué tienen en común los códigos de ética de ISC2, ISACA o EC-Council?',
           'Todos piden confidencialidad, no causar daño, actuar dentro de la ley y no aprovecharse de lo que se encuentra.',
           'Confidencialidad, no causar daño y no aprovecharse',
           'Exigen trabajar solo para entidades del Estado',
           'Prohíben usar herramientas de ataque en el trabajo',
           'Permiten probar sin permiso si es para aprender',
           correct_at=2),
        mc('¿Qué puede pasar si rompes el código de ética de tu certificación, aunque no cometas un delito?',
           'Las certificaciones pueden retirarse por violar su código de ética, y la confianza de los clientes es difícil de recuperar.',
           'Perder la certificación y la confianza de clientes',
           'Nada, porque solo la ley tiene consecuencias reales',
           'Una multa automática que cobra la Fiscalía',
           'Que te prohíban usar internet por un año',
           correct_at=3),
        mc('Un amigo te da la clave de su cuenta en una red social y te pide "probar si es segura". ¿Por qué es zona gris?',
           'Tu amigo puede prestarte su cuenta, pero no puede autorizarte a probar la seguridad de la plataforma: esa autorización solo la da la empresa dueña, por ejemplo con un programa de recompensas.',
           'Él no puede autorizar pruebas a la plataforma',
           'Porque la clave podría estar mal escrita',
           'Porque las redes sociales no tienen fallas',
           'Porque solo es delito si él pone una queja',
           correct_at=0),
        act('Clasifica cada situación: permitida, zona gris que necesita autorización antes, o delito.',
            'Permitidas: tu máquina virtual, un CTF dentro de sus reglas y el portal con la carta vigente. Zona gris: seguir revisando algo que viste por casualidad, explotar sin que la carta lo diga y probar un sistema de un proveedor por orden verbal. Delito: el wifi ajeno, seguir después del permiso y descargar datos personales.',
            Activity(
                type='classify',
                title='¿Permitido, zona gris o delito?',
                instructions='Lee cada situación y ubícala. Hazte las tres preguntas: **¿quién me autorizó?**, **¿qué me autorizó?** y **¿para qué lo hago?**',
                success='Bien. Cuando hay duda, la respuesta profesional es la misma: detenerse y pedir la autorización por escrito.',
                hint='Si nadie con derecho sobre el sistema dijo que sí, no está permitido. Si alguien dijo que sí pero no está claro hasta dónde, es zona gris.',
                config={
                    'buckets': [
                        {'id': 'ok', 'label': 'Permitido'},
                        {'id': 'gris', 'label': 'Zona gris: pide autorización antes'},
                        {'id': 'delito', 'label': 'Podría ser delito'},
                    ],
                    'items': [
                        {'id': 'vm', 'text': 'Escanear la máquina virtual que montaste en tu computador.'},
                        {'id': 'ctf', 'text': 'Resolver los retos de un CTF dentro de las reglas del evento.'},
                        {'id': 'carta', 'text': 'Probar el portal del Campus con la carta firmada y dentro de sus fechas.'},
                        {'id': 'cafe', 'text': 'Ver que la web de la cafetería muestra errores con datos de clientes y querer "revisarla mejor".'},
                        {'id': 'exploit', 'text': 'Lanzar un exploit contra un sistema del alcance cuando la carta no dice si se puede explotar.'},
                        {'id': 'jefe', 'text': 'Tu jefe te pide de palabra probar el sitio de un proveedor de la empresa.'},
                        {'id': 'wifi', 'text': 'Conectarte al wifi del vecino porque no tiene contraseña.'},
                        {'id': 'vencido', 'text': 'Seguir probando el portal un día después de que venció el permiso.'},
                        {'id': 'base', 'text': 'Descargar la base de estudiantes "como evidencia" de que la falla es grave.'},
                    ],
                },
                solution={'answers': {'vm': 'ok', 'ctf': 'ok', 'carta': 'ok', 'cafe': 'gris', 'exploit': 'gris',
                                      'jefe': 'gris', 'wifi': 'delito', 'vencido': 'delito', 'base': 'delito'}},
            )),
    ],
)

LEY_1273 = Lab(
    slug='ley-1273-articulo-por-articulo',
    title='La Ley 1273 de 2009, artículo por artículo',
    content=r'''
## Objetivo

Al terminar reconocerás los nueve delitos informáticos del Código Penal colombiano, sus penas y las circunstancias que las agravan.

''' + AVISO + r'''

## El escenario

Andrea te pasa un documento antes de que firmes tu primera carta de autorización: "Quiero que sepas exactamente qué riesgo corres si te sales de ella".

## Dónde está

La **Ley 1273 de 2009** agregó al Código Penal (Ley 599 de 2000) un título nuevo: *De la protección de la información y de los datos*. Tiene dos capítulos: los atentados contra la confidencialidad, la integridad y la disponibilidad de los datos y los sistemas (269A a 269G), y los atentados informáticos para robar o mover dinero (269I y 269J). Al revisar el texto oficial en noviembre de 2026, estos artículos siguen como se escribieron en 2009.

## Los nueve delitos

| Artículo | Delito | Qué castiga | Prisión |
|---|---|---|---|
| 269A | Acceso abusivo a un sistema informático | Entrar, en todo o en parte, a un sistema **protegido o no** con una medida de seguridad, o quedarse dentro contra la voluntad de quien puede excluirte | 48 a 96 meses |
| 269B | Obstaculización ilegítima de sistema informático o red de telecomunicación | Impedir u obstaculizar el funcionamiento o el acceso normal, como una denegación de servicio | 48 a 96 meses |
| 269C | Interceptación de datos informáticos | Interceptar datos en su origen, en su destino o mientras viajan, sin orden judicial | 36 a 72 meses |
| 269D | Daño informático | Destruir, dañar, borrar, deteriorar, alterar o suprimir datos o sistemas | 48 a 96 meses |
| 269E | Uso de software malicioso | Producir, traficar, adquirir, distribuir, vender, enviar, introducir o extraer software malicioso | 48 a 96 meses |
| 269F | Violación de datos personales | Obtener, compilar, sustraer, vender, divulgar, modificar o usar datos personales ajenos, con provecho propio o de otro | 48 a 96 meses |
| 269G | Suplantación de sitios web para capturar datos personales | Crear o enviar páginas, enlaces o ventanas falsas, o desviar la resolución de nombres de dominio | 48 a 96 meses |
| 269I | Hurto por medios informáticos y semejantes | Robar superando medidas de seguridad, manipulando un sistema o suplantando a un usuario ante la autenticación | Las del hurto calificado (art. 240) |
| 269J | Transferencia no consentida de activos | Lograr una transferencia de dinero o activos manipulando un sistema, o fabricar o facilitar programas para eso | 48 a 120 meses |

Casi todos llevan además una multa de 100 a 1000 salarios mínimos (de 200 a 1500 en el 269J).

## Las palabras que más importan

- **"Sin autorización"** y **"sin estar facultado para ello"** aparecen en casi todos los artículos. Tu carta de autorización es lo que te faculta: sin ella, la misma técnica es delito.
- **"Protegido o no"**: que un panel no tenga contraseña no te da permiso de entrar.
- **"Se mantenga dentro"**: si el permiso venció o el dueño te pide parar, seguir conectado también es acceso abusivo.

## Lo que agrava la pena (art. 269H)

Las penas suben **de la mitad a las tres cuartas partes** cuando el delito:

1. Se comete contra redes o sistemas del Estado o del sector financiero.
2. Lo comete un servidor público en ejercicio de sus funciones.
3. Se aprovecha de la **confianza** del dueño de la información o de un **vínculo contractual**.
4. Revela o da a conocer la información en perjuicio de otro.
5. Le da un provecho a quien lo comete o a un tercero.
6. Tiene fines terroristas o pone en riesgo la seguridad o la defensa nacional.
7. Usa como instrumento a un tercero de buena fe.
8. Lo comete el responsable de administrar o controlar la información; además, queda inhabilitado hasta por tres años para su profesión.

El numeral 3 es para ti: un pentester con contrato que abusa de su acceso no recibe la pena básica, sino una mayor. Además, la ley agregó al artículo 58 del Código Penal una agravante general: usar medios informáticos para cometer **cualquier** delito.

## 🧪 Pruébalo tú

1. Ubica cada caso en el artículo que corresponde.
2. Decide qué circunstancias agravan la pena según el 269H.

## Idea clave

Casi todos los delitos dicen "sin autorización" o "sin estar facultado". **La carta es lo que te faculta**; si te sales de ella, la ley te trata como a cualquiera, o peor, porque abusaste de la confianza.
''',
    questions=[
        mc('¿Dónde quedaron los delitos informáticos que creó la Ley 1273 de 2009?',
           'La Ley 1273 agregó al Código Penal el título "De la protección de la información y de los datos", con los artículos 269A a 269J.',
           'En el Código Penal, en un título sobre la información',
           'En una ley aparte que solo aplica a las empresas',
           'En un reglamento del MinTIC para los operadores',
           'En el Código Civil, como daños y perjuicios',
           correct_at=1),
        mc('El artículo 269A habla de un sistema "protegido o no con una medida de seguridad". ¿Qué significa para un panel sin contraseña?',
           'La falta de una medida de seguridad no autoriza a nadie. Entrar sin permiso a un sistema sin contraseña también es acceso abusivo.',
           'Que entrar sin permiso sigue siendo delito',
           'Que no es delito porque no había ninguna clave',
           'Que solo es delito si se cambian los datos',
           'Que solo aplica a los sistemas del Estado',
           correct_at=2),
        mc('¿Qué artículo castiga una denegación de servicio que tumba el portal el día de inscripciones?',
           'El 269B, obstaculización ilegítima, castiga impedir u obstaculizar el funcionamiento o el acceso normal a un sistema o a una red.',
           '269B, obstaculización ilegítima',
           '269C, interceptación de datos',
           '269G, suplantación de sitios web',
           '269I, hurto por medios informáticos',
           correct_at=0),
        mc('Un pentester con contrato usa su acceso para copiar la base de clientes y venderla. ¿Por qué su pena es mayor?',
           'Además de la violación de datos personales (269F), el 269H agrava la pena cuando se abusa de un vínculo contractual y cuando se obtiene un provecho.',
           'Abusó de la confianza de su contrato',
           'Porque usó herramientas de uso profesional',
           'Porque lo hizo dentro del horario laboral',
           'Porque la base de datos no estaba cifrada',
           correct_at=3),
        mc('¿Qué hace que la misma técnica sea legal en tu trabajo y delito fuera de él?',
           'Los artículos castigan actuar "sin autorización" o "sin estar facultado". La autorización del dueño, por escrito y con alcance, es lo que cambia la situación.',
           'Estar facultado por el dueño del sistema',
           'Que el sistema tenga muy pocos usuarios',
           'Que no quede rastro en los registros',
           'Que la técnica sea pública en internet',
           correct_at=1),
        act('Ubica cada caso en el artículo de la Ley 1273 que lo castiga.',
            '269A: entrar con una clave adivinada y quedarse cuando piden parar. 269B: tumbar el portal. 269C: capturar el tráfico ajeno. 269D: borrar registros. 269F: vender datos personales. 269G: la página falsa para capturar claves.',
            Activity(
                type='classify',
                title='¿Qué artículo es?',
                instructions='Lee cada caso (todos sin autorización) y ubícalo en el artículo que corresponde. Usa la tabla de la lección.',
                success='Bien. Fíjate que el mismo ataque puede encajar en varios artículos a la vez: en un caso real, los cargos se suman.',
                hint='Pregúntate qué se afectó: ¿la entrada al sistema (A), su funcionamiento (B), los datos en tránsito (C), los datos guardados (D), datos de personas (F) o la confianza en un sitio (G)?',
                config={
                    'buckets': [
                        {'id': 'a', 'label': '269A Acceso abusivo'},
                        {'id': 'b', 'label': '269B Obstaculización'},
                        {'id': 'c', 'label': '269C Interceptación'},
                        {'id': 'd', 'label': '269D Daño informático'},
                        {'id': 'f', 'label': '269F Datos personales'},
                        {'id': 'g', 'label': '269G Sitios falsos'},
                    ],
                    'items': [
                        {'id': 'clave', 'text': 'Entrar al panel del portal con una clave que se adivinó.'},
                        {'id': 'quedarse', 'text': 'Seguir conectado al servidor después de que el dueño pidió parar.'},
                        {'id': 'dos', 'text': 'Inundar de peticiones el portal hasta tumbarlo el día de inscripciones.'},
                        {'id': 'sniffer', 'text': 'Capturar con un sniffer el tráfico de la red de la biblioteca.'},
                        {'id': 'logs', 'text': 'Borrar los registros del servidor para no dejar rastro.'},
                        {'id': 'venta', 'text': 'Vender en un grupo una lista de correos y cédulas de estudiantes.'},
                        {'id': 'falsa', 'text': 'Crear una página igual al portal para capturar las claves.'},
                    ],
                },
                solution={'answers': {'clave': 'a', 'quedarse': 'a', 'dos': 'b', 'sniffer': 'c', 'logs': 'd', 'venta': 'f', 'falsa': 'g'}},
            )),
        act('Decide qué circunstancias agravan la pena según el artículo 269H.',
            'Agravan: atacar un banco (1), ser servidor público en funciones (2), divulgar en perjuicio de otro (4), sacar provecho (5) y usar a un tercero de buena fe (7). La hora, la herramienta o el lugar desde donde se hace no están en la lista.',
            Activity(
                type='classify',
                title='¿Agrava la pena?',
                instructions='El delito ya ocurrió. Decide si cada circunstancia está entre las que el **artículo 269H** usa para aumentar la pena.',
                success='Exacto: el 269H mira contra quién, quién lo hizo y qué buscaba, no la hora ni la herramienta.',
                hint='Revisa la lista de ocho numerales de la lección. Si la circunstancia no está ahí, no agrava por sí sola.',
                config={
                    'buckets': [{'id': 'si', 'label': 'Agrava la pena'}, {'id': 'no', 'label': 'No agrava por sí sola'}],
                    'items': [
                        {'id': 'banco', 'text': 'El sistema atacado es de un banco.'},
                        {'id': 'servidor', 'text': 'Lo hace un funcionario público usando su cargo.'},
                        {'id': 'publica', 'text': 'Publica la información para perjudicar a alguien.'},
                        {'id': 'dinero', 'text': 'Gana dinero con lo que sacó del sistema.'},
                        {'id': 'tercero', 'text': 'Usa a un compañero que no sabía nada para conectar una USB.'},
                        {'id': 'hora', 'text': 'Lo hace un domingo en la madrugada.'},
                        {'id': 'kali', 'text': 'Usa una distribución como Kali Linux.'},
                        {'id': 'cafe', 'text': 'Lo hace desde un café internet.'},
                    ],
                },
                solution={'answers': {'banco': 'si', 'servidor': 'si', 'publica': 'si', 'dinero': 'si', 'tercero': 'si',
                                      'hora': 'no', 'kali': 'no', 'cafe': 'no'}},
            )),
    ],
)

NORMAS_NUEVAS = Lab(
    slug='ia-fronteras-y-tratados',
    title='Más allá de la Ley 1273: IA, fronteras y tratados',
    content=r'''
## Objetivo

Al terminar sabrás qué cambió en la ley colombiana con la inteligencia artificial y por qué un delito informático se persigue más allá de las fronteras.

''' + AVISO + r'''

## El escenario

Una aspirante recibe un audio con la voz de la decana pidiéndole su usuario y su clave del portal "para validar la inscripción". La voz fue generada con inteligencia artificial y el servidor que recibió las claves está en otro país. Andrea te pregunta: "¿Qué ley aplica aquí?"

## Suplantar con IA: la Ley 2502 de 2025

El artículo 296 del Código Penal castiga la **falsedad personal**: hacerse pasar por otra persona o atribuirse un nombre, una edad, un estado civil o una calidad con efectos jurídicos. Su pena es una multa, siempre que la conducta no sea otro delito.

La **Ley 2502 del 28 de julio de 2025** le agregó un inciso: si la falsedad personal se hace **con inteligencia artificial**, la multa aumenta hasta en una tercera parte. Ese cambio empezó a regir un año después, en julio de 2026, y la Corte Constitucional lo declaró exequible en la **sentencia C-212 de 2026**. La Corte aclaró que la agravante no es automática: hay que probar que se usó un sistema de IA y que sirvió para suplantar a alguien. La ley también define qué es un *deepfake* y le pide al Gobierno una política pública contra el uso dañino de la IA.

Fíjate en el "siempre que la conducta no sea otro delito". En el caso del audio, la voz falsa sirvió para robar claves y entrar a cuentas: eso ya es acceso abusivo (269A) y, si se usó una página falsa, suplantación de sitios web (269G), con prisión. Y desde 2009 el artículo 58 del Código Penal agrava cualquier delito cometido con medios informáticos.

## Un delito sin fronteras

La atacante puede estar en un país, los servidores en otro y las víctimas en un tercero. Para eso existen los tratados:

- **Convenio de Budapest** (Consejo de Europa, 2001): el primer tratado internacional sobre ciberdelincuencia. Pide a los países castigar las mismas conductas (acceso ilícito, interceptación, daño a datos y sistemas, fraude informático…), les da herramientas para conservar pruebas rápido y crea una red de contacto disponible las 24 horas. Colombia lo aprobó con la **Ley 1928 de 2018** (la Corte la encontró ajustada a la Constitución en la sentencia C-224 de 2019) y se adhirió en **2020**.
- **Segundo Protocolo del Convenio de Budapest** (2022): cooperación más rápida para conseguir **prueba electrónica**, como pedirle a un proveedor de otro país los datos de quien registró un dominio. En febrero de 2026 Colombia presentó una hoja de ruta para ratificarlo; todavía no lo ha ratificado.
- **Convención de las Naciones Unidas contra la Ciberdelincuencia**: la adoptó la Asamblea General en diciembre de 2024 y se abrió a la firma en Hanói en octubre de 2025. **Colombia la firmó el 21 de abril de 2026.** Entra en vigor 90 días después de que 40 países la ratifiquen; a noviembre de 2026 aún no estaba en vigor. Organizaciones de derechos humanos y parte de la industria la criticaron por no proteger de forma expresa la investigación de seguridad hecha de buena fe.

## Por qué te importa

1. Tus pruebas también cruzan fronteras: el portal puede estar alojado en una nube en otro país, cuyas leyes también aplican.
2. Si eres víctima, estos tratados son la forma en que la Fiscalía consigue pruebas de afuera.
3. **Las normas cambian.** Antes de citar una ley en un informe, revisa si sigue igual y si ya está en vigor.

## 🧪 Pruébalo tú

Ordena la línea de tiempo de las normas de esta lección.

## Idea clave

Los delitos informáticos cruzan fronteras y la ley se actualiza. Antes de citar una norma, **revisa su fecha y su estado**: firmada no es lo mismo que en vigor.
''',
    questions=[
        mc('¿Qué cambió la Ley 2502 de 2025?',
           'Agregó un inciso al artículo 296 del Código Penal: si la falsedad personal se comete con inteligencia artificial, la multa aumenta hasta en una tercera parte.',
           'Agravó la falsedad personal hecha con IA',
           'Creó una cárcel especial para delitos con IA',
           'Prohibió las herramientas de IA en el país',
           'Derogó por completo la Ley 1273 de 2009',
           correct_at=0),
        mc('Alguien clona con IA la voz de la decana, consigue claves y entra a cuentas del portal. ¿Solo aplica la multa del artículo 296?',
           'La agravante del 296 aplica "siempre que la conducta no constituya otro delito". Entrar a cuentas ajenas ya es acceso abusivo (269A), que tiene prisión.',
           'No: entrar a las cuentas ya es otro delito',
           'Sí: la IA reemplaza a los demás delitos',
           'Sí: cuando hay IA nunca hay pena de prisión',
           'No: con IA el caso deja de ser delito',
           correct_at=2),
        mc('¿Qué aporta el Convenio de Budapest?',
           'Armoniza los delitos informáticos entre países, da herramientas procesales para conservar pruebas y crea mecanismos de cooperación, como la red 24/7.',
           'Delitos comunes y cooperación entre países',
           'Una policía internacional que hace arrestos',
           'Un registro mundial de hackers éticos',
           'Un impuesto a las empresas de tecnología',
           correct_at=1),
        mc('A noviembre de 2026, ¿en qué estado está para Colombia la Convención de la ONU contra la Ciberdelincuencia?',
           'Colombia la firmó el 21 de abril de 2026. La Convención entra en vigor 90 días después de la ratificación número 40, y aún no ha llegado a ese número.',
           'Colombia la firmó, pero aún no está en vigor',
           'Colombia la rechazó en la Asamblea General',
           'Está en vigor en el país desde el año 2020',
           'Reemplazó por completo al Convenio de Budapest',
           correct_at=3),
        mc('¿Para qué sirve el Segundo Protocolo del Convenio de Budapest?',
           'Refuerza la cooperación para obtener prueba electrónica, por ejemplo datos de registro de dominios o de suscriptores, de proveedores en otros países.',
           'Pedir prueba electrónica a otros países',
           'Castigar el uso de la IA en las redes',
           'Crear una carta de autorización estándar',
           'Regular los programas de bug bounty',
           correct_at=0),
        act('Ordena la línea de tiempo de las normas, de la más antigua a la más reciente.',
            '2009: Ley 1273. 2018: Ley 1928 aprueba Budapest. 2020: adhesión. Diciembre de 2024: la ONU adopta la Convención. Julio de 2025: Ley 2502. Abril de 2026: Colombia firma la Convención. Julio de 2026: empieza a regir la agravante por IA.',
            Activity(
                type='order',
                title='La línea de tiempo',
                instructions='Pon estos hechos en orden, del más antiguo al más reciente. Puedes volver a la lección para revisar las fechas.',
                success='Así se lee una norma: con su fecha. Si mañana alguien cita la Convención de la ONU, ya sabes preguntar si ya está en vigor.',
                hint='Empieza por la ley que creó los delitos informáticos y termina con lo que pasó en 2026. Ojo: la Ley 2502 no empezó a regir el mismo día en que se firmó.',
                config={'steps': [
                    {'id': 'l1273', 'text': 'La Ley 1273 crea los delitos informáticos en el Código Penal'},
                    {'id': 'l1928', 'text': 'La Ley 1928 aprueba el Convenio de Budapest'},
                    {'id': 'adhesion', 'text': 'Colombia se adhiere al Convenio de Budapest'},
                    {'id': 'onu', 'text': 'La Asamblea General de la ONU adopta la Convención contra la Ciberdelincuencia'},
                    {'id': 'l2502', 'text': 'Se expide la Ley 2502, que agrava la falsedad personal con IA'},
                    {'id': 'firma', 'text': 'Colombia firma la Convención de la ONU en Nueva York'},
                    {'id': 'vigor', 'text': 'Empieza a regir la agravante por IA del artículo 296'},
                ]},
                solution={'order': ['l1273', 'l1928', 'adhesion', 'onu', 'l2502', 'firma', 'vigor']},
            )),
    ],
)

DATOS = Lab(
    slug='datos-personales-en-pruebas',
    title='Datos personales cuando haces seguridad',
    content=r'''
## Objetivo

Al terminar sabrás qué dice la Ley 1581 de 2012 cuando una prueba te muestra datos de personas reales, y cómo manejarlos desde que los ves hasta que entregas el informe.

''' + AVISO + r'''

## El escenario

Probando el portal, una consulta te devuelve una tabla con nombres, cédulas, correos y notas de aspirantes. Algunos tienen 16 años. No los buscabas, pero ahí están.

## Lo básico de la Ley 1581

- **Dato personal:** cualquier información que se pueda asociar a una persona natural.
- **Titular:** la persona a quien se refieren los datos (cada aspirante).
- **Responsable del tratamiento:** quien decide para qué se usan los datos (el Campus).
- **Encargado del tratamiento:** quien trata datos **por cuenta del responsable**. En una prueba contratada, ese eres tú o tu empresa.
- **Datos sensibles:** salud, datos biométricos, origen étnico, creencias, orientación política y otros que pueden generar discriminación. Tienen reglas más estrictas.
- **Niños, niñas y adolescentes:** sus datos tienen **protección reforzada** (art. 7): solo se tratan si se respeta su interés superior.

La ley se reglamentó con el Decreto 1377 de 2013, hoy compilado en el capítulo 25 del **Decreto 1074 de 2015**. La autoridad es la **Superintendencia de Industria y Comercio (SIC)**, que puede imponer multas de hasta 2000 salarios mínimos, suspender el tratamiento o cerrar operaciones. En noviembre de 2026 había en el Congreso un proyecto de ley estatutaria para actualizarla: revisa si ya cambió cuando leas esto.

## Los principios, aplicados a tu prueba

| Principio | En tu trabajo |
|---|---|
| Finalidad | Los datos que veas solo sirven para demostrar la falla, nada más |
| Acceso y circulación restringida | Solo los ve quien los necesita para corregir |
| Seguridad | Evidencias cifradas, en el equipo de trabajo |
| Confidencialidad | Guardas reserva, incluso después de terminar el contrato |

## Si una prueba te muestra datos personales

1. **Para.** No sigas consultando ni descargues la tabla.
2. **Guarda la evidencia mínima:** una captura con los datos tapados y el número de registros expuestos.
3. **Avisa de inmediato** a tu contacto de emergencia: es un incidente de seguridad.
4. **El Campus decide cómo reportarlo.** Responsables y encargados deben informar a la SIC las violaciones a los códigos de seguridad (arts. 17 y 18 de la Ley 1581); la Circular Externa 003 de 2018 de la SIC da 15 días hábiles desde que se detectan.
5. **En el informe, enmascara.**
6. **Al terminar, borra** de forma segura lo que quede en tu equipo y deja constancia.

Si te llevas los datos, los vendes o los publicas, ya no es un problema de la Ley 1581: es violación de datos personales (art. 269F del Código Penal).

## Minimizar, enmascarar, anonimizar

| Dato | Cómo va en el informe |
|---|---|
| Cédula 1.052.384.771 | 10*******71 |
| Nombre de la aspirante | "Aspirante A" |
| Correo | a***@correo.example |
| Nota del examen | No se incluye: no hace falta para demostrar la falla |
| Contraseña o su hash | Nunca |
| La tabla completa | Solo el conteo: "1204 registros expuestos" |

Enmascarar es ocultar parte del dato. **Anonimizar** es más fuerte: que nadie pueda identificar a la persona, ni siquiera cruzando datos.

## 🧪 Pruébalo tú

1. Ordena lo que haces al encontrar la tabla.
2. Revisa un fragmento de informe y corrige la línea que expone a una persona.

## Idea clave

Cuando una prueba te muestra datos de personas, eres **encargado** de esos datos: ves lo mínimo, avisas de inmediato, enmascaras en el informe y borras al terminar.
''',
    questions=[
        mc('En tu prueba para el Campus, ¿qué papel tienes frente a los datos de los aspirantes?',
           'Tratas los datos por cuenta del Campus, que es el responsable: eres encargado del tratamiento y tienes sus deberes, como la seguridad y la confidencialidad.',
           'Encargado: los tratas por cuenta del Campus',
           'Responsable: decides para qué se usan',
           'Titular: son datos que ahora son tuyos',
           'Ninguno: la ley no aplica a las pruebas',
           correct_at=1),
        mc('La tabla incluye datos de aspirantes de 16 años. ¿Qué dice la Ley 1581?',
           'El artículo 7 da protección reforzada a los datos de niños, niñas y adolescentes: solo se tratan respetando su interés superior.',
           'Que sus datos tienen protección reforzada',
           'Que se pueden usar con toda libertad',
           'Que solo importan si hay una foto',
           'Que el informe debe incluirlos todos',
           correct_at=0),
        mc('¿Qué evidencia guardas de la tabla expuesta?',
           'La evidencia mínima basta para demostrar la falla: una captura con los datos tapados y el número de registros. Una copia de la tabla sería tratar datos sin necesidad.',
           'Una captura tapada y el conteo de filas',
           'La tabla completa, por si te la piden',
           'Una copia cifrada de toda la base',
           'Nada, y tampoco reportas lo que viste',
           correct_at=2),
        mc('¿Quién debe informar a la SIC que hubo una violación de seguridad con datos personales?',
           'Los artículos 17 y 18 de la Ley 1581 obligan a responsables y encargados a informarlo. La Circular Externa 003 de 2018 da 15 días hábiles desde que se detecta.',
           'El Campus y sus encargados, en 15 días hábiles',
           'Nadie: solo se informa si hay una denuncia',
           'Solo los titulares afectados, uno por uno',
           'ColCERT, dentro de un plazo de un año',
           correct_at=3),
        mc('¿Cuál es la diferencia entre enmascarar y anonimizar?',
           'Enmascarar oculta parte del dato (10*******71). Anonimizar hace que no se pueda identificar a la persona, ni siquiera cruzando con otros datos.',
           'Anonimizar impide identificar, aun cruzando datos',
           'Son lo mismo, pero con dos nombres diferentes',
           'Enmascarar es borrar la base de datos completa',
           'Anonimizar es cifrar el archivo con una clave',
           correct_at=0),
        act('Ordena lo que haces desde que encuentras la tabla con datos personales.',
            'Parar, guardar la evidencia mínima, avisar al contacto de emergencia, escribir el hallazgo enmascarado, borrar lo que quedó en tu equipo y dejar constancia del borrado.',
            Activity(
                type='order',
                title='Encontraste datos personales',
                instructions='Tu consulta al portal devolvió nombres, cédulas y notas de aspirantes. Pon tus pasos en orden.',
                success='Así se maneja: lo mínimo, rápido y con cuidado. El Campus decide después cómo reportarlo a la SIC.',
                hint='Lo primero es no empeorar la situación. Lo último pasa cuando termina el trabajo.',
                config={'steps': [
                    {'id': 'parar', 'text': 'Dejar de consultar y no descargar la tabla'},
                    {'id': 'evidencia', 'text': 'Guardar una captura con los datos tapados y el conteo'},
                    {'id': 'avisar', 'text': 'Avisar de inmediato al contacto de emergencia del Campus'},
                    {'id': 'informe', 'text': 'Escribir el hallazgo con los datos enmascarados'},
                    {'id': 'borrar', 'text': 'Al terminar, borrar de forma segura lo que quedó en tu equipo'},
                    {'id': 'constancia', 'text': 'Dejar constancia del borrado en el cierre del trabajo'},
                ]},
                solution={'order': ['parar', 'evidencia', 'avisar', 'informe', 'borrar', 'constancia']},
            )),
        act('Revisa el fragmento del informe y corrige la línea que expone a una persona.',
            'La línea 6 trae el nombre, la cédula y la nota de una aspirante. Se reemplaza por un ejemplo enmascarado y sin la nota; cifrar el informe o agregar una nota no quita el dato.',
            Activity(
                type='code_review',
                title='Un informe que expone a alguien',
                instructions='Este es el borrador del hallazgo 3. **Haz clic en la línea que expone a una persona** y elige cómo corregirla.',
                success='Exacto: el hallazgo sigue siendo claro sin exponer a nadie. El conteo de registros ya muestra la gravedad.',
                hint='Busca la línea donde aparece alguien con nombre propio.',
                config={
                    'language': 'informe',
                    'wrap': True,
                    'lineLabel': 'Haz clic en la línea que expone a una persona',
                    'fixLabel': 'Elige cómo corregirla',
                    'code': ('## Hallazgo 3: la consulta expone datos de aspirantes\n'
                             'Severidad: alta\n'
                             'Ruta: GET /inscripcion/api/aspirantes?facultad=*\n'
                             'Impacto: cualquier persona con sesión ve los datos\n'
                             'de todos los aspirantes (1204 registros).\n'
                             'Ejemplo: Laura Gómez, C.C. 1.052.384.771, nota 4,1\n'
                             'Recomendación: filtrar por el usuario de la sesión\n'
                             'y revisar el control de acceso en el servidor.'),
                    'fixes': [
                        {'id': 'mask', 'text': 'Cambiar el ejemplo por "Aspirante A, C.C. 10*******71", sin la nota'},
                        {'id': 'borrar', 'text': 'Borrar el hallazgo completo para no exponer a nadie'},
                        {'id': 'pdf', 'text': 'Enviar el informe en PDF con contraseña y dejar la línea igual'},
                        {'id': 'nota', 'text': 'Agregar al final una nota de confidencialidad'},
                    ],
                },
                solution={'line': 6, 'fix': 'mask',
                          'lineFeedback': 'Esa es la línea. Pero el arreglo tiene que sacar el dato personal del texto: protegerlo por fuera o borrar el hallazgo no sirve.',
                          'wrongLineFeedback': 'Esa línea no expone a ninguna persona. Busca dónde aparece alguien con nombre propio.'},
            )),
    ],
)

MODULO_1 = Module(
    slug='reglas-del-oficio',
    title='Las reglas del oficio',
    description='Qué separa a quien protege de quien ataca: los códigos de ética, la Ley 1273 de 2009 artículo por artículo, las normas nuevas sobre IA y los tratados, y qué hacer con los datos personales que aparecen en una prueba.',
    labs=[OFICIO, LEY_1273, NORMAS_NUEVAS, DATOS],
)
