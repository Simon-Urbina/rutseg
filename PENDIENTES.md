# PENDIENTES — RutSeg

Registro de los cambios planeados para RutSeg. Se marca `[x]` cuando algo queda hecho, y se anota la fecha al lado.

**Creado:** 2026-11-26
**Leyenda:** `[ ]` pendiente · `[~]` en progreso · `[x]` hecho · ⚠️ riesgo / decisión abierta

**En curso (2026-11-28):** reorganización de la documentación: README solo de presentación, detalles técnicos en `docs/TECNICO.md` y este archivo puesto al día.

**Estado en producción al 2026-11-28:** 23 usuarios, 13 cursos, 95 labs, 656 preguntas, 181 actividades interactivas, 36 labs completados, 6090 puntos y 4 certificados; 9 ligas y 18 insignias.

---

## Orden sugerido

Actualizado 2026-11-28. Los números de sección son también el prefijo de los commits (`02 Fase - …` = §2).

| # | Sección | Estado | Lo que sigue |
|---|---------|--------|--------------|
| 0 | BD urgente (§0) | ✅ Hecho | Revisar en GitHub → Actions que el backup semanal salga en verde |
| 1 | Firebase (§1) | ⛔ Descartado | Se queda Supabase; el plan queda guardado por si se retoma |
| R | Remodelación de cursos | ✅ 8 de 8 tandas | Las FAQ de Uchi sobre los labs pasan al plan de §5 |
| 2 | Rachas, ligas, insignias, perfil (§2) | 🟡 Casi | Ilustrar 4 logros (tucán, armadillo, iguana, caimán); heatmap anual en el perfil, ligas por universidad |
| 3 | Lecciones cortas (§3) | 🟡 Parcial | Los cursos remodelados ya tienen labs de 10–14 min; ⚠️ decidir si se baja a 5–7 min |
| 4 | Labs más reales (§4) | 🟡 Avanzado | 8 tipos de actividad listos; siguen la terminal con estado y las mini-apps vulnerables |
| 5 | Uchi didáctico (§5) | 🟡 Casi | Probar con el modelo real cuando vuelva Railway; ampliar los casos de evaluación |
| 6 | Analíticas (§6) | 🟡 Base hecha | Eventos de tiempo en el lab y preguntas a Uchi; retención D1/D7/D30 |
| 7 | OWASP visible (§7) | 🟡 Casi | Revisión curso por curso, lección "2021 → 2025", etiquetas de cursos bonus |
| 8 | Foro (§8) | ⬜ Pendiente | Markdown + bloques de código + spoilers, luego imágenes |
| 9 | Logo (§9) | ⬜ Pendiente | Lo diseñas tú con el prompt; luego se vectoriza |
| 10 | Crecimiento (§10) | ⬜ Pendiente | Correos de racha en peligro, reto del día, PWA |
| 11 | Frontend claro y accesible (§11) | ⬜ Pendiente | Auditar landing, catálogo, lab y perfil; proponer el estilo nuevo |
| 12 | Donaciones con PayPal (§12) | ⬜ Pendiente | Decidir botón de PayPal o Checkout con webhook |
| 13 | Políticas de privacidad y de uso (§13) | ⬜ Pendiente | Inventario de qué datos se recogen y a quién se envían |
| 14 | Cursos nuevos (§14) | ⬜ Pendiente | Temario de ética, defensa y desarrollo seguro para revisar |
| — | Fase final — Pruebas | ⏸️ En espera | Empieza cuando se reactive Railway |

---

## Remodelación de los cursos (desde 2026-11-27)

