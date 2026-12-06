# RutSeg — Documentación técnica

Todo lo que hace falta para trabajar en el código de [RutSeg](https://rutseg.vercel.app): stack, estructura, cómo correrlo, API, base de datos y despliegue. La presentación del proyecto está en el [README](../README.md) y lo que falta por hacer, en [PENDIENTES](../PENDIENTES.md).

## Contenido

- [Stack tecnológico](#stack-tecnológico)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Primeros pasos](#primeros-pasos) (variables de entorno, base de datos, cursos como código, desarrollo)
- [Escribir o cambiar un curso](#escribir-o-cambiar-un-curso)
- [Uchi: base de conocimiento](#uchi-base-de-conocimiento)
- [Paquetes instalados](#paquetes-instalados) y [comandos](#comandos-de-referencia)
- [API — Endpoints](#api--endpoints-disponibles)
- [Donaciones](#donaciones)
- [Arquitectura del backend](#arquitectura-del-backend)
- [Esquema de base de datos](#esquema-de-base-de-datos)
- [Despliegue](#despliegue)
- [Documentación adicional](#documentación-adicional) y [seguridad](#seguridad--pendientes-conocidos)

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Runtime | [Bun](https://bun.sh/) |
| Frontend | React 19 + TypeScript + Vite + Tailwind CSS v4 |
| Animaciones/UI | [motion](https://motion.dev/) (`motion/react`) — componentes de paginación y carrusel adaptados de [Watermelon UI](https://ui.watermelon.sh/home) |
| Backend | Hono 4 |
| Email | Gmail API (OAuth2 via HTTP) |
| Chatbot | FastAPI + Python + Groq (`openai/gpt-oss-120b`, ver `chatbot/config.py`) |
| Base de datos | PostgreSQL en [Supabase](https://supabase.com/) |
| Contenido de cursos | Python 3 (definición) → SQL (`backend/database/content/`) |
| Automatización | GitHub Actions: keepalive y backup semanal cifrado de Supabase |
| Despliegue backend | [Railway](https://railway.app/) |
| Despliegue frontend | [Vercel](https://vercel.com/) |
| Despliegue chatbot | [Railway](https://railway.app/) |

---

## Estructura del repositorio

```
cybersec-labs/
├── .github/workflows/          # Keepalive de Supabase cada 2 días y backup semanal cifrado
├── backend/
│   ├── database/
│   │   ├── schema.sql          # Esquema idempotente (seguro re-ejecutar)
│   │   ├── content/            # Cursos escritos como código (Python) → build.py … build8.py generan su SQL
│   │   ├── cursos/             # Seeds de cursos
│   │   └── migrations/         # Migraciones fechadas
│   ├── tests/activities.test.ts # Pruebas de la validación de actividades (bun run test)
│   └── src/
│       ├── index.ts             # Entrada Hono + CORS
│       ├── db/index.ts          # Conexión postgres
│       ├── middleware/auth.ts   # requireAuth / optionalAuth / requireAdmin
│       ├── types.ts             # TokenPayload y tipos compartidos
│       ├── models/              # Clases de dominio (sin ORM)
│       ├── daos/                # Acceso a datos (SQL crudo con postgres)
│       ├── services/            # Lógica de negocio
│       ├── controllers/         # Manejo request/response
│       ├── routes/              # Definición de rutas Hono
│       ├── assets/logo.svg      # Copia local del escudo (igual a frontend/public/logo.svg), usada por CertificateService (PDF)
│       └── utils/               # activities.ts (validación de los 8 tipos de actividad), errors.ts,
│                                # response.ts, email.ts, certificate.ts
├── chatbot/
│   ├── main.py                  # FastAPI — endpoint /chat/stream (SSE)
│   ├── config.py                # Cliente Groq (openai-compatible)
│   ├── prompts.py               # System prompt con contexto de página (incluye la lección del lab abierto) y modo tutor
│   ├── tutor_guard.py           # Corta la respuesta si Uchi empieza a regalar la respuesta del quiz
│   ├── tests/                   # Pruebas offline: modo tutor, saludo con la racha y base de conocimiento
│   ├── evals/                   # Casos de recuperación (sin modelo) y del modo tutor con el modelo real
│   ├── retriever.py             # RAG con TF-IDF (palabras + fragmentos) sobre las tres fuentes de abajo
│   ├── knowledge.json           # Preguntas frecuentes (escritas a mano)
│   ├── knowledge/navegacion.json  # Guía de navegación por página y por tarea (escrita a mano)
│   ├── knowledge/labs.json      # Resumen de cada curso y lab (generado por export_uchi.py, no editar)
│   ├── requirements.txt         # Dependencias Python
│   └── railway.json             # Configuración de despliegue en Railway
├── design/
│   ├── insignias/original/      # Ilustraciones fuente de las insignias (PNG con transparencia)
│   └── emblemas/                # Generadores de los emblemas SVG de la primera versión (ya no se usan)
├── docs/
│   ├── Documentacion/           # Documentación técnica (backend, frontend, seguridad, errores)
│   ├── img/                     # Imágenes del README
│   └── TECNICO.md               # Este documento
└── frontend/
    ├── api/share.ts             # Función de Vercel: tarjetas Open Graph de perfiles y certificados
    ├── public/                  # insignias/webp/ (ilustraciones de las insignias), og/ (imágenes para compartir), logo.svg y logo/ (nombre azul y blanco)
    └── src/
        ├── context/             # AuthContext, ThemeContext
        ├── lib/                 # api.ts (cliente HTTP), adminApi.ts (/api/admin/*), leagues.ts (ligas e insignias)
        ├── components/          # Header, Footer, CourseCard, ChatWidget, DailyGoalCard, BadgeCelebration…
        │   └── activities/      # Panel de actividades y un componente por tipo (terminal, paquetes, memoria…)
        └── pages/               # Landing, Login, Register, ForgotPassword, ResetPassword,
                                 # Dashboard, LeaguePage (/ligas), CoursePage, LabPage,
                                 # TrialLabPage (/demo), PublicProfilePage, AboutPage,
                                 # ForumPage, VerifyCertificatePage, PrivacyPolicyPage,
                                 # TermsOfUsePage, DonatePage, DonationResultPage, NotFoundPage
            └── admin/           # Panel de administración (solo rol admin): cursos/módulos/labs/
                                 # preguntas, gestión de usuarios y estadísticas — ver
                                 # docs/Documentacion/Documentacion-Frontend.md §5
```

---

## Primeros pasos

### Prerrequisitos

- [Bun](https://bun.sh/) instalado (incluye runtime, bundler y gestor de paquetes)
- Una base de datos PostgreSQL (recomendado: Supabase)
- Python 3 (solo para el chatbot y para regenerar los cursos escritos como código)

### 1. Clonar e instalar dependencias

```bash
# Backend
cd backend
bun install

# Frontend
cd ../frontend
bun install
```

### 2. Variables de entorno

**`backend/.env`**
```env
DATABASE_URL=postgresql://user:password@host:5432/dbname
JWT_SECRET=tu_secreto_muy_seguro
PORT=3000
FRONTEND_URL=http://localhost:5173
GMAIL_SENDER_EMAIL=tucorreo@gmail.com
GMAIL_CLIENT_ID=xxxxx.apps.googleusercontent.com
GMAIL_CLIENT_SECRET=xxxxxxxxxxxxxxxxxxxxxxxxxxxx
GMAIL_REFRESH_TOKEN=1//xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
WOMPI_PUBLIC_KEY=pub_test_xxxxxxxx
WOMPI_INTEGRITY_SECRET=test_integrity_xxxxxxxx
CRON_SECRET=una_cadena_larga_y_aleatoria
SUPABASE_URL=https://bmkgvphnziakkalsoaul.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

> `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (Supabase → Project Settings → API → `service_role`; nunca en el frontend) permiten subir las imágenes del foro al bucket público `forum` de Supabase Storage. Si faltan, el foro funciona igual pero sin el botón "+ Imagen".

> `CRON_SECRET` (16 caracteres o más) protege `POST /api/internal/reminders`, que llama el workflow `recordatorios.yml` para enviar los correos de racha y el resumen semanal. Sin él, ese endpoint responde 503.

> `WOMPI_PUBLIC_KEY` y `WOMPI_INTEGRITY_SECRET` salen del panel de comercio de Wompi (Desarrolladores → Secretos para integración técnica). Con llaves `pub_test_` se usa el sandbox; con `pub_prod_`, producción. Si faltan, `/donar` sigue funcionando con la llave Bre-B y el botón de Wompi muestra un aviso.

> `GOOGLE_CLIENT_ID` es para **login social** (Sign in with Google) — solo se usa para verificar la firma del `id_token` que manda el frontend, no requiere client secret en el backend. Puede ser el mismo OAuth Client que `GMAIL_CLIENT_ID` o uno nuevo — son usos independientes (enviar correo vs. login), pero comparten el mismo proyecto de Google Cloud si quieres.
>
> El login con Microsoft está soportado en el backend (tabla `user_oauth_accounts`, provider `'microsoft'`) pero temporalmente sin implementar en `oauthProviders.ts`/rutas/frontend — el registro de la app en Azure quedó pendiente.

**`frontend/.env`** (además de las ya existentes)
```env
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
```

**`chatbot/.env`**
```env
GROQ_API_KEY=gsk_xxxxxxxxxxxxxxxxxxxxxxxxxxxx
RUTSEG_API_URL=http://localhost:3000
CATALOG_REFRESH_SECONDS=3600
```

> `RUTSEG_API_URL` y `CATALOG_REFRESH_SECONDS` son opcionales (con esos valores por defecto) —
> se usan para refrescar en background el catálogo de cursos que el chatbot conoce, llamando a
> `GET /api/courses` (público) cada `CATALOG_REFRESH_SECONDS` segundos. Ver
> `docs/Documentacion/Documentacion-Frontend.md` §13.

**`frontend/.env`**
```env
VITE_API_URL=http://localhost:3000
VITE_CHATBOT_URL=http://localhost:8002
```

### 3. Inicializar la base de datos

Ejecuta `backend/database/schema.sql` en el editor SQL de Supabase (o en cualquier cliente PostgreSQL). El script es idempotente: puede ejecutarse varias veces sin errores. Después corre los seeds de `backend/database/cursos/` y las migraciones de `backend/database/migrations/` en orden de fecha (las de 2026-11-27 en adelante traen la remodelación de los cursos y las actividades interactivas).

#### Cursos como código

Los cursos remodelados se escriben en Python dentro de `backend/database/content/` (por ejemplo, `fundamentos_m1.py`: cada lab con su contenido, preguntas y actividades). Hoy están así Fundamentos (`fundamentos*.py`, lo genera `build.py`), Redes y criptografía (`redes*.py`) y Pentesting avanzado (`pentest*.py`), estos dos con `build3.py`, OWASP A01 y A02 (`a01*.py`, `a02*.py`) con `build4.py`, OWASP A03 y A04 (`a03*.py`, `a04*.py`) con `build5.py`, OWASP A05 y A06 (`a05*.py`, `a06*.py`) con `build6.py`, OWASP A07 y A08 (`a07*.py`, `a08*.py`) con `build7.py`, OWASP A09 y A10 (`a09*.py`, `a10*.py`) con `build8.py`, el lab de entrada de A01 (`a01_cambios.py`) con `build9.py`, y el curso nuevo Ética y legislación en ciberseguridad (`etica*.py`) con `build10.py`. Con esto los 14 cursos son código: el SQL de `cursos/` se genera, no se edita a mano. Para cambiar un curso se edita su definición y se regenera el SQL:

```bash
cd backend/database/content
python3 build.py --check   # solo valida
python3 build.py           # escribe cursos/<curso>.sql y la migración de la tanda
python3 build3.py --check  # lo mismo para Redes y Pentesting
python3 build3.py
python3 build4.py --check  # y para OWASP A01 y A02
python3 build4.py
python3 build5.py --check  # y para OWASP A03 y A04
python3 build5.py
python3 build6.py --check  # y para OWASP A05 y A06
python3 build6.py
python3 build7.py --check  # y para OWASP A07 y A08
python3 build7.py
python3 build8.py --check  # y para OWASP A09 y A10
python3 build8.py
```

La validación exige entre 5 y 20 preguntas por lab, una sola opción correcta, que la correcta no sea mucho más larga que las demás ni caiga en la misma posición en 4 o más preguntas del lab, y revisa que cada actividad tenga lo que necesita. El SQL generado llama a `sync_course_content(jsonb)`, que actualiza el curso en su lugar sin perder el progreso: los labs se identifican por su slug y las preguntas por su número. No borra labs; si en la base hay un lab que la definición no tiene, falla para que se decida qué hacer con él. También deja `content_reviewed_at` en el día en que se aplica.

Después de cambiar cualquier curso, regenera también lo que Uchi sabe de los labs (objetivo, temas, idea clave y ruta de cada uno, nunca preguntas ni soluciones):

```bash
python3 export_uchi.py          # escribe chatbot/knowledge/labs.json
python3 export_uchi.py --check  # falla si no está al día (también lo revisa tests/test_knowledge.py)
```

Y las páginas públicas para buscadores (SEO): `/aprende` (todos los cursos), `/aprende/<curso>` (temario) y `/aprende/<curso>/<lab>` (objetivo, temas, la primera sección de teoría y la idea clave, con un llamado a crear cuenta). Son HTML estático en `frontend/public/aprende/`, con sus datos estructurados (`Course`, `LearningResource`, `BreadcrumbList`), más `sitemap.xml` y `robots.txt`. Nunca llevan preguntas, actividades ni soluciones:

```bash
python3 build_seo.py          # escribe frontend/public/aprende/, sitemap.xml y robots.txt
python3 build_seo.py --check  # falla si algo no está al día
```

Los estilos de esas páginas están en `frontend/public/aprende/aprende.css` (se edita a mano; el generador no lo toca).

### Escribir o cambiar un curso

Reglas que salieron de la remodelación (8 tandas, noviembre de 2026):

- **Esquema de cada lab** (10–14 min): `## Objetivo`, `## El escenario` (en el Campus RutSeg: `10.10.10.1` / `campus.rutseg.lab`), el concepto con un ejemplo, `## 🧪 Pruébalo tú` e `## Idea clave`. Nada de servicios externos como httpbin.org: todo es el Campus simulado.
- **Opción múltiple:** `mc(texto, explicación, correcta, *incorrectas, correct_at=n)`. La **correcta es siempre el primer texto** después de la explicación (en la tanda 4 hubo 29 preguntas al revés porque se escribieron en el orden de pantalla; el validador no lo detecta). `correct_at` decide en qué posición se muestra.
- El validador exige 5–20 preguntas por lab y una sola correcta; falla si la correcta es a la vez más larga que la incorrecta más larga y que 1,3 veces el promedio de las incorrectas (se nota a simple vista), o si cae en la misma posición en 4 o más preguntas del lab.
- **Actividades:** la solución va en `solution` y nunca llega al navegador. En la terminal, `expected` más las variantes en `accepted` (solo se normalizan los espacios, así que las comillas distintas se listan); `config.output` es la salida simulada. En HTTP, las rutas usan `when` (`method`, `path`, `pathRegex`, `header`, `bodyRegex`, que no distingue mayúsculas y también se prueba sobre el cuerpo decodificado) y un `fallback`.
- **Labs partidos o movidos:** quien completó el lab de origen recibe completado el nuevo, sin puntos extra (`CREDITOS` en el `buildN.py`). Puntos, certificados y labs completados no deben cambiar, y la migración lo verifica antes de confirmar.
- **Probar antes de producción:** validar las actividades con el validador del backend (y variantes de ataque en las HTTP), aplicar la migración dos veces en una base local con los seeds viejos y comparar los conteos.

### Uchi: base de conocimiento

Uchi (`chatbot/`) responde con RAG sobre cuatro fuentes, juntas en un índice TF-IDF por palabras y por fragmentos de 3 a 5 letras (`retriever.py`):

| Fuente | Archivo | Cómo se mantiene |
|---|---|---|
| Preguntas frecuentes | `chatbot/knowledge.json` | A mano, cada una con su id `faq:…` |
| Guía de navegación | `chatbot/knowledge/navegacion.json` | A mano: una entrada por página y por tarea |
| Cursos y labs | `chatbot/knowledge/labs.json` | Generado con `export_uchi.py` (nunca preguntas ni soluciones) |

El widget manda la ruta actual; el servidor la reduce a una plantilla conocida (`RUTAS` en `prompts.py`, que debe coincidir con `frontend/src/App.tsx`) y de ahí saca el curso actual. Si agregas una página, agrégala a `RUTAS` y a `navegacion.json`; las pruebas lo revisan. Para medir la recuperación sin gastar el modelo: `python evals/eval_recuperacion.py` (meta: 90 % en el set de ajuste y en el de control). Cada lab lleva sus `terminos` (siglas que la lección repite, como JWT o ARP) para que se encuentre aunque la sigla no esté en el título; y las fichas de curso pesan más cuando la pregunta dice "curso" o nombra el curso por su título o su estándar (`REFUERZO_PIDE_CURSO` y `REFUERZO_NOMBRE_CURSO`). Si un caso de control sirvió para ajustar, se pasa al set de ajuste y se escriben casos de control nuevos.

### 4. Correr en desarrollo

```bash
# Backend (hot reload con --watch)
cd backend
bun dev          # → http://localhost:3000

# Frontend (en otra terminal)
cd frontend
bun dev          # → http://localhost:5173
```

Pruebas de las actividades (validación de terminal, revisión de código, clasificar, ordenar, HTTP, logs, paquetes y memoria, sin base de datos):

```bash
cd backend
bun run test
```

**Chatbot (opcional, solo si vas a trabajar en Uchi):** usa un entorno virtual propio de Python,
separado de cualquier otro proyecto en la máquina — evita choques de versiones entre paquetes de
distintos proyectos (`fastapi`/`starlette` son especialmente sensibles a esto).

```bash
cd chatbot
python -m venv .venv

# Activar el entorno
.venv\Scripts\activate      # Windows
source .venv/bin/activate   # macOS/Linux

pip install -r requirements.txt
uvicorn main:app --reload --port 8002   # → http://localhost:8002

# Pruebas sin llamar al modelo: modo tutor, racha y base de conocimiento
python -m pytest tests -q          # o: python tests/test_tutor.py y python tests/test_knowledge.py
# Recuperación: qué documentos le llegarían a Uchi en 88 preguntas reales (meta: 90 %)
python evals/eval_recuperacion.py   # -v para ver lo recuperado en cada caso
# Con Uchi corriendo: casos contra el modelo real (revisa que no filtre respuestas)
python evals/run_eval.py http://localhost:8002
```

---

## Paquetes instalados

### Backend (`backend/package.json`)

| Paquete | Versión | Uso |
|---------|---------|-----|
| `hono` | ^4.12.5 | Framework web |
| `hono-rate-limiter` | ^0.5.3 | Límite de peticiones por IP (general y estricto en `/api/auth/*`) |
| `postgres` | ^3.4.8 | Driver PostgreSQL (SQL crudo) |
| `jsonwebtoken` | ^9.0.3 | Generación y verificación de JWT (sesión propia de RutSeg) |
| `jose` | ^6.2.8 | Verifica la firma de los `id_token` de Google en el login social |
| `drizzle-orm` | ^0.45.1 | ORM (instalado, las queries usan `postgres` directamente) |
| `pdfkit` | ^0.19.1 | Genera el PDF del certificado de finalización |
| `svg-to-pdfkit` | ^0.1.8 | Dibuja el logo (SVG) vectorialmente dentro del PDF del certificado |
| `sharp` | ^0.35.6 | Imágenes del foro: revisa el formato por los bytes, las gira según EXIF, las reduce a 1600 px, las pasa a WebP y descarta los metadatos |
| `@types/bun` | ^1.3.10 | Tipos de Bun |
| `@types/jsonwebtoken` | ^9.0.9 | Tipos de jsonwebtoken |
| `@types/node` | ^24.10.1 | Tipos de Node |
| `@types/pdfkit` | ^0.17.6 | Tipos de pdfkit |
| `typescript` | ~5.9.3 | Compilador TypeScript |

> El hashing de contraseñas usa `Bun.password.hash` / `Bun.password.verify` (API nativa de Bun, sin paquete adicional).

### Frontend (`frontend/package.json`)

| Paquete | Versión | Uso |
|---------|---------|-----|
| `react` | ^19.2.0 | UI |
| `react-dom` | ^19.2.0 | Renderizado DOM |
| `react-router-dom` | ^7.14.2 | Enrutamiento SPA |
| `tailwindcss` | ^4.2.4 | Estilos utilitarios |
| `@tailwindcss/vite` | ^4.2.4 | Plugin Tailwind para Vite |
| `vite` | ^7.3.1 | Dev server y bundler |
| `@vitejs/plugin-react` | ^5.1.1 | Plugin React para Vite |
| `@vercel/analytics` | ^2.0.1 | Analytics de Vercel |
| `@vercel/speed-insights` | ^2.0.0 | Speed Insights de Vercel |
| `use-sound` | ^5.0.0 | Reproducción de efectos de sonido con React hooks |
| `@types/howler` | ^2.2.12 | Tipos TypeScript para Howler.js (peer dep de use-sound) |
| `recharts` | ^3.10.1 | Gráficas del panel de estadísticas admin (`/admin/analytics`) |
| `@fontsource/bricolage-grotesque` | ^5.3.0 | Títulos del panel de admin, servida desde RutSeg (sin Google Fonts) |
| `typescript` | ~5.9.3 | Compilador TypeScript |
| `eslint` | ^9.39.1 | Linter |
| `typescript-eslint` | ^8.48.0 | Reglas ESLint para TS |

---

## Comandos de referencia

### Backend

```bash
bun dev          # Desarrollo con hot reload
bun start        # Producción
```

### Frontend

```bash
bun dev          # Dev server en localhost:5173
bun run build    # tsc -b + vite build (producción)
bun run lint     # ESLint
bun preview      # Vista previa del build de producción
```

---

## API — Endpoints disponibles

Base URL: `http://localhost:3000`

### Estadísticas (`/api/stats`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/stats` | — | Métricas globales (cursos, labs, usuarios, puntos) |

### Autenticación (`/api/auth`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Paso 1 del registro: valida datos y envía código de 6 dígitos al email. Desde la política v2.0 recibe también `ageGroup` (`adulto` o `adolescente`) y `guardianAuthorized` (obligatorio en `true` para `adolescente`); sin ellos la cuenta los declara en el aviso al entrar |
| POST | `/api/auth/verify-email` | — | Paso 2 del registro: verifica el código y crea el usuario → devuelve JWT |
| POST | `/api/auth/resend-verification` | — | Reenviar código de verificación |
| POST | `/api/auth/login` | — | Iniciar sesión → devuelve JWT |
| POST | `/api/auth/logout` | Bearer | Cerrar sesión |
| POST | `/api/auth/forgot-password` | — | Enviar email de restablecimiento |
| POST | `/api/auth/reset-password` | — | Restablecer contraseña con token |
| POST | `/api/auth/google` | — | Login/registro con Google (recibe `idToken` de Google Identity Services) |

### Usuarios (`/api/users`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/users/me` | Bearer | Perfil propio |
| PUT | `/api/users/me` | Bearer | Actualizar perfil (username, bio…) |
| POST | `/api/users/me/password` | Bearer | Cambiar contraseña |
| POST | `/api/users/me/avatar` | Bearer | Subir foto de perfil |
| POST | `/api/users/me/link-google` | Bearer | Vincular una cuenta de Google a la cuenta actual |
| GET | `/api/users/me/daily` | Bearer | XP de hoy, meta diaria, racha, protectores, liga actual y días recientes |
| PUT | `/api/users/me/daily-goal` | Bearer | Cambiar la meta diaria (20, 50 o 100 XP) |
| GET | `/api/users/me/next-lab` | Bearer | El lab con el que sigue ("Sigue donde ibas" en el panel): curso tocado más recientemente y su primer lab sin completar, con el avance del curso; `null` si no hay nada pendiente |
| GET | `/api/users/me/challenge` | Bearer | Reto del día: una pregunta de opción múltiple de un curso inscrito (o de Fundamentos), la misma todo el día; si ya respondió, trae el resultado |
| POST | `/api/users/me/challenge` | Bearer | Responder el reto (`questionId`, `optionId`): un intento por día, 20 XP si acierta y 5 si no |
| GET | `/api/users/me/survey` | Bearer | Test de perfil: si ya lo respondió o lo saltó |
| PUT | `/api/users/me/survey` | Bearer | Guardar el test (`studies`, `interest`, `level`) o saltarlo (`skipped: true`) |
| PUT | `/api/users/me/email-reminders` | Bearer | Activar o desactivar los recordatorios por correo |
| GET | `/api/users/me/consent` | Bearer | Aceptación de la política: `current` (versión vigente), `version` y `acceptedAt` aceptados, `ageGroup` (`adulto`, `adolescente` o `null`) y `required` (si debe ver el aviso) |
| POST | `/api/users/me/consent` | Bearer | `{ version, ageGroup, guardianAuthorized }`: acepta la versión vigente (otra da 400) y declara la edad; `adolescente` exige `guardianAuthorized: true`. Queda en `policy_acceptances` |
| GET | `/api/users/me/accessibility` | Bearer | Preferencias del menú Accesibilidad guardadas en el perfil (`prefs`, o `null` si nunca se guardaron) |
| PUT | `/api/users/me/accessibility` | Bearer | `{ prefs }` con `fontSize`, `motion`, `colorVision`, `typeface`, `highContrast`, `largeTargets`, `wideSpacing`, `underlineLinks` y `muteSounds` (valores cerrados; una clave desconocida da 400), o `null` para borrarlas |
| POST | `/api/users/unsubscribe` | Pública | Darse de baja de los recordatorios con el enlace firmado del correo (`u`, `t` = HMAC con `JWT_SECRET`); también acepta el clic de un toque de Gmail (`List-Unsubscribe-Post`) |
| GET | `/api/users/:username` | Opcional | Perfil público: racha, liga, insignias, certificados y actividad del último año (XP por día, para el heatmap); respeta la privacidad del perfil |

### Cursos (`/api/courses`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/courses` | Opcional | Listar cursos publicados |
| GET | `/api/courses/:slug` | Opcional | Detalle de un curso |
| GET | `/api/courses/:slug/nav` | — | Módulos y labs del curso para la navegación lateral |
| POST | `/api/courses/:slug/enroll` | Bearer | Inscribirse en un curso |
| DELETE | `/api/courses/:slug/enroll` | Bearer | Salir de un curso (queda registrado como abandono para las analíticas) |
| GET | `/api/courses/:slug/modules` | — | Módulos del curso |
| GET | `/api/courses/:slug/modules/:moduleSlug/labs` | — | Laboratorios del módulo |
| GET | `/api/courses/:slug/modules/:moduleSlug/labs/:labSlug` | Bearer | Detalle de un laboratorio |
| GET | `/api/courses/:slug/certificate` | Bearer | Descargar el certificado en PDF (requiere el curso al 100 %; una vez emitido se conserva) |

### Actividades y envíos

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/activities/:activityId/attempt` | Bearer | Intentar una actividad práctica (el servidor la valida según su tipo) |
| POST | `/api/labs/:labId/check` | Bearer | Revisar una pregunta de opción múltiple: devuelve si es correcta y su explicación |
| POST | `/api/labs/:labId/submit` | Bearer | Enviar el quiz del laboratorio (una respuesta por pregunta, mínimo 5); se aprueba con 60 % |
| GET | `/api/labs/:labId/submissions` | Bearer | Historial de envíos propios del laboratorio |

### Ranking

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/ranking` | — | Tabla de clasificación global |

### Ligas semanales — La Ruta (`/api/leagues`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/leagues` | — | Catálogo de las 9 ligas (Ballena Jorobada → Cóndor) |
| GET | `/api/leagues/me` | Bearer | Mi liga, mi grupo de la semana con zonas de ascenso/descenso, historial e insignias |
| GET | `/api/leagues/me/badges/unseen` | Bearer | Insignias ganadas que todavía no se han celebrado (cierra antes las semanas pendientes) |
| POST | `/api/leagues/me/badges/seen` | Bearer | Marca insignias como celebradas (`{ "slugs": [...] }`) |

Cada semana (lunes a domingo, hora de Colombia) los usuarios que ganan XP se agrupan de a 20 por liga. Al cerrar la semana sube el 25 % de arriba (con al menos 50 XP) y baja el 20 % de abajo. El cierre es perezoso: lo hace `close_pending_league_weeks()` la primera vez que alguien entra o gana XP en la semana nueva, así que no necesita un job programado. Las ligas recorren los ambientes naturales de Colombia, del mar a los Andes: Ballena Jorobada (Mar), Cangrejo Azul (Manglar), Delfín Rosado (Río), Cardenal Guajiro (Desierto), Tití Cabeciblanco (Bosque Seco), Chigüiro (Llanura), Jaguar (Amazonía), Oso de Anteojos (Bosque Andino) y Cóndor (Nevado). Superar cada liga da su insignia; terminar arriba en la Liga Cóndor da *Cima del Nevado*. Página: `/ligas`.

**Logros** (11, independientes de las ligas): Primeros pasos (1.ª actividad), Colibrí veloz (5 actividades), Destello dorado (100 % en 5 labs), Constancia (racha de 7 días), Explorador (3 cursos), Resistente (superar una actividad después de varios intentos), Adaptable (5 tipos de actividad), Guardián (10 insignias), Logro especial (un curso al 100 %), Guacharaca madrugadora (aprobar un lab entre las 4:00 y las 7:59) y Mono nocturno (aprobar un lab entre las 22:00 y las 3:59), estos dos en hora de Colombia. Una *actividad* es un lab aprobado o una actividad interactiva lograda.

Las insignias son ilustraciones con transparencia: los PNG fuente están en `design/insignias/original/` y la web sirve versiones WEBP de 512 px en `frontend/public/insignias/webp/<slug>.webp` (el archivo se llama como el slug de la tabla `badges`; lo resuelve `badgeImage()` en `frontend/src/lib/leagues.ts`). Un logro que aún no tiene ilustración va en `BADGES_WITHOUT_ART` y muestra `insignias/pendiente.svg` (hoy: Guacharaca madrugadora y Mono nocturno).

**Logo** (2026-11-28): un escudo con una ruta que sube a una bandera, y el nombre "Rut/Seg". Los PNG originales están en `design/logo/original/` y se vectorizaron con los scripts de `design/logo/vectorizar/` (cada zona del escudo se traza por separado y se le devuelven los degradados). En la web: `frontend/public/logo.svg` (escudo, también favicon), `frontend/public/logo/rutseg-azul.svg` (tema claro) y `rutseg-blanco.svg` (tema oscuro), y `apple-touch-icon.png`; los componentes están en `frontend/src/components/Logo.tsx` (`LogoIcon`, `LogoName`, `LogoWordmark`). El certificado usa la copia `backend/src/assets/logo.svg`, que debe ser igual a `frontend/public/logo.svg`.

**Tarjetas para compartir** (`frontend/public/og/`, 1200 × 630): `og-default.jpg`, `og-certificado.jpg` y `og-liga-1..9.jpg` las genera `design/og/generar_og.py` (Pillow) con el logo de `design/logo/` y las ilustraciones WEBP de las insignias, en las fuentes de la web (`design/og/fuentes/`). Si cambia el logo o una ilustración: `python design/og/generar_og.py`.

**Compartir en redes:** `/s/u/:username` y `/s/c/:username/:slug/:code` los atiende la función de Vercel `frontend/api/share.ts`, que devuelve las etiquetas Open Graph del perfil o del certificado (imagen por liga en `frontend/public/og/`) y redirige a la página real. Usa la variable de entorno `API_URL` (o `VITE_API_URL`) para leer el perfil público del backend.

### Foro (`/api/forum`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/forum?page=&curso=&lab=&q=&orden=` | Opcional | Hilos paginados (20/página), filtrables por curso, lab y texto (en el hilo o sus respuestas); `orden=utiles` ordena por votos. Cada comentario trae `votes`, `votedByMe`, `acceptedReplyId` e `images`. Los ocultos salen como aviso, salvo para su autor y el admin |
| GET | `/api/forum/tags` | — | Cursos y labs publicados, para etiquetar y filtrar |
| GET | `/api/forum/me` | Bearer | Si la persona está baneada del foro (motivo y fin), cuántas publicaciones le quedan hoy y los límites de imágenes (`null` si Storage no está configurado) |
| GET | `/api/forum/:id` | Opcional | Un hilo (para abrirlo desde un aviso: `/forum?hilo=<id>&c=<comentario>`) |
| GET | `/api/forum/:id/replies` | Opcional | Respuestas de un comentario; la aceptada sale primero |
| POST | `/api/forum` | Bearer | Crear hilo (`content`, `courseSlug` y `labSlug` opcionales) en JSON, o en `multipart/form-data` con hasta 2 `images` (JPG, PNG, WebP o GIF, 5 MB c/u) y un `alts` por imagen (1–200 caracteres). Avisa a los @mencionados. 403 si está baneado, 429 si pasa el límite, 413 si el cuerpo pasa de 11 MB |
| POST | `/api/forum/:id/replies` | Bearer | Responder a un hilo (mismo formato, baneo y límite). Avisa al autor del hilo y a los @mencionados |
| POST | `/api/forum/:id/vote` | Bearer | Poner o quitar el voto de "útil" (no el propio). Devuelve `{ voted, votes }` y avisa al autor al votar |
| POST | `/api/forum/:id/accept` | Bearer | `{ replyId }` (o `null` para quitarla): marcar la respuesta aceptada de un hilo. Solo el autor del hilo o un admin; da 15 XP a quien la escribió (máx. 3 al día) y le avisa |
| POST | `/api/forum/:id/report` | Bearer | Reportar (`reason`: `spam`, `ofensivo`, `spoiler`, `fuera_de_tema` u `otro`; `detail` opcional). Uno por persona; no el propio |
| DELETE | `/api/forum/:id` | Bearer | Eliminar comentario propio (o cualquiera si `admin`); borra también sus imágenes de Storage |

### Avisos (`/api/notifications`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/notifications` | Bearer | Últimos 20 avisos (`kind`: `respuesta`, `mencion`, `aceptada` o `voto`), con quién, el hilo, el comentario y un extracto; y `unread` |
| GET | `/api/notifications/unread` | Bearer | Solo el número sin leer (la campana lo consulta cada minuto con la pestaña visible) |
| POST | `/api/notifications/read` | Bearer | `{ ids }` para marcar unos, o sin `ids` para marcar todos como leídos |

Límite de publicaciones (comentarios y respuestas juntos, el admin no tiene): 3 por minuto y 30 en 24 horas; las cuentas de menos de 24 horas, 1 por minuto y 10 en 24 horas (`FORUM_LIMITS` en `ForumService.ts`).

### Certificados (`/api/certificates`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| GET | `/api/certificates/verify?username=&courseSlug=&code=` | — | Verificación pública de un certificado (sin sesión) |

### Administración (`/api/admin`) — solo rol `admin`

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/admin/courses` | Crear curso |
| PUT | `/api/admin/courses/:id` | Actualizar curso |
| DELETE | `/api/admin/courses/:id` | Borrar curso (cascada: módulos, labs, matrículas, progreso) |
| POST | `/api/admin/courses/:courseId/modules` | Crear módulo |
| PUT | `/api/admin/modules/:id` | Actualizar módulo |
| DELETE | `/api/admin/modules/:id` | Borrar módulo (cascada: labs, preguntas, progreso) |
| GET | `/api/admin/labs/:id` | Detalle de un laboratorio con preguntas, opciones y actividades |
| POST | `/api/admin/modules/:moduleId/labs` | Crear laboratorio |
| PUT | `/api/admin/labs/:id` | Actualizar laboratorio (despublica solo si queda incompleto) |
| GET | `/api/admin/labs/:id/estimated-minutes` | Tiempo estimado con `estimate_lab_minutes` (botón "Calcular tiempo") |
| DELETE | `/api/admin/labs/:id` | Borrar laboratorio (cascada: preguntas, progreso) |
| POST | `/api/admin/labs/:labId/questions` | Agregar pregunta (mínimo 5 para publicar, máximo 20) |
| PUT | `/api/admin/questions/:id` | Actualizar pregunta |
| DELETE | `/api/admin/questions/:id` | Borrar pregunta |
| POST | `/api/admin/questions/:questionId/options` | Agregar opción de respuesta |
| PUT | `/api/admin/questions/:questionId/options/:id` | Actualizar opción |
| DELETE | `/api/admin/questions/:questionId/options/:id` | Borrar opción |
| POST | `/api/admin/questions/:questionId/activity` | Crear actividad práctica |
| PUT | `/api/admin/activities/:id` | Actualizar actividad (tipo, configuración, solución, comandos alternativos y pista) |
| GET | `/api/admin/users?page=&limit=&search=` | Listado paginado de usuarios (búsqueda por username/email) |
| GET | `/api/admin/users/:id` | Detalle de un usuario |
| PUT | `/api/admin/users/:id` | Editar username/email/bio/rol (un admin no puede quitarse el rol a sí mismo) |
| POST | `/api/admin/users/:id/password` | Establece una nueva contraseña sin pedir la actual |
| DELETE | `/api/admin/users/:id` | Borra un usuario (soft-delete; un admin no puede auto-eliminarse) |
| GET | `/api/admin/forum/reports` | Comentarios del foro con reportes abiertos y sus reportes (primero los ocultos) |
| POST | `/api/admin/forum/comments/:id/restore` | Volver a mostrarlo y cerrar sus reportes como "restaurado" |
| POST | `/api/admin/forum/comments/:id/remove` | Borrarlo y cerrar sus reportes como "borrado" |
| GET | `/api/admin/forum/bans` | Baneos del foro vigentes y de los últimos 90 días |
| POST | `/api/admin/forum/bans` | Banear del foro (`userId`, `reason`, `days`: 1, 7, 30 o `null` = permanente) |
| POST | `/api/admin/forum/bans/:id/lift` | Levantar un baneo |
| GET | `/api/admin/accessibility/reports?estado=todos` | Reportes de barreras de accesibilidad: sin resolver (por defecto) o todos los de los últimos 180 días |
| POST | `/api/admin/accessibility/reports/:id/resolve` | Marcarlo como resuelto, con `note` opcional |
| POST | `/api/admin/accessibility/reports/:id/reopen` | Volver a abrirlo |
| GET | `/api/admin/analytics?range=7d\|1m\|1y\|5y` | Todas las cifras: KPIs, retención D1/D7/D30 (con el efecto de las rachas), test de perfil, series de tiempo, inscritos, terminación y notas de quiz |
| GET | `/api/admin/analytics/overview?period=semana\|mes\|todo` | El parte del periodo: titular, lecturas automáticas (qué pasó, si es bueno o malo y qué hacer), las cuatro preguntas y La Ruta de cada curso |
| POST | `/api/admin/analytics/ask` | Pregúntale a Uchi: pasa la pregunta y las cifras agregadas al chatbot (`CHATBOT_URL`, `ANALYST_SECRET`) y devuelve la respuesta en SSE |
| GET | `/api/admin/analytics/funnel` | Embudo de abandono: estado de cada estudiante por curso y dónde se quedó |
| GET | `/api/admin/analytics/funnel/:courseId` | Embudo lab por lab (con minutos promedio), preguntas con más error, éxito de las actividades y quiénes se quedaron y no han vuelto |

### Donaciones (`/api/donations`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/donations/checkout` | — | Recibe `{ amount }` en COP (2.000–5.000.000), firma la referencia con el secreto de integridad y devuelve `checkoutUrl` de Wompi |
| GET | `/api/donations/status/:id` | — | Estado de una transacción de Wompi (solo referencias `DON-…`), usado por `/donar/gracias` |

### Accesibilidad (`/api/accessibility`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/accessibility/reports` | Opcional | Reportar una barrera desde `/accesibilidad`: `category` (`lector`, `teclado`, `contraste`, `tamano`, `daltonismo`, `movil`, `video` u `otro`), `description` (10–2000), `page`, `assistive` y `email` (solo sin sesión) opcionales; `website` es un campo trampa para bots. 5 por hora por IP y 10 al día por cuenta; no guarda la IP |

### Interno (`/api/internal`)

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | `/api/internal/reminders?kind=racha\|semanal\|casi` | Header `x-cron-secret` | Envía hasta 150 recordatorios: `racha` a quien tiene racha de 2+ días y no ha sumado XP hoy (salvo si hoy ya recibió `casi`); `semanal` a quien estuvo activo en las últimas 4 semanas; `casi` a quien le falta un solo lab de un curso sin certificado (2+ labs, el último hecho hace más de 20 h; una vez por curso y nunca si recibió otro correo en las últimas 20 h; la fila de `email_log` se reserva antes de enviar). Cada envío queda en `email_log` para no repetirlo |

### Health check

```
GET /health  →  { "status": "ok" }
```

---

## Donaciones

RutSeg es gratuito y lo sostiene su autor. La página pública `/donar` (sin login) agradece la visita,
explica el paso a paso y ofrece dos formas de aportar:

1. **Llave Bre-B `@3002167247`** (opción recomendada, sin comisión) — a nombre de Simón Urbina. El
   donante copia la llave y envía desde la app de su banco o billetera. No pasa por el backend.
2. **Wompi** (tarjeta, PSE, Nequi) — vía [Web Checkout](https://docs.wompi.co/docs/colombia/widget-checkout-web/):

```
/donar ──POST /api/donations/checkout { amount }──▶ backend
        ◀── checkoutUrl (referencia DON-<uuid> + firma de integridad SHA256) ──
       ──▶ checkout.wompi.co (el donante paga; RutSeg nunca ve la tarjeta)
       ──▶ /donar/gracias?id=<transacción> ──GET /api/donations/status/:id──▶ estado
```

- La firma es `SHA256(referencia + monto_en_centavos + "COP" + WOMPI_INTEGRITY_SECRET)`: el monto
  queda sellado y el donante no puede alterarlo en el checkout. El secreto **solo** vive en el backend.
- Montos permitidos: $2.000 a $5.000.000 COP (validados en el backend).
- `/donar/gracias` muestra aprobada / en proceso / rechazada consultando la API pública de
  transacciones de Wompi; solo expone referencias creadas por esta página (`DON-…`).
- No se guarda nada en la base de datos: el registro oficial de cada donación está en el panel de
  comercio de Wompi.
- Sandbox vs. producción se detecta por el prefijo de `WOMPI_PUBLIC_KEY` (`pub_test_` / `pub_prod_`).
  Sin las variables configuradas, `/donar` sigue funcionando con Bre-B y el botón de Wompi muestra un aviso.

Código: `backend/src/services/DonationService.ts`, `controllers/DonationController.ts`,
`routes/donations.ts`; `frontend/src/pages/DonatePage.tsx`, `DonationResultPage.tsx` y
`components/PixelHeart.tsx` (corazón pixel art, también usado en el enlace "Donar" del header).

---

## Arquitectura del backend

```
Routes → Controllers → Services → DAOs → PostgreSQL
```

- **Routes**: definen los endpoints y aplican middlewares (`requireAuth`, `optionalAuth`, `requireAdmin`)
- **Controllers**: reciben `Context` de Hono y delegan a Services
- **Services**: lógica de negocio (cálculo de `score_percent`, validaciones, etc.)
- **DAOs**: queries SQL crudas usando el driver `postgres`
- **Models**: clases de dominio con métodos de proyección (`toPublic()`, `toSummary()`, `toAdmin()`, `toProfile()`, `toSession()`, `toRankingRow()`)

### Autenticación

JWT via header `Authorization: Bearer <token>`. Tres middlewares:
- `optionalAuth`: adjunta el usuario si el token es válido; no falla si no hay token
- `requireAuth`: exige token válido (401 si no)
- `requireAdmin`: exige token válido con `role === 'admin'` (403 si no)

---

## Esquema de base de datos

Jerarquía principal: `courses → course_modules → laboratories → laboratory_questions → laboratory_question_options / question_activities`

### Tablas

| Tabla | Descripción |
|-------|-------------|
| `users` | Usuarios con soft-delete (`deleted_at`) |
| `courses` | Cursos con slug único y dificultad (`principiante`, `intermedio`, `avanzado`); `standard_reference` ("OWASP Top 10:2025 · A0X", o "Punto de partida" / "Complementario" en los que no son OWASP) y `content_reviewed_at` (fecha de la última revisión del contenido) |
| `course_modules` | Módulos ordenados por posición dentro de un curso |
| `laboratories` | Laboratorios con contenido Markdown, puntos y quiz de mínimo 5 preguntas (máx. 20). Los puntos siguen `recommended_lab_points` (100 / 150 / 200 según la dificultad del curso + 50 por actividad). `ethics_notice` muestra el aviso de uso ético y legal (Ley 1273 de 2009). `estimated_minutes` se calcula con la función `estimate_lab_minutes` (lectura a 150 palabras/min + 0,75 min por pregunta + 3 min por actividad de terminal) |
| `laboratory_questions` | Preguntas tipo `multiple_choice` o `activity_response` |
| `laboratory_question_options` | Opciones para preguntas de opción múltiple |
| `question_activities` | Actividad práctica vinculada 1:1 a una pregunta. `activity_type`: `terminal`, `code_review`, `classify`, `order`, `http`, `log`, `packets` (visor de paquetes con filtro estilo Wireshark) o `memory` (pila byte a byte para ver qué pisa un desbordamiento). `config` lo ve el estudiante; `solution` es privado y lo valida el backend (`backend/src/utils/activities.ts`). En la terminal, `accepted_action_keys` guarda otros comandos válidos, `hint` es la pista que aparece tras dos intentos fallidos y `config.output` (opcional) es la salida simulada que se muestra al acertar |
| `user_activity_progress` | Progreso del usuario por actividad |
| `activity_action_logs` | Registro de cada intento en una actividad |
| `submissions` | Envíos de quiz (una respuesta por cada pregunta del lab, mínimo 5) |
| `certificates` | Certificados emitidos: se guardan al llegar al 100 % y se conservan aunque el curso crezca después |
| `user_daily_activity` | XP por usuario y día (hora de Colombia) para rachas y metas diarias; la meta está en `users.daily_goal_xp` (20, 50 o 100). Los días cubiertos por un protector de racha quedan con `protected = TRUE`; los protectores guardados están en `users.streak_freezes` (se gana 1 cada 7 días de racha, máximo 2). `users.profile_public` controla si `/u/:username` es visible |
| `leagues` | Catálogo de las 9 ligas de La Ruta (tier, especie, hábitat) |
| `league_groups` | Grupos semanales de hasta 20 usuarios por liga (`week_start` = lunes) |
| `league_memberships` | XP semanal, posición final y resultado (sube, se queda, baja, cima) de cada usuario por semana; la liga actual está en `users.league_tier` |
| `badges` / `user_badges` | Catálogo de insignias (`category`: `liga` = La Ruta, `logro` = los 11 logros) y las que ganó cada usuario, con fecha. Los logros los otorga `award_achievements()` cada vez que el usuario gana XP |
| `user_laboratory_views` | Quién abrió cada laboratorio y cuándo (analíticas de abandono) |
| `learning_events` | Inscripciones, abandonos, tiempo en cada lab, terminal abierta, pistas vistas y preguntas a Uchi (sin el texto); llegan en lote por `POST /api/events` |
| `user_laboratory_progress` | Mejor puntaje y estado por usuario/laboratorio (`completed` solo con nota ≥ 60 %; si no, `in_progress`) |
| `course_enrollments` | Inscripciones usuario-curso |
| `forum_comments` | Comentarios del foro comunitario con soft-delete; `parent_id IS NULL` = raíz, `parent_id = <id>` = respuesta (máx. un nivel). Los hilos pueden llevar `course_id` y `laboratory_id` (un trigger exige que el lab sea del curso y se los quita a las respuestas). `hidden_at`/`hidden_reason` = oculto mientras se revisa |
| `forum_reports` | Un reporte por persona y comentario, con motivo y detalle; `resolved_at`/`resolution` (`restaurado`, `borrado`, `descartado`). Un trigger oculta el comentario cuando 3 personas distintas tienen un reporte abierto |
| `forum_bans` | Baneos solo del foro: motivo, `ends_at` (NULL = permanente) y `lifted_at` si se levantó antes |
| `forum_votes` | Un voto de "útil" por persona y comentario (un trigger impide votar los propios). La respuesta aceptada vive en `forum_comments.accepted_reply_id` del hilo; un trigger valida que sea una respuesta de ese hilo y de otra persona |
| `forum_accepted_log` | Cada respuesta aceptada una sola vez, con el XP que dio (15, o 0 si su autor ya llevaba 3 ese día), para no pagarla dos veces |
| `forum_images` | Imágenes de un comentario (máx. 2): ruta en el bucket público `forum` de Supabase Storage, texto alternativo, ancho, alto y bytes |
| `notifications` | Avisos de la campana: `kind`, quién lo causó, comentario e hilo y `read_at`. Único por (usuario, tipo, comentario, autor) para no repetir |
| `policy_acceptances` | Historial de aceptaciones de la política (versión, rango de edad, si hubo autorización del adulto, `registro` o `aviso`, fecha): prueba del consentimiento. La última también va en `users.privacy_policy_version`/`privacy_accepted_at`, con `users.age_group` y `guardian_authorized_at` (14+; de 14 a 17 con autorización) |
| `accessibility_reports` | Reportes de barreras de accesibilidad: categoría, descripción, página, tecnología de apoyo, correo opcional (sin sesión), `resolved_at` y `admin_note`. Las preferencias del menú Accesibilidad van en `users.a11y_prefs` (jsonb, validado en el backend) |
| `user_oauth_accounts` | Cuentas externas vinculadas (Google) para el login social |
| `daily_challenge_answers` | Respuesta de cada usuario al reto del día (una por día de Colombia); un trigger calcula si acertó y el XP (20 / 5) y otro lo suma con `add_daily_xp` |
| `user_profile_survey` | Test de perfil del registro: qué estudia, qué le interesa y cuánto sabe (o si lo saltó). Las analíticas solo muestran conteos |
| `email_log` | Recordatorios enviados (`kind` = `racha` o `semanal`, `ref` = día o semana) para no mandar dos veces el mismo; la baja está en `users.email_reminders` |

### Triggers automáticos

1. `activity_action_logs` INSERT → upserta `user_activity_progress`
2. `submissions` INSERT → upserta `user_laboratory_progress`
3. `user_laboratory_progress` cambia a `completed` (primera vez, con nota ≥ 60 %) → suma `laboratories.points` a `users.points`
4. XP diario (`add_daily_xp`): +10 por el primer quiz del día en un lab, +10 por actividad lograda y +30 por lab aprobado. Al sumar XP también se asigna el grupo de la liga semanal y se otorgan los logros (`award_achievements`)
5. `*_updated_at_trg` → mantiene `updated_at` en las tablas principales
6. `forum_comments.accepted_reply_id` cambia → `trg_forum_accept_reward` paga 15 XP con `add_daily_xp` (máx. 3 respuestas al día) y otorga el logro `respuesta-util`

Funciones de contenido: `sync_course_content(jsonb)` (sincroniza un curso desde su definición, solo la ejecuta el dueño de la base), `estimate_lab_minutes` y `recommended_lab_points`.

---

## Despliegue

### Base de datos — Supabase

Ejecutar `backend/database/schema.sql` en el Editor SQL de Supabase y luego las migraciones de `backend/database/migrations/` que falten, en orden de fecha. El plan gratuito pausa el proyecto por inactividad: el workflow `.github/workflows/supabase-keepalive.yml` lo evita (secret `SUPABASE_DB_URL`) y `supabase-backup.yml` guarda un backup semanal cifrado (secret `BACKUP_PASSPHRASE`).

### Backend — Railway

Variables de entorno requeridas:
```
DATABASE_URL
JWT_SECRET
PORT
FRONTEND_URL=https://rutseg.vercel.app
GMAIL_SENDER_EMAIL
GMAIL_CLIENT_ID
GMAIL_CLIENT_SECRET
GMAIL_REFRESH_TOKEN
GOOGLE_CLIENT_ID
WOMPI_PUBLIC_KEY
WOMPI_INTEGRITY_SECRET
CRON_SECRET
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

> Los recordatorios salen del workflow `.github/workflows/recordatorios.yml` (racha a las 7:07 p. m. y resumen los domingos a las 6:13 p. m., hora de Colombia), que necesita los secrets `API_URL` (URL pública del backend, sin `/api`) y `CRON_SECRET` (el mismo del backend). Si faltan, el workflow termina sin hacer nada.

> El email se envía directo por la **API HTTP de Gmail con OAuth2** (no SMTP — Railway bloquea los puertos SMTP salientes). El correo sale firmado por Google mismo desde `GMAIL_SENDER_EMAIL`, por lo que no necesita dominio propio ni verificación de remitente en un tercero. `GMAIL_CLIENT_ID`/`GMAIL_CLIENT_SECRET` salen de un OAuth Client en Google Cloud Console, y `GMAIL_REFRESH_TOKEN` se obtiene una sola vez autorizando el scope `gmail.send` para `GMAIL_SENDER_EMAIL`.

Configuración en `backend/railway.json`.

### Chatbot — Railway (servicio separado)

Variables de entorno requeridas:
```
GROQ_API_KEY
RUTSEG_API_URL=https://tu-backend.up.railway.app
```

> **Importante:** en Railway, `RUTSEG_API_URL` **debe** apuntar al dominio público real del
> servicio backend — el valor por defecto (`http://localhost:3000`) solo funciona en desarrollo
> local, donde ambos procesos corren en la misma máquina. Si se deja el default en producción, el
> chatbot nunca logra refrescar el catálogo de cursos (falla en silencio cada hora y sigue usando
> el catálogo de respaldo desactualizado) — no rompe el chat, pero Uchi no se entera de cursos
> nuevos. `CATALOG_REFRESH_SECONDS` es opcional (default 3600 = 1 hora).

Configuración en `chatbot/railway.json`. Railway detecta Python por `requirements.txt` e inicia con `uvicorn main:app --host 0.0.0.0 --port $PORT`.

### Frontend — Vercel

Conectar el repositorio en Vercel con:
- **Root Directory**: `frontend`
- **Framework**: Vite

Variables de entorno requeridas:
```
VITE_API_URL=https://tu-backend.up.railway.app
VITE_CHATBOT_URL=https://tu-chatbot.up.railway.app
VITE_GOOGLE_CLIENT_ID=xxxxx.apps.googleusercontent.com
API_URL=https://tu-backend.up.railway.app   # para la función api/share.ts (tarjetas al compartir)
```

> **Login social:** en Google Cloud Console (Credentials → tu OAuth Client) agrega `https://rutseg.vercel.app` y `http://localhost:5173` en "Authorized JavaScript origins". Login con Microsoft pendiente de agregar (ver nota en la sección de variables de entorno del backend).

El archivo `frontend/vercel.json` configura el enrutamiento SPA — todas las rutas se redirigen a `index.html` para que React Router funcione correctamente al acceder directamente a una URL (ej: `/reset-password`, `/dashboard`). Antes van las reglas de `/aprende/**`, que apuntan a las páginas estáticas de `build_seo.py`. Si se llega a una de ellas desde la SPA (un enlace de React o de Uchi), la ruta `/aprende/*` de `App.tsx` recarga la página para que Vercel entregue el archivo.

**Landing prerenderizada (SEO).** El build mete en el `#root` de `index.html` la captura de la landing ya renderizada (`frontend/prerender/landing.html`, plugin `prerenderLanding` en `vite.config.ts`), para que los buscadores lean su texto sin ejecutar JavaScript; React la reemplaza al montar, y un script en línea la borra antes de pintarse si la ruta no es `/`, si el tema es claro o si hay sesión. La captura se versiona y se rehace cuando cambian la landing, el navbar, el footer o las cifras:

```bash
cd frontend
bun run build && bunx vite preview --port 4173
# en otra terminal (pip install playwright && playwright install chromium)
python scripts/prerender_landing.py --usuarios 23 --puntos 23850
bun run build   # el build siguiente ya la incluye
```

---

## Documentación adicional

Todo vive en `docs/Documentacion/`:

| Documento | Contenido |
|---|---|
| [`Documentacion-Backend.md`](Documentacion/Documentacion-Backend.md) | Arquitectura en capas, modelos, base de datos, auth, endpoints, roadmap |
| [`Documentacion-Frontend.md`](Documentacion/Documentacion-Frontend.md) | Estructura de páginas, componentes, panel admin, catálogo del chatbot |
| [`Documentacion-Seguridad.md`](Documentacion/Documentacion-Seguridad.md) | Auditoría de seguridad — ver pendientes abajo |
| [`Documentacion-Errores-Historicos.md`](Documentacion/Documentacion-Errores-Historicos.md) | Historial de bugs reales encontrados y corregidos desde el primer commit, con causa raíz y evidencia de cada uno |

La hoja de ruta y el estado de cada cambio están en [`PENDIENTES.md`](../PENDIENTES.md).

### Seguridad — pendientes conocidos

Según la última auditoría (`Documentacion-Seguridad.md`, actualizada 2026-08-15):

- ✅ **Rate limiting** — implementado en backend (`hono-rate-limiter`) y chatbot (`slowapi`). En `/api/auth/*` el límite es **por cuenta** (IP + email), no solo por IP, para que un grupo grande de personas en la misma red (ej. una demo en vivo) no se bloquee entre sí, mientras cada cuenta sigue protegida contra fuerza bruta. Límite de tamaño de body: solo en las rutas del foro que aceptan imágenes (11 MB); falta uno general.
- ✅ **Row Level Security (RLS)** — verificado en producción el 2026-11-26: activo en todas las tablas. `schema.sql` también lo activa, y las funciones de trigger tienen `search_path` fijo.
- 🟡 **Sin registro de intentos de ataque** (auth fallida repetida, 403 en rutas admin, etc.) — no hay logging dedicado a detectar abuso.

El resto de la auditoría (RBAC, protección de rutas, SQL parametrizado, manejo de errores, aislamiento del chatbot) está correcto. Ver el documento completo para detalle y el checklist priorizado.

---

## Créditos y referencias

- **[Josh W. Comeau](https://www.joshwcomeau.com/)** — Implementación de animaciones interactivas (`Boop`, `Sparkles`) y efectos de sonido (`use-sound`). Artículos de referencia:
  - [Announcing use-sound](https://www.joshwcomeau.com/react/announcing-use-sound-react-hook/)
  - [Boop!](https://www.joshwcomeau.com/react/boop/)
  - [Animated Sparkles in React](https://www.joshwcomeau.com/react/animated-sparkles-in-react/)
