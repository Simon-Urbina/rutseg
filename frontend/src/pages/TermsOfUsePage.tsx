import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { POLICY_DATE, POLICY_VERSION } from '../lib/policies'

const CONTACT = 'jacobitourbinalol@gmail.com'

function List({ items, mark = '▸', color = '#2596be' }: { items: React.ReactNode[]; mark?: string; color?: string }) {
  return (
    <ul className="mt-3 space-y-2 list-none">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="font-mono text-[0.6875rem] mt-0.5 shrink-0" style={{ color }} aria-hidden="true">{mark}</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

const SECTIONS: { id: string; label: string; title: string; content: React.ReactNode }[] = [
  {
    id: 'objeto',
    label: '01',
    title: 'Qué es RutSeg y cómo aceptas estos términos',
    content: (
      <>
        <p>
          <strong>RutSeg</strong> es una plataforma gratuita para aprender ciberseguridad con laboratorios simulados, creada y
          administrada por <strong>Simón Jacobo Urbina Martínez</strong>, persona natural en Colombia. Se sostiene con donaciones voluntarias y con anuncios de Google, que solo aparecen si aceptas todas las cookies.
        </p>
        <p className="mt-3">
          Al crear tu cuenta (con el formulario o con "Continuar con Google") aceptas estos términos y la{' '}
          <Link to="/privacy-policy" className="underline underline-offset-2">política de privacidad</Link>. Guardamos qué versión aceptaste.
          Puedes ver los cursos y la demo sin cuenta; para eso también aplican estos términos.
        </p>
      </>
    ),
  },
  {
    id: 'quien',
    label: '02',
    title: 'Quién puede usar RutSeg',
    content: (
      <List items={[
        <>Personas de <strong>14 años o más</strong>. Si tienes entre 14 y 17, necesitas la autorización de tu papá, mamá o tutor, que declaras al registrarte.</>,
        'Una cuenta por persona, con datos verdaderos. No crees cuentas a nombre de otra persona.',
        'Tu contraseña es tuya: no la compartas. Si crees que alguien entró a tu cuenta, cámbiala y avísanos.',
      ]} />
    ),
  },
  {
    id: 'etica',
    label: '03',
    title: 'Uso ético y legal: lo más importante',
    content: (
      <>
        <p>
          En RutSeg aprendes técnicas que también usan los atacantes. Por eso solo puedes practicarlas en el <strong>Campus simulado
          de RutSeg</strong>, en sistemas que sean tuyos, o en sistemas de otros con <strong>autorización por escrito</strong> de su
          dueño que diga qué puedes probar, cómo y hasta cuándo (el alcance). RutSeg no te autoriza a probar sistemas de terceros.
        </p>
        <p className="mt-3">
          En Colombia, la <strong>Ley 1273 de 2009</strong> castiga, entre otros, el acceso abusivo a un sistema informático
          (art. 269A), la interceptación de datos (269C), el daño informático (269D), el uso de software malicioso (269E) y la
          violación de datos personales (269F), con penas de prisión que llegan a 96 meses y multas de hasta 1.000 salarios mínimos.
        </p>
        <p className="mt-3">
          Si encuentras una vulnerabilidad en un sistema real, no la explotes ni la publiques: avísale a su dueño de forma
          responsable (o a colCERT si no sabes a quién). Si es en RutSeg, escríbenos a{' '}
          <a href={`mailto:${CONTACT}`} className="underline underline-offset-2 [overflow-wrap:anywhere]">{CONTACT}</a>{' '}
          y no hagas pruebas que afecten a otras personas o a la disponibilidad del servicio.
        </p>
      </>
    ),
  },
  {
    id: 'prohibido',
    label: '04',
    title: 'Lo que no está permitido',
    content: (
      <List mark="✕" color="#e05c5c" items={[
        'Usar lo aprendido contra sistemas reales sin autorización, o para cualquier actividad ilegal o que haga daño.',
        'Atacar RutSeg o a sus usuarios: entrar a cuentas ajenas, saturar el servicio, saltarse los límites o extraer datos.',
        'Automatizar respuestas, usar cuentas falsas o coordinar votos para inflar puntos, XP o posiciones en las ligas.',
        'Publicar contenido ofensivo, discriminatorio, acosador, sexual o que infrinja derechos de otras personas.',
        'Publicar datos personales (tuyos o de otros), credenciales o información de sistemas reales de terceros, también en imágenes.',
        'Publicar en el foro spam, publicidad o las respuestas de quizzes y actividades sin ocultarlas con ||spoiler||.',
        'Subir imágenes sin una descripción que corresponda a su contenido.',
      ]} />
    ),
  },
  {
    id: 'foro',
    label: '05',
    title: 'El foro',
    content: (
      <>
        <p>
          Lo que publicas en el foro es <strong>público</strong>. Sigues siendo dueño de lo que escribes, y nos das permiso para mostrarlo
          en RutSeg mientras esté publicado.
        </p>
        <List items={[
          'Cualquier persona puede reportar un comentario. Con tres reportes de personas distintas se oculta hasta que el administrador lo revise.',
          'El administrador puede borrar comentarios y suspender la participación en el foro por 1, 7 o 30 días o para siempre, diciendo el motivo. La suspensión no afecta tus cursos ni tu progreso.',
          'Contra el spam: hasta 3 publicaciones por minuto y 30 al día (el primer día de la cuenta, 1 por minuto y 10 al día), y hasta 2 imágenes por comentario.',
          'La respuesta que el autor de un hilo marca como aceptada da 15 XP a quien la escribió, hasta 3 veces al día.',
        ]} />
      </>
    ),
  },
  {
    id: 'certificados',
    label: '06',
    title: 'Certificados, puntos y ligas',
    content: (
      <>
        <p>
          Un <strong>certificado de RutSeg</strong> acredita que completaste todos los laboratorios de un curso en la plataforma, en la
          fecha que indica, y se puede verificar con su enlace público. <strong>No es un título académico</strong> ni una certificación
          profesional, y no está avalado por una universidad ni por OWASP.
        </p>
        <p className="mt-3">
          Los puntos, el XP, las rachas, las ligas y las insignias son para motivarte: no tienen valor en dinero ni se pueden cambiar.
          Si se obtienen haciendo trampa (sección 04), podemos corregirlos o anular el certificado.
        </p>
      </>
    ),
  },
  {
    id: 'uchi',
    label: '07',
    title: 'Uchi, el asistente con inteligencia artificial',
    content: (
      <p>
        Uchi responde con un modelo de lenguaje y puede equivocarse: verifica lo importante en la lección o con otras fuentes. En los
        labs te da pistas en vez de las respuestas. No le escribas datos personales ni contraseñas; tus mensajes se envían a un
        proveedor externo para generar la respuesta (ver la política de privacidad).
      </p>
    ),
  },
  {
    id: 'donaciones',
    label: '08',
    title: 'Donaciones',
    content: (
      <p>
        Donar es voluntario y no da ventajas dentro de RutSeg: todo el contenido es gratis para todos. Los pagos los procesa Wompi o tu
        banco (llave Bre-B); RutSeg no ve los datos de tu tarjeta o cuenta. Como son donaciones, no se reembolsan, salvo un cobro
        por error, que puedes reportarnos. RutSeg no es una entidad sin ánimo de lucro registrada, así que las donaciones no son deducibles de impuestos.
      </p>
    ),
  },
  {
    id: 'propiedad',
    label: '09',
    title: 'Propiedad intelectual',
    content: (
      <>
        <p>
          Los textos, laboratorios, actividades, diseño y código de RutSeg son de sus autores y están protegidos por las normas de
          derechos de autor de Colombia. Puedes usarlos para aprender y enseñar sin fines comerciales, citando a RutSeg; para otros
          usos, pide permiso por escrito.
        </p>
        <p className="mt-3">
          OWASP es una marca de la OWASP Foundation; RutSeg no está afiliado a ella. Las herramientas mencionadas en los labs (Nmap,
          Gobuster, Nikto, sqlmap y otras) son de sus autores y tienen sus propias licencias.
        </p>
      </>
    ),
  },
  {
    id: 'cuentas',
    label: '10',
    title: 'Suspensión y cierre de cuentas',
    content: (
      <>
        <p>
          Si se incumplen estos términos, podemos suspender o borrar la cuenta, avisando el motivo cuando sea posible. Antes de borrar
          una cuenta por un incumplimiento que no sea grave, preferimos suspender o advertir.
        </p>
        <p className="mt-3">
          Puedes cerrar tu cuenta cuando quieras escribiéndonos desde el correo de tu cuenta; la borramos como explica la política de privacidad.
        </p>
      </>
    ),
  },
  {
    id: 'responsabilidad',
    label: '11',
    title: 'Disponibilidad y responsabilidad',
    content: (
      <>
        <p>
          RutSeg es un proyecto gratuito que se ofrece <strong>tal como está</strong>: hacemos lo posible para que funcione y su
          contenido sea correcto, pero puede tener errores, interrupciones o cambios, y algunos cursos pueden actualizarse o retirarse.
        </p>
        <p className="mt-3">
          Cada persona responde por lo que hace con lo que aprende. En la medida en que la ley lo permita, RutSeg no responde por daños
          causados por el uso indebido de las técnicas enseñadas, ni por interrupciones del servicio. Nada de esto limita los derechos
          que la ley te reconoce y que no se pueden renunciar.
        </p>
      </>
    ),
  },
  {
    id: 'cambios',
    label: '12',
    title: 'Cambios, ley aplicable y contacto',
    content: (
      <>
        <p>
          Estos términos llevan versión y fecha. Si cambian de forma importante, te avisaremos al entrar y te pediremos aceptarlos de
          nuevo antes de seguir; si no estás de acuerdo, puedes cerrar tu cuenta.
        </p>
        <p className="mt-3">
          Se rigen por las leyes de la República de Colombia. Si surge un desacuerdo, primero escríbenos para buscar una solución.
        </p>
        <p className="mt-3 font-mono text-[0.8125rem]">
          <span style={{ color: '#2596be' }}>Correo</span>:{' '}
          <a href={`mailto:${CONTACT}`} className="underline underline-offset-2 [overflow-wrap:anywhere]">{CONTACT}</a>
        </p>
      </>
    ),
  },
]

export default function TermsOfUsePage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <div style={{ background: isDark ? '#060D1F' : '#EEF3FC' }}>
      <Header />
      <main id="contenido" tabIndex={-1}>

        {/* Hero */}
        <div
          className="relative border-b overflow-hidden"
          style={{
            borderColor: isDark ? 'rgba(26,63,150,0.12)' : 'rgba(26,63,150,0.10)',
            background: isDark
              ? 'linear-gradient(160deg, #0D1630 0%, #060D1F 100%)'
              : 'linear-gradient(160deg, #E8EEFA 0%, #EEF3FC 100%)',
          }}
        >
          <div
            className="absolute pointer-events-none"
            style={{
              top: '-40%', right: '-5%',
              width: '420px', height: '420px',
              borderRadius: '50%',
              background: isDark
                ? 'radial-gradient(circle, rgba(26,63,150,0.18) 0%, transparent 60%)'
                : 'radial-gradient(circle, rgba(26,63,150,0.07) 0%, transparent 60%)',
            }}
          />
          <div className="relative max-w-4xl mx-auto px-6 lg:px-10 py-16">
            <p
              className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-4"
              style={{ color: isDark ? '#7290DC' : '#1A3F96' }}
            >
              // legal
            </p>
            <h1
              className="font-display mb-4"
              style={{
                fontSize: 'clamp(2rem, 4vw, 3rem)',
                lineHeight: 1.1,
                color: isDark ? '#C8D5EE' : '#0A1545',
              }}
            >
              Términos de <span style={{ color: isDark ? '#5585E6' : '#1A3F96' }}>Uso</span>
            </h1>
            <p style={{ color: isDark ? '#8AA6EA' : '#2451C8', maxWidth: '520px', lineHeight: 1.65 }}>
              Al usar RutSeg aceptas estos términos. Léelos con atención antes de registrarte.
            </p>
            <p
              className="font-mono text-[0.6875rem] mt-6"
              style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}
            >
              Versión {POLICY_VERSION} · Última actualización: {POLICY_DATE}
            </p>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-16 space-y-10">
          {SECTIONS.map(({ id, label, title, content }) => (
            <section
              key={id}
              id={id}
              className="hud-panel hud-static p-8"
              style={{
                background: isDark ? 'rgba(13,27,70,0.60)' : '#f8faff',
                '--hud-border': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
                '--hud-border-hover': isDark ? 'rgba(26,63,150,0.30)' : 'rgba(26,63,150,0.22)',
              } as React.CSSProperties}
            >
              <div className="flex items-start gap-5 mb-5">
                <span
                  className="font-mono text-[0.6875rem] tracking-[0.18em] shrink-0 mt-1"
                  style={{ color: '#2596be' }}
                >
                  {label}
                </span>
                <h2
                  className="font-display min-w-0 [overflow-wrap:anywhere]"
                  style={{
                    fontSize: '1.25rem',
                    color: isDark ? '#C8D5EE' : '#0A1545',
                  }}
                >
                  {title}
                </h2>
              </div>
              <div
                className="text-[0.9375rem] leading-relaxed space-y-3"
                style={{ color: isDark ? '#8BAAD8' : '#1E2A4A' }}
              >
                {content}
              </div>
            </section>
          ))}
        </div>

      </main>
      <Footer />
    </div>
  )
}