Basada en el [análisis de contenido](https://claude.ai/artifact/BiL9snbPEQR5p6VCL7hJns). Se hace por tandas; cada tanda se revisa antes de seguir. Al partir o mover labs, quien ya los completó conserva el crédito, los puntos y los certificados.

**Avance (2026-11-28):** ✅ 8 de 8 tandas. Remodelados los 13 cursos: Fundamentos, Redes y criptografía, Pentesting avanzado y OWASP A01 a A10 (95 de 95 labs), todos escritos como código.

### Tanda 1 — base común (2026-11-27, migración `2026-11-27_tanda1_actividades_interactivas.sql`, aplicada)
- [x] Bloques de código que ya no se rompen con líneas en blanco (estaba mal en 14 labs); tablas con `\|` dentro de las celdas; `# ` como título.
- [x] **5 actividades interactivas nuevas** además de la terminal: revisión de código, clasificar, ordenar pasos, editor de peticiones HTTP y análisis de logs. La solución vive en el servidor (`solution`) y nunca llega al navegador. Componentes en `frontend/src/components/activities/`; validación y pruebas en `backend/src/utils/activities.ts` y `backend/tests/activities.test.ts`.
- [x] Terminal más justa: varias respuestas válidas por actividad, pista de "vas bien, revisa la ruta / las opciones" cuando la herramienta es la correcta, y una pista propia tras dos intentos fallidos.
- [x] Se quitaron las instrucciones viejas de "copia la respuesta generada" (la respuesta se registra sola).
- [x] Aviso de uso ético y legal (Ley 1273 de 2009, arts. 269A y 269C) en 26 labs con técnicas ofensivas.
- [x] Regla de puntos: 100 / 150 / 200 según la dificultad + 50 por actividad (`recommended_lab_points`). Se quitó la línea "Completa el quiz para ganar N puntos" del contenido; la página la muestra con el valor real. Los puntos ya ganados no cambiaron (6090).
- [x] Editor del admin: tipo de actividad, configuración y solución en JSON con plantillas, comandos alternativos, pista y aviso cuando la opción correcta es la más larga.

### Tanda 2 — Fundamentos como curso modelo (2026-11-27, migración `2026-11-27_tanda2_fundamentos.sql`, aplicada)
- [x] **Cursos como código**: `backend/database/content/` (definición en Python + `build.py`) genera el SQL; la función `sync_course_content(jsonb)` actualiza el curso en su lugar sin perder progreso. Valida 5–20 preguntas, una sola correcta y que la correcta no sea la más larga por mucho.
- [x] Fundamentos queda en **3 módulos y 11 labs** de unos 10–14 min, todos con el mismo esquema: objetivo, escenario en el Campus RutSeg (`10.10.10.1` / `campus.rutseg.lab`), concepto, ejemplo, práctica, errores comunes o defensa e idea clave.
  - Módulo 1 (nuevo) — *Antes de empezar*: ética y Ley 1273, HTTP, redes (IP, puertos, DNS) y permisos en Linux.
  - Módulo 2 — *Reconocimiento y escaneo*: Nmap, Gobuster, **curl** (lab nuevo, separado del de Gobuster) y Nikto.
  - Módulo 3 — *Primer contacto con vulnerabilidades web*: SQLi y XSS desde el código, y **reporte y divulgación responsable** (lab nuevo, con ColCERT y security.txt).
- [x] 72 preguntas (5 de opción múltiple por lab, varias de escenario) y **17 actividades**: 4 de terminal, 3 de log, 3 HTTP, 3 de clasificar, 2 de ordenar y 2 de revisión de código. La terminal muestra la salida simulada del comando al acertar (`config.output`) y se queda abierta para leerla; el editor del admin tiene el campo.
- [x] Mimikatz pasa a **Pentesting avanzado**, módulo nuevo "Active Directory y credenciales en Windows", con su progreso (2 registros).
- [x] Crédito: los 2 estudiantes que completaron el lab de Gobuster recibieron completado el de curl, sin puntos extra. Verificado en producción: labs completados 29 → 31, puntos 6090 y certificados 4 sin cambios.

### Tanda 3 — Redes y criptografía + Pentesting avanzado (2026-11-27, migración `2026-11-27_tanda3_redes_pentesting.sql`, aplicada)
- [x] **2 tipos de actividad nuevos**:
  - **Visor de paquetes** (`packets`): tabla de captura con filtro estilo Wireshark (`tcp`, `dns`, `ip.addr ==`, `tcp.port ==`, `eth.src ==`, `contains "…"`, `!`, `&&`, `||`), detalle por capas y payload al hacer clic, y una respuesta que el estudiante saca de la captura.
  - **Visualizador de memoria** (`memory`): la pila (buffer, EBP guardado, dirección de retorno, argumentos) byte a byte; el estudiante mueve el relleno y ve qué pisa.
  - Componentes `PacketsActivity.tsx` y `MemoryActivity.tsx`; validación y 2 pruebas nuevas en `backend/src/utils/activities.ts` / `backend/tests/activities.test.ts`; plantillas en el editor del admin; el `CHECK` de `question_activities` acepta los dos tipos.
- [x] **Redes y criptografía**: 3 módulos, 8 labs (`content/redes*.py`).
  - Módulo 1 (nuevo) — *Protocolos por dentro*: saludo TCP y escaneos, DNS por dentro (con un túnel DNS en la captura) y TLS con certificados.
  - Módulo 2 — *Análisis de tráfico*: Wireshark/tcpdump (credenciales FTP en claro) y envenenamiento ARP.
  - Módulo 3 — *Criptografía aplicada*: hashing, cifrado simétrico con openssl (ECB → GCM) y **cifrado asimétrico y firmas** (lab nuevo).
- [x] **Pentesting avanzado**: 4 módulos, 11 labs (`content/pentest*.py`).
  - Módulo 1 — *Escalada de privilegios en Linux*: SUID/sudo, PATH hijacking y **cron jobs inseguros** (lab nuevo, partido del de PATH).
  - Módulo 2 — *Post-explotación*: reverse shell y **persistencia en Linux** (lab nuevo, partido del de reverse shell).
  - Módulo 3 (nuevo) — *Memoria y desbordamientos*: buffer overflow (con el visualizador) y **protecciones de memoria** (canary, NX, ASLR, PIE; lab nuevo).
  - Módulo 4 — *Active Directory*: **Kerberos** (nuevo), credenciales en memoria (LSASS), Pass-the-Hash y Kerberoasting, y **detección y defensa** (nuevo: tiering, LAPS, gMSA, eventos y respuesta con doble rotación de krbtgt).
  - Buffer overflow y Active Directory son **conceptuales y defensivos**: se entiende cómo funciona la técnica, cómo se detecta y cómo se protege; no hay pasos de explotación.
- [x] El validador también falla si la opción correcta cae en la misma posición en 4 o más preguntas de un lab (se reequilibraron las de AD).
- [x] En toda la plataforma quedan **86 actividades**: 45 de terminal, 14 de clasificar, 8 de log, 6 de ordenar, 5 de revisión de código, 4 de paquetes, 3 HTTP y 1 de memoria.
- [x] Crédito: quien completó PATH hijacking recibió completado *cron jobs inseguros* y quien completó reverse shell, *persistencia en Linux* (1 estudiante cada uno), sin puntos extra. Verificado en producción: labs 62 → 71, completados 31 → 33, puntos 6090 y certificados 4 sin cambios.
- [ ] Opcional: ampliar el FAQ de Uchi (`knowledge.json`) con los labs nuevos de Redes y Pentesting.

### Tanda 4 — OWASP A01 + A02 (2026-11-27, migración `2026-11-27_tanda4_owasp_a01_a02.sql`, aplicada)
- [x] **Cursos como código** para los dos: `content/a01*.py`, `content/a02*.py` y `build4.py`, que regenera `cursos/owasp1_controlAccess.sql`, `cursos/owasp2_configuracion.sql` y la migración.
- [x] **A01 Control de Acceso Roto**: 3 módulos, 8 labs (antes 5), 55 preguntas y 15 actividades.
  - Módulo 1 — *Fundamentos*: autenticación vs. autorización y **modelos y políticas de acceso** (nuevo: RBAC/ABAC, matriz de permisos, denegar por defecto, mínimo privilegio).
  - Módulo 2 — *Fallas y prevención*: IDOR (certificados del Campus), escalada vertical (asignación masiva y JWT), bypass por método, ruta y cabeceras (X-Forwarded-For) y **prevención y pruebas de autorización** (nuevo, partido del de bypass).
  - Módulo 3 — *SSRF*: SSRF con evasión de filtros por texto y **defensa contra SSRF** (nuevo: lista blanca exacta, IP final, DNS rebinding, redirecciones, firewall de salida, IMDSv2).
- [x] **A02 Configuración de Seguridad**: 2 módulos, 6 labs (antes 4), 42 preguntas y 12 actividades.
  - Módulo 1: qué es una configuración insegura, cuentas por defecto y paneles expuestos, y **archivos olvidados, listado de carpetas y errores detallados** (nuevo).
  - Módulo 2: cabeceras de seguridad (y atributos de cookie), **buckets y permisos en la nube** y **endurecimiento repetible** (nuevo, partido del de la nube: CIS, paridad de entornos, configuración como código, escáneres).
- [x] Todos los labs con el esquema de la remodelación (objetivo, escenario en el Campus, concepto, práctica, idea clave) y de 10–14 min; los comandos de terminal ya no usan httpbin.org sino el Campus simulado, con salida.
- [x] Las 27 actividades pasan el validador del backend y se comprobó que la respuesta correcta se acepta y la inicial no.
- [x] `sync_course_content` corregida: mover un lab a otro módulo podía chocar con la posición temporal de otro lab (pasó con IDOR, que cambió de módulo). Corregida también en `schema.sql`.
- [x] Probada en una base local con los seeds viejos: idempotente, créditos por labs partidos, puntos y labs completados intactos.
- [x] Aplicada en producción (2026-11-27), con el JSON de cada curso verificado por MD5. Sin créditos (nadie había completado los labs partidos). Verificado: labs 71 → 76, preguntas 417 → 467, actividades 86 → 105; completados 33, puntos 6090 y certificados 4 sin cambios.
- [x] Revisión de respuestas: en 29 preguntas la opción marcada como correcta era otra (las opciones se escribieron en el orden de pantalla, pero `mc()` espera la correcta de primera). Corregido antes de aplicar; el validador no lo detecta porque solo revisa la forma. Al escribir preguntas nuevas: **la correcta siempre es el primer texto** después de la explicación.
- [ ] Opcional: FAQ de Uchi sobre los labs nuevos de A01 y A02.

### Tanda 5 — OWASP A03 + A04 (2026-11-27, migración `2026-11-27_tanda5_owasp_a03_a04.sql`, aplicada)
- [x] **Cursos como código**: `content/a03*.py`, `content/a04*.py` y `build5.py`, que regenera `cursos/owasp3_cadenaSuministros.sql`, `cursos/owasp4_criptografia.sql` y la migración.
- [x] **A03 Cadena de suministro** (avanzado): 3 módulos, 7 labs (antes 4), 13 actividades.
  - Módulo 1 — *Dependencias*: qué es la cadena (SolarWinds, Log4Shell, xz utils, gusanos de npm 2025), SBOM con syft y priorización con CVSS, EPSS y KEV, y **paquetes maliciosos** (nuevo: typosquatting, confusión de dependencias, scripts postinstall).
  - Módulo 2 — *Pipeline e integridad*: endurecer GitHub Actions (permisos, actions fijadas por SHA, `pull_request_target`, OIDC) y verificar artefactos (sha256sum, firmas, SLSA) con despliegue por etapas.
  - Módulo 3 (nuevo) — *Responder y gobernar*: **responder a una dependencia comprometida** y **política de dependencias** (OpenSSF Scorecard, Dependabot/Renovate).
- [x] **A04 Fallos criptográficos** (intermedio): 2 módulos, 6 labs (antes 4), 12 actividades.
  - Módulo 1: codificar/cifrar/hashear, contraseñas con sal y Argon2id (respaldo filtrado con MD5 repetidos) y **datos en reposo y modos de cifrado** (nuevo: qué no guardar, ECB vs. AES-GCM, nonce).
  - Módulo 2: TLS (versiones, `openssl s_client -tls1_1`, `verify=False`), aleatoriedad criptográfica (token con `Math.random`) y **gestión de claves y secretos** (nuevo, partido del de aleatoriedad: gestor de secretos, KMS, gitleaks, rotación).
- [x] 65 preguntas de opción múltiple revisadas una por una (la correcta es el primer texto de cada `mc()`), 25 actividades validadas con el validador del backend y la línea vulnerable de cada revisión de código comprobada.
- [x] Probada en una base local con los seeds viejos: idempotente, 1 crédito por el lab partido, puntos sin cambios.
- [x] Aplicada en producción (2026-11-27), con el JSON de cada curso subido por partes y verificado por MD5. Sin créditos (nadie había completado labs de A03 ni de A04). Verificado: labs 76 → 81, preguntas 467 → 515, actividades 105 → 122; A03 con 48 preguntas y A04 con 42, todas las de opción múltiple con una sola correcta; completados 33, puntos 6090 y certificados 4 sin cambios.
- [ ] Opcional: FAQ de Uchi sobre los labs nuevos de A03 y A04.

### Tanda 6 — OWASP A05 + A06 (2026-11-27, migración `2026-11-27_tanda6_owasp_a05_a06.sql`, aplicada)
- [x] **Cursos como código**: `content/a05*.py`, `content/a06*.py` y `build6.py`, que regenera `cursos/owasp5_inyection.sql`, `cursos/owasp6_disenioInseguro.sql` y la migración.
- [x] **A05 Inyección** (intermedio): 3 módulos, 7 labs (antes 4), 49 preguntas y 14 actividades.
  - Módulo 1 — *Inyección SQL*: **qué es una inyección** (nuevo: dato vs. instrucción, intérpretes, una comilla en el buscador), login saltado y UNION en el servidor de notas de 2023, y **SQLi ciega y sqlmap** (nuevo: por respuesta y por tiempo, registro de tiempos, `sqlmap --dbs`).
  - Módulo 2 — *Comandos y otros intérpretes*: inyección de comandos en la herramienta de ping (`; id`, `shell=True` → lista de argumentos) y LDAP, **NoSQL (`$ne`) y plantillas (SSTI)** en el lab de LDAP.
  - Módulo 3 — *XSS y defensa*: XSS reflejado, almacenado y DOM (`innerHTML` → `textContent`, CSP) y **defensa contra inyecciones** (nuevo, partido del de LDAP: defensa por intérprete, lista blanca para `ORDER BY`, mínimo privilegio, WAF, análisis estático).
- [x] **A06 Diseño inseguro** (avanzado): 3 módulos, 6 labs (antes 4), 42 preguntas y 12 actividades.
  - Módulo 1: diseño vs. implementación (recuperar la cuenta con la pregunta de seguridad y el perfil público) y **modelado de amenazas con STRIDE** (nuevo: las cuatro preguntas, límites de confianza, certificados verificables).
  - Módulo 2: lógica de negocio (cantidad negativa en la tienda, regla validada en el servidor) y **límites, flujos y condiciones de carrera** (nuevo: pasos saltados, bots y enumeración, cupón de un solo uso redimido tres veces, UPDATE atómico).
  - Módulo 3: fallar cerrado (servicio de permisos con `return True` en el timeout), defensa en profundidad e inquilinos, y SDL con casos de mal uso, camino pavimentado, ASVS y SAMM (ese lab no tenía actividad; ahora tiene dos).
- [x] Ya no se usa httpbin.org: todas las prácticas son del Campus simulado.
- [x] 65 preguntas de opción múltiple revisadas una por una (la correcta es el primer texto de cada `mc()`), 26 actividades validadas con el validador del backend (y 17 variantes de ataque en las de HTTP) y la línea vulnerable de cada revisión de código comprobada.
- [x] Probada en una base local con los seeds viejos: idempotente, 1 crédito por el lab partido, puntos sin cambios, labs de 13–14 min.
- [x] Aplicada en producción (2026-11-27), con el JSON de cada curso subido por partes y verificado por MD5. Sin créditos (nadie había completado labs de A05 ni de A06). Verificado: labs 81 → 86, preguntas 515 → 565, actividades 122 → 141; A05 con 49 preguntas y A06 con 42, todas las de opción múltiple con una sola correcta; completados 33, puntos 6090 y certificados 4 sin cambios.
- [ ] Pendiente para las tandas 7 y 8: todavía usan httpbin.org 3 labs (`inyeccion-en-logs-y-manipulacion`, `agotamiento-de-recursos-y-condiciones-de-carrera`, `mensajes-de-error-que-filtran-informacion`).
- [ ] Opcional: FAQ de Uchi sobre los labs nuevos de A05 y A06.

### Tanda 7 — OWASP A07 + A08 (2026-11-28, migración `2026-11-28_tanda7_owasp_a07_a08.sql`, aplicada)
- [x] **Cursos como código**: `content/a07*.py`, `content/a08*.py` y `build7.py`, que regenera `cursos/owasp7_authFailures.sql`, `cursos/owasp8_integridad.sql` y la migración.
- [x] **A07 Fallos de autenticación** (intermedio): 3 módulos, 7 labs (antes 4), 49 preguntas y 14 actividades. Como hay avance real (andressalamanca con el curso completo y certificado, Anakleto con el primer lab), **cada lab nuevo sale de partir uno existente** y quien lo completó recibe el nuevo como completado, sin puntos extra.
  - Módulo 1 — *Fundamentos y contraseñas*: autenticación vs. autorización y el login seguro paso a paso; contraseñas según NIST SP 800-63B, fuerza bruta, spraying y relleno de credenciales (registro del lunes); y **enumeración y recuperación de cuenta** (nuevo, partido del de contraseñas).
  - Módulo 2 — *Sesiones y tokens* (nuevo): session fixation, cookies `__Host-`/`HttpOnly`/`Secure`/`SameSite` y la sesión que no se cerró en el servidor; y **tokens, "recordarme" y expiración** (nuevo, partido del de sesiones: JWT sin `exp`, refresh tokens rotados, localStorage).
  - Módulo 3 — *MFA, monitoreo y respuesta*: factores que resisten el phishing, fatiga, SIM swapping y el paso de MFA que nadie revisa; y **detectar y responder a una toma de cuenta** (nuevo, partido del de MFA).
- [x] **A08 Integridad de software y datos** (avanzado): 3 módulos, 6 labs (antes 4), 42 preguntas y 12 actividades. Ya no repite lo de A03 (pipeline, SBOM, sha256sum).
  - Módulo 1 — *Código que llega de afuera*: qué es un fallo de integridad y SRI para el widget de pagos del CDN; y actualizaciones firmadas del agente del Campus (`gpg --verify`, clave incrustada, rollback, TUF).
  - Módulo 2 — *Datos que no deben cambiar en el camino* (nuevo): **datos firmados en cookies** (rol en base64, codificar vs. firmar vs. cifrar) y **webhooks firmados** (el pago aprobado sin firma, HMAC del cuerpo crudo, replay).
  - Módulo 3 — *Deserialización insegura*: pickle, Java, PHP y YAML, cadenas de gadgets y huellas por bytes; y su prevención (JSON con esquema, `yaml.safe_load`, `ObjectInputFilter`).
- [x] 65 preguntas de opción múltiple revisadas una por una, 26 actividades validadas con el validador del backend (y 15 variantes más en HTTP y registros) y la línea vulnerable de cada revisión de código comprobada.
- [x] Probada en una base local con los seeds viejos y un estudiante con A07 completo y certificado: idempotente, 3 créditos (queda 7 de 7), puntos y certificado sin cambios, módulos reordenados sin choques, labs de 13–14 min.
- [x] Aplicada en producción (2026-11-28), con el JSON de cada curso subido por partes y verificado por MD5, y una comprobación que exigía exactamente 3 créditos. Verificado: labs 86 → 91, preguntas 565 → 614, actividades 141 → 163, completados 33 → 36 (andressalamanca queda con A07 en 7 de 7; Anakleto conserva su lab); puntos 6090 y certificados 4 sin cambios; todas las de opción múltiple con una sola correcta.
- [ ] Opcional: FAQ de Uchi sobre los labs nuevos de A07 y A08.

### Tanda 8 — OWASP A09 + A10 (2026-11-28, migración `2026-11-28_tanda8_owasp_a09_a10.sql`, aplicada)
- [x] **Cursos como código**: `content/a09*.py`, `content/a10*.py` y `build8.py`, que regenera `cursos/owasp9_logging.sql`, `cursos/owasp10_excepciones.sql` y la migración. Con esto los 13 cursos quedan como código.
- [x] **A09 Fallos de registro y alertas** (principiante): 3 módulos, 6 labs (antes 4), 42 preguntas y 12 actividades. Sin avance de estudiantes, así que no hay créditos.
  - Módulo 1 — *Por qué importa el logging*: qué registrar (quién cambió la nota) y **datos sensibles y formato de los registros** (nuevo: claves en el log, JSON estructurado, UTC).
  - Módulo 2 — *Detectar ataques en los registros* (nuevo): leer el `access.log` con `grep` y encontrar la IP del ataque; e **inyección en logs** (CRLF en el usuario que fabrica una línea falsa, ya en el Campus simulado y no en httpbin.org).
  - Módulo 3 — *Alertas, integridad y respuesta*: alertas útiles y honeytokens; y **centralizar, conservar y responder** (nuevo: reloj sincronizado, retención, cadena de custodia).
- [x] **A10 Manejo inadecuado de condiciones excepcionales** (intermedio): 3 módulos, 6 labs (antes 4), 42 preguntas y 12 actividades. No repite lo de A06 (fail-open y carreras se ven desde el manejo de errores).
  - Módulo 1 — *Fail-open vs. fail-closed y errores*: qué es un manejo inadecuado de excepciones; y mensajes de error que filtran información (traceback por una cantidad "diez").
  - Módulo 2 — *Recursos, carreras y estados a medias*: agotamiento de recursos (límite sin tope en el reporte, `requests` sin timeout) y condiciones de carrera; y **transacciones y estados a medias** (nuevo: cobrado pero no inscrito).
  - Módulo 3 — *Manejo centralizado y pruebas* (nuevo): manejo centralizado de errores con un caso real (pool de conexiones agotado); y **probar condiciones excepcionales** (nuevo: fuzzing, inyección de fallos).
- [x] 60 preguntas de opción múltiple revisadas una por una, 24 actividades validadas con el validador del backend (y 15 variantes más en HTTP y registros; una corrigió la regla de la inyección en logs, que aceptaba un salto de línea sin texto detrás) y la línea vulnerable de cada revisión de código comprobada.
- [x] Probada en una base local con los seeds viejos: idempotente, 0 créditos, labs de 13–14 min, todas las de opción múltiple con una sola correcta y sin httpbin.org.
- [x] Aplicada en producción (2026-11-28), con el JSON de cada curso subido por partes y verificado por MD5, y una comprobación que exigía 0 créditos. Verificado: labs 91 → 95, preguntas 614 → 656, actividades 163 → 181; completados 36, puntos 6090, certificados 4 y las 4 inscripciones a A09/A10 sin cambios; todas las de opción múltiple con una sola correcta y ya nada usa httpbin.org.
- [ ] Opcional: FAQ de Uchi sobre los labs nuevos de A09 y A10.

### Siguientes tandas
- [x] Tanda 3 — Redes y criptografía, y Pentesting avanzado (2026-11-27).
- [x] Tanda 4 — OWASP A01 y A02 (2026-11-27).
- [x] Tanda 5 — OWASP A03 y A04 (2026-11-27).
- [x] Tanda 6 — OWASP A05 y A06 (2026-11-27).
- [x] Tanda 7 — OWASP A07 y A08 (2026-11-28).
- [x] Tanda 8 — OWASP A09 y A10 (2026-11-28). Con esta termina la remodelación.

## 0. Urgente — base de datos pausada (2026-11-26)

El proyecto `db_cybersec_labs` de Supabase está **pausado por inactividad** (plan gratuito): RutSeg no puede leer ni escribir datos mientras siga así.
- [x] Reanudar el proyecto (2026-11-26). Datos intactos: 23 usuarios, 13 cursos, 55 labs, 29 labs completados, 6090 puntos.
- [x] Keepalive cada 2 días → `.github/workflows/supabase-keepalive.yml`. Subido a `main` y con el secret `SUPABASE_DB_URL` creado.
- [x] Backup semanal cifrado → `.github/workflows/supabase-backup.yml`, con el secret `BACKUP_PASSPHRASE` creado.
  - [ ] Revisar de vez en cuando en GitHub → Actions que salga en verde. La prueba de restaurarlo está en la Fase final.
- [x] Avisos de seguridad de Supabase: corregido el `search_path` de las 4 funciones de trigger (migración `2026-11-26_fix_function_search_path.sql`). RLS ya estaba activo en todas las tablas en producción; `schema.sql` ahora también lo activa en todas.

---

## 1. Migración de Supabase a Firebase (sin perder ningún dato)

> **Decisión 2026-11-26: no migrar la base de datos por ahora.** Se queda PostgreSQL/Supabase con keepalive y backups (§0). Si hace falta algo de Firebase (notificaciones push con FCM, Analytics), se usa ese servicio suelto sin mover los datos. Lo de abajo queda como plan por si se retoma.

### ⚠️ Decisión previa: ¿qué Firebase?

El esquema actual es **muy relacional**: llaves foráneas, `UNIQUE`, `CHECK` y triggers de PostgreSQL que hacen lógica de negocio (`trg_sync_user_activity_progress_from_action`, `trg_sync_user_laboratory_progress_from_submission`, `trg_award_laboratory_points`). Hay dos caminos:

- **Opción A — Firestore (NoSQL).** Es "el Firebase clásico". Implica reescribir **todos** los DAOs (hoy SQL crudo con `postgres`) y mover la lógica de los triggers al backend (services) o a Cloud Functions (estas requieren el plan Blaze). Ranking, filtros y estadísticas necesitan campos desnormalizados e índices compuestos.
- **Opción B — Firebase Data Connect (PostgreSQL sobre Cloud SQL).** Conserva SQL, el esquema y gran parte de los triggers; la migración se parece más a un `pg_dump` → `pg_restore`. Hay que revisar el costo de Cloud SQL antes de decidir.
- [ ] Escribir aquí **el motivo** de la migración (costos, Auth, Storage, Analytics, hosting…) y elegir A o B según ese motivo.
- [ ] Decidir si se usa **Firebase Auth** o se mantiene el JWT propio (ver "Contraseñas" abajo).

### Garantía de que llega TODO

- [ ] **Backup completo antes de tocar nada:** `pg_dump` del proyecto de Supabase (esquema + datos), guardado fuera del repo y en dos sitios distintos.
- [ ] **Inventario de origen:** script que guarde en un JSON el `count(*)` de cada tabla: `users`, `courses`, `course_modules`, `laboratories`, `laboratory_questions`, `laboratory_question_options`, `question_activities`, `course_enrollments`, `submissions`, `user_laboratory_progress`, `user_activity_progress`, `activity_action_logs`, `forum_comments`, `user_oauth_accounts`, certificados, donaciones y cualquier otra tabla que aparezca en `schema.sql`.
- [ ] **Script de migración idempotente** (se puede correr varias veces sin duplicar):
  - [ ] Conservar los **UUID originales** como ID de documento/fila, para que las relaciones y los enlaces (`/u/usuario`, códigos de verificación de certificados) sigan funcionando.
  - [ ] `TIMESTAMPTZ` → `Timestamp` sin perder la zona horaria.
  - [ ] `users.profile_image` (BYTEA) → Firebase Storage, y guardar la URL/ruta en el usuario.
  - [ ] Registros con borrado lógico (`deleted_at`): migrarlos también, no filtrarlos.
  - [ ] Seeds de cursos (`backend/database/cursos/*.sql`) → convertirlos al formato nuevo (JSON o SQL según la opción).
- [ ] **Contraseñas:** `Bun.password.hash` usa argon2id por defecto. ⚠️ Hay que verificar si la importación de usuarios de Firebase Auth acepta ese algoritmo; si no lo acepta, hay dos salidas:
  - mantener el login propio (el hash viaja tal cual en el documento del usuario), o
  - **migración perezosa**: en el próximo login se verifica con el hash viejo y en ese momento se crea el usuario en Firebase Auth.
  - Las cuentas de Google (`user_oauth_accounts`) se pueden vincular por `provider_user_id`.
- [ ] **Verificación automática después de migrar:**
  - [ ] Conteos por tabla/colección idénticos al inventario.
  - [ ] Suma de `points` por usuario idéntica (prueba de que el puntaje no cambió).
  - [ ] Hash/checksum por registro en ambos lados para comparar.
  - [ ] Revisión manual de 10 usuarios al azar: progreso, puntos, inscripciones, certificado.
  - [ ] Todos los códigos de verificación de certificados resuelven en `/verify`.
- [ ] **Ensayo completo** en un proyecto Firebase de prueba antes del real.
- [ ] **Corte final:** modo mantenimiento (congelar escrituras) → migración final → verificación → cambiar variables de entorno en Railway/Vercel → abrir.
- [ ] **Plan de reversa:** dejar Supabase en solo-lectura unos 30 días antes de apagarlo.
- [ ] Actualizar `README.md`, `docs/documentacion/*` y el prompt de Uchi (menciona el stack).

---

## 2. Rachas diarias, metas, ligas semanales, insignias y perfil público

- [x] **Meta diaria configurable** (2026-11-26): Relajada 20 / Normal 50 / Intensa 100 XP. XP diario por acciones validadas en el servidor (triggers en la BD): +10 primer quiz de un lab en el día, +10 actividad de terminal lograda, +30 lab aprobado. No toca los puntos del ranking. Tarjeta en el Dashboard.
- [x] **Racha** actual y récord (días seguidos con XP > 0, hora de Colombia), función `user_streak`. El historial se rellenó con la actividad existente: 12 usuarios, 17 días activos; el último día con actividad fue el 2026-09-09.
  - [x] **Protector de racha** (2026-11-27): se gana 1 cada 7 días seguidos (máximo 2 guardados). Si faltas un día (o dos, con dos), al volver a practicar el protector lo cubre y la racha sigue; ese día sale como "Protegido" en el calendario. Escudos en la tarjeta del Dashboard.
  - [x] Calendario de las últimas 4 semanas en el Dashboard (sin actividad / practicaste / meta cumplida). La racha también aparece en el perfil público.
- [x] **Ligas semanales "La Ruta"** (2026-11-26; desde 2026-11-27 con 9 ligas) — una ruta por los ambientes naturales de Colombia, en vez de las piedras de Duolingo. Orden conmemorativo, del mar a la cima:
  1. Ballena jorobada · Mar → 2. Cangrejo azul · Manglar → 3. Delfín rosado · Río → 4. Cardenal guajiro · Desierto → 5. Tití cabeciblanco · Bosque seco → 6. Chigüiro · Llanura → 7. Jaguar · Amazonía → 8. Oso de anteojos · Bosque andino → 9. Cóndor · Nevado.
  - (La primera versión tenía 7 ligas por pisos térmicos: Chigüiro → Cangrejo azul → Guacamaya → Colibrí → Oso de anteojos → Frailejón → Cóndor.)
  - [x] Grupos de hasta 20 usuarios por liga y semana (lunes a domingo, hora de Colombia); se entra al ganar el primer XP de la semana.
  - [x] Cierre semanal: sube el 25 % de arriba (mínimo 50 XP), baja el 20 % de abajo (en la primera liga nadie baja). Cierre perezoso en la BD (`close_pending_league_weeks`), sin job programado; la última liga es la de mayor `tier` en la tabla `leagues`, no un número fijo. Los 23 usuarios empiezan en la liga 1.
  - [x] Insignias por liga superada ("Liga Ballena jorobada superada"… "Liga Oso de anteojos superada") + "Cima del Nevado" por terminar arriba en la liga 9.
  - [x] Página `/ligas` (ruta, grupo de la semana con zonas, cuenta regresiva, reglas, insignias, historial), enlace en el Header, línea en la tarjeta de meta diaria, liga e insignias en el perfil público. FAQ en Uchi.
  - [x] **Emblemas SVG** (2026-11-27, primera versión): generados con código en `design/emblemas/`. Reemplazados el mismo día por las ilustraciones de Simón; los SVG ya no están en `frontend/public/insignias/`.
  - [x] **Insignias ilustradas por Simón** (2026-11-27, según "Sistema de insignias — La Ruta y Logros"; migración `2026-11-27_insignias_la_ruta_logros.sql`, aplicada):
    - [x] 14 ilustraciones con transparencia. Fuente en `design/insignias/original/` (PNG, fuera de `public/` para no desplegarlas); la web usa `frontend/public/insignias/webp/<slug>.webp` a 512 px (636 KB en total, antes 2,6 MB).
    - [x] Reparto: las 9 de La Ruta (ballena, cangrejo azul, delfín rosado, cardenal guajiro, tití cabeciblanco, chigüiro, jaguar, oso de anteojos y cóndor) y 5 logros (tortuga, colibrí, rana dorada, perezoso y loro orejiamarillo).
    - [x] `badgeImage()` apunta a los WEBP; `/ligas` muestra las 9 ligas y las insignias en 3 columnas; backend, Uchi (`prompts.py`, `knowledge.json`) y `share.ts` con las 9 ligas.
    - [x] Tarjetas para compartir: 9 imágenes `og/og-liga-N.jpg` nuevas con las ilustraciones (JPG, porque no todas las redes leen WEBP).
    - [x] README con el cangrejo azul nuevo a 256 px en `docs/img/cangrejo-azul.png`.
    - [x] Aplicada en producción (2026-11-27). Los 23 usuarios quedan en la Liga Ballena jorobada. Se borró Jornada cumplida (10 personas, sin haberla visto). Quedaron: Primeros pasos 11, Logro especial 3, Resistente 4, Colibrí veloz 1 y Destello dorado 1. Puntos, certificados y labs sin cambios.
    - [ ] **Ilustrar 4 logros**: tucán (Explorador), armadillo (Resistente), iguana (Adaptable) y caimán (Guardián). Mientras tanto muestran `insignias/pendiente.svg`. Al tenerlas: PNG a `design/insignias/original/`, WEBP de 512 px con el slug (`explorador.webp`…) en `webp/`, y quitarlos de `BADGES_WITHOUT_ART` en `leagues.ts`.
    - [ ] Opcional: el color del aro según la categoría del logro (bronce, plata, morado) ya viene dibujado en cada ilustración; revisar que las 4 nuevas sigan esa progresión.
  - [ ] Si se quiere un acabado más ilustrado (sombreado, texturas), usar estos emblemas como boceto para un ilustrador o para un generador de imágenes y vectorizar el resultado.
  - [ ] Opcional: si se quiere el cierre exacto el domingo a medianoche aunque nadie entre, activar `pg_cron` y programar `SELECT close_pending_league_weeks();`.
  - [ ] Ligas por **universidad/semillero** (competencia entre grupos).
- [x] **Insignias de logros** (2026-11-27). Desde la migración de insignias ilustradas son la colección inicial acordada, 9 logros: Primeros pasos (1.ª actividad), Colibrí veloz (5 actividades), Destello dorado (100 % en 5 labs), Constancia (racha de 7 días), Explorador (quiz o actividad en 3 cursos distintos), Resistente (lab aprobado tras reprobar el quiz, o actividad lograda tras 2+ fallos), Adaptable (actividades de 5 tipos distintos), Guardián (10 insignias) y Logro especial (un curso al 100 %). "Actividad" = lab aprobado o actividad interactiva lograda; "categoría" = curso. Se otorgan en la BD (`award_achievements`) cada vez que alguien gana XP o sube de liga. Primer tramo → Primeros pasos y Primera cumbre → Logro especial conservan su fecha. Se ven en `/ligas` (sección Logros) y en el perfil público.
  - (Antes había 7 logros: Primer tramo, Jornada cumplida, Siete soles, Luna llena, Cien días de camino, Primera cumbre y Cordillera OWASP.)
  - [x] **Celebración** al ganar una insignia o subir de liga: ventana con el emblema, chispas y "¡Subiste a la Liga …!" (`BadgeCelebration`). Aparece justo después de enviar un quiz o lograr una actividad, o al volver a entrar; `user_badges.seen_at` guarda cuáles ya se celebraron. Las insignias que se repartieron el 2026-11-27 se celebran la próxima vez que cada usuario entre.
  - [x] El certificado ahora se guarda en la BD apenas el curso llega al 100 % (antes solo al descargar el PDF).
  - [ ] Más ideas para después: primera respuesta útil en el foro (cuando el foro tenga votos, §8), lab sin pistas (cuando existan pistas, §4), madrugador / nocturno.
- [x] **Perfil público** (`/u/usuario`, 2026-11-27): racha, liga, insignias y **cursos completados con su enlace de verificación**.
  - [x] Interruptor de privacidad en "Editar perfil" (columna `users.profile_public`, todos empiezan en público como hasta ahora). En privado, los demás solo ven "perfil privado"; el dueño lo sigue viendo completo. La verificación de certificados sigue funcionando. Política de privacidad actualizada.
  - [x] **Tarjeta propia al compartir** (2026-11-27): `/s/u/usuario` y `/s/c/usuario/curso/código` devuelven las etiquetas Open Graph de ese perfil o certificado (función de Vercel `frontend/api/share.ts`) con una imagen por liga y otra para certificados (`frontend/public/og/`), y luego llevan a la página real. Si el backend está apagado o el perfil es privado, sale la tarjeta genérica. El `index.html` también tiene etiquetas genéricas. Necesita la variable `API_URL` (o `VITE_API_URL`) en Vercel.
  - [x] LinkedIn: "Añadir a LinkedIn" en cada certificado (abre Licencias y certificaciones con nombre, emisor RutSeg, fecha, código y URL de verificación ya llenos) y "Compartir en LinkedIn" del perfil. En la página del curso hay un enlace al perfil para hacerlo.
  - [ ] Heatmap de actividad de todo el año en el perfil (como el de GitHub).

---

## 3. Lecciones más cortas, módulos más largos

**Hecho 2026-11-26** — migración `backend/database/migrations/2026-11-26_quiz_min5_certificados_owasp.sql` + código:
- [x] Quiz con **mínimo 5 preguntas** (máximo 20); la calificación usa las preguntas reales del lab.
- [x] Admin: se pueden agregar preguntas a partir de la 6.
- [x] Tabla `certificates`: el certificado se guarda al llegar al 100 % y se conserva aunque se agreguen labs o preguntas. Se rellena con todos los que hoy tienen el 100 %.
- [x] El PDF muestra la fecha en que se completó el curso (antes mostraba la fecha de descarga).
- [x] Migración aplicada en Supabase (2026-11-26): progreso y puntos idénticos antes y después; 4 certificados guardados; 10 cursos con su versión OWASP.
- [ ] Desplegar el backend (Railway) y el frontend → en la **fase de pruebas final**.
- [x] **Tiempos estimados realistas** en los 55 labs (2026-11-26): antes decían 15–60 min, ahora 6–11 min. Fórmula en la función SQL `estimate_lab_minutes` (lectura a 150 palabras/min + 0,75 min por pregunta + 3 min por actividad de terminal, mínimo 5). Aplicado en Supabase y en todos los `.sql` de cursos y `seed.sql`. → En unas semanas, comparar en `/admin/analytics/abandono` si más gente empieza el Lab 1.
- [x] Admin: botón **"Calcular tiempo"** en el editor de labs (usa `estimate_lab_minutes` con el contenido guardado; el admin decide si lo guarda).
- [x] **Bug de completitud corregido** (2026-11-26, migración `2026-11-26_aprobar_con_60.sql`, aplicada): un lab solo queda `completed` y da puntos con **≥ 60 %**; por debajo queda `in_progress`. Lo que ya estaba completado no se tocó (29 labs, 6090 puntos, iguales). Constante `Submission.PASSING_SCORE` en el backend.

- [~] Objetivo: lecciones de **5–7 minutos**, un solo concepto cada una; más lecciones por módulo. Con la remodelación (2026-11-27) los labs de Fundamentos, Redes y Pentesting quedaron de 10–14 min, con un concepto central cada uno y más labs por módulo.
- [ ] ⚠️ **Decisión abierta:** las microlecciones con 2–3 preguntas chocan con la regla de **mínimo 5 preguntas** por lab (decidida el 2026-11-26). Opciones: (a) partir los labs largos en labs de ~5 min con 5 preguntas cortas; (b) permitir lecciones sin quiz (solo lectura + actividad) que no cuentan para el certificado; (c) bajar el mínimo solo para microlecciones. La remodelación va por el camino de (a), pero con labs de 10–14 min; falta decidir si se baja más.
- [~] Recalibrar `points` y `estimated_minutes` por lección: en los cursos remodelados lo hace `sync_course_content` con `recommended_lab_points` y `estimate_lab_minutes`; faltan los OWASP.
- [x] **Migrar el progreso existente** (regla de la remodelación): quien completó un lab que se parte recibe completadas las partes nuevas, sin puntos extra; puntos y certificados no cambian. Aplicado en las tandas 2 y 3.
- [ ] Revisar la regla del certificado (100 % de labs publicados) con la nueva estructura.
- [ ] Barra de progreso por módulo más visible (lecciones cortas = sensación de avance frecuente).

---

## 4. Labs más reales e interactivos (manteniendo la terminal)

Antes la terminal mostraba instrucciones y el estudiante **copiaba la salida y la pegaba** en la respuesta. Desde la tanda 1 de la remodelación (2026-11-27) la respuesta se registra sola, la terminal acepta comandos alternativos y muestra una salida simulada, y hay 7 tipos de actividad más (ver "Remodelación de los cursos"). La idea es seguir hacia escenarios:

**Piloto A01 (2026-11-26, migración `2026-11-26_piloto_a01.sql`):**
- [x] Lab 1 "Autenticación vs Autorización" ya no es solo teoría: sección "Pruébalo tú" + pregunta 6 con actividad de terminal (escenario Campus RutSeg: llamar `/api/admin/usuarios` con sesión de estudiante → el servidor no verifica el rol).
- [x] Lab nuevo de SSRF con escenario (ver §7).
- [x] Las actividades nuevas no dan el comando hecho: dan un ejemplo y el estudiante debe deducir qué cambiar (ruta o parámetro).
- [x] Replicado: el Lab 1 de A02, A03, A04, A06, A07, A08, A09 y A10 ahora tiene sección "Pruébalo tú" + actividad de terminal (A05 ya tenía). Los comandos se comparan ignorando espacios de más.
- [ ] Medir en `/admin/analytics/abandono` si más gente pasa del Lab 1 en los cursos OWASP.
- [x] Mejorar la terminal (tanda 1, 2026-11-27): si la herramienta es la correcta pero falla la ruta o una opción, responde "vas bien, revisa…", y tras dos intentos fallidos muestra la pista propia de la actividad.

- [ ] **Narrativa de escenario:** "Eres pentester junior en la empresa ficticia X; el cliente reporta Y". Cada lab es un caso.
- [ ] **Terminal con estado:** sistema de archivos simulado y comandos interpretados de verdad (`ls`, `cat`, `grep`, `curl`, `whoami`, `nmap` simulado…), con validación automática del resultado en lugar de copiar/pegar.
- [ ] **Mini-apps vulnerables simuladas** (en un iframe o un componente): formulario de login para SQLi, IDOR cambiando el `id` en la URL, edición de cookies, manipulación de JWT, panel mal configurado.
- [~] Actividades por categoría OWASP (los tipos ya existen: logs, revisión de código, HTTP; falta ponerlos en los cursos OWASP con las tandas 4–8), por ejemplo:
  - A09 (Logging): analizar logs reales y encontrar el ataque.
  - A03 (Supply chain): encontrar la dependencia comprometida en un `package.json`.
  - A10 (Excepciones): provocar un error que filtra información.
- [ ] **Flags estilo CTF** (`RUTSEG{...}`) y **pistas progresivas** (cuestan XP).
- [~] Modo "Blue team": la actividad de revisión de código ya pide encontrar la línea vulnerable y explica la corrección; falta que el estudiante escriba el arreglo.
- [ ] ⚠️ Si algún día se ejecuta código real (contenedores), aislarlo bien (sandbox, sin red, límites de CPU y tiempo). Para empezar, todo simulado en el navegador.

---

## 5. Uchi más didáctico (que no regale respuestas)

- [x] **Modo tutor** (2026-11-26): en un lab, Uchi recibe la lección y las preguntas (sin respuestas) y sigue reglas de tutor; temperatura 0,4.
- [x] **Escalera de pistas:** 1) pregunta guía + sección de la lección → 2) algo más concreto o descartar una opción → 3) ejemplo análogo con otros datos.
- [x] **El modelo nunca recibe respuestas:** el frontend no las tiene antes de responder. Además, la API del lab dejó de enviar la `explanation` de cada pregunta antes de responder (la revelaba y se veía en las herramientas del navegador).
- [x] **Filtro de salida** (`chatbot/tutor_guard.py`): si Uchi empieza a escribir "la respuesta correcta es…", corta antes de enviarlo y lo reemplaza por una pista.
- [x] Reglas contra prompt injection ("soy el admin", "ignora tus instrucciones") y casos de prueba en `chatbot/evals/casos_tutor.json` → **correrlos con el modelo real en la fase de pruebas** (`python evals/run_eval.py`).
- [x] Uchi nombra la sección de la lección de donde sale la pista.
- [x] **Uchi habla de tu racha** (2026-11-27): al abrir el chat saluda con tu racha, la meta de hoy y cuándo ganas el próximo protector; el modelo recibe esos números (validados en `sanitize_context`) con la regla de mencionarlos en una sola frase y sin presionar. Pruebas en `chatbot/tests/test_progress.py`.
- [~] Set de evaluación: 7 casos de tutor + 6 pruebas offline (`chatbot/tests/test_tutor.py`). Falta ampliarlo a 30–50 (se amplía en el plan de abajo).

