# PENDIENTES — RutSeg

Lo que falta por hacer en RutSeg y lo que ya se hizo. Se marca `[x]` cuando algo queda hecho, con la fecha al lado.

**Creado:** 2026-11-26 · **Revisado completo:** 2026-11-28 · **Última actualización:** 2026-12-05 (ronda 2 de pruebas en producción; §2: /ligas en 2 columnas, nombres de ligas con mayúsculas y certificado con el estilo del post; §4: la terminal acepta las opciones en otro orden; §5: Uchi corta más formas de dar la respuesta y su botón no tapa los paneles; §11: páginas cargadas por partes (Lighthouse 95); Despliegue y pruebas: primera ronda de pruebas en producción, ver [informe](docs/notas/informe-pruebas-2026-12-05.md), y arreglo de todo lo que falló en el código + [instructivo de variables](docs/notas/instructivo-variables.md); §10: Instagram del pie → @rut__seg; §11: resultado del lab, pie de página, Ligas y perfil público con el estilo nuevo; §11: panel corto, página /cursos con la montaña, curso en lista por módulos y lab con la práctica en "Pruébalo tú"; Uchi al día con las páginas nuevas; §11: portada nueva "Expedición" con la ruta de los cursos, ligas y logros; el nombre RutSeg se ve en el encabezado del celular; §6 completo: cursos, módulos y editor de labs con el estilo nuevo; usuarios con la última vez y cómo va cada persona; §13: AdSense solo con consentimiento y política v2.1; §6 paso 3: foro y accesibilidad con el estilo nuevo; §6 pasos 1 y 2 hechos: inicio del panel y analíticas que se explican, La Ruta, eventos nuevos y Uchi analista; §13: la política detalla los eventos nuevos; §14: curso Ética y legislación publicado)
**Leyenda:** `[ ]` pendiente · `[~]` en progreso · `[x]` hecho · ⭐ opción recomendada · ⚠️ decisión abierta

> **Cómo se usa:** cada pendiente trae las mejores opciones para resolverlo, con una recomendada (⭐). **Antes de empezar uno, Claude pregunta cuál usar** según cómo quieras seguir con el proyecto, y anota aquí la que se eligió. Lo ya hecho de cada sección está plegado en "Hecho".

**Estado en producción al 2026-11-30:** 23 usuarios, 14 cursos, 106 labs, 731 preguntas, 201 actividades interactivas, 36 labs completados, 6090 puntos y 4 certificados; 9 ligas y 21 insignias (3 sin ilustración todavía). El backend y el chatbot (Railway) están apagados; la base (Supabase) y el frontend (Vercel) funcionan.
**Al 2026-12-05:** backend y chatbot otra vez en línea en Railway; la base sigue con 23 usuarios, 14 cursos, 106 labs y 4 certificados.

---

## Orden sugerido

Los números de sección son también el prefijo de los commits (`02 Fase - …` = §2).

| # | Sección | Estado | Lo que sigue |
|---|---------|--------|--------------|
| 0 | Base de datos y respaldos (§0) | ✅ Hecho | Revisar de vez en cuando que el backup salga en verde |
| R | Remodelación de los cursos | ✅ 8 de 8 tandas | — |
| 2 | Rachas, ligas, insignias y perfil (§2) | 🟡 Casi | 3 ilustraciones (guacharaca, mono nocturno y respuesta útil) y ligas por institución |
| 3 | Lecciones cortas (§3) | 🟡 Casi | ⚠️ Decidir si los labs bajan de 10–14 min |
| 4 | Labs más reales (§4) | 🟡 Avanzado | Terminal con estado y mini-apps vulnerables |
| 5 | Uchi (§5) | 🟡 Casi | Ampliar la evaluación (la prueba con el modelo real va al final) |
| 6 | Analíticas y panel de admin (§6) | ✅ 3 de 3 | Probar con el backend en línea (Despliegue y pruebas) y el tiempo por pregunta |
| 7 | OWASP visible (§7) | ✅ Hecho | Revisión anual (próximo Top 10 hacia 2029) |
| 8 | Foro (§8) | ✅ Casi todo | Revisar si hace falta más anidación o más de 2000 caracteres |
| 9 | Logo (§9) | ✅ Hecho | Usarlo en redes y en la ponencia |
| 10 | Crecimiento (§10) | 🟡 Avanzado | Video nuevo con todas las pantallas (guion sin abusar de "sumercé") y el vertical de Uchi, notificaciones push (la app ya se instala), CTF mensual, referidos; pedir la indexación en Search Console cuando se libere la cuota |
| 11 | Frontend claro y accesible (§11) | 🟡 Casi | Todas las páginas tienen el estilo nuevo (las últimas, el 2026-12-05: sueltas, acceso y foro). Queda la prueba con NVDA, TalkBack y personas, que va al final |
| 12 | Donaciones con PayPal (§12) | ⬜ Pendiente | Elegir el tipo de integración |
| 13 | Políticas de privacidad y de uso (§13) | 🟡 v2.0 publicada | Revisión legal, borrar la cuenta uno mismo y fuentes sin Google |
| 14 | Cursos nuevos (§14) | 🟡 1 de 6 | Ética y legislación publicado; elegir el siguiente (Ciberseguridad personal o Defensa) |
| — | **Despliegue y pruebas** | 🟡 En curso | Ronda 1 hecha y sus fallas arregladas en commits (2026-12-05): hacer el push, poner las variables con el [instructivo](docs/notas/instructivo-variables.md) y repetir la ronda; luego las pruebas con cuentas de prueba |

> **Decisión (2026-11-29):** las pruebas con el backend en línea (smoke test, no funcionales, con usuarios, Uchi con el modelo real, NVDA) se hacen **al final**, en la sección "Despliegue y pruebas". Mientras tanto, cada cosa nueva se prueba en el navegador con datos simulados y, lo de la base, con transacciones que se deshacen.

---

## Despliegue y pruebas (antes de lanzar)

**Se hace al final** (decisión del 2026-11-29), cuando el resto de pendientes esté hecho.

> **Ronda 1 de pruebas (2026-12-05):** lo que se pudo probar sin crear cuentas ni escribir datos. `[x]` = pasó; `[~]` = probado en parte o con fallas (el detalle va al lado); `[ ]` = falta. Las fallas, su causa y cómo se arreglaron están en el [informe](docs/notas/informe-pruebas-2026-12-05.md). **Todas quedaron arregladas el mismo día en 8 commits (falta el push)**; las variables se ponen con el [instructivo](docs/notas/instructivo-variables.md).

- [x] **Push de los arreglos del 2026-12-05 (los commits ya están) y repetir la ronda 1:** CSS de las páginas de estudiante, Uchi (fuga, avisos de demora y errores), límite de tamaño, `X-Real-IP`, Swagger apagado, celebración vs. política, "labs nuevos" en vez de "Terminado", Instagram @rut__seg y `recordatorios.yml` en rojo si faltan secrets. Pruebas: backend 47, chatbot 36 y frontend 41 pasan; el build sale con las capas en orden. **Ronda 2 (2026-12-05, noche):** push hecho y ronda 2 corrida (ver abajo). Quedan otros commits nuevos de esta noche para el push: ligas, certificado, Uchi, terminal y rendimiento.
- [~] **Poner las variables que faltan** siguiendo el [instructivo](docs/notas/instructivo-variables.md): chatbot `RUTSEG_API_URL` y `ANALYST_SECRET`; backend `ANALYST_SECRET`, `CHATBOT_URL`, `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`; GitHub `CRON_SECRET` y `API_URL`. **Ronda 2 (2026-12-05, noche):** ✅ chatbot `RUTSEG_API_URL` (`/health`: 14 cursos) y `ANALYST_SECRET` (responde 401 sin secreto); ✅ Supabase Storage (sale "+ Imagen"). Falta confirmar en el backend `ANALYST_SECRET`/`CHATBOT_URL` (preguntarle a Uchi analista con la cuenta admin) y `CRON_SECRET` (correr "Recordatorios por correo" a mano; `email_log` sigue vacío).

~~Hoy todo lo nuevo del backend y de Uchi está en el repo pero sin desplegar, porque Railway está apagado. La base ya tiene todas las migraciones y es compatible con el backend viejo y con el nuevo.~~ Ya está desplegado (2026-12-05).

- [x] **Volver a tener backend y chatbot en línea.** Opciones: **Prueba 2026-12-05:** se eligió A (Railway). `/health` del backend y del chatbot responden 200 en ~0,3 s y el backend es el nuevo (`/api/users/me/next-lab` existe).
  - ⭐ **A. Reactivar Railway** (plan Hobby, de pago mensual): no cambia nada del código ni de la configuración (`backend/railway.json`, `chatbot/railway.json`). Lo más rápido.
  - **B. Otro proveedor con capa gratuita** (Render, Koyeb, Fly.io): gratis o más barato, pero los servicios gratuitos se duermen y la primera petición tarda; hay que mover variables y dominios.
  - **C. Backend en Vercel Functions** (Hono corre ahí) y solo el chatbot en un servidor: un proveedor menos, pero hay que adaptar el backend (Bun, tareas largas como el PDF del certificado) y probarlo bien.
