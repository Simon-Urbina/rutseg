# Instructivo: las variables que faltan en producción

Las pruebas del 2026-12-05 encontraron 4 cosas apagadas porque faltan variables. Con este instructivo quedan listas en unos 20 minutos. **En Vercel no hay que cambiar nada.**

| Qué se arregla | Dónde | Variables |
|----------------|-------|-----------|
| Uchi conoce los 14 cursos en vivo | Railway → servicio **chatbot** | `RUTSEG_API_URL` |
| "Pregúntale a Uchi" en Estadísticas | Railway → **chatbot** y **backend** | `ANALYST_SECRET` (en los dos, el mismo valor) y `CHATBOT_URL` (backend) |
| Recordatorios por correo | Railway → **backend** y GitHub | `CRON_SECRET` (en los dos, el mismo valor) y `API_URL` (GitHub) |
| Imágenes en el foro | Railway → **backend** | `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` |

> **Regla de oro:** estos valores solo van en Railway y en los *secrets* de GitHub. Nunca en Vercel, en el código, en un commit, en un chat ni en una captura de pantalla.

**Lo que vas a necesitar:** el computador con Git instalado (el mismo con el que haces los commits), y la sesión iniciada en Railway, Supabase y GitHub.

---

## Antes de empezar: una hoja temporal para anotar

Vas a juntar 3 valores secretos (A, B y la llave de Supabase) y a pegarlos en varios lugares. Abre el **Bloc de notas** (tecla Windows → escribe `bloc de notas` → Enter) y escribe esto para irlo llenando:

```
Secreto A (ANALYST_SECRET):
Secreto B (CRON_SECRET):
Llave de Supabase (SUPABASE_SERVICE_ROLE_KEY):
```

**No guardes** ese archivo: al final lo cierras con "No guardar". Así los secretos no quedan en el disco.

---

## Paso 1. Abre Git Bash

Git Bash es una terminal que viene incluida con Git para Windows. Como ya haces commits en este computador, casi seguro la tienes.

**Opción 1 — desde el menú Inicio:**
1. Pulsa la tecla **Windows** (o haz clic en Inicio).
2. Escribe `git bash`.
3. Haz clic en **Git Bash** (ícono con un rombo de colores). Se abre una ventana negra con un texto como `simon@... MINGW64 ~` y un `$` al final: ahí se escriben los comandos.

**Opción 2 — desde una carpeta:**
1. Abre cualquier carpeta en el Explorador de archivos.
2. Clic derecho en un espacio vacío. En Windows 11, primero **Mostrar más opciones**.
3. Clic en **Open Git Bash here**.