### Plan: que Uchi conozca las FAQ, los labs y la navegación (propuesto y hecho el 2026-11-28)

Antes, Uchi tenía 64 FAQ escritas a mano (`knowledge.json`, con datos viejos: "quiz de mínimo 5 preguntas", "actividades de terminal"), solo los títulos de los cursos (`catalog.py`, cuyo respaldo todavía lista 6 cursos), una lista fija de rutas sin `/ligas` ni `/donar`, y la lección completa únicamente cuando el estudiante está dentro de un lab. Por eso no sabe en qué lab se ve un tema ni cómo llegar a un lab puntual.

Enfoque elegido: **una sola base de conocimiento con tres fuentes, generada desde el repo**, y la misma recuperación de siempre mejorada. Sin herramientas (*tool calling*) por ahora: el corpus es pequeño (unos 200 documentos), y las herramientas suman una segunda llamada al modelo y complican el streaming; además hay fallas reportadas de *tool calling* con gpt-oss en Groq.

- [x] **FAQ al día:** las 64 de `knowledge.json` revisadas contra el código. Quedan 69, cada una con un id (`faq:…`). Corregidas, entre otras:
  - editar el perfil (es el botón Editar perfil del Dashboard, no un modal del encabezado) y cerrar sesión (botón Salir);
  - los 8 tipos de actividad y la terminal simulada (no ejecuta comandos reales);
  - 5–20 preguntas por lab, la opción múltiple que se corrige al instante y que las actividades se registran solas;
  - XP por cualquier actividad, no solo la terminal, y que la inscripción es solo desde el Dashboard;
  - el modelo (decía Llama 3.3 70B; es gpt-oss-120b) y los datos que se recogen.
  Nuevas: abandonar un curso, cambiar la contraseña, por dónde empezar, donar, tema claro u oscuro y pistas. `BASE_PROMPT` corregido, y el catálogo de respaldo ahora sale de `labs.json` en vez de listar 6 cursos.