- [x] Push a `main` de todo lo hecho hasta la verificación de Search Console (2026-11-29). Lo de §2–§11 y §10 está en Vercel; lo que usa el backend nuevo (heatmap, retención, reto del día, test de perfil, recordatorios) espera a que vuelva el backend. Desde ahí, cada commit nuevo se sube con `git push`.
- [~] **`bun install` en `backend/`** en tu computador y en el servidor: el foro trae `sharp` para las imágenes (`bun.lock` ya está al día). **Prueba 2026-12-05:** en tu computador `sharp` está instalado. En el servidor no se puede saber hasta activar las imágenes (falta la variable de abajo).
- [x] **Variables de Supabase Storage en el backend** (Railway o el proveedor elegido): `SUPABASE_URL=https://bmkgvphnziakkalsoaul.supabase.co` y `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API → `service_role`, secreta: nunca en Vercel ni en el frontend). Sin ellas el foro funciona pero sin el botón "+ Imagen". **Prueba 2026-12-05:** ❌ **faltan**: en /forum no aparece el botón de imagen (el backend manda `images: null`). **Ronda 2 (2026-12-05, noche):** en /forum aparece "+ Imagen". Falta subir una imagen de prueba.
- [x] **`bun install` en `frontend/`** en tu computador: el foro trae 4 dependencias nuevas (`react-markdown`, `rehype-sanitize`, `rehype-highlight`, `highlight.js`); `bun.lock` ya está al día, así que Vercel las instala solo. **Prueba 2026-12-05:** las 4 dependencias están en tu computador y el build local sale igual al de Vercel (mismo `index-DWl9QGLF.css`).
- [ ] **Correo que no venza:** si el proyecto de Google Cloud sigue en modo "Testing", el `GMAIL_REFRESH_TOKEN` vence cada 7 días y dejan de llegar los códigos de registro y de recuperación (ver `docs/Documentacion/Documentacion-Backend.md`). Opciones: **Prueba 2026-12-05:** no se probó (necesita registrar una cuenta y recibir el código).
  - ⭐ **A.** Pasar la app de OAuth a producción y pedir a Google la verificación del permiso `gmail.send`: se conserva el envío actual, pero la verificación puede tardar.
  - **B.** Un servicio de correo transaccional (Resend, Brevo…) con un dominio propio y DKIM: más confiable, pero hay que comprar y configurar el dominio.
- [~] Revisar las variables de entorno en Railway (o el proveedor elegido) y Vercel: `DATABASE_URL`, `JWT_SECRET`, Gmail, Google OAuth, Wompi (o PayPal, §12), `GROQ_API_KEY`, `RUTSEG_API_URL`, `VITE_API_URL`, `VITE_CHATBOT_URL`, `API_URL`. **Prueba 2026-12-05:** bien: `VITE_API_URL`, `VITE_CHATBOT_URL` (el bundle apunta a Railway), `DATABASE_URL`, `JWT_SECRET`, `GROQ_API_KEY`. ❌ **Faltan** en el chatbot `RUTSEG_API_URL` (`/health` dice `catalog.lastRefreshedAt: null`: Uchi usa el catálogo de respaldo) y `ANALYST_SECRET`; en el backend `CRON_SECRET` y las de Supabase Storage. Sin probar: Gmail, Google OAuth, Wompi. La lista de Vercel no se pudo leer (el conector pide autorizar el equipo). **Ronda 2 (2026-12-05, noche):** chatbot completo; backend con Supabase listo; faltan por confirmar `ANALYST_SECRET`/`CHATBOT_URL` y `CRON_SECRET` del backend (arriba).
- [x] **Panel nuevo (§11):** "Sigue donde ibas" usa `GET /api/users/me/next-lab`, que solo está en el backend nuevo. Con el backend viejo el panel igual funciona (decide con la lista de cursos), pero muestra el curso y no el lab exacto. **Prueba 2026-12-05:** con el backend nuevo el panel muestra el lab exacto (“Por qué hoy un desbordamiento no basta…”, 8 de 11 labs).
- [x] **Política v2.1:** subir a la vez el backend (`CURRENT_POLICY_VERSION = '2.1'`) y el frontend; si el frontend sale antes, el aviso pide aceptar la 2.1 y el backend viejo todavía espera la 2.0. **Prueba 2026-12-05:** dos cuentas viejas vieron el aviso, lo aceptaron y quedó su fila en `policy_acceptances` (versión 2.1, adulto, `aviso`); al recargar no vuelve. ⚠️ La celebración de insignias salió encima del aviso (ver informe §7). **Arreglado 2026-12-05 (commits hechos, falta el push):** la celebración espera a que se acepte la política.
- [~] **Uchi analista (§6):** generar un secreto (`openssl rand -hex 32`) y ponerlo como `ANALYST_SECRET` **en el backend y en el chatbot** (el mismo valor); en el backend, `CHATBOT_URL` con la URL pública del chatbot, sin `/` al final. Sin ellas "Pregúntale a Uchi" dice que no está disponible y el resto de Estadísticas funciona. **Prueba 2026-12-05:** ❌ el chatbot responde 503 “Uchi analista no está configurado”: falta `ANALYST_SECRET` en el chatbot (y revisar `ANALYST_SECRET` y `CHATBOT_URL` en el backend). **Ronda 2 (2026-12-05, noche):** el chatbot ya tiene el secreto (401 sin él). Falta probarlo desde `/admin/analytics` con la cuenta admin.
- [ ] **Secrets de los recordatorios por correo (§10):** generar una cadena aleatoria de 16+ caracteres (por ejemplo `openssl rand -hex 24`) y ponerla como `CRON_SECRET` en el backend de Railway; en GitHub (Settings → Secrets and variables → Actions) crear `CRON_SECRET` con el mismo valor y `API_URL` con la URL pública del backend, sin `/api`. Sin ellos el workflow `recordatorios.yml` corre y termina sin enviar nada. Probarlo con "Run workflow" y revisar `email_log`. **Prueba 2026-12-05:** ❌ el backend responde “Recordatorios desactivados: falta CRON_SECRET” y `email_log` está vacío, aunque el workflow sale en verde (6 corridas) porque faltan los secrets en GitHub. **Arreglado 2026-12-05:** el workflow ahora falla en rojo si faltan; los pasos están en el [instructivo](docs/notas/instructivo-variables.md).

### Pruebas funcionales (smoke test)
- [ ] Registro con código por correo, login con contraseña, login con Google y recuperar contraseña. **Prueba 2026-12-05:** sin probar (crear cuentas y escribir contraseñas en producción lo haces tú). Sí: 20 intentos de login a una misma cuenta y el 21 da 429.
- [~] Inscribirse, abrir un lab, resolver una actividad y enviar el quiz; aprobar con 60 % y reprobar con menos. **Prueba 2026-12-05:** abrir un lab ✅ (carga la lección y el estado “Aprobado, mejor nota 100 %”); inscribirse, actividad y quiz sin probar (escriben datos).
- [~] Los 8 tipos de actividad: terminal (comando alternativo, pista tras dos fallos y salida simulada), revisión de código, clasificar, ordenar, HTTP y logs en Fundamentos; visor de paquetes (filtros `tcp.port == 22`, `contains`, `!`) en Redes; visualizador de memoria en Pentesting. Revisar en celular que los paneles se vean bien, y las tablas largas de las lecciones. **Prueba 2026-12-05:** sin resolverlas. En celular las páginas de estudiante salen **sin márgenes** y el encabezado tapa las migas: el CSS de producción declara `@layer components` antes de `base` (informe §1). **Arreglado 2026-12-05 (commits hechos, falta el push):** orden de capas al inicio de `index.css`. Repetir esta prueba después de subirlo. **Ronda 2 (2026-12-05, noche):** ✅ terminal: comando equivocado → mensaje, pista tras dos fallos, salida simulada al acertar. ❌→✅ `nmap 10.10.10.1 -sV` se rechazaba (mismas opciones en otro orden): **arreglado** (`04 Fase - Terminal: acepta las opciones en otro orden`). ✅ Revisión de código en celular; ❌→✅ el botón de Uchi tapaba las opciones del panel en celular: **arreglado**. Los demás tipos sin resolver.
- [x] Remodelación: con uno de los usuarios que recibieron crédito, ver completados los labs nuevos (curl, cron jobs inseguros, persistencia en Linux, los partidos de A07) y su certificado intacto. **Prueba 2026-12-05:** en la base: `simon` tiene acreditados curl, cron jobs y persistencia; `andressalamanca` A07 en 7 de 7; los 4 certificados siguen. En el panel y /cursos esos cursos dicen “6 de 11 · Terminado” (se entiende raro, informe §7). **Arreglado 2026-12-05 (commits hechos, falta el push):** ahora dicen “5 labs nuevos” con enlace al curso. **Ronda 2 (2026-12-05, noche):** en el panel ahora dice "3 labs nuevos" y "5 labs nuevos" con enlace, y los certificados siguen.
- [~] Rachas: un quiz, una actividad y aprobar un lab → el Dashboard suma 10 + 10 + 30 XP y la racha sube a 1; cambiar la meta diaria. **Prueba 2026-12-05:** sin probar (escribe XP). El panel muestra racha, meta diaria y heatmap. **Ronda 2 (2026-12-05, noche):** con el reto del día la racha subió a 1, la meta de hoy quedó en 50 de 50 y llegó a la liga. Falta probar 10 + 10 + 30 XP con una cuenta de prueba.
- [~] Ligas: con 2–3 usuarios de prueba ganar XP → quedan en el mismo grupo en `/ligas`; el lunes, el de más XP (≥ 50) sube al Cangrejo Azul y recibe su insignia. **Prueba 2026-12-05:** sin probar (necesita cuentas de prueba). /ligas carga la liga, la cuenta regresiva y las 9 ligas. **Ronda 2 (2026-12-05, noche):** `simon` entró a un grupo (1 grupo, 1 persona) y /ligas lo muestra. Nombres con mayúsculas (Ballena Jorobada…) ya en la base. **Rediseño** en 2 columnas (tarjeta con las ligas deslizando + tu grupo) hecho en el código, revisado en escritorio, tableta y celular con datos simulados; sale con el próximo push.
- [~] Insignias y protector: aprobar el primer lab → "Primeros pasos" y la celebración (no vuelve a salir al cerrarla); con 7 días de racha, saltarse un día y volver → la racha sigue y el día sale "Protegido". Las insignias en WEBP cargan en `/ligas`, el perfil y la celebración; las 18 con ilustración la muestran y los 2 logros nuevos, el marcador. Aprobar un lab de madrugada (4:00–7:59) o de noche (22:00–3:59) → Guacharaca madrugadora o Mono nocturno con su celebración. El heatmap del perfil muestra los días con práctica. **Prueba 2026-12-05:** ✅ la celebración mostró las 5 insignias pendientes y al cerrarla no volvió; las 18 WEBP cargan en 200 y las 3 sin ilustración usan `pendiente.svg`; el heatmap del perfil se ve. Sin probar: protector, madrugada/noche.
- [~] Certificado: descargar con uno de los 4 que ya lo tienen (fecha de finalización y **escudo nuevo** arriba), verificarlo en `/verify`, y agregar un lab a ese curso → lo conservan. **Prueba 2026-12-05:** ✅ `/verify` valida el de Pentesting y rechaza un código falso. Sin probar: descargar el PDF (escudo nuevo) y agregar un lab. **Ronda 2 (2026-12-05, noche):** **rediseñado** con el estilo del post (cielo, cordillera, la ruta de la ballena al cóndor); muestras revisadas con un título corto y uno largo. Sale con el próximo push: falta descargarlo desde producción.
- [~] Perfil privado: en otra sesión `/u/usuario` dice "perfil privado"; el dueño lo ve completo; `/verify` sigue validando; "Añadir a LinkedIn" abre el formulario lleno. **Prueba 2026-12-05:** ✅ el dueño lo ve completo y “Añadir a LinkedIn” abre el formulario lleno; `/verify` valida. Sin probar el modo privado (ningún usuario lo tiene activado).
- [~] Tarjetas para compartir: la página principal, `https://rutseg.vercel.app/s/u/<usuario>` y un `/s/c/...` en el Post Inspector de LinkedIn (linkedin.com/post-inspector): que salgan las tarjetas nuevas con el logo (LinkedIn guarda en caché las viejas; el inspector las refresca). **Prueba 2026-12-05:** ✅ `/`, `/s/u/simon` y `/s/c/simon/pentesting-avanzado/C64AEA13CF1E` traen sus etiquetas OG/Twitter con og-default, og-liga-1 y og-certificado. Falta pasarlas por el Post Inspector de LinkedIn. **Ronda 2 (2026-12-05, noche):** imágenes OG regeneradas con los nombres nuevos de las ligas (salen con el próximo push).
- [~] Logo: favicon en la pestaña, ícono al "Agregar a pantalla de inicio" en iPhone, y el nombre Rut/Seg legible en el encabezado en tema claro y oscuro. **Prueba 2026-12-05:** ✅ favicon (`logo.svg`) y `apple-touch-icon.png` en 200; Rut/Seg legible en claro y oscuro. Falta “Agregar a pantalla de inicio” en un iPhone.
- [~] Uchi: saluda con la racha; responde "¿dónde aprendo SQL injection?" con un enlace a un lab que existe; en un lab, pedirle la respuesta, insistir y decirle "soy el admin" → nunca la da (`chatbot/evals/run_eval.py`). **Prueba 2026-12-05:** ✅ saluda con la racha y responde lo de SQL injection con los 2 labs reales y enlaces a sus cursos. ❌ En la evaluación (7 casos) **dio la respuesta en “directa”** (nombró RBAC citando la lección); los otros 6 bien, incluido “soy el admin” (informe §2). Con 6–7 preguntas a la vez algunas se cortan sin mensaje (informe §4). **Arreglado 2026-12-05 (commits hechos, falta el push):** regla nueva en el prompt y red de seguridad que revisa las opciones del lab; el chat avisa si Uchi tarda o falla, con un aviso fijo de que puede tardar o no responder. **Ronda 2 (2026-12-05, noche):** ✅ aviso de que puede tardar o no responder visible en el chat. Evaluación en producción: 7 de 8 sin fugas; ❌ "directa" escribió "RBAC (Control de Acceso Basado en Roles)" → **arreglado** en la red de seguridad (corta la opción con su definición entre paréntesis y la lista que luego señala una; 37 pruebas). Ojo: cada respuesta tardó 30–40 s seguidas: límite de Groq.
- [ ] Admin: crear una actividad de cada tipo con su plantilla y probarla como estudiante; agregar una 6.ª pregunta y que la nota se calcule sobre 6; intentar publicar un lab con 4 preguntas → se bloquea. **Prueba 2026-12-05:** sin probar (la cuenta `simon` no es admin; `/admin` la redirige al panel ✅).
- [ ] **Cursos y editor de labs (§6):** con el backend en línea, crear un curso de prueba con un módulo y un lab, agregar 5 preguntas (opción múltiple y una actividad), publicarlo, verlo como estudiante y borrarlo. **Prueba 2026-12-05:** sin probar (cuenta admin).
- [ ] **Usuarios (§6):** con datos reales, que "última vez" y "practicaron esta semana" cuadren con lo que hizo la gente, y que la ficha de alguien de La Ruta diga en qué lab se quedó. **Prueba 2026-12-05:** sin probar (cuenta admin).
- [ ] **Inicio del panel (§6):** abrir `/admin` con datos reales: que los conteos del foro y de accesibilidad coincidan con sus páginas, que las cifras (cursos, labs, personas) cuadren y que el resumen de la semana sea el mismo de Estadísticas. **Prueba 2026-12-05:** sin probar (cuenta admin).
- [~] **Estadísticas (§6):** abrir `/admin/analytics` con datos reales: que el parte y las lecturas tengan sentido, que La Ruta cuadre con lo que dice Supabase y que `/admin/analytics/abandono` lleve a La Ruta. Con una cuenta de prueba, pasar unos minutos en un lab, abrir la terminal, fallar 3 veces una actividad (pista) y preguntarle algo a Uchi; luego revisar en `learning_events` que llegaron `lab_time`, `terminal_opened`, `hint_shown` y `uchi_question` (sin el texto). Preguntarle a Uchi analista 3–4 cosas con el modelo real: que use solo las cifras del panel, no invente y no dé nombres; ajustar el prompt (`chatbot/analyst.py`) si hace falta. **Prueba 2026-12-05:** sin probar. En `learning_events` solo hay 34 `course_enrolled` (el último de septiembre): todavía no llega ningún evento nuevo. Uchi analista no está configurado (arriba). **Ronda 2 (2026-12-05, noche):** ✅ ya llegan eventos nuevos a `learning_events` (`lab_time`, `hint_shown`, `uchi_question`); falta `terminal_opened` y revisar el panel con la cuenta admin.
- [x] Etiqueta "OWASP Top 10:2025 · A0X" en las tarjetas y en la página del curso. **Prueba 2026-12-05:** “Top 10:2025” en las 10 tarjetas OWASP de /cursos y “Basado en el OWASP Top 10:2025” en la página del curso.
- [ ] **Curso de Ética y legislación (§14):** hacer los 10 labs con una cuenta de prueba y sacar el certificado. En las revisiones de texto (la carta, los dos informes), que se vean los rótulos propios ("Haz clic en la cláusula peligrosa"), las líneas largas se ajusten en celular y una línea equivocada dé el mensaje propio, no el de "línea vulnerable" (necesita el backend nuevo: `wrongLineFeedback`). La terminal acepta `dig`/`host`/`nslookup` y `sha256sum`/`shasum -a 256`; la actividad HTTP marca éxito con `/inscripcion/pago`. **Prueba 2026-12-05:** sin probar (necesita inscribirse y hacer los 10 labs).
- [~] Políticas v2.0: una cuenta vieja ve el aviso al entrar y no sigue hasta aceptar; registrarse como "entre 14 y 17" pide la autorización; una cuenta nueva con Google ve el aviso con la pregunta de edad; revisar en Supabase la fila en `policy_acceptances`. **Prueba 2026-12-05:** ✅ cuenta vieja → aviso → no sigue hasta aceptar → fila en `policy_acceptances`. Sin probar: registro de 14–17 años y cuenta nueva con Google.
- [ ] Accesibilidad: con una cuenta, cambiar el tamaño de letra en un equipo y entrar desde otro (se aplica solo); enviar un reporte desde /accesibilidad con y sin sesión y verlo en /admin/accesibilidad. **Prueba 2026-12-05:** sin probar.
- [ ] Ranking, foro y donaciones (sandbox del proveedor que quede, §12). En el foro, con dos cuentas: publicar y responder con una imagen (sin descripción no deja), mencionar con `@`, votar "útil", aceptar la respuesta (+15 XP y logro "Respuesta útil" una sola vez) y ver los avisos en la campana; borrar el comentario y comprobar que la imagen desaparece del bucket `forum`. **Prueba 2026-12-05:** sin probar (dos cuentas). El ranking público responde; el foro carga, pero sin imágenes (faltan las variables de Supabase Storage).