**Si no aparece en ninguna de las dos:** búscalo en `C:\Program Files\Git\git-bash.exe` y ábrelo con doble clic. Si tampoco está, instala Git desde [git-scm.com/download/win](https://git-scm.com/download/win), dejando las opciones por defecto, o usa la alternativa de PowerShell del paso 2.

## Paso 2. Genera los dos secretos

Un "secreto" aquí es una contraseña larga al azar que comparten dos servicios para reconocerse. No tienes que memorizarla ni inventarla: la genera la computadora.

1. En Git Bash, escribe esto y pulsa **Enter**:

   ```bash
   openssl rand -hex 32
   ```

   Sale una línea de **64 caracteres** (números y letras de la `a` a la `f`), por ejemplo `3f9a…c71e`. Ese es el **secreto A**.

2. Cópialo: **selecciónalo arrastrando el mouse** de punta a punta. En Git Bash, seleccionar ya copia. Si no, clic derecho → **Copy**, o `Ctrl + Insert`. **No uses `Ctrl + C`**: en la terminal sirve para cancelar, no para copiar.

3. Pégalo en el Bloc de notas al lado de "Secreto A" (`Ctrl + V`).

4. Ahora el segundo:

   ```bash
   openssl rand -hex 24
   ```

   Sale una línea de **48 caracteres**. Ese es el **secreto B**: cópialo igual y pégalo al lado de "Secreto B".

> Revisa que cada secreto quedó **completo y en una sola línea**, sin espacios al principio ni al final. Si te equivocas, vuelve a correr el comando: cada vez sale uno nuevo y cualquiera sirve, siempre que uses **el mismo** en los dos lugares donde va.

**Alternativa sin Git Bash (PowerShell):** tecla Windows → escribe `powershell` → Enter, y pega esta línea (clic derecho pega en PowerShell):

```powershell
$b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ($b | ForEach-Object { $_.ToString('x2') }) -join ''
```

Eso da el secreto A. Para el B, cambia el `32` por `24`. En PowerShell, para copiar selecciona con el mouse y pulsa **Enter** (o `Ctrl + C` si no hay nada corriendo).

## Paso 3. Copia la llave de servicio de Supabase

Es la llave con la que el backend sube las imágenes del foro. Tiene acceso total a la base, así que solo va en el backend de Railway.

1. Entra a [supabase.com/dashboard](https://supabase.com/dashboard) e inicia sesión.
2. Haz clic en el proyecto **db_cybersec_labs**. No es "hospitalsoft".
3. En la barra de la izquierda, abajo del todo, clic en el engranaje **Project Settings**.
4. En el menú de Settings, clic en **API Keys**.
5. Arriba hay dos pestañas. Abre **Legacy API Keys** (o "Legacy anon, service_role API keys").
6. Verás dos filas: `anon` (pública) y **`service_role`** (secreta). En la fila **service_role**, clic en **Reveal** y luego en el ícono de **copiar**.
7. Pégala en el Bloc de notas al lado de "Llave de Supabase". Es muy larga y empieza por `eyJ`.

> Copia la `service_role`, **no** la `anon`. Si copias la `anon`, el foro seguirá sin imágenes.

No hay que crear nada más en Supabase: el bucket `forum` ya existe (público, solo imágenes WEBP de hasta 2 MB).

## Paso 4. Variables del chatbot en Railway

1. Entra a [railway.com](https://railway.com) e inicia sesión. En el **Dashboard**, abre el proyecto de RutSeg.
2. Verás un lienzo con tarjetas, una por servicio. Haz clic en la tarjeta **chatbot** (su dominio es `chatbot-production-2003.up.railway.app`). Se abre un panel a la derecha.
3. En ese panel, clic en la pestaña **Variables**.
4. Clic en **+ New Variable**. Aparecen dos campos: a la izquierda el **nombre** y a la derecha el **valor**. Escribe:
   - Nombre: `RUTSEG_API_URL`
   - Valor: `https://backend-production-64fa7.up.railway.app`

   Pulsa **Add**.
5. Otra vez **+ New Variable**:
   - Nombre: `ANALYST_SECRET`
   - Valor: pega el **secreto A**.

   Pulsa **Add**.
6. Railway no aplica los cambios hasta que confirmas: arriba aparece una barra que dice algo como **"Apply 2 changes"**. Clic en **Deploy** (o "Apply changes"). El servicio se redespliega en 1 o 2 minutos; en la pestaña **Deployments** verás el despliegue nuevo pasar a **Active** o **Success**.

> **Cuidado con los valores:** sin comillas, sin espacios, y las URLs **sin `/api` y sin `/` al final**. Railway guarda exactamente lo que escribes.

## Paso 5. Variables del backend en Railway

1. Cierra el panel del chatbot y haz clic en la tarjeta **backend** (`backend-production-64fa7.up.railway.app`) → pestaña **Variables**.
2. Agrega estas cinco, una por una, con **+ New Variable** → nombre → valor → **Add**:

   | Nombre | Valor |
   |--------|-------|
   | `ANALYST_SECRET` | el **mismo secreto A** del paso 4 (cópialo otra vez del Bloc de notas) |
   | `CHATBOT_URL` | `https://chatbot-production-2003.up.railway.app` |
   | `CRON_SECRET` | el **secreto B** |
   | `SUPABASE_URL` | `https://bmkgvphnziakkalsoaul.supabase.co` |
   | `SUPABASE_SERVICE_ROLE_KEY` | la **llave de Supabase** del paso 3 |

3. Clic en **Deploy** (o "Apply changes") en la barra de arriba.

**Atajo:** en la pestaña Variables hay un botón **Raw Editor**, que muestra todas las variables como texto, una por línea, en la forma `NOMBRE=valor`. Puedes pegar las cinco líneas al final, sin borrar las que ya están, y pulsar **Update Variables**.

## Paso 6. Secrets de GitHub para los recordatorios

Los correos de "te falta 1 lab para el certificado" y "tu racha está en peligro" los dispara un workflow de GitHub cada noche. Necesita saber a dónde llamar (`API_URL`) y con qué secreto (`CRON_SECRET`).

1. Abre [github.com/Simon-Urbina/rutseg](https://github.com/Simon-Urbina/rutseg).
2. En la fila de pestañas de arriba (Code, Issues, Pull requests, Actions…), la última es **Settings** (con un engranaje). Haz clic. Si no la ves, abre el menú **…** al final de esa fila.
3. En el menú de la izquierda, sección **Security**, abre **Secrets and variables** y elige **Actions**.
4. Clic en el botón verde **New repository secret**:
   - **Name:** `CRON_SECRET`
   - **Secret:** el **mismo secreto B** del paso 5.

   Pulsa **Add secret**.
5. Otra vez **New repository secret**:
   - **Name:** `API_URL`
   - **Secret:** `https://backend-production-64fa7.up.railway.app`

   Pulsa **Add secret**.

GitHub nunca vuelve a mostrar el valor de un secret: si te equivocas, usa el lápiz (**Update**) y pégalo otra vez.

> Desde el 2026-12-05, el workflow sale **en rojo** si faltan estos dos secrets (antes salía en verde sin enviar nada). Si te llega un correo de GitHub diciendo que "Recordatorios por correo" falló, es esto.

## Paso 7. El push

Los commits ya están hechos. En Git Bash, dentro de la carpeta del proyecto:

```bash
git push
```

Puedes hacer el push antes o después de las variables: cada push y cada cambio de variables redespliega.

## Paso 8. Comprueba que quedó

Espera a que terminen los despliegues, unos 2 o 3 minutos después del último Deploy o push.

1. **Uchi con los cursos en vivo.** Abre en el navegador [chatbot-production-2003.up.railway.app/health](https://chatbot-production-2003.up.railway.app/health). Debe salir algo como `"catalog":{"lastRefreshedAt":1765…,"courseCount":14}`. Antes salía `null`.
2. **Uchi analista.** Inicia sesión en RutSeg con la cuenta **admin** → `/admin/analytics` → **Pregúntale a Uchi** → por ejemplo "¿qué curso tiene más abandono?". Debe responder con las cifras del panel, no con "no está disponible".
3. **Imágenes del foro.** En `/forum`, al escribir un comentario debe aparecer el botón **+ Imagen**.
4. **Recordatorios.** En GitHub → pestaña **Actions** → en la lista de la izquierda **Recordatorios por correo** → a la derecha, el botón **Run workflow** → rama `main`, `kind` = `diario` (envía "te falta 1 lab" y luego "racha") → botón verde **Run workflow**. Recarga a los pocos segundos: debe terminar con un ✓ verde. Si entras a la corrida y abres el paso "Enviar recordatorios", verás la respuesta del backend. Si hoy nadie tiene la racha en peligro ni le falta un solo lab, puede decir que se enviaron 0: eso está bien. Si en la respuesta de `casi` aparece `"error": "Falta la migración…"`, aplica `backend/database/migrations/2026-12-05_correo_falta_un_lab.sql` en Supabase (SQL Editor) y vuelve a correrlo.
5. **Vista de celular y Uchi.** Ya con el push: abre el panel desde el celular y revisa que haya margen a los lados. Luego abre Uchi y revisa que se vea el aviso "Uchi puede tardar o no responder…".

**Al final:** cierra el Bloc de notas con **No guardar**.

---

## Si algo no funciona

| Síntoma | Causa más probable y qué hacer |
|---------|--------------------------------|
| `/health` del chatbot sigue con `null` | `RUTSEG_API_URL` tiene `/api` o `/` al final, o el chatbot no se redesplegó. En Railway → chatbot → **Deployments** → el último → **View logs** y busca `[Catalog]`. |
| Uchi analista dice que no está disponible | `ANALYST_SECRET` no es igual en chatbot y backend (un carácter de más o de menos, un espacio), o falta `CHATBOT_URL` en el backend. Copia de nuevo el secreto A en los dos. |
| El workflow falla con `401` | `CRON_SECRET` de GitHub distinto al del backend. Actualízalo en GitHub con el valor exacto del backend. |
| El workflow falla con "Faltan los secrets" | Falta `API_URL` o `CRON_SECRET` en GitHub, o quedó escrito con otro nombre (deben ir en mayúsculas, exactos). |
| No aparece "+ Imagen" en el foro | Falta alguna de las dos variables de Supabase, o se pegó la llave `anon` en vez de la `service_role`. |
| Perdiste un secreto | No pasa nada: genera uno nuevo (paso 2) y ponlo **en los dos lugares** donde va. |

## Pendiente aparte: el correo de los códigos

Si el proyecto de Google Cloud de Gmail sigue en modo **Testing**, el `GMAIL_REFRESH_TOKEN` vence cada 7 días y dejan de llegar los códigos de registro. Eso está en `PENDIENTES.md` (Despliegue y pruebas → "Correo que no venza") con sus opciones.