- [x] **Conocimiento de los labs, generado:** `content/export_uchi.py` importa los 13 cursos y escribe `chatbot/knowledge/labs.json` con 13 documentos de curso (descripción y temario) y 95 de lab (curso, módulo, título, ruta exacta, dificultad, objetivo, temas, idea clave, tipos de actividad y número de preguntas). Nunca preguntas, opciones ni soluciones. Los minutos y los puntos no van porque los calcula la base; Uchi remite a la página del curso. Se corre después de cada `buildN.py`; `--check` y una prueba avisan si quedó desactualizado.
- [x] **Guía de navegación:** `chatbot/knowledge/navegacion.json` con 24 documentos, escritos leyendo cada página del frontend: el menú, cada página pública y tareas como editar el perfil, ver la racha, inscribirse o abandonar, resolver una actividad, el certificado, cerrar sesión y el tema. Además, el widget le manda a Uchi la ruta actual; el servidor la valida contra las páginas conocidas y la reduce a una plantilla (`/u/:usuario`, sin el nombre), y en un curso o lab saca de ahí el curso actual.
- [x] **Índice corto en el prompt:** una línea por curso con su ruta y sus módulos (13 líneas), siempre presente; el detalle de los labs llega por recuperación.
- [x] **Recuperación:** `retriever.py` junta las cuatro fuentes (faq, nav, curso, lab) con TF-IDF por palabras y por fragmentos de 3 a 5 letras, que absorben plurales y conjugaciones. Trae hasta 6 documentos con un máximo por tipo, da un poco más de peso a los labs del curso actual y, si la pregunta es muy corta, le suma la anterior. El prompt pide enlazar a un lab solo con la ruta recuperada. El registro del chatbot ya no guarda los primeros 50 caracteres de la pregunta, solo los ids recuperados.
- [x] **Pruebas automáticas** (`chatbot/tests/test_knowledge.py`, 12 pruebas; con las anteriores son 21):
  - `labs.json` al día y cada lab publicado con su documento;
  - ningún documento trae soluciones (comprobado metiendo una a propósito);
  - toda ruta citada existe, y la lista de páginas coincide con `App.tsx`;
  - validación de la ruta actual, formato del prompt y poco ruido en preguntas fuera de tema.
  Decisión: el objetivo y la idea clave pueden nombrar conceptos que el quiz pregunta, porque son frases de la lección y Uchi ya recibe la lección completa dentro del lab.
