# Instructivo: las variables que faltan en producción

Las pruebas del 2026-12-05 encontraron 4 cosas apagadas por falta de variables. Este instructivo las deja listas en unos 15 minutos. No hace falta tocar Vercel.

| Qué se arregla | Dónde | Variables |
|----------------|-------|-----------|
| Uchi conoce los 14 cursos en vivo | Railway → **chatbot** | `RUTSEG_API_URL` |
| "Pregúntale a Uchi" en Estadísticas | Railway → **chatbot** y **backend** | `ANALYST_SECRET` (en los dos, el mismo valor) y `CHATBOT_URL` (backend) |
| Recordatorios por correo | Railway → **backend** y GitHub | `CRON_SECRET` (en los dos, el mismo valor) y `API_URL` (GitHub) |
| Imágenes en el foro | Railway → **backend** | `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` |

> **Nunca** pongas estos valores en Vercel, en el frontend ni en el repositorio. Solo van en Railway y en los *secrets* de GitHub.

---

## Paso 0. El código nuevo

Los arreglos del 2026-12-05 (límite de tamaño, IP real, Uchi) ya están en commits; falta `git push` a `main`. Puedes poner las variables antes o después del push: cada cambio de variables y cada push redespliega. Si Railway no está conectado al repo, en cada servicio abre **Deployments → Deploy** (o "Redeploy" en el último).

## Paso 1. Genera los dos secretos

Abre **Git Bash** (viene con Git para Windows) y corre:

```bash
openssl rand -hex 32   # → secreto A: ANALYST_SECRET
openssl rand -hex 24   # → secreto B: CRON_SECRET
```

Cada comando imprime una cadena larga de letras y números. Cópialas en un lugar temporal (un bloc de notas que vas a borrar al final); no las mandes por chat ni las guardes en el repo.

Si prefieres PowerShell 7: `[Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).ToLower()` (cambia `32` por `24` para el segundo).

## Paso 2. Copia la llave de servicio de Supabase

1. Entra a [supabase.com/dashboard](https://supabase.com/dashboard) → proyecto **db_cybersec_labs**.
2. **Project Settings** (engranaje, abajo a la izquierda) → **API Keys**.
3. Pestaña **Legacy API Keys** → fila **service_role** → **Reveal** → copia el valor (empieza por `eyJ…`).

Es la llave que se salta todas las reglas de la base: solo va en el backend de Railway. El bucket `forum` ya existe (público, solo WEBP, máximo 2 MB por imagen), así que no hay que crear nada más.

## Paso 3. Variables del chatbot en Railway

1. Entra a [railway.com](https://railway.com) → tu proyecto → servicio **chatbot** → pestaña **Variables**.
2. **+ New Variable** dos veces:

   | Nombre | Valor |
   |--------|-------|
   | `RUTSEG_API_URL` | `https://backend-production-64fa7.up.railway.app` (sin `/api` ni `/` al final) |
   | `ANALYST_SECRET` | el secreto A |

3. Railway muestra un aviso de cambios pendientes: pulsa **Deploy** (o "Apply changes").

## Paso 4. Variables del backend en Railway

Servicio **backend** → **Variables** → **+ New Variable** cinco veces:

| Nombre | Valor |
|--------|-------|
| `ANALYST_SECRET` | el **mismo** secreto A del paso 3 |
| `CHATBOT_URL` | `https://chatbot-production-2003.up.railway.app` (sin `/` al final) |
| `CRON_SECRET` | el secreto B |
| `SUPABASE_URL` | `https://bmkgvphnziakkalsoaul.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | la llave `service_role` del paso 2 |

Luego **Deploy**. Atajo: en **Variables → Raw Editor** puedes pegar todo de una vez, una por línea, como `NOMBRE=valor`.

## Paso 5. Secrets de GitHub para los recordatorios

1. Abre [github.com/Simon-Urbina/rutseg](https://github.com/Simon-Urbina/rutseg) → **Settings** → **Secrets and variables** → **Actions**.
2. **New repository secret** dos veces:

   | Nombre | Valor |
   |--------|-------|
   | `CRON_SECRET` | el **mismo** secreto B del paso 4 |
   | `API_URL` | `https://backend-production-64fa7.up.railway.app` (sin `/api`) |

Desde el 2026-12-05 el workflow sale **en rojo** si faltan estos dos secrets (antes salía en verde sin enviar nada), así que si ves una falla de "Recordatorios por correo", es esto.

## Paso 6. Comprueba que quedó

Cuando terminen los despliegues (1–3 minutos):

1. **Uchi con los cursos en vivo.** Abre `https://chatbot-production-2003.up.railway.app/health`: `catalog` debe decir `"courseCount": 14` y un `lastRefreshedAt` con número (no `null`).
2. **Uchi analista.** Con la cuenta admin, entra a `/admin/analytics` → "Pregúntale a Uchi" → pregunta "¿qué curso tiene más abandono?". Debe responder con las cifras del panel.
3. **Imágenes del foro.** En `/forum`, al escribir un comentario debe aparecer el botón **+ Imagen**.
4. **Recordatorios.** En GitHub → **Actions** → **Recordatorios por correo** → **Run workflow** → `kind: racha` → **Run**. Debe salir en verde y el log muestra algo como `{"sent":…}`. Luego, en Supabase → **SQL Editor**: `select kind, count(*) from email_log group by kind;` (si nadie tiene la racha en peligro hoy, puede salir 0 envíos: eso está bien).

Al final, borra el bloc de notas donde copiaste los secretos.

## Si algo no funciona

| Síntoma | Causa más probable |
|---------|--------------------|
| `/health` del chatbot sigue con `null` | `RUTSEG_API_URL` con `/api` o `/` al final, o el chatbot no se redesplegó. En Railway → chatbot → **Deploy Logs**, busca `[Catalog]`. |
| "Uchi analista no está disponible" | `ANALYST_SECRET` distinto en los dos servicios, o falta `CHATBOT_URL` en el backend. |
| El workflow da `401` | `CRON_SECRET` de GitHub distinto al del backend, o con espacios al copiarlo. |
| No aparece "+ Imagen" | Falta alguna de las dos variables de Supabase, o se copió la llave `anon` en vez de `service_role`. |

## Pendiente aparte: el correo de los códigos

Si el proyecto de Google Cloud de Gmail sigue en modo **Testing**, el `GMAIL_REFRESH_TOKEN` vence cada 7 días y dejan de llegar los códigos de registro. Eso está en `PENDIENTES.md` (Despliegue y pruebas → "Correo que no venza") con sus opciones.