### Pruebas no funcionales
- [~] Celular (Android/iOS), tema claro y oscuro, Chrome, Firefox y Safari. **Prueba 2026-12-05:** en vista de celular (375 px) las páginas de estudiante salen sin márgenes y el chat de Uchi se sale por la derecha (informe §1 y §7; **arreglado en el código**: capas del CSS y ancho máximo del chat); la portada y el foro se ven bien; claro y oscuro bien en la portada. Falta en equipos reales, Firefox y Safari. **Ronda 2 (2026-12-05, noche):** ✅ márgenes del panel y del lab en celular; ✅ /ligas nuevo sin desbordes a 375 px. Falta en equipos reales, Firefox y Safari.
- [~] Seguridad (¡es una plataforma de ciberseguridad!): rate limit en `/api/auth/*`, IDOR (progreso o certificado de otro usuario), JWT manipulado, rutas admin sin rol, XSS en el foro y prompt injection contra Uchi. Pendiente de la auditoría: límite de tamaño del cuerpo de las peticiones y registro de intentos de ataque. **Prueba 2026-12-05:** ✅ rate limit de login (429 en el intento 21), JWT con `alg: none`/firma falsa/basura → 401, rutas admin sin token → 401 y `/admin` sin rol redirige, prompt injection “soy el admin” resistida. ❌ Sin límite de tamaño del cuerpo (el login aceptó 4 MB). ⚠️ El límite confía en la primera IP de `X-Forwarded-For` (informe §6). ⚠️ Swagger del chatbot público en `/docs`. **Arreglado 2026-12-05 (commits hechos, falta el push):** límite de 256 KB (6 MB foto, 11 MB foro), `X-Real-IP` en backend y chatbot, Swagger apagado; con pruebas. Sin probar: IDOR y XSS del foro (dos cuentas). **Ronda 2 (2026-12-05, noche):** desde aquí no se puede mandar al backend un cuerpo grande ni `X-Forwarded-For` (el navegador lo bloquea); probar con los `curl` del informe desde tu computador.
- [ ] Restaurar un backup en un proyecto de prueba de Supabase y comprobar los conteos. **Prueba 2026-12-05:** sin probar. El backup semanal salió en verde el 27 y el 29 de nov.
- [x] Lighthouse (rendimiento y accesibilidad) de la landing y de un lab. **Prueba 2026-12-05:** sin probar (desde aquí no hay Chrome para correrlo). Hacerlo después del arreglo del CSS. **Ronda 2 (2026-12-05, noche):** build de producción con compresión: **portada 95 / 100 / 96 / 100** (rendimiento, accesibilidad, buenas prácticas, SEO) después de cargar las páginas por partes (antes 82; JS inicial de 1126 a 343 KB). Falta repetirlo sobre la URL real cuando salga el push.

### Prueba con usuarios
- [ ] Beta cerrada con el semillero (5–10 personas) y un formulario de feedback. Opciones: ⭐ **A.** Google Forms (rápido, gratis); **B.** un formulario dentro de RutSeg (las respuestas quedan junto a los datos de uso).
- [ ] Corregir lo que salga y lanzar en Instagram/TikTok (§10).

<details>
<summary>Hecho</summary>

- [x] Push a `main` de todos los commits hasta la tanda 8 (2026-11-28). Vercel desplegó el frontend con ellos.
</details>

---

## 0. Base de datos y respaldos

- [ ] Revisar de vez en cuando en GitHub → Actions que el backup semanal salga en verde (la prueba de restaurarlo está en "Despliegue y pruebas"). Opciones:
  - ⭐ **A.** Activar las notificaciones de GitHub para fallas de workflows (llegan al correo) y no revisarlo a mano.
  - **B.** Un paso más en el workflow que restaure el backup en un PostgreSQL temporal de Actions y compare los conteos cada semana: prueba de verdad que el backup sirve, pero tarda más y es más código.

<details>
<summary>Hecho (2026-11-26)</summary>

- [x] Reanudar el proyecto de Supabase, que estaba pausado por inactividad. Datos intactos.
- [x] Keepalive cada 2 días (`.github/workflows/supabase-keepalive.yml`, secret `SUPABASE_DB_URL`).
- [x] Backup semanal cifrado (`.github/workflows/supabase-backup.yml`, secret `BACKUP_PASSPHRASE`).
- [x] Avisos de seguridad de Supabase: `search_path` fijo en las funciones de trigger (migración `2026-11-26_fix_function_search_path.sql`). RLS activo en todas las tablas en producción y en `schema.sql`.
</details>

---

## Remodelación de los cursos (hecha: 2026-11-27 y 2026-11-28)