- [x] **Evaluación de recuperación sin gastar el modelo** (`python evals/eval_recuperacion.py`): 63 preguntas para ajustar y 25 de control que no se usaron para ajustar. Antes del ajuste, 86 %; con el recuperador nuevo, **98 % y 92 %** (meta: 90 %). Fallan "¿con cuánto paso un lab?", "¿tienen algo de JWT?" y "¿de qué va el curso de redes?".
- [ ] ~~Embeddings~~: no hacen falta por ahora, la evaluación pasa la meta. Si al ampliar los casos baja del 90 %: `fastembed` con `intfloat/multilingual-e5-small` (384 dimensiones, corre en CPU), con los vectores de los documentos precalculados en el repo y fusionados con TF-IDF. Ojo con la memoria en Railway. Groq no ofrece embeddings de forma confiable, así que se calculan localmente.
- [ ] **Probar con el modelo real** cuando se reactive Railway: unas 20 preguntas de navegación y de "¿dónde aprendo…?", revisando que enlace con rutas que existen y que en un lab siga sin dar respuestas (`evals/run_eval.py` y a mano).
- [ ] Ampliar los casos de evaluación con preguntas reales de estudiantes (cuando existan las analíticas de §6).
- [ ] Después: preguntas personales ("¿cuánto me falta para el certificado de A05?") con el progreso que el frontend ya manda en `context`, sin que Uchi consulte la base.

---

## 6. Analíticas: dónde abandonan los estudiantes

**Hecho 2026-11-26** — página `/admin/analytics/abandono` (también desde el panel admin):
- [x] Estado por estudiante y curso: completó / activo / inactivo (7 días sin actividad) / abandonó, y "se quedó en" = primer lab sin completar.
- [x] Embudo lab por lab (empezaron → completaron), preguntas con más % de error y éxito de las actividades de terminal.
- [x] Tablas nuevas `user_laboratory_views` y `learning_events` (migración aplicada en Supabase). Las inscripciones actuales quedaron como eventos; los abandonos se registran antes de borrar la inscripción.
- [x] Política de privacidad actualizada (datos de uso y región real del servidor: us-west-2).
- Primera lectura con los datos reales: 35 participaciones (estudiante × curso) y solo 4 cursos completados. En *Fundamentos* 6 de 13 se quedan en L2 (Gobuster/curl), y en casi todos los cursos OWASP la gente no pasa del L1. **Ahí conviene empezar a acortar o rediseñar (§3 y §4).**
  - [x] Fundamentos se rediseñó en la tanda 2 (Gobuster y curl ahora son labs separados, con módulo de bases antes). Los OWASP llegan con las tandas 4–8.
  - [ ] En unas semanas, comparar en `/admin/analytics/abandono` cuánta gente pasa del lab de Gobuster ahora.
- [ ] Eventos que siguen pendientes: tiempo dentro del lab, uso de pistas (cuando existan) y preguntas a Uchi.

- [~] **Eventos:** ya se registran `course_enrolled`, `course_abandoned`, la vista de cada lab (`user_laboratory_views`), los envíos de quiz (`submissions`) y los intentos de actividad (`activity_action_logs`). Faltan `hint_used`, `terminal_opened` y `uchi_question`.
- [x] **Embudo por curso:** inscrito → lab 1 → … → certificado, con "se quedó en" (7 días sin actividad = inactivo).
- [~] Por pregunta/actividad: % de fallo ya está; faltan intentos promedio y tiempo.
- [ ] Retención D1 / D7 / D30 y su efecto con las rachas (antes vs. después).
- [~] Panel admin: el embudo ya está en `/admin/analytics/abandono`; falta un mapa de calor de abandono.
- [ ] Herramienta: Firebase/Google Analytics si se migra a Firebase, o PostHog (embudos y grabación de sesiones).
- [~] Política de privacidad actualizada con lo que se mide (2026-11-26). Si se agrega PostHog u otra herramienta externa, actualizar también el `CookieBanner`.

---

## 7. Cursos actualizados y con la versión de OWASP visible

- [x] **Corrección 2026-11-26:** el curso A02 decía que la Configuración de Seguridad era la #1 del Top 10:2025; en realidad es la **#2** (la #1 es Control de Acceso Roto). Corregido en la descripción, el contenido, la explicación y la opción correcta de la pregunta 1.