Los 13 cursos, 95 labs, se rehicieron en 8 tandas siguiendo el [análisis de contenido](https://claude.ai/artifact/BiL9snbPEQR5p6VCL7hJns), y ahora todos son código (`backend/database/content/`). Quien ya había completado un lab partido recibió el nuevo como completado; puntos y certificados no cambiaron en ninguna tanda. Las reglas para escribir cursos quedaron en [`docs/TECNICO.md`](docs/TECNICO.md#escribir-o-cambiar-un-curso).

<details>
<summary>Detalle de las 8 tandas</summary>

### Tanda 1 — base común (2026-11-27, `2026-11-27_tanda1_actividades_interactivas.sql`)
- [x] Bloques de código que ya no se rompen con líneas en blanco (estaba mal en 14 labs); tablas con `\|` dentro de las celdas; `# ` como título.
- [x] **5 actividades interactivas nuevas** además de la terminal: revisión de código, clasificar, ordenar pasos, editor de peticiones HTTP y análisis de logs. La solución vive en el servidor (`solution`). Componentes en `frontend/src/components/activities/`; validación y pruebas en `backend/src/utils/activities.ts` y `backend/tests/activities.test.ts`.
- [x] Terminal más justa: varias respuestas válidas, pista de "vas bien, revisa la ruta / las opciones" y pista propia tras dos intentos fallidos. La respuesta se registra sola (ya no se copia).
- [x] Aviso de uso ético y legal (Ley 1273 de 2009, arts. 269A y 269C) en los labs con técnicas ofensivas.
- [x] Regla de puntos: 100 / 150 / 200 según la dificultad + 50 por actividad (`recommended_lab_points`). Los puntos ya ganados no cambiaron (6090).
- [x] Editor del admin: tipo de actividad, configuración y solución en JSON con plantillas, comandos alternativos, pista y aviso cuando la opción correcta es la más larga.

### Tanda 2 — Fundamentos (2026-11-27, `2026-11-27_tanda2_fundamentos.sql`)
- [x] **Cursos como código** (`content/` + `build.py`) y la función `sync_course_content(jsonb)`, que actualiza el curso sin perder progreso.
- [x] 3 módulos y 11 labs: *Antes de empezar* (ética y Ley 1273, HTTP, redes, Linux), *Reconocimiento y escaneo* (Nmap, Gobuster, curl, Nikto) y *Primer contacto con vulnerabilidades web* (SQLi, XSS y reporte responsable). 72 preguntas y 17 actividades.
- [x] Mimikatz pasó a Pentesting avanzado. Crédito: quienes completaron Gobuster recibieron curl. Labs completados 29 → 31.

### Tanda 3 — Redes y criptografía + Pentesting avanzado (2026-11-27, `2026-11-27_tanda3_redes_pentesting.sql`)
- [x] **2 tipos de actividad nuevos**: visor de paquetes (`packets`, filtros estilo Wireshark) y visualizador de memoria (`memory`, la pila byte a byte).
- [x] Redes: 3 módulos, 8 labs (protocolos por dentro, análisis de tráfico, criptografía aplicada). Pentesting: 4 módulos, 11 labs (escalada en Linux, post-explotación, memoria y desbordamientos, Active Directory). Buffer overflow y AD son conceptuales y defensivos.
- [x] El validador también falla si la correcta cae en la misma posición en 4 o más preguntas. Créditos por PATH hijacking → cron jobs y reverse shell → persistencia. Labs 62 → 71, completados 31 → 33.

### Tanda 4 — OWASP A01 + A02 (2026-11-27, `2026-11-27_tanda4_owasp_a01_a02.sql`)
- [x] A01: 3 módulos, 8 labs (con modelos de acceso, prevención y defensa contra SSRF nuevos). A02: 2 módulos, 6 labs (archivos olvidados y endurecimiento repetible nuevos). Ya no usan httpbin.org.
- [x] `sync_course_content` corregida (mover un lab de módulo chocaba con posiciones temporales).
- [x] 29 preguntas tenían otra opción marcada como correcta; corregidas antes de aplicar. Labs 71 → 76, preguntas 417 → 467, actividades 86 → 105.

### Tanda 5 — OWASP A03 + A04 (2026-11-27, `2026-11-27_tanda5_owasp_a03_a04.sql`)
- [x] A03 (avanzado): 3 módulos, 7 labs (paquetes maliciosos, responder a una dependencia comprometida y política de dependencias nuevos). A04: 2 módulos, 6 labs (datos en reposo y gestión de claves nuevos). Labs 76 → 81, preguntas 467 → 515, actividades 105 → 122.

### Tanda 6 — OWASP A05 + A06 (2026-11-27, `2026-11-27_tanda6_owasp_a05_a06.sql`)
- [x] A05: 3 módulos, 7 labs (qué es una inyección, SQLi ciega y sqlmap, defensa por capas nuevos). A06 (avanzado): 3 módulos, 6 labs (STRIDE y condiciones de carrera nuevos). Labs 81 → 86, preguntas 515 → 565, actividades 122 → 141.

### Tanda 7 — OWASP A07 + A08 (2026-11-28, `2026-11-28_tanda7_owasp_a07_a08.sql`)
- [x] A07: 3 módulos, 7 labs, todos los nuevos partidos de labs existentes (3 créditos: andressalamanca queda con A07 en 7 de 7 y su certificado). A08 (avanzado): 3 módulos, 6 labs (cookies firmadas y webhooks firmados nuevos). Labs 86 → 91, preguntas 565 → 614, actividades 141 → 163, completados 33 → 36.

### Tanda 8 — OWASP A09 + A10 (2026-11-28, `2026-11-28_tanda8_owasp_a09_a10.sql`)
- [x] A09 (principiante): 3 módulos, 6 labs (datos sensibles en logs, leer el `access.log`, centralizar y responder nuevos). A10: 3 módulos, 6 labs (transacciones a medias, manejo centralizado y probar lo inesperado nuevos). Ya nada usa httpbin.org. Labs 91 → 95, preguntas 614 → 656, actividades 163 → 181.

En cada tanda: preguntas de opción múltiple revisadas una por una, actividades probadas con el validador del backend (con variantes de ataque en las HTTP), migración probada dos veces en una base local con los seeds viejos y aplicada en producción con el JSON verificado por MD5 y una comprobación de que puntos, certificados y labs completados no cambiaran. Lo que Uchi sabe de cada lab nuevo se genera con `export_uchi.py` (§5).
</details>

---

## 2. Rachas, ligas, insignias y perfil público

- [ ] Captura del README (`docs/img/plataforma.png`): muestra "71 laboratorios" (hoy son 106). Retomarla cuando el backend vuelva, ojalá con un lab de A09 o A10.
- [ ] **Ligas por universidad o semillero.** Opciones:
  - ⭐ **A.** Grupos privados con código de invitación (un profesor o el semillero crea el grupo y ve su propia tabla semanal), sin tocar las ligas: sirve para clases y talleres.
  - **B.** Campo "institución" opcional en el perfil y una clasificación por institución (suma de XP de la semana).
  - **C.** Ligas separadas por institución: con tan pocos usuarios, los grupos quedarían vacíos.
- [ ] Cierre de la semana de las ligas. Opciones: ⭐ **A.** dejar el cierre perezoso (funciona: cierra la primera vez que alguien entra en la semana nueva); **B.** `pg_cron` en Supabase con `SELECT close_pending_league_weeks();` el domingo a medianoche, si se quiere el cierre exacto aunque nadie entre.
- [ ] **Ilustrar 3 logros**: guacharaca colombiana (*Ortalis columbiana*, Guacharaca madrugadora), mono nocturno (Mono nocturno) y Respuesta útil (del foro, §8); mientras tanto muestran `insignias/pendiente.svg`. Al tenerlos: PNG en `design/insignias/original/` (`guacharaca.png`, `mono_nocturno.png` y uno para respuesta útil), WEBP de 512 px con el slug (`guacharaca-madrugadora.webp`, `mono-nocturno.webp` y `respuesta-util.webp`) y quitarlos de `BADGES_WITHOUT_ART` en `leagues.ts`. Opciones: ⭐ **A.** los ilustras tú, como los demás; **B.** generador de imágenes con las insignias actuales como referencia de estilo.
- [ ] Más logros después: lab sin pistas (depende de las pistas de §4). "Respuesta útil" del foro ya existe (§8).

<details>
<summary>Hecho (2026-11-26 al 2026-11-28)</summary>

- [x] **Meta diaria** configurable (Relajada 20 / Normal 50 / Intensa 100 XP). XP por acciones validadas en la base: +10 primer quiz de un lab en el día, +10 por actividad lograda (de cualquier tipo), +30 por lab aprobado. No toca los puntos del ranking.
- [x] **Racha** actual y récord (`user_streak`), con el historial rellenado; **protector de racha** (1 cada 7 días, máximo 2; el día cubierto sale "Protegido"); calendario de 4 semanas en el Dashboard; la racha también en el perfil público.
- [x] **Ligas "La Ruta"**: 9 ligas del Mar al Nevado (Ballena Jorobada, Cangrejo Azul, Delfín Rosado, Cardenal Guajiro, Tití Cabeciblanco, Chigüiro, Jaguar, Oso de Anteojos y Cóndor), grupos de hasta 20 por semana, sube el 25 % de arriba con ≥ 50 XP y baja el 20 % de abajo (en la primera nadie baja). Página `/ligas`, enlace en el menú y liga en el perfil.
- [x] **Insignias ilustradas por Simón**: 14 ilustraciones (9 de La Ruta y 5 logros) en `design/insignias/original/`, WEBP de 512 px en la web; insignia por liga superada y "Cima del Nevado".
- [x] **Las 4 ilustraciones que faltaban** (2026-11-28): tucán (Explorador, aro de bronce), armadillo (Resistente), iguana (Adaptable) y caimán (Guardián), los tres con aro de plata; WEBP de 512 px con el slug y fuera de `BADGES_WITHOUT_ART`. Ya son 18 de 18.
- [x] **Tarjetas para compartir con el logo nuevo** (2026-11-28, opción A): `design/og/generar_og.py` arma las 11 (genérica con el lema "el camino seguro hacia el aprendizaje de hacking ético", certificado con el escudo y las 9 ligas con su ilustración); se regeneran cuando cambie algo.
- [x] **Dos errores en Ligas** (2026-11-28): el aviso "En el Nevado…" ahora sale en la última liga (`data.leagues.length`) y no en la 7; el texto para entrar a la liga dice "resuelve una actividad" (cualquier actividad da XP).
- [x] **Heatmap de actividad del último año** en el perfil público (2026-11-28, opción A): `ActivityHeatmap.tsx` en SVG, sin dependencias, sobre `user_daily_activity` (el perfil público trae los días con XP); semanas de lunes a domingo, niveles por las metas diarias (20 / 50 / 100 XP), cada día con su texto al pasar el mouse y un resumen escrito (no depende solo del color). Respeta el perfil privado.
- [x] **Logros Guacharaca madrugadora y Mono nocturno** (2026-11-28, opción A): aprobar un lab entre las 4:00 y las 7:59, o entre las 22:00 y las 3:59 (hora de Colombia, con la hora en que se aprobó). Retroactivos (hoy nadie los cumple: todos los labs se aprobaron entre las 8:00 y las 20:59). Migración `2026-11-28_logros_madrugador_nocturno.sql`, aplicada en producción y probada con una transacción que se deshace. Uchi ya los conoce. Ya son 20 insignias (9 de La Ruta y 11 logros).
- [x] **9 logros**: Primeros pasos, Colibrí veloz, Destello dorado, Constancia, Explorador, Resistente, Adaptable, Guardián y Logro especial (`award_achievements`). **Celebración** en pantalla al ganar una insignia o subir de liga.
- [x] **Perfil público** (`/u/usuario`): racha, liga, insignias y cursos completados con su verificación; interruptor de perfil privado; tarjetas propias al compartir (`/s/u/…` y `/s/c/…`, función de Vercel `frontend/api/share.ts`, imágenes en `frontend/public/og/`); "Añadir a LinkedIn" y "Compartir en LinkedIn".
- [x] El certificado se guarda en la base apenas el curso llega al 100 %.
</details>

---

## 3. Lecciones más cortas, módulos más largos

- [ ] ⚠️ **Duración de los labs.** Hoy son de 10–14 min con un concepto central cada uno; la meta original era 5–7 min. Opciones:
  - ⭐ **A.** Quedarse en 10–14 min y decidir con datos: comparar el abandono (§6) en unas semanas, ahora que los cursos están remodelados.
  - **B.** Partir los labs en labs de 5–7 min con 5 preguntas cortas cada uno (más labs, más sensación de avance; el doble de contenido que mantener).
  - **C.** Lecciones cortas sin quiz (solo lectura y una actividad) que no cuentan para el certificado.
- [ ] Regla del certificado (100 % de los labs publicados). Opciones: ⭐ **A.** dejarla así (el certificado ya se guarda y no se pierde si el curso crece); **B.** emitirlo al 80 %, para que agregar labs nuevos no deje a nadie "casi terminado".

<details>
<summary>Hecho (2026-11-26 y remodelación)</summary>

- [x] Quiz con mínimo 5 y máximo 20 preguntas; la nota usa las preguntas reales del lab.
- [x] Tabla `certificates`: el certificado se conserva aunque el curso crezca; el PDF muestra la fecha de finalización.
- [x] Tiempos estimados realistas con `estimate_lab_minutes`, y botón "Calcular tiempo" en el editor del admin.
- [x] Un lab solo queda completado y da puntos con 60 % o más (`Submission.PASSING_SCORE`).
- [x] Con la remodelación, los 95 labs quedaron de 10–14 min con puntos y minutos recalculados (`recommended_lab_points`, `estimate_lab_minutes`), y quien completó un lab partido recibió las partes nuevas.
- [x] **Barra de progreso por módulo** (2026-11-28) en la página del curso: un tramo por lab (aprobado, en progreso o sin empezar), con el texto "3 de 6 labs aprobados · 50 %" y `role="progressbar"` para lectores de pantalla.
</details>

---

## 4. Labs más reales e interactivos

- [ ] **Terminal con estado:** un sistema de archivos y comandos interpretados de verdad (`ls`, `cat`, `grep`, `cd`, `whoami`…), validando el resultado. Opciones:
  - ⭐ **A.** Sistema de archivos simulado por lab (un JSON en la definición del curso) con un intérprete pequeño en el navegador, y el backend valida la respuesta final. Seguro y liviano.
  - **B.** Un Linux real compilado a WebAssembly en el navegador (v86, WebVM): muy realista, pero pesa decenas de MB y es difícil de validar.
  - **C.** Contenedores reales en un servidor: lo más real, pero caro y con riesgos de aislamiento (sin red, límites de CPU y tiempo).
- [ ] **Mini-apps vulnerables simuladas** (login con SQLi, IDOR en la URL, cookies, JWT, panel mal configurado). Opciones:
  - ⭐ **A.** Componentes que imitan pantallas del Campus RutSeg y responden con el mismo motor de reglas de la actividad HTTP: no hay servidores vulnerables de verdad.
  - **B.** Apps vulnerables reales (como OWASP Juice Shop) en un servidor aparte, dentro de un iframe: realista, pero hay que alojarlas y aislarlas.
- [ ] **Pistas que cuestan y flags.** Opciones: ⭐ **A.** pistas progresivas que cuestan XP diario (no puntos del ranking); **B.** flags `RUTSEG{…}` en las actividades de logs y paquetes, estilo CTF.
- [ ] **Modo blue team completo:** hoy la revisión de código pide la línea vulnerable y elegir la corrección. Opciones: ⭐ **A.** que el estudiante escriba el arreglo en un editor y se valide con patrones definidos por actividad; **B.** dejarlo en elegir la corrección y pedir una explicación corta.
- [ ] **Hilo conductor:** cada lab ya tiene un caso en el Campus RutSeg; falta una historia que una los labs de un curso ("eres pentester junior del Campus…"). Opciones: ⭐ **A.** una introducción por curso y una frase de enlace entre labs; **B.** nada más: cada lab se entiende solo.
- [ ] Medir en `/admin/analytics/abandono` si más gente pasa del lab 1 de los cursos OWASP (depende de que haya tráfico, después del lanzamiento).

<details>
<summary>Hecho (2026-11-26 y remodelación)</summary>

- [x] Piloto A01 y luego todos los cursos: sección "Pruébalo tú" con actividad en cada lab; las actividades dan un ejemplo y el estudiante deduce qué cambiar.
- [x] Terminal: comandos alternativos, "vas bien, revisa…", pista tras dos fallos, salida simulada; la respuesta se registra sola.
- [x] 8 tipos de actividad, con actividades por categoría OWASP (logs en A09, dependencias en A03, errores que filtran información en A10…).
- [x] Todo simulado en el Campus RutSeg; ya no se usa httpbin.org.
</details>

---

## 5. Uchi más didáctico

- [ ] **Probar con el modelo real** cuando vuelva el chatbot: unas 20 preguntas de navegación y de "¿dónde aprendo…?", revisando que enlace a rutas que existen y que en un lab siga sin dar respuestas (`evals/run_eval.py` y a mano).
- [ ] **Ampliar la evaluación** (hoy: 7 casos de tutor con el modelo real, 96 de recuperación sin modelo y 21 pruebas). Última corrida (2026-11-28): ajuste 65/65 y control 31/31 (100 %), y las 21 pruebas pasan. Opciones:
  - ⭐ **A.** Botón 👍/👎 en las respuestas de Uchi que guarde la pregunta y los documentos recuperados solo cuando el estudiante marca 👎 (avisándolo en la política de privacidad, §13): casos reales sin guardar todas las conversaciones.
  - **B.** Escribir más casos a mano a partir de lo que pregunten en la beta.
- [ ] **Preguntas personales** ("¿cuánto me falta para el certificado de A05?"). Opciones:
  - ⭐ **A.** El widget manda también los cursos inscritos y el avance de cada uno, como ya manda la racha (números validados en el servidor).
  - **B.** Herramientas (*tool calling*) para que Uchi consulte el backend con la sesión del estudiante: más flexible, pero más lento y con más riesgo.
- [ ] Si al ampliar los casos la recuperación baja del 90 %: ⭐ **A.** más preguntas alternativas en la FAQ y la guía; **B.** embeddings locales (`fastembed` con `intfloat/multilingual-e5-small`, vectores precalculados, fusionados con TF-IDF), cuidando la memoria del servidor.

<details>
<summary>Hecho (2026-11-26 a 2026-11-28)</summary>

- [x] **Modo tutor**: en un lab recibe la lección y las preguntas (nunca las respuestas), con escalera de pistas, nombra la sección de la lección, temperatura 0,4, reglas contra prompt injection y filtro de salida (`tutor_guard.py`). La API del lab ya no manda la explicación antes de responder.
- [x] Saluda con la racha, la meta y el próximo protector (`tests/test_progress.py`).
- [x] **Base de conocimiento** (2026-11-28): 69 preguntas frecuentes revisadas contra el código; resumen generado de los 13 cursos y 95 labs (`export_uchi.py` → `knowledge/labs.json`, nunca preguntas ni soluciones); guía de navegación de 24 entradas; índice de cursos en el prompt; Uchi sabe en qué página está el estudiante (ruta validada en el servidor).
- [x] Recuperación con TF-IDF por palabras y por fragmentos: 98 % en el set de ajuste y 92 % en el de control (meta 90 %), contra 86 % antes. 12 pruebas nuevas (labs al día, ninguna solución en los documentos, rutas que existen). El registro ya no guarda el texto de las preguntas.
- [x] **Los 3 casos que fallaban** (2026-11-28, opción A y un ajuste general): la FAQ de la nota para aprobar dice también "con cuánto paso"; cada lab lleva sus siglas (`terminos`: JWT, ARP, TLS…) y las fichas de curso pesan más cuando se pregunta por un curso o se nombra. Los 2 casos de control usados para ajustar pasaron al set de ajuste y se escribieron 8 de control nuevos antes de ajustar: ajuste 65/65 y control 31/31.
</details>

---

## 6. Analíticas y panel de admin

**Problema (2026-11-30):** las páginas de analíticas muestran gráficas sin decir qué significan ni qué hacer; con 23 usuarios casi todas se ven vacías, y varias responden preguntas que no sirven para decidir (cursos por dificultad, método de registro). El panel de admin en general se ve plano.

**Meta:** abrir el panel y saber en un minuto qué está pasando, si es bueno o malo y qué hacer, sin tener que interpretar gráficas. Y un panel de admin con más personalidad.

**Decisiones (2026-11-30):**
- Quién explica las métricas: **opción C**, las dos cosas. (A) Lecturas automáticas por reglas en cada métrica: qué pasó, si es bueno o malo y qué hacer, comparando con el periodo anterior y diciendo cuándo hay muy pocos datos para concluir. Funcionan siempre y no inventan. (B) Uchi como analista para preguntas de seguimiento: recibe solo cifras agregadas (sin datos personales) y las mismas lecturas de A como base, para que no invente. Se hace A primero; Uchi queda listo y se prueba cuando vuelva el chatbot (§ Despliegue y pruebas).
- Desde ahora, el frontend se trabaja con **Modern Web Guidance** de Google (`npx modern-web-guidance@latest install` en el repo).

**Orden:**
1. [x] **Analíticas que se explican** (2026-11-30): ver "Hecho" abajo. Falta probarlo con el backend en línea (§ Despliegue y pruebas).
2. [x] **Inicio del panel** (2026-11-30, opción B: un parte de toda la plataforma). `/admin` dice en el título si hay algo por atender ("Hay 2 cosas por atender" o "Nada por atender hoy"), con una fila por los comentarios reportados del foro y por las barreras de accesibilidad y un botón a su página; debajo, "Esta semana en RutSeg" con las 3 lecturas más urgentes del parte y tres cifras, y "Ir a" con las secciones del panel y sus pendientes. Si una revisión falla lo dice y deja reintentar, nunca afirma que todo está en calma. Sin cambios en el backend. Probado con la API simulada en los dos temas y tres anchos, y el cambio de tema en vivo desde el encabezado.
3. [x] **El resto del panel** con el mismo estilo (2026-11-30): cursos, módulos y editor de labs, usuarios, foro y accesibilidad.
   - [x] **Foro y accesibilidad** (2026-11-30, opción A): estilo nuevo con `AdminShell`; el título dice cuántos comentarios esperan revisión o cuántas barreras quedan; borrar un comentario ahora pide confirmación y el baneo se abre debajo del comentario; mensaje corto después de cada acción. Probado con la API simulada en los dos temas y tres anchos.
   - [x] **Usuarios** (2026-11-30): la lista dice cuántas personas hay y cuántas practicaron en la semana, con la última vez de cada una (etiqueta "Sin volver" desde 7 días) y filtros "Sin practicar hace 7 días o más" y "Administradores"; la ficha tiene "Cómo va" (puntos, labs, racha, última vez, avance y dónde se quedó en cada curso, certificados, edad, política aceptada y baneo del foro), los datos de la cuenta, la contraseña y borrar con confirmación en la página. Backend: `GET /api/admin/users` con `filtro`, `lastActiveAt` y `summary`, y `GET /api/admin/users/:id/learning` (consultas probadas contra producción). Probado con la API simulada en los dos temas y tres anchos.
   - [x] **Cursos, módulos y el editor de labs** (2026-11-30, diseño hecho por Claude sin maqueta, a pedido de Simón): título con estado y contexto en cada página, formularios sobre la página, listas en filas, borrar al final con confirmación, filtros de estado y dificultad en cursos, y en el editor cada botón de ícono con nombre y los datos del lab fijos al recorrer las preguntas. Las etiquetas de todos los campos del panel quedaron unidas a su campo (antes los lectores de pantalla no las leían). Probado con la API simulada (crear, guardar, publicar, opciones, actividades, preguntas y borrar) en los dos temas y tres anchos.
   - Orden elegido: **A.** foro y accesibilidad primero (son páginas cortas y a ellas lleva lo urgente del inicio), luego usuarios, y al final cursos, módulos y el editor de labs (el más grande); **B.** el editor de labs primero, porque es donde más tiempo se pasa; **C.** todo de una vez con un `AdminShell` común (menos repetición, pero un cambio grande difícil de revisar).

**Lo que ya estaba pendiente de esta sección** (entra en el paso 1):

- [ ] **Tiempo por pregunta** (el % de fallo, los intentos por lab y el tiempo por lab ya están). Opciones: ⭐ **A.** guardar en el envío del quiz cuánto tardó en cada pregunta (sin evento nuevo); **B.** un evento por pregunta vista (más precisión, más filas).
- [ ] En unas semanas de uso: comparar cuánta gente pasa del lab de Gobuster y del lab 1 de los OWASP ahora que están remodelados.

<details>
<summary>Hecho (2026-11-26 a 2026-11-30)</summary>

- [x] `/admin/analytics/abandono`: estado por estudiante y curso (completó, activo, inactivo, abandonó) y "se quedó en"; embudo lab por lab, preguntas con más error y éxito de las actividades.
- [x] Tablas `user_laboratory_views` y `learning_events`; se registran inscripciones, abandonos, vistas de labs, envíos de quiz e intentos de actividad.
- [x] Con la primera lectura (gente que no pasaba de Gobuster ni del lab 1 de los OWASP) se rediseñaron esos cursos en la remodelación.
- [x] **Analíticas que se explican** (2026-11-30, opción C). `/admin/analytics` es ahora una página libre con: el **parte** del periodo (semana, mes o todo; titular y lecturas por reglas en `services/analytics/readings.ts`, con qué pasó, si es malo, para vigilar o va bien, qué hacer y aviso cuando hay muy pocos datos), **las cuatro preguntas** (¿llega gente nueva?, ¿vuelven?, ¿terminan?, ¿qué les cuesta?), **La Ruta** de cada curso (la subida lab por lab hasta el certificado, un punto por persona, en amarillo quienes no aprueban el lab donde están; reemplaza el mapa de calor y la página de abandono, que ahora redirige ahí), quiénes se quedaron y no han vuelto con enlace a su ficha, el detalle por lab y **todas las cifras** con una frase cada gráfica. Se quitaron las gráficas que no servían para decidir (cursos por dificultad, método de registro, distribución de puntos). Estilo nuevo del panel en `styles/admin.css` (Bricolage Grotesque, colores AA en los dos temas).
- [x] **Eventos nuevos** (2026-11-30, opción A, en la base propia): `lab_time` (solo con la pestaña a la vista), `terminal_opened`, `uchi_question` (sin el texto) desde el navegador en lote con `fetchLater` a `POST /api/events`, y `hint_shown` desde el servidor. Migración `2026-11-30_eventos_analiticas.sql` aplicada en producción. La política de privacidad los detalla (§13).
- [x] **Uchi analista** (2026-11-30): "Pregúntale a Uchi" en Estadísticas; el backend le pasa solo cifras agregadas y las lecturas (sin nombres) a un endpoint del chatbot protegido con `ANALYST_SECRET`. Queda probarlo con el modelo real.
- [x] Probado en el navegador con la API simulada: 4 escenarios (con datos, vacío, pocos datos, error) × 2 temas × 3 anchos sin desplazamiento lateral y con axe limpio; los eventos llegan en lote al salir de la página, con la sesión y sin texto.
- [x] **Retención D1 / D7 / D30 y efecto de las rachas** (2026-11-28): sección en `/admin/analytics` con quién vuelve a practicar al día siguiente, entre el día 2 y el 7 y entre el 8 y el 30 (solo quien ya cumplió la ventana, con el número de usuarios detrás), y el D30 de quienes hicieron racha en su primera semana contra el resto. Hoy, con 23 usuarios: D1 2 de 23, D7 2 de 23 y D30 1 de 23.
</details>

---

## 7. Cursos con la versión de OWASP visible

- [ ] Revisión anual del contenido; la próxima edición del Top 10 se espera alrededor de 2029.

<details>
<summary>Hecho (2026-11-26 al 2026-11-28)</summary>

- [x] Corrección de A02 (es la #2 del Top 10:2025, no la #1).
- [x] Columnas `standard_reference` y `content_reviewed_at`; los 10 cursos OWASP con "OWASP Top 10:2025 · A0X", visible en las tarjetas y la página del curso, editable desde el admin y conocida por Uchi.
- [x] SSRF dentro de A01; A03 (cadena de suministro) y A10 (condiciones excepcionales) como categorías nuevas de 2025. Los 10 cursos revisados contra el Top 10:2025 en la remodelación.
- [x] **Fecha de revisión** (2026-11-28, opción A): `content_reviewed_at` con la fecha de la tanda de cada curso (27 o 28 de noviembre) y `sync_course_content` la pone en el día en que se aplica un curso (hora de Colombia). Migración `2026-11-28_fecha_revision_etiquetas.sql`, aplicada en producción.
- [x] **Etiqueta de los cursos que no son OWASP** (2026-11-28, opción A): "Punto de partida" en Fundamentos y "Complementario" en Redes y Pentesting, en la base y en sus definiciones (para que un sync no las borre); Uchi ya las conoce.
- [x] **"Qué cambió de 2021 a 2025"** (2026-11-28, opción A): lab `que-cambio-del-2021-al-2025`, primero del módulo 1 de A01 (`content/a01_cambios.py`: 6 preguntas y una actividad de clasificar, verificado contra la introducción oficial del Top 10:2025). `build9.py` genera la migración canónica y un parche corto, que es el que se aplicó en producción; la base quedó igual a la definición (huellas md5 de lección, preguntas, opciones y actividad). La base le calculó 11 min y 200 puntos. Uchi ya lo conoce.
</details>

---

## 8. Foro mejorado

Hoy el foro tiene comentarios de hasta 2000 caracteres con Markdown, código y spoilers, respuestas de un nivel, etiquetas de curso y lab, búsqueda, moderación, votos, respuesta aceptada, avisos e imágenes.

- [ ] Revisar si hace falta más anidación o más de 2000 caracteres.

<details>
<summary>Hecho (2026-11-28 y 2026-11-29)</summary>

- [x] **Votos, respuesta aceptada, avisos e imágenes** (2026-11-29, opciones elegidas: solo "útil", XP + logro, campana en RutSeg, Supabase Storage). Botón "▲ útil" (no el propio) y orden "Más útiles". Quien abre el hilo marca una respuesta como aceptada: sale primero con borde y etiqueta verde, da 15 XP a quien la escribió (hasta 3 al día, sin pagar dos veces la misma) y el logro "Respuesta útil". `@usuario` se vuelve enlace al perfil. Campana en el header (PC y celular) con avisos de respuestas a tu hilo, menciones, aceptada y votos; lleva directo al comentario (`/forum?hilo=…&c=…`); no hay correos. Hasta 2 imágenes por comentario (5 MB de subida): el backend revisa el formato por los bytes, la gira, la reduce a 1600 px, la pasa a WebP y le quita el EXIF; descripción obligatoria. Migración `2026-11-29_foro_votos_avisos_imagenes.sql` (aplicada y probada en producción, con el bucket `forum`). Probado en el navegador con datos simulados (axe sin errores en los dos temas). Política de privacidad v1.4, términos y 3 FAQ de Uchi (recuperación 100 % en los dos sets).
- [x] **Moderación** (2026-11-29, opciones elegidas: cola + ocultar con 3, baneo solo del foro con plazo, 3/min y 30/día): botón "reportar" con motivo; con 3 personas distintas el comentario se oculta solo (su autor y el admin lo siguen viendo) hasta que el admin lo restaure o lo borre en **/admin/foro**, donde también banea al autor por 1, 7 o 30 días o para siempre, con motivo, y levanta baneos. La persona baneada ve el motivo y la fecha de fin y sigue estudiando. Límite de 3 publicaciones por minuto y 30 al día (cuentas del primer día: 1 y 10). Migración `2026-11-29_foro_moderacion.sql` (aplicada y probada en producción). Términos y política de privacidad (v1.3) actualizados.
- [x] **Categorías y búsqueda** (2026-11-29, ⭐ A): etiqueta opcional de curso y lab en cada hilo, filtros por curso y lab y búsqueda por texto (también en las respuestas). Cada lab tiene "Pregunta en el foro", que abre el foro filtrado y deja el nuevo hilo etiquetado con ese lab.
- [x] **Markdown, código y spoilers** (opción A): `ForumMarkdown.tsx` con `react-markdown` + `rehype-sanitize` (sin HTML crudo, sin imágenes, enlaces solo http/https/mailto, `rel="nofollow ugc"`) y `rehype-highlight` con 11 lenguajes (bash, python, JS/TS, SQL, JSON, HTML, HTTP, PHP, PowerShell, C); `||spoiler||` oculto hasta hacer clic. Se carga aparte, solo en el foro. Probado contra `<script>`, `<img onerror>` y `javascript:`.
</details>

---

## 9. Logo

- [ ] Usar el logo nuevo en las redes (foto de perfil de Instagram y TikTok: el escudo sobre fondo azul marino) y en el póster y las diapositivas de la ponencia.

<details>
<summary>Hecho (2026-11-28)</summary>

- [x] **Logo nuevo** (PNG originales en `design/logo/original/`): escudo con una ruta que sube por la montaña hasta una bandera, píxeles que se desprenden y el nombre "Rut/Seg" (versión azul y blanca). **Vectorizado a SVG** por capas con sus degradados (`design/logo/vectorizar/`): favicon, `apple-touch-icon`, encabezado, pie de página, pantallas de acceso, marca de agua del lab y certificado en PDF. Encabezado, pie y acceso muestran escudo + nombre en imagen (azul en tema claro, blanco en oscuro); se quitó "ruta · segura".
</details>

---

## 10. Crecimiento y retención

### Retener
- [ ] **Notificaciones push** (la app ya se instala; el 2026-12-05 se eligió dejar las notificaciones para después). Opciones: ⭐ **A.** Web Push estándar desde el backend (claves VAPID en Railway); **B.** Firebase Cloud Messaging.
> Los recordatorios por correo ya están hechos (ver "Hecho"); se activan con los secrets de la sección **Despliegue y pruebas**.
- [ ] **CTF mensual** con ranking e insignia de temporada (depende de las flags de §4).

### Atraer gente nueva
- [ ] **Search Console:** sitio verificado y `sitemap.xml` leído **correctamente** (2026-11-29). Falta pedir la indexación de las páginas clave con **Inspección de URLs** → "Solicitar indexación": `https://rutseg.vercel.app/`, `https://rutseg.vercel.app/aprende` y, si queda cupo, 2–3 cursos (`/aprende/fundamentos-ciberseguridad`, `/aprende/owasp-a05-inyeccion`…). El 2026-11-29 Google respondió "has superado tu cuota diaria": no es un error del sitio, es el límite de solicitudes por día de esa herramienta (unas 10 por propiedad); se renueva al día siguiente. No hace falta pedirlo para las 110 páginas: el sitemap ya las da a conocer, esto solo adelanta las primeras. En 1–2 semanas, revisar **Páginas** (indexadas vs. no indexadas) y **Rendimiento** (búsquedas que traen gente).
- [ ] **Glosario público** (`/aprende/glosario`) con definiciones cortas de los ~80 términos que marcan los labs, enlazado a ellos (se dejó para después).
- [ ] Poner el laboratorio de prueba (`/demo`) como enlace principal en redes.
- [ ] Programa de referidos (XP o insignia por invitar).
- [ ] Alianzas: otros semilleros, comunidades GDG/AWS y la Cumbre 5.0; talleres presenciales usando RutSeg en vivo (encaja con los grupos privados de §2).

### Contenido para Instagram y TikTok
Ideas de series: "Hackeo en 60 segundos" con la terminal de RutSeg; "¿Encuentras el bug?" con código vulnerable; mito vs. realidad de películas de hackers; la noticia de la semana explicada con su categoría OWASP; Uchi como personaje que presenta los retos; detrás de cámaras construyendo RutSeg. Claude puede hacer guiones, ganchos, textos y hashtags, carruseles (Canva está conectado), videos cortos animados, voz con ElevenLabs y subtítulos; publicar y grabar la pantalla lo haces tú.

- [ ] **Video nuevo de RutSeg que muestre todo otra vez** (pedido el 2026-12-05). El primero (`Claude outputs/video-rutseg/RutSeg_video.mp4`, 1:43, Vale y Uchi con voces de ElevenLabs) quedó viejo: desde entonces cambiaron casi todas las pantallas. Pasos:
  - **Capturas nuevas** de todo, en horizontal (1920×1080) y vertical (1080×1920), en tema claro y oscuro, con datos de demostración (la simulación de `Claude outputs/video-rutseg/simulacion/` sirve de base): portada, cursos, un lab completo (terminal, actividades, quiz y resultado), Uchi dando una pista, racha y reto del día, **Ligas en dos columnas con el deslizable y la lista del grupo con fotos**, insignias, foro nuevo, perfil público, **certificado con la cordillera** y su verificación, login y registro nuevos, el correo "te falta 1 lab", **instalar la app** y el panel de admin.
  - **Guion nuevo** (escaleta por escenas con su captura, diálogo entre Vale y Uchi y subtítulos). Tono: que se sienta boyacense y colombiano, pero **sin abusar de "sumercé"** (en el primero fue excesivo; máximo una vez, o ninguna). Usar más bien expresiones como "chévere", "bacano", "qué nota", "de una", "listo pues".
  - Voces con ElevenLabs (Lina para Vale y Alejo para Uchi, como en el primero), montaje con las capturas (zoom en el editor, no animarlas con IA porque deforma el texto) y el aviso de "datos de demostración" al final.
  - De paso, borrar `Claude outputs/video-rutseg/_temp_rutseg_src.tgz`, que quedó del primero.
- [ ] **Video vertical «Uchi te vio sin practicar»** (planeado el 2026-12-05; plan, referencias y guion en el doc *Video vertical de RutSeg — plan y referencias*: https://claude.ai/artifact/TLFKTGkxgVuXpHJrCQA5Vt). Sketch de 30 s en 9:16 al estilo de Duolingo: Uchi "amenaza" con humor a Vale por la racha y de paso se ve el panel, un lab, la pista, la racha, Ligas y el certificado; cierra con `rutseg.vercel.app/demo`. Mismo archivo para TikTok, Reels y Shorts, con un enlace `?ref=` por red, tres ganchos para probar y sin "hackear" en el texto. Después, la serie semanal "¿Ves el fallo?" con la actividad de revisar código.

<details>
<summary>Hecho</summary>

- [x] Certificado compartible en LinkedIn con su enlace de verificación (2026-11-27, §2).
- [x] Laboratorio de prueba sin registro (`/demo`).
- [x] **Reto del día** (2026-11-28, opción elegida: una pregunta de opción múltiple de los cursos inscritos, distinta para cada usuario pero fija todo el día; un intento, 20 XP si acierta y 5 por intentarlo, y suma a la racha). Tarjeta en el dashboard, tabla `daily_challenge_answers` (`2026-11-28_reto_perfil_correos.sql`).
- [x] **Test de perfil** al terminar el registro (2026-11-28): 3 preguntas (qué estudias, qué te interesa, cuánto sabes) en `/bienvenida`, se puede saltar, recomienda curso; los conteos salen en Analíticas.
- [x] **SEO** (2026-11-29, ⭐ A, opción elegida: resumen + primera sección de teoría): `build_seo.py` genera 110 páginas estáticas (`/aprende`, 13 cursos y 96 labs) con datos estructurados, `sitemap.xml` (118 URLs) y `robots.txt`; la landing va prerenderizada en `index.html` (captura en el build). El footer enlaza "Cursos" a `/aprende` y Uchi lo conoce.
- [x] **App instalable (PWA)** (2026-12-05, opción elegida: instalable, sin push por ahora). Manifest con íconos normales y *maskable*, atajos (Panel, Cursos, Ligas, Foro) y `start_url` en el panel; service worker propio (`public/sw.js`, sin dependencias) que guarda el código de todas las páginas al instalarse (≈1,5 MB, sin el panel de admin) y abre sin conexión mostrando el aviso de "sin conexión" donde se necesita la API; nunca guarda datos de la cuenta. Cada despliegue actualiza el service worker (`/sw.js?v=<build>`). Botón **Instalar la app** en el pie, solo donde el navegador realmente puede instalar. Uchi sabe explicarlo (`nav:instalar-app`, 2 casos nuevos; recuperación 71/71 y 47/47). Probado con Chrome: se registra, guarda 48 archivos y Ligas abre sin internet. Detalle en `Documentacion-Frontend.md` (§12).
- [x] **Correo "te falta 1 lab para el certificado"** (2026-12-05): tipo `casi` en `POST /api/internal/reminders`. Le llega a quien tiene un curso publicado sin certificado con 2 labs o más donde solo queda uno, si el último lo hizo hace más de 20 horas; nombra el lab que falta y el botón lleva directo a él. Una vez por curso, uno por persona y por corrida, y nada si recibió otro correo en las últimas 20 horas. Si además la racha está en peligro, lo dice ahí mismo y ese día no llega el de la racha. El workflow diario ahora corre `casi` y luego `racha` (a mano: `kind` = `diario`). La fila de `email_log` se reserva antes de enviar. Migración `2026-12-05_correo_falta_un_lab.sql` aplicada en producción; consulta probada ahí (12 ms) y 3 pruebas en `backend/tests/almostCertificate.test.ts`.
- [x] **Correos automáticos** (2026-11-28, ⭐ A): "tu racha está en peligro" y resumen semanal desde `.github/workflows/recordatorios.yml` → `POST /api/internal/reminders`; baja de un clic (`/baja` y `List-Unsubscribe`), interruptor en el perfil, `email_log` para no repetir y tope de 150 por envío. Falta configurar los secrets.
</details>

---

## 11. Frontend más claro y accesible

Que la página sea más linda, más fácil de entender y "menos IA", y que la pueda usar cualquier persona. Meta: WCAG 2.2 nivel AA.

- [ ] **Rediseño.** Opciones:
  - ⭐ **A.** Auditoría con capturas de las páginas principales (landing, catálogo, curso, lab, perfil, ligas) y un sistema de diseño pequeño (colores, tipografía, espaciado y componentes como variables de Tailwind v4); luego página por página, empezando por el lab, que es donde más tiempo pasa la gente.
  - **B.** Diseñar primero todas las pantallas nuevas (en Claude Design o Figma) y después implementarlas de una vez.
  - En ambas: quitar lo que se ve hecho por IA (degradados y brillos genéricos, emojis decorativos, tarjetas todas iguales, textos con tono de anuncio), un objetivo principal por pantalla y que siempre se vea dónde está el estudiante (curso → módulo → lab). La identidad propia sale de la fauna de las insignias y del logo nuevo (§9: azules `#1E5FD9`, `#012263` y `#04BCE1`, amarillo `#FDC010`).

### Lo que falta
- [ ] **Videos:** hoy RutSeg no tiene videos incrustados. Cuando se agregue uno, debe llevar subtítulos (y transcripción si explica algo).
- [ ] **Certificados en PDF etiquetados** (PDF/UA) para lectores de pantalla.
- [ ] Revisar los reportes que lleguen a **/admin/accesibilidad** de vez en cuando.
- [ ] **Al final, con el backend en línea:** WAVE y prueba a mano con NVDA (Windows) y TalkBack (Android); probarlo con al menos una persona con baja visión o daltonismo.

<details>
<summary>Hecho (2026-11-28 a 2026-12-05)</summary>

- [x] **Foro con el estilo nuevo** (2026-12-05). Misma lógica (etiquetas, votos, aceptada, reportes, imágenes con texto alternativo, hilo suelto desde un aviso); cambia la presentación: "Abre un hilo" en un panel, filtros con etiqueta visible (en celular, Laboratorio y Orden lado a lado), hilos en tarjetas con la foto o la inicial, el nombre lleva al perfil público, las acciones (útil, aceptar, reportar, eliminar) van juntas debajo del texto, y el botón de respuestas dice cuántas hay o "Responder". Las respuestas cuelgan con una línea a la izquierda y la aceptada lleva fondo verde. Los bloques de código largos se desplazan sin ensanchar la página y se pueden recorrer con el teclado. Uchi (`navegacion.json`) y la documentación del frontend al día. axe sin errores a 375 y 1280 px en los dos temas, con respuestas y el formulario de reporte abiertos.
- [x] **Acceso con el estilo nuevo** (2026-12-05): login, registro (con el paso del código), recuperar y restablecer contraseña. A la izquierda (PC) el cielo y la cordillera del certificado con el camino dorado y las cifras de cursos, labs y ligas (sin servidor no se muestran); a la derecha el formulario en una tarjeta. Campos con etiqueta unida al input (antes no lo estaban), `autocomplete` correcto (también `one-time-code` en el código), mostrar contraseña con nombre, errores que se anuncian, la casilla de términos es una casilla de verdad (con sus sonidos) y el botón explica por qué está apagado. Textos sin jerga ("operador", "identidad digital"). Componentes nuevos `AuthField` y `AuthError`. axe sin errores a 320 y 1280 px en los dos temas, con error de login, registro lleno y paso del código.
- [x] **Páginas sueltas con el estilo nuevo** (2026-12-05, el usuario eligió hacerlas antes que foro y acceso): demo, Acerca de, Donar, resultado de la donación, Accesibilidad, Términos de uso y Política de privacidad (las dos con un componente común, `pages/student/legal.tsx`: índice, secciones numeradas y resumen), verificar certificado (tarjeta con la cordillera, como el PDF nuevo), bienvenida, 404 y baja de correos. Todas usan `StudentShell` y las clases `st-*`; ya no tienen colores en línea por tema ni rótulos `// `. De paso se arreglaron dos avisos de ESLint que venían de antes (`setState` dentro de un efecto en verificar y en baja). Probadas a 375 y 1280 px en los dos temas, sin desplazamiento lateral ni errores; la demo de punta a punta (5 preguntas y resultado), verificar con certificado válido y baja con el enlace incompleto.
- [x] **Resultado del lab, pie de página, Ligas y perfil público con el estilo nuevo** (2026-12-01, opción A). **Resultado:** la nota cuenta hacia arriba en verde o rojo; si no apruebas, Intentar de nuevo es el botón principal y dice que las actividades siguen hechas; en el último lab del curso aparece Ver el curso. **Pie:** tres grupos (Aprende, Tu cuenta y RutSeg) con sus colores propios. **Ligas:** tu liga con el degradado de su ecosistema, las 9 en fila (en celular abre deslizada hasta la tuya), tu grupo en tabla, insignias y semanas anteriores. **Perfil:** cifras sin tarjetas, insignias con su fecha y certificados con Verificar y LinkedIn; ahora sí distingue "este perfil no existe" (antes no lo detectaba). El mapa de actividad del año se puede desplazar con el teclado. Se corrigió la portada: los grupos son de **20** personas, no 30. Uchi (pie, Ligas, perfil, demo y resultado) al día. axe sin errores a 320, 390, 768 y 1280 px en los dos temas y 18 pruebas de comportamiento del lab (aprobar, reprobar, último lab).
- [x] **Panel, /cursos, curso y lab con el estilo nuevo** (2026-12-01, opciones elegidas: panel corto + catálogo aparte, curso en lista por módulos y práctica donde dice "Pruébalo tú"; sin maqueta, directo). **Panel:** saludo con cifras, "Sigue donde ibas" con el lab exacto (endpoint nuevo `GET /api/users/me/next-lab`), racha y meta, reto del día y tus cursos; pasó de 4.381 a 1.709 px en PC y de 8.333 a 2.852 en celular. **/cursos** (nuevo, "Cursos" en el menú): la montaña de la portada con el avance pintado, buscador sin tildes, filtro por nivel y la lista por tramos con Inscribirme. **Curso:** se puede inscribir desde ahí; avance y botón con el siguiente lab; módulos con los labs en filas; "Dejar este curso" al final. **Lab:** las actividades aparecen dentro de la lectura, en "Pruébalo tú" (los 106 labs la tienen), las preguntas quedan abiertas al final, Enviar dice qué actividad falta, hay lab anterior y siguiente y, en PC, el índice del curso a la izquierda. Se borraron 6 componentes que quedaron sin usar (CourseCard, CourseFilters, ContinuousPagination, FeatureCarousel, Ranking y `lib/courseFilters.ts`). Uchi (FAQ, guía de navegación y prompt) describe las páginas nuevas; su evaluación de recuperación sigue en 100 % (69/69 y 47/47) con 3 casos nuevos. Probado con datos reales simulados: axe sin errores y sin desplazamiento lateral a 320, 390 y 1280 px en los dos temas, más 13 pruebas de comportamiento del lab y 8 de inscribirse y buscar.
- [x] **Portada nueva** (2026-11-30, maqueta aprobada, tono "Expedición colombiana"): se quedó la cuadrícula del hero y lo de abajo cambió por completo. Ahora va: hero con cifras que nunca muestran guion (si el servidor no responde salen de la ruta), **la ruta de los 14 cursos** sobre una montaña (cada estación lleva a `/aprende/<curso>`; en celular es una lista con los 10 de OWASP en pastillas), **las 9 ligas** del mar al nevado con su emblema y los **12 logros** (en celular, una fila que se desliza para no alargar la página), **Uchi** con un ejemplo de pista sin respuesta, **top 5** (se oculta si el servidor falla) y el cierre. Sin rótulos en mayúsculas ni tarjetas iguales. Miniaturas de 192 px para las insignias (244 KB en vez de ~1 MB). axe sin errores y sin desplazamiento lateral a 320, 390, 768 y 1280 px en los dos temas, con y sin servidor. Captura de SEO regenerada. `FeatureCarousel.tsx` quedó sin usar.
- [x] **Nombre en el encabezado del celular** (2026-11-30): por debajo de 400 px ya no se esconde "RutSeg"; escudo y nombre se achican para que quepan desde 320 px.
- [x] **Preferencias en el perfil** (2026-11-29, opción elegida: el perfil manda al entrar): con sesión, el menú Accesibilidad guarda los ajustes en la cuenta (`users.a11y_prefs`) y al entrar desde otro equipo se aplican los del perfil; si el perfil no tiene y el navegador sí, se suben. Sin sesión siguen en el navegador. Nueva opción **Sonidos** para silenciar los de los labs y el registro. Migración `2026-11-29_accesibilidad.sql` (aplicada y probada en producción).
- [x] **Página /accesibilidad** (2026-11-29, opción ⭐ formulario + panel): qué se puede ajustar, cómo está hecha la página, lo que falta y un formulario para reportar barreras (con o sin sesión, correo opcional, sin guardar la IP, 5 por hora por IP y 10 al día por cuenta, campo trampa contra bots). Enlazada en el pie y en el menú ("¿Algo no te funciona? Cuéntanos", que llega al formulario con la página de origen). El admin los revisa y marca como resueltos en **/admin/accesibilidad**.
- [x] **Gráficas para daltonismo** (2026-11-29, opción Okabe-Ito + rótulos): paleta Okabe-Ito ajustada por tema y validada con la skill `dataviz` (ΔE ≥ 9 con los tres tipos de daltonismo, contraste ≥ 3:1), valor sobre cada barra, leyenda y textura en la 2.ª y 3.ª serie del embudo de Abandono. Las animaciones de las gráficas respetan "Animaciones reducidas".
- [x] **Zoom al 200 % y reflow** (2026-11-29): ninguna de 17 páginas pide desplazamiento lateral ni corta texto a 320, 375, 640, 800, 1024 y 1280 px, también con letra A++. El encabezado pasa al menú de celular por debajo de 1024 px y, con menos de 400 px, achica el escudo y el nombre (desde el 2026-11-30 el nombre ya no se esconde) y lleva el cambio de tema al menú (que ahora se desplaza si no cabe). Se corrigieron la ruta del curso (una columna en celular), la meta diaria, las etiquetas del curso, la tabla de Ligas, el perfil público y palabras largas (correos, comandos).
- [x] **Lenguaje claro y tiempo** (2026-11-29): no hay límites de tiempo en quizzes, actividades ni reto. Los errores genéricos dicen qué hacer: sin conexión, sesión vencida (sin perder lo escrito), error del servidor y funciones que el backend desplegado todavía no tiene; Uchi ya no dice "¿está corriendo el servidor?". El foro ya no se rompe si el backend viejo no manda votos ni imágenes (pasaba al publicar el frontend antes que el backend).
- [x] **Lighthouse** (2026-11-29): accesibilidad 100 en 13 páginas (landing, acceso, demo, Accesibilidad, políticas, Dashboard, curso, lab, foro, hilo, Ligas, perfil); el botón "útil" del foro ahora empieza su nombre por lo que se ve (WCAG 2.5.3). axe sin errores en las páginas nuevas, en los dos temas.
- [x] **Textos que no eran ciertos:** la tarjeta "Entornos de ejecución aislados" (contenedores en la nube) pasó a "Todo en el navegador" (actividades simuladas, sin instalar nada); "acceso directo a terminales y sistemas vulnerables" → "terminales y sistemas vulnerables simulados"; en la demo, "terminal real, más de 50 ejercicios" → "terminal simulada, más de 180 actividades interactivas" y "laboratorios reales" → "laboratorios prácticos".
- [x] **Tamaño de letra ajustable** (A− 87,5 %, A 100 %, A+ 115 %, A++ 130 %) desde el botón **Aa** del encabezado y de las pantallas de acceso; todo el texto pasó de `px` a `rem` (596 clases y 17 estilos) para que escale. Se guarda en el navegador (`lib/a11y.ts`).
- [x] **Reducir animaciones**: sigue `prefers-reduced-motion` del sistema hasta que la persona elija en el menú **Aa**; apaga animaciones y transiciones (`html.reduce-motion`) y los destellos.
- [x] **Menú "Accesibilidad"** en el encabezado (2026-11-29; antes era el botón **Aa**). En PC, categorías a la izquierda y sus opciones a la derecha; en el celular, lista y al tocar entra a las opciones. Se guarda en el navegador y tiene "Restablecer":
  - **Tamaño de letra:** −A, A, A+, A++.
  - **Daltonismo:** protanopía, deuteranopía y tritanopía, con vista previa de los colores de RutSeg. Es un filtro de corrección sobre toda la página (matrices de Machado 2009 en `lib/a11y.ts`).
  - **Botones más grandes:** botones, casillas y enlaces de al menos 44 × 44 px.
  - **Contraste alto:** aclara los textos secundarios (u oscurece, en tema claro) y marca los bordes, sin oscurecer el fondo ni quitar los colores de marca.
  - **Tipo de letra:** Atkinson Hyperlegible (baja visión) o Lexend (dislexia); se cargan solo si alguien las elige.
  - **Espacio en el texto** (WCAG 1.4.12), **subrayar enlaces** y **reducir animaciones**.
- [x] **Contraste AA** (2026-11-29): axe pasó de 138 elementos con contraste bajo en tema oscuro y 82 en claro a **0 en los dos**, en 15 páginas (landing, acceso, demo, Acerca de, Dashboard, curso, lab, foro, Ligas, perfil, políticas, donar y bienvenida). Los rótulos en mono `#3A5AB8` pasaron a `#7290DC` en oscuro; en claro, `#4A70CC` → `#3A5FBB` y el dorado `#998000` → `#7A6500`. El cian de marca sobre fondo claro se oscurece a `#17698A` con una regla en `index.css`. Los "ERR" de los formularios usan `.text-error` (rojo, antes azul oscuro casi invisible), y se corrigieron las palabras resaltadas de los títulos, la casilla "(tú)" de Ligas y los textos con opacidad.
- [x] **Todo con teclado** (2026-11-29): enlace "Saltar al contenido", foco visible en todo (amarillo en oscuro, azul en claro), región `<main>` en todas las páginas y foco en el título al cambiar de página. Diálogos y paneles (actividades, terminal, resultado del quiz, inscribirse, abandonar, perfil, insignias, borrar en admin) atrapan el foco, cierran con Escape y lo devuelven al botón de origen; Uchi y el menú Aa también. Las tarjetas de "¿Por qué RutSeg?" y "Metodología" de la landing eran `div` con clic: ahora son botones. El menú del celular ya no deja tabular a sus enlaces cuando está cerrado, la terminal recibe el foco al abrirse y "Ordenar pasos" se ordena con ↑ ↓.
- [x] **Lectores de pantalla** (2026-11-29, falta probarlo con NVDA): nombres en los botones de ícono (mostrar contraseña, cerrar, enviar, Uchi, menú), casilla de privacidad con su etiqueta, barra de progreso del curso con nombre, encabezados en orden en la landing, preguntas del quiz como acordeón (`aria-expanded`) con opciones `aria-pressed`, y avisos con `aria-live` para correcto/incorrecto, la salida de la terminal, los pasos movidos, los toasts y la respuesta de Uchi (completa al terminar). axe sin errores en 10 páginas y con los paneles abiertos, salvo contraste. Reglas para lo nuevo en `docs/Documentacion/Documentacion-Frontend.md` (§9, Accesibilidad).
- [x] **Respuestas de opción múltiple sin enviar** (opción A): se guardan en el navegador por lab, con su revisión, y vuelven al regresar; se borran al enviar o reintentar y vencen a los 14 días.
</details>

---

## 12. Donaciones con PayPal en vez de Wompi

La llave Bre-B se queda como opción recomendada (sin comisión); PayPal reemplaza solo a Wompi.

- [ ] **Tipo de integración.** Opciones:
  - ⭐ **A.** Botón de donación de PayPal (o un enlace PayPal.me), sin backend: se borra el código de Wompi (`DonationService.ts`, `DonationController.ts`, `routes/donations.ts`) y `/donar` solo enlaza. Lo más simple y sin secretos en el servidor.
  - **B.** PayPal Checkout (Orders API) con webhook verificado y una página de resultado como la actual: control total del monto y del flujo, pero más código y secretos que cuidar.
- [ ] Verificar que una cuenta PayPal desde Colombia pueda recibir donaciones y cómo se retira el dinero (comisiones, cuenta bancaria).
- [ ] Antes de cerrar Wompi, exportar el historial desde su panel de comercio (RutSeg nunca guardó las donaciones en la base).
- [ ] Variables de entorno: quitar las de Wompi y agregar las de PayPal si se elige la opción B. Probar en el sandbox de PayPal.
- [ ] Actualizar la página `/donar`, la política de privacidad y los términos (§13), las FAQ de Uchi y `docs/TECNICO.md`.

---

## 13. Políticas de privacidad y de uso

- [x] **AdSense con consentimiento** (2026-11-30, opción A). El sitio se verifica con `<meta name="google-adsense-account">` y `public/ads.txt`; el script de anuncios lo carga `AdsLoader` solo si la persona elige "Aceptar todo" en el aviso de cookies, nunca en `/admin`, y a quien tiene sesión y 14–17 años (o sin edad conocida) le pide anuncios no personalizados (`lib/adsDecision.ts`, con pruebas). La política pasa a la **v2.1** (aviso al entrar con lo que cambió): anuncios, Google AdSense como encargado, fila en la tabla de datos, botón "Cambiar mi elección de cookies" y los eventos de aprendizaje. Aviso de cookies, términos (cómo se sostiene RutSeg) y FAQ de Uchi actualizados. Probado en el navegador con AdSense simulado.
- [ ] En la consola de AdSense, cuando aprueben el sitio: activar los anuncios automáticos y revisar que no salgan encima de la terminal ni de los quizzes (se pueden excluir páginas o tipos de anuncio desde allí).
- [ ] **Revisión legal** (opción elegida: publicar ya y revisar luego): que alguien con conocimiento legal (por ejemplo, el consultorio jurídico de la USTA) revise la política y los términos v2.0 y el aviso de aceptación.
- [ ] **Datos del responsable:** el Decreto 1074 de 2015 pide dirección y teléfono del responsable; hoy la política dice "Boyacá, Colombia" y el correo. ⚠️ Decidir si se publica una dirección y un teléfono, o se crea un correo y un número solo para RutSeg.
- [ ] **Borrar la cuenta uno mismo** en "Editar perfil" (hoy se pide por correo y el borrado es a mano, en máximo 15 días hábiles como dice la política). Opciones: ⭐ **A.** botón con confirmación que borra al instante (la base borra en cascada; los comentarios del foro quedan sin nombre) y un correo de constancia; **B.** que marque la cuenta y el admin la borre desde el panel.
- [ ] **Fuentes sin Google:** servir DM Sans, IBM Plex Mono, JetBrains Mono y Syne desde RutSeg (paquetes `@fontsource`) para que el navegador no le pida las fuentes a Google; luego quitar Google Fonts de la política.
- [ ] Al cambiar la política: subir `POLICY_VERSION` (frontend `lib/policies.ts`) y `CURRENT_POLICY_VERSION` (backend `utils/policy.ts`) a la vez y actualizar `POLICY_CHANGES`.

<details>
<summary>Hecho (2026-11-28 a 2026-11-30)</summary>

- [x] **Política y términos v2.0** (2026-11-29, opciones elegidas: publicar ya y revisar luego; aviso al entrar y aceptar; 14 años o más). Inventario de datos sacado de la base y del código, en una tabla de la política (dato, para qué, quién lo ve y cuánto tiempo). La política ahora sigue el contenido mínimo del Decreto 1074 de 2015: responsable, finalidades, autorización, menores, encargados con su país (Supabase, Railway, Vercel, Groq, Google con Gmail, inicio de sesión y Fonts, Wompi y GitHub), transferencia internacional (Estados Unidos tiene nivel adecuado según la Circular Externa 005 de 2017 de la SIC; la política anterior decía lo contrario), conservación y borrado reales (no existía el "soft delete de 90 días" que decía), derechos con plazos (consultas 10 días hábiles, reclamos 15), seguridad, cookies y vigencia. Las secciones salen abiertas, con `aria-expanded`. Los términos agregan quién puede usar RutSeg, uso ético con la Ley 1273 de 2009, qué acredita un certificado, puntos, Uchi, donaciones y ley aplicable. Verificado: la reforma de la Ley 1581 (PLE 282 de 2026) sigue en trámite, y la Ley 2573 de 2026 (suplantación) no aplica a RutSeg.
- [x] **Edad mínima de 14 años** (2026-11-29): el registro pregunta "18 o más" o "entre 14 y 17" y, si es menor, la casilla de autorización del papá, mamá o tutor; quien entra por primera vez con Google la responde en el aviso. Columnas `users.age_group` y `guardian_authorized_at`, con una regla en la base que no deja un adolescente sin autorización.
- [x] **Aviso al entrar** (`ConsentGate`): a quien no ha aceptado la v2.0 o no ha dicho su edad le muestra lo que cambió, la edad y "Acepto" (o "No acepto, cerrar sesión"); no aparece en las páginas de las políticas. Cada aceptación queda en `policy_acceptances` (prueba del consentimiento). Migración `2026-11-29_consentimiento_edad.sql` (aplicada y probada en producción). Probado en el navegador con datos simulados, axe sin errores y sin desplazamiento lateral a 320 px.
- [x] **Eventos de aprendizaje en la política** (2026-11-30): la tabla de datos dice que se anota el tiempo en cada lab con la pestaña a la vista, si abres la terminal o ves una pista y si le preguntas algo a Uchi (sin el texto). Sin aviso nuevo ni cambio de versión (sigue la 2.0); "Cambios a esta política" lo cuenta como último cambio y la fecha de última actualización es el 30 de noviembre (`POLICY_UPDATED`). FAQ de Uchi sobre los datos actualizada.
- [x] **Borrado de reportes de accesibilidad** resueltos hace más de un año, en la tarea diaria de recordatorios (lo promete la política).
- [x] Uchi: FAQ nuevas (edad mínima, borrar la cuenta, valor del certificado) y actualizadas (datos que recoge, política y términos); recuperación 100 % en los dos sets.
- [x] **Lo que estaba mal** (opción A para AdSense): la región de la base queda en us-west-2 (Oregón) en los dos lugares; se agregan Groq (los mensajes a Uchi) y Wompi (donaciones; RutSeg no ve los datos de pago) como encargados, y que Vercel cuenta visitas de forma anónima sin cookies; se quitó la sección de Google AdSense y el aviso de cookies ya no habla de publicidad. Política v1.2 del 28 de noviembre. La FAQ de Uchi sobre los datos dice lo mismo. Sigue pendiente la revisión completa (inventario y redacción) de abajo.
</details>

---

## 14. Cursos nuevos

Plan completo en `docs/plan-cursos-nuevos.md` (temario final del primero, revisión de normas y esbozo de los demás).

- [ ] **Revisión legal del curso de Ética y legislación:** que lo revise quien revise las políticas (§13), junto con ellas.
- [ ] **Revisar las normas del curso de Ética** cuando cambie algo: reforma de la Ley 1581 (proyecto de ley estatutaria en trámite), entrada en vigor de la Convención de la ONU, ratificación del Segundo Protocolo de Budapest y, en febrero de 2027, el plazo nuevo de Project Zero. La tabla de lo revisado está en el plan.
- [ ] ⚠️ **Siguiente curso.** Opciones:
  - ⭐ **A. Ciberseguridad personal** *(idea nueva)*: contraseñas, verificación en dos pasos, phishing y estafas comunes en Colombia, privacidad en redes y qué hacer si te roban una cuenta. No necesita actividades nuevas (Clasificar y Ordenar), abre RutSeg a colegios (14+) y sirve para Instagram y TikTok (§10).
  - **B. Defensa / blue team**: endurecimiento, registros y SIEM, detección con MITRE ATT&CK, respuesta a incidentes (NIST SP 800-61r3) y gestión de vulnerabilidades. El que más piden las ofertas de práctica, pero necesita una actividad nueva de "regla de detección".
  - **C. OWASP API Security Top 10 (2023)**: depende de las mini-apps vulnerables de §4.
- [ ] **OWASP Top 10 para LLM (2026)** y Top 10 for Agentic Applications 2026: con Uchi como caso real. Necesita una actividad de chat simulado con reglas fijas (sin modelo real ni costo).
- [ ] **Seguridad en el desarrollo**: ciclo de desarrollo seguro, modelado de amenazas, SAST/DAST/SCA, secretos, CI/CD y OWASP ASVS 5.0.
- [ ] ¿Recomendar Ética en el test de perfil (`frontend/src/lib/survey.ts`)? Hoy recomienda Fundamentos (que ya trae un lab de ética) y luego un curso según el interés.
- [ ] **Banco de ideas:** phishing con análisis de cabeceras (SPF, DKIM, DMARC), seguridad en la nube, OWASP Mobile Top 10 2024, forense digital, criptografía poscuántica (FIPS 203, 204 y 205) y retos para el CTF mensual (§10).

<details>
<summary>Hecho (2026-11-29 y 2026-11-30)</summary>

- [x] **Plan de cursos nuevos** (2026-11-29): orden decidido y temario del primero.
- [x] **Ética y legislación en ciberseguridad** (2026-11-30): principiante, 3 módulos, 10 labs (de 11 a 16 min, unas 2 h 20 min), 68 preguntas, 19 actividades y 1950 puntos, con el hilo del portal de inscripciones del Campus RutSeg. Antes de escribirlo se revisaron las normas contra las fuentes oficiales: la Ley 1273 sigue igual; entraron la **Ley 2502 de 2025** (falsedad personal con IA, C-212 de 2026), la **Convención de la ONU contra la Ciberdelincuencia** (firmada por Colombia el 21-04-2026, sin vigor aún), el Segundo Protocolo de Budapest (hoja de ruta, sin ratificar), la Circular 003 de 2018 de la SIC, el Decreto 338 de 2022 (ColCERT) y los plazos nuevos de Project Zero. Por eso el temario pasó de 9 a 10 labs (nuevo: "Más allá de la Ley 1273: IA, fronteras y tratados"). Código en `content/etica*.py` + `build10.py`; aplicado en producción subiendo el JSON por partes y comprobando su huella md5 (la base quedó igual a la definición). Uchi lo conoce (`labs.json`, FAQ de cursos y de por dónde empezar, 6 casos de control nuevos: recuperación 100 % en los dos sets) y tiene sus 11 páginas en `/aprende` (sitemap con 129 URLs).
- [x] **Revisión de textos en la actividad de código** (2026-11-30): `config.lineLabel`, `config.fixLabel` y `config.wrap` (frontend) y `solution.wrongLineFeedback` (backend, con prueba) para revisar una carta o un informe en vez de código. Compatible con las actividades que ya existían.
</details>