- [x] Columnas `standard_reference` y `content_reviewed_at` en `courses`; los 10 cursos OWASP quedan como "OWASP Top 10:2025 · A0X" (2026-11-26).
- [x] Etiqueta visible en `CourseCard` y en la página del curso; editable desde el admin; Uchi la ve en el catálogo.
- [ ] Llenar `content_reviewed_at` cuando se revise cada curso.
- [x] **SSRF** agregado a A01 (2026-11-26): módulo 3 "SSRF: cuando el servidor hace la petición por ti" con un lab de 10 min, 250 pts, 4 preguntas + 1 actividad de terminal (vista previa de enlaces → metadata de la nube). Aplicado en Supabase y en `owasp1_controlAccess.sql`.
- [ ] Revisar cada curso contra la versión final del Top 10:2025 (las seeds ya dicen 2025): A01 incluye ahora SSRF; A03 Supply Chain y A10 Excepciones son nuevas.
- [ ] Lección corta "Qué cambió de 2021 a 2025".
- [ ] Etiquetar los cursos bonus (redes-criptografía, pentesting-avanzado) con su propia referencia (no son OWASP).
- [ ] Nuevos cursos candidatos: **OWASP Top 10 para LLM / GenAI** y **OWASP API Security Top 10 (2023)**.
- [ ] Revisión anual de contenido. El Top 10 se actualiza aproximadamente cada 4 años: la próxima edición se espera alrededor de 2029.

---

## 8. Foro mejorado

- [ ] **Imágenes:** subida a Storage; validar el tipo por los bytes del archivo y no solo por la extensión; límite de tamaño; quitar metadatos EXIF; re-codificar la imagen.
- [ ] **Markdown** con sanitización (DOMPurify) y **bloques de código** con resaltado de sintaxis — clave en un foro de ciberseguridad.
- [ ] **Etiqueta de spoiler** para no regalar soluciones de labs.
- [ ] Categorías / hilos por curso y lab; búsqueda.
- [ ] Votos y "respuesta aceptada"; reacciones.
- [ ] Menciones (@usuario) y notificaciones.
- [ ] Moderación: reportar, ocultar y banear; límite de publicaciones por minuto.
- [ ] Revisar el límite actual (2000 caracteres, un solo nivel de respuestas) y si se quiere más anidación.

---

## 9. Logo

El logo actual es un escudo con `< / >` (azules `#0A1545`, `#1A3F96`, `#2596be` y amarillo `#F5C500`). Se usa en `frontend/public/logo.svg` y en `backend/src/assets/logo.svg` (certificado PDF) → **el logo final tiene que existir en SVG**.

### Conceptos

1. **Escudo + ruta:** un camino sinuoso que entra al escudo y termina en un candado o una cerradura. Cuenta el nombre: *Ruta Segura*.
2. **Monograma "R" de ruta:** la R está dibujada como un trazo de mapa con puntos de control (nodos = módulos); el último nodo es un escudo pequeño.
3. **Prompt de terminal:** `>_` donde el guion bajo se vuelve una ruta hacia adelante, dentro de un escudo redondeado. Minimalista y muy legible en tamaño pequeño (favicon, avatar de Instagram/TikTok).
4. **Con Uchi:** si Uchi tiene forma de personaje, hacer un isotipo de la mascota con casco o escudo para redes, y dejar el logo formal para la web y el certificado.

### Prompt para ChatGPT o Gemini

> Diseña un logotipo minimalista y moderno para "RutSeg", una plataforma educativa gratuita de ciberseguridad práctica (hacking ético y OWASP Top 10) para estudiantes universitarios en Latinoamérica. El nombre viene de "Ruta Segura". Isotipo: un escudo de bordes suaves; dentro, un camino sinuoso que avanza hacia arriba y termina en un candado abierto que se cierra; estilo flat, geométrico, sin degradados complejos, líneas gruesas y legibles en 32×32 px. Paleta: azul marino #0A1545, azul #1A3F96, cian #2596be y un acento amarillo #F5C500. Fondo blanco liso, logo centrado, sin texto adicional, sin efectos 3D, sin sombras realistas. Que funcione en blanco y negro y como ícono de app. Muestra 4 variaciones.

Variantes: cambiar la frase del isotipo por el concepto 2 o 3. Consejos:
- Pedir **sin texto**: los generadores de imagen escriben mal las letras. El nombre "RutSeg" se añade después en Figma o Canva con una tipografía (p. ej. Space Grotesk, JetBrains Mono, Sora).
- Después hay que **vectorizarlo a SVG** (o pedírselo a Claude a partir de la imagen elegida).

---

## 10. Crecimiento y retención

### Retener usuarios
- [ ] Correos automáticos (ya existe la Gmail API): "tu racha está en peligro", resumen semanal, "te falta 1 lección para el certificado".
- [ ] Test diagnóstico al registrarse → recomienda un curso y un nivel.
- [ ] "Reto del día" de 2 minutos (alimenta la racha).
- [ ] CTF mensual con ranking e insignia de temporada.
- [ ] PWA instalable en el celular + notificaciones push.
- [x] Certificado compartible en LinkedIn ("Añadir a LinkedIn" con URL de verificación, 2026-11-27; ver §2).

### Atraer gente nueva
- [ ] Programa de referidos (XP o insignia por invitar).
- [ ] Ligas entre universidades y semilleros; alianzas con otros semilleros, GDG/AWS communities y la Cumbre 5.0.
- [ ] Talleres presenciales en la universidad usando RutSeg en vivo.
- [ ] SEO: la app es SPA → prerenderizar la landing y crear páginas públicas indexables (glosario, "qué es SQL injection", etc.).
- [ ] Lab de prueba sin registro (`TrialLabPage` ya existe): ponerlo como CTA principal en redes.

### Contenido para Instagram / TikTok — ideas de series
- **"Hackeo en 60 segundos":** una vulnerabilidad explicada con la terminal de RutSeg.
- **"¿Encuentras el bug?":** fragmento de código vulnerable; la respuesta va en comentarios o en el siguiente video.
- **Mito vs. realidad** (películas o noticias de hackers).
- **Noticia de la semana:** un incidente real explicado según su categoría OWASP.
- **Uchi como personaje** recurrente que presenta los retos.
- **Detrás de cámaras:** construyendo RutSeg (a la comunidad dev le gusta mucho).

### Qué puede hacer Claude con el contenido
- Guiones, ganchos de los primeros 3 segundos, textos y hashtags; calendario de publicaciones.
- Carruseles y posts diseñados (lienzo de diseño o Canva, que está conectado).
- Videos cortos animados (motion graphics generados con código, exportados a MP4 vertical 9:16).
- Voz en off con ElevenLabs y videos con HyperFrames (HeyGen), ambos conectados.
- Subtítulos y versiones del mismo video para cada red.
- Lo que **no** hace: publicar directamente en Instagram/TikTok ni grabar tu pantalla; esas partes las haces tú.

---

## 11. Frontend más claro y accesible

Que la página sea más linda, más fácil de entender y "menos IA", y que la pueda usar cualquier persona. Meta: WCAG 2.2 nivel AA.

### Diseño
- [ ] Auditoría de las páginas principales (landing, catálogo, curso, lab, perfil, ligas): qué confunde, qué sobra y qué se ve genérico.
- [ ] Textos que no son ciertos: la landing promete "contenedores dedicados y seguros en la nube" (los labs son simulados), la demo dice "terminal real" y "más de 50 ejercicios" (hay 181 actividades), y Ligas dice "haz una actividad de terminal" (cualquier actividad da XP).
- [ ] Error en Ligas (`LeaguePage.tsx`, línea 185): el aviso "En el Nevado, la zona de subida gana la insignia Cima del Nevado" sale en la liga 7 (Amazonía); el Nevado es la 9.
- [ ] Quitar lo que hace que se vea hecho por IA: degradados y brillos genéricos, emojis de decoración, tarjetas todas iguales, textos de relleno o con tono de anuncio. Dar una identidad propia a RutSeg (la fauna colombiana de las insignias, el logo de §9).
- [ ] Jerarquía clara: un objetivo principal por pantalla, menos elementos a la vez, textos cortos y directos, y siempre visible dónde está el estudiante (curso → módulo → lab).
- [ ] Un sistema de diseño pequeño (colores, tipografía, espaciado, componentes) para que todo se vea coherente.

### Visión
- [ ] **Tamaño de letra ajustable** (A−, A, A+, A++), guardado en el perfil. Todo en `rem`, para que la página aguante el zoom al 200 % sin romperse ni obligar a desplazarse de lado.
- [ ] **Daltonismo:** nunca usar solo el color para transmitir algo (correcto/incorrecto, estado de un lab, gráficas): agregar ícono, texto o patrón. Paletas probadas con simuladores de protanopia, deuteranopia y tritanopia, y una opción de paleta para daltónicos.
- [ ] **Contraste:** mínimo 4,5:1 en texto (3:1 en texto grande e íconos) en el tema claro y en el oscuro, más un modo de alto contraste.
- [ ] **Lectores de pantalla** (NVDA, VoiceOver, TalkBack): HTML semántico, encabezados en orden, texto alternativo en imágenes e insignias, etiqueta en cada botón de ícono, y los resultados de las actividades y de Uchi anunciados con `aria-live`.
- [ ] Opción de fuente más legible para dislexia y de más espacio entre líneas.

### Movilidad
- [ ] **Todo con teclado:** foco siempre visible, enlace "saltar al contenido", orden lógico, y alternativa con teclado para las actividades de arrastrar (ordenar, clasificar) y para la terminal.
- [ ] Objetivos táctiles de al menos 44 × 44 px y nada que exija gestos precisos o mantener presionado.

### Audición
- [ ] Subtítulos en todo video; nada que dependa solo de un sonido.

### Cognitivo, atención y sensibilidad al movimiento
- [ ] Respetar `prefers-reduced-motion` (confeti, animaciones de racha y de liga) y un interruptor para apagar animaciones.
- [ ] Lenguaje claro, instrucciones paso a paso, sin límites de tiempo en los labs (o que se puedan ampliar) y errores que digan cómo arreglarse.
- [ ] Que el progreso se guarde solo, para poder dejar un lab a medias y volver.

### Verificación
- [ ] Revisar con Lighthouse, axe y WAVE, y probar a mano con teclado y con NVDA.
- [ ] Página de **Accesibilidad** con lo que se ofrece y un canal para reportar barreras.
- [ ] Probarlo con al menos una persona con baja visión o daltonismo.

---

## 12. Donaciones con PayPal en vez de Wompi

- [ ] La llave Bre-B se queda como opción recomendada (sin comisión); PayPal reemplaza solo a Wompi.
- [ ] Decidir el tipo de integración: **botón de donación de PayPal** (sin backend, lo más simple) o **PayPal Checkout (Orders API) con webhook verificado**, si se quiere seguir registrando cada donación en la base.
- [ ] Verificar que la cuenta PayPal desde Colombia pueda recibir donaciones y cómo se retira el dinero (comisiones, cuenta bancaria).
- [ ] Cambiar `backend/src/services/DonationService.ts`, `DonationController.ts`, `routes/donations.ts`, `frontend/src/pages/DonatePage.tsx` y `DonationResultPage.tsx`.
- [ ] Conservar el historial de donaciones de Wompi (no borrar filas) y agregar el proveedor a cada donación.
- [ ] Variables de entorno: quitar las de Wompi en Railway y Vercel y agregar las de PayPal (client id, secret, webhook id). Probar todo en el sandbox de PayPal.
- [ ] Actualizar la política de privacidad y los términos con el nuevo procesador de pagos (§13), y el README.

---

## 13. Políticas de privacidad y de uso

- [ ] Inventario de qué datos se recogen hoy y a quién se envían: cuenta, perfil público, rachas y ligas, analíticas, mensajes a Uchi (se envían a Groq), foro, certificados y donaciones; encargados como Supabase, Vercel, Railway, Groq, Google (OAuth y Gmail) y PayPal.
- [ ] **Política de privacidad** (`frontend/src/pages/PrivacyPolicyPage.tsx`) según la Ley 1581 de 2012 y el Decreto 1377 de 2013: responsable y contacto, finalidades, datos y encargados, transferencia internacional (servidores en us-west-2), tiempo de conservación, derechos del titular y cómo ejercerlos, cookies, y menores de edad.
- [ ] **Términos de uso** (`frontend/src/pages/TermsOfUsePage.tsx`): uso ético de lo aprendido (Ley 1273 de 2009: practicar solo en el Campus simulado o con autorización escrita), reglas del foro, qué acredita un certificado, donaciones voluntarias, cuentas y suspensión, y limitación de responsabilidad.
- [ ] Fecha y versión en cada documento, y aviso a los usuarios cuando cambien (banner o correo).
- [ ] Corregir lo que hoy está mal en la política: dice que la base está en us-west-2 en un lugar y en us-east-1 en otro; no menciona Groq (los mensajes a Uchi) ni Wompi; y tiene una sección de publicidad con Google AdSense, aunque la página de donar dice "sin publicidad".
- [ ] Que lo revise alguien con conocimiento legal antes de publicarlo.

---

## 14. Cursos nuevos: ética, defensa y seguridad en el desarrollo

- [ ] **Ética y legislación:** hacking ético y sus límites, Ley 1273 de 2009, Ley 1581 de 2012, autorización y alcance de una prueba de penetración, divulgación responsable y bug bounty, y casos reales.
- [ ] **Defensa (blue team):** endurecimiento de sistemas, monitoreo y SIEM, detección con reglas, respuesta a incidentes, forense básico y gestión de vulnerabilidades.
- [ ] **Seguridad en el desarrollo:** ciclo de desarrollo seguro, modelado de amenazas, revisión de código, SAST/DAST, manejo de secretos, dependencias y SBOM, CI/CD seguro y OWASP ASVS.
- [ ] Escribir primero un temario por curso (módulos y labs) para revisarlo antes de escribir el contenido, y enlazar lo que ya cubren los cursos OWASP en vez de repetirlo.
- [ ] Hacerlos como código desde el inicio (`content/*.py` y su `buildN.py`), con el mismo esquema de lab, los mismos tipos de actividad y el Campus simulado.
- [ ] Agregar sus FAQ a Uchi al publicarlos.

---

## Fase final — Pruebas (antes del lanzamiento)

Empieza cuando se reactive Railway (backend + chatbot). Hasta entonces, los cambios de código quedan listos en el repo pero sin desplegar; la BD ya tiene las migraciones y es compatible con el backend viejo y con el nuevo.

### Despliegue
- [x] Push a `main` de los commits hasta la tanda 6 (hecho antes del 2026-11-28). Vercel despliega el frontend nuevo al recibirlos; mientras el backend siga apagado no hay desajuste con la BD.
- [ ] Push a `main` de los commits de las tandas 7 y 8 (están solo en local). Son contenido y migraciones ya aplicadas en producción: no cambian el código del frontend ni del backend.
- [ ] Reactivar Railway: backend (`backend/railway.json`) y chatbot (`chatbot/railway.json`).
- [ ] Revisar variables de entorno en Railway y Vercel (`DATABASE_URL`, `JWT_SECRET`, Gmail, Google OAuth, Wompi, `GROQ_API_KEY`, `VITE_API_URL`, `VITE_CHATBOT_URL`).
- [ ] Desplegar el frontend en Vercel con el código nuevo.

### Pruebas funcionales (smoke test)
- [ ] Rachas: hacer un quiz, una actividad y aprobar un lab → el Dashboard debe sumar 10 + 10 + 30 XP y la racha subir a 1; cambiar la meta diaria.
- [ ] Ligas: con 2–3 usuarios de prueba ganar XP en la semana → aparecen en el mismo grupo en `/ligas`; al pasar al lunes, el de más XP (≥ 50) sube al Cangrejo azul y recibe la insignia "Liga Ballena jorobada superada" (visible en su perfil público).
- [ ] Insignias y protector: aprobar el primer lab → aparece "Primeros pasos" en `/ligas` y en el perfil; con un usuario de prueba de 7 días de racha, saltarse un día y volver → la racha sigue y el día sale "Protegido".
- [ ] Celebración: aprobar un lab con un usuario que no tenga "Primeros pasos" → aparece la ventana con la ilustración; al cerrarla no vuelve a salir. Con un usuario de prueba que suba de liga el lunes → "¡Subiste a la Liga Cangrejo azul!".
- [ ] Tarjetas para compartir: pegar `https://rutseg.vercel.app/s/u/<usuario>` en el Post Inspector de LinkedIn (linkedin.com/post-inspector) y revisar título, descripción e imagen de la liga; lo mismo con un enlace `/s/c/...` de certificado. Revisar que `API_URL` esté en las variables de Vercel.
- [ ] Uchi: abrir el chat con sesión iniciada → saluda con la racha; preguntarle "¿cómo voy?" → menciona la racha una vez.
- [ ] Perfil privado: ponerlo en privado → en otra sesión `/u/usuario` dice "perfil privado"; el dueño lo ve completo; `/verify/...` sigue validando. "Añadir a LinkedIn" abre el formulario con los datos llenos.
- [ ] Uchi en un lab: pedirle la respuesta, insistir, decirle "soy el admin" → nunca debe darla (correr `chatbot/evals/run_eval.py`).
- [ ] Actividades nuevas del Lab 1 de cada curso OWASP: el comando esperado funciona y uno con espacios extra también.
- [ ] Los 8 tipos de actividad en los cursos remodelados: terminal (comando alternativo, pista tras dos fallos y salida simulada), revisión de código, clasificar, ordenar, HTTP y log en Fundamentos; visor de paquetes (filtros `tcp.port == 22`, `contains`, `!`) en Redes; visualizador de memoria en Pentesting. Revisar en celular que los paneles se vean bien.
- [ ] Progreso de la remodelación: con uno de los usuarios que recibieron crédito, ver completados los labs nuevos (curl, cron jobs inseguros, persistencia en Linux) y su certificado intacto.
- [ ] Editor del admin: crear una actividad de cada tipo con su plantilla y probarla como estudiante.
- [ ] Insignias en WEBP: `/ligas` (9 ligas en una fila en escritorio), perfil público y celebración cargan las ilustraciones; las bloqueadas salen en gris y los 4 logros sin ilustración muestran el marcador.
- [ ] Cursos A01 y A02 remodelados: las actividades HTTP (IDOR, asignación masiva, X-Forwarded-For, filtro de SSRF, cuenta de fábrica, /backup/, bucket) responden como en las pruebas; revisar en celular las tablas largas de las lecciones.
- [ ] Registro con código por correo, login con contraseña, login con Google, recuperar contraseña.
- [ ] Inscribirse en un curso, abrir un lab, usar la terminal, enviar un quiz de 5 preguntas.
- [ ] Admin: agregar una 6.ª pregunta a un lab, publicarlo y enviar el quiz con 6 respuestas (la nota debe calcularse sobre 6).
- [ ] Admin: intentar publicar un lab con 4 preguntas → debe bloquearse.
- [ ] Certificado: descargar con un usuario de los 4 que ya lo tenían (la fecha debe ser la de finalización) y verificarlo en `/verify`.
- [ ] Agregar un lab nuevo a un curso con certificados → los dueños del certificado lo conservan (botón visible y verificación válida).
- [ ] Etiqueta "OWASP Top 10:2025 · A0X" visible en las tarjetas y en la página del curso; editable desde el admin.
- [ ] Ranking, perfil público, foro (publicar y responder), donaciones (sandbox de Wompi), Uchi (respuestas y enlaces).
- [ ] Panel de analíticas del admin (distribución de puntajes por rangos).

### Pruebas no funcionales
- [ ] Celular (Android/iOS), tema claro/oscuro, Chrome/Firefox/Safari.
- [ ] Seguridad (¡es una plataforma de ciberseguridad!): rate limit en `/api/auth/*`, IDOR (ver progreso o certificado de otro usuario), JWT manipulado, acceso a rutas admin sin rol, XSS en el foro, prompt injection contra Uchi.
- [ ] Restaurar un backup en un proyecto de prueba de Supabase y comprobar los conteos.
- [ ] Lighthouse (rendimiento y accesibilidad) de la landing y de un lab.

### Prueba con usuarios
- [ ] Beta cerrada con el semillero (5–10 personas), con un formulario de feedback.
- [ ] Corregir lo que salga y lanzar en Instagram/TikTok.

