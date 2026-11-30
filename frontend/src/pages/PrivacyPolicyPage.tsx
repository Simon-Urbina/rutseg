import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { POLICY_DATE, POLICY_VERSION } from '../lib/policies'
import ChangeCookieChoice from '../components/ChangeCookieChoice'

const CONTACT = 'jacobitourbinalol@gmail.com'

/** Bloque destacado dentro de una sección (sin colores fijos: hereda el del tema). */
function Box({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl px-5 py-4" style={{ background: 'rgba(26,63,150,0.07)', border: '1px solid rgba(26,63,150,0.16)' }}>
      {title && <p className="font-mono text-[0.6875rem] tracking-[0.14em] uppercase mb-2" style={{ color: '#2596be' }}>// {title}</p>}
      <div className="text-[0.875rem] leading-relaxed space-y-2">{children}</div>
    </div>
  )
}

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="space-y-1.5 pl-1">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[0.875rem]">
          <span className="mt-2 w-1 h-1 rounded-full shrink-0" style={{ background: '#2596be' }} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  )
}

/** Inventario de datos (§13): qué, para qué, quién lo ve y cuánto tiempo se guarda. */
const DATA: { grupo: string; filas: [string, string, string, string][] }[] = [
  {
    grupo: 'Cuenta',
    filas: [
      ['Nombre de usuario', 'Identificarte en RutSeg, el foro, las ligas y el ranking', 'Público', 'Mientras tengas cuenta'],
      ['Correo electrónico', 'Iniciar sesión, verificar la cuenta, recuperar la contraseña y enviarte recordatorios', 'Solo tú y el administrador', 'Mientras tengas cuenta'],
      ['Contraseña', 'Iniciar sesión (solo con el formulario propio). Se guarda cifrada con Argon2id; nadie puede leerla', 'Nadie', 'Mientras tengas cuenta'],
      ['Nombre y correo de Google', 'Crear o vincular tu cuenta si usas "Continuar con Google". No recibimos tu contraseña de Google', 'Solo tú y el administrador', 'Mientras tengas cuenta'],
      ['Rango de edad y autorización', 'Saber si tienes 18 o más, o de 14 a 17 con autorización de tu papá, mamá o tutor', 'Solo el administrador', 'Mientras tengas cuenta'],
      ['Aceptación de esta política', 'Probar que aceptaste: versión, fecha y si fue al registrarte o en el aviso', 'Solo el administrador', 'Mientras tengas cuenta'],
    ],
  },
  {
    grupo: 'Perfil (opcional)',
    filas: [
      ['Biografía y foto de perfil', 'Mostrarlas en tu perfil y en el foro', 'Público, salvo que pongas tu perfil en privado', 'Hasta que las cambies o borres'],
      ['Test de bienvenida', 'Recomendarte por dónde empezar; en conjunto y sin nombres, saber quién usa RutSeg', 'Solo el administrador (conteos)', 'Mientras tengas cuenta'],
      ['Preferencias de accesibilidad', 'Aplicar tu tamaño de letra, colores, sonidos y demás en tus otros equipos', 'Solo tú', 'Hasta que las cambies'],
    ],
  },
  {
    grupo: 'Aprendizaje',
    filas: [
      ['Inscripciones, progreso, puntos y certificados', 'Llevar tu avance, entregar el certificado y su enlace de verificación', 'Tu perfil (si es público) y quien tenga el enlace del certificado', 'Mientras tengas cuenta'],
      ['Respuestas de quizzes, intentos en actividades y comandos en la terminal simulada', 'Calificar, darte pistas y saber qué preguntas cuestan más', 'Solo tú y el administrador', 'Mientras tengas cuenta'],
      ['Labs que abres, cuándo y cuánto tiempo pasas en ellos (solo con la pestaña a la vista), si abres la terminal o ves una pista, si le preguntas algo a Uchi (sin guardar lo que escribes) y retiros de cursos', 'Ver en qué parte de los cursos se detiene la gente y qué ayuda les sirve, para mejorarlos', 'Solo el administrador', 'Mientras tengas cuenta'],
      ['XP por día, racha, ligas, insignias y reto del día', 'Las rachas, las ligas semanales y tu actividad del último año', 'Tu perfil (si es público) y tu grupo de liga', 'Mientras tengas cuenta'],
    ],
  },
  {
    grupo: 'Comunidad',
    filas: [
      ['Comentarios, respuestas e imágenes del foro', 'Publicarlos. Las imágenes se re-codifican y se les quitan los metadatos (como la ubicación GPS)', 'Público', 'Hasta que los borres; si borras tu cuenta, quedan sin tu nombre salvo que pidas borrarlos'],
      ['Votos de "útil" y respuesta aceptada', 'Ordenar el foro y dar XP a quien ayuda', 'El total es público; el autor del comentario recibe un aviso con tu usuario', 'Mientras tengas cuenta'],
      ['Avisos de la campana', 'Contarte quién respondió, te mencionó, aceptó tu respuesta o votó', 'Solo tú', 'Mientras tengas cuenta'],
      ['Reportes y suspensiones del foro', 'Moderar el foro', 'Solo el administrador (quien escribió no ve quién lo reportó)', 'Mientras sean necesarios para moderar'],
      ['Reportes de accesibilidad', 'Arreglar barreras y responderte. Sin sesión, el correo es opcional', 'Solo el administrador', 'Hasta resolverlos; se borran solos un año después'],
    ],
  },
  {
    grupo: 'Comunicaciones y técnicos',
    filas: [
      ['Registro de correos de recordatorio enviados', 'No mandarte dos veces el mismo recordatorio', 'Solo el administrador', 'Mientras tengas cuenta'],
      ['Mensajes a Uchi', 'Responderte. Se envían a Groq y no se guardan en RutSeg (solo queda anotado que hiciste una pregunta y desde qué página, sin el texto); el chat se borra al recargar la página', 'Nadie en RutSeg', 'No se guardan'],
      ['Cookies e identificadores de publicidad de Google (solo si eliges "Aceptar todo")', 'Mostrar anuncios de Google AdSense, que ayudan a sostener RutSeg. A quien tiene entre 14 y 17 años, solo anuncios no personalizados. En el panel de administración no hay anuncios', 'Google; RutSeg no los ve ni le da tus datos', 'Lo que defina Google; puedes borrarlas o cambiar tu elección en cualquier momento'],
      ['Dirección IP', 'Limitar abusos (cuántas peticiones por minuto) y mantener el servicio. No se guarda en la base de datos', 'Nuestros proveedores, en sus registros técnicos', 'Lo que duren esos registros (días)'],
    ],
  },
]

const SECTIONS: { id: string; label: string; title: string; content: React.ReactNode }[] = [
  {
    id: 'responsable',
    label: '01',
    title: 'Quién trata tus datos',
    content: (
      <>
        <p>El responsable del tratamiento de los datos personales de <strong>RutSeg</strong> es:</p>
        <div className="mt-3 space-y-1">
          {[
            { k: 'Nombre', v: 'Simón Jacobo Urbina Martínez' },
            { k: 'Calidad', v: 'Persona natural, desarrollador independiente' },
            { k: 'Domicilio', v: 'Boyacá, Colombia' },
            { k: 'Correo', v: CONTACT },
            { k: 'Sitio web', v: 'https://rutseg.vercel.app' },
          ].map(({ k, v }) => (
            <p key={k} className="font-mono text-[0.8125rem]">
              <span style={{ color: '#2596be' }}>{k}</span>: <span className="[overflow-wrap:anywhere]">{v}</span>
            </p>
          ))}
        </div>
        <p className="mt-3">
          RutSeg es un proyecto educativo gratuito que se sostiene con donaciones voluntarias.
          Esta política explica qué datos guardamos, para qué, con quién los compartimos y cómo ejerces tus derechos, según la{' '}
          <strong>Ley Estatutaria 1581 de 2012</strong> y su reglamento (Decreto 1377 de 2013, hoy en el capítulo 25 del Decreto 1074 de 2015).
        </p>
      </>
    ),
  },
  {
    id: 'datos',
    label: '02',
    title: 'Qué datos tratamos, para qué y por cuánto tiempo',
    content: (
      <>
        <p>
          Solo pedimos lo necesario para que RutSeg funcione. <strong>No pedimos datos sensibles</strong> (salud, origen
          étnico, religión, opiniones políticas, biometría), ni documentos de identidad, ni datos de pago.
        </p>
        <div className="mt-4 space-y-6">
          {DATA.map(({ grupo, filas }) => (
            <div key={grupo}>
              <p className="font-mono text-[0.6875rem] tracking-[0.14em] uppercase mb-2" style={{ color: '#2596be' }}>// {grupo}</p>
              <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid rgba(26,63,150,0.18)' }}>
                <table className="w-full text-[0.8125rem] min-w-[560px]">
                  <caption className="sr-only">Datos de {grupo.toLowerCase()}</caption>
                  <thead>
                    <tr style={{ background: 'rgba(26,63,150,0.08)' }}>
                      {['Dato', 'Para qué', 'Quién lo ve', 'Cuánto tiempo'].map(h => (
                        <th key={h} scope="col" className="text-left font-semibold px-3 py-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map(([dato, para, quien, tiempo]) => (
                      <tr key={dato} style={{ borderTop: '1px solid rgba(26,63,150,0.14)' }}>
                        <th scope="row" className="text-left font-semibold align-top px-3 py-2">{dato}</th>
                        <td className="align-top px-3 py-2">{para}</td>
                        <td className="align-top px-3 py-2">{quien}</td>
                        <td className="align-top px-3 py-2">{tiempo}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: 'finalidad',
    label: '03',
    title: 'Para qué usamos tus datos',
    content: (
      <>
        <p>Usamos tus datos solo para estas finalidades:</p>
        <Bullets items={[
          <><strong>Prestarte el servicio:</strong> tu cuenta, tu progreso, los puntos, las rachas, las ligas, los certificados y el foro.</>,
          <><strong>Seguridad:</strong> verificar tu correo, proteger tu cuenta, recuperar la contraseña y frenar el spam y los abusos.</>,
          <><strong>Comunicarnos contigo:</strong> correos de verificación y de recuperación, y recordatorios de racha y un resumen semanal, que puedes desactivar con el enlace de cada correo o en "Editar perfil". No enviamos publicidad.</>,
          <><strong>Perfil público y ranking:</strong> mostrar tu usuario y puntos en el ranking y en tu liga, y tu perfil en /u/tu-usuario. Puedes poner tu perfil en privado en "Editar perfil".</>,
          <><strong>Moderar el foro</strong> según los <Link to="/terms-of-use" className="underline underline-offset-2">términos de uso</Link>.</>,
          <><strong>Mejorar RutSeg:</strong> analizar el uso en conjunto (por ejemplo, en qué lab se detiene más gente o qué pregunta falla más). Lo hace solo el administrador, dentro de RutSeg.</>,
          <><strong>Accesibilidad:</strong> guardar tus ajustes y atender los reportes de barreras.</>,
        ]} />
        <p className="mt-3">No vendemos, alquilamos ni cedemos tus datos, no se los damos a anunciantes y no los usamos para entrenar modelos de inteligencia artificial. Los anuncios de Google, si los aceptas, funcionan con sus propias cookies, no con tus datos de RutSeg.</p>
      </>
    ),
  },
  {
    id: 'autorizacion',
    label: '04',
    title: 'Tu autorización',
    content: (
      <>
        <p>
          Al crear tu cuenta (con el formulario o con Google) marcas que aceptas esta política y los términos de uso. Esa es tu
          autorización previa, expresa e informada. Guardamos qué versión aceptaste y cuándo, para poder probarlo si nos lo pides.
        </p>
        <p className="mt-3">
          Cuando la política cambie, te mostraremos un aviso al entrar con lo principal que cambió, y te pediremos aceptarla de nuevo
          antes de seguir. Si no la aceptas, puedes cerrar sesión y pedirnos borrar tu cuenta.
        </p>
        <p className="mt-3">
          Puedes <strong>revocar tu autorización</strong> cuando quieras, escribiéndonos. Como RutSeg no funciona sin tratar tus datos,
          revocarla implica borrar tu cuenta.
        </p>
      </>
    ),
  },
  {
    id: 'menores',
    label: '05',
    title: 'Niñas, niños y adolescentes',
    content: (
      <>
        <p>
          RutSeg es para personas de <strong>14 años o más</strong>. Quienes tienen <strong>entre 14 y 17 años</strong> pueden usarlo
          con la autorización de su papá, mamá o tutor, que declaran al registrarse. Tratamos sus datos solo porque RutSeg es un servicio
          educativo que responde a su interés superior, y con el mismo cuidado que exige el artículo 7 de la Ley 1581 de 2012.
        </p>
        <Bullets items={[
          'Pedimos los mismos datos que a todos, sin datos sensibles.',
          'El foro es público: les recomendamos no publicar su nombre completo, colegio, fotos personales ni datos de contacto.',
          'Su papá, mamá o tutor puede ejercer en su nombre todos los derechos de la sección 08, incluido borrar la cuenta.',
        ]} />
        <p className="mt-3">
          Si sabemos que alguien menor de 14 años creó una cuenta, o que un adolescente no tiene la autorización, borraremos la cuenta.
          Si eres papá, mamá o tutor y crees que es el caso, escríbenos.
        </p>
      </>
    ),
  },
  {
    id: 'encargados',
    label: '06',
    title: 'Quién nos ayuda y en qué país están tus datos',
    content: (
      <>
        <p>
          RutSeg funciona sobre servicios de terceros que tratan datos por cuenta nuestra (encargados), con sus propias medidas de seguridad:
        </p>
        <div className="mt-4 space-y-3">
          {[
            { name: 'Supabase', role: 'Base de datos e imágenes del foro', desc: 'Guarda casi todos los datos de la tabla anterior. Servidores de AWS en Oregón, Estados Unidos (us-west-2).', url: 'https://supabase.com/privacy' },
            { name: 'Railway', role: 'Servidor de RutSeg y de Uchi', desc: 'Procesa las peticiones de la página. Servidores en Estados Unidos.', url: 'https://railway.com/legal/privacy' },
            { name: 'Vercel', role: 'Página web y visitas', desc: 'Sirve la página y cuenta las visitas de forma anónima, sin cookies (Web Analytics y Speed Insights). Estados Unidos y red mundial.', url: 'https://vercel.com/legal/privacy-policy' },
            { name: 'Groq', role: 'Modelo de lenguaje de Uchi', desc: 'Recibe lo que le escribes a Uchi, con la parte de la lección que sirve para responderte. Estados Unidos. No escribas datos personales en el chat.', url: 'https://groq.com/privacy-policy' },
            { name: 'Google', role: 'Inicio de sesión, correos y fuentes', desc: 'Google Identity Services verifica tu inicio de sesión con Google; la API de Gmail envía los correos de RutSeg; Google Fonts entrega los tipos de letra de la página, por lo que tu navegador le pide las fuentes a Google y este ve tu dirección IP.', url: 'https://policies.google.com/privacy' },
            { name: 'Google AdSense', role: 'Anuncios (solo si eliges "Aceptar todo")', desc: 'Muestra los anuncios que ayudan a sostener RutSeg y puede usar cookies e identificadores de publicidad en tu navegador. RutSeg no le entrega tus datos de cuenta ni de aprendizaje. A quien tiene entre 14 y 17 años se le piden anuncios no personalizados. Estados Unidos. Puedes ajustar la personalización en adssettings.google.com.', url: 'https://policies.google.com/technologies/ads' },
            { name: 'Wompi', role: 'Donaciones con tarjeta, PSE o Nequi', desc: 'Si donas con Wompi, pagas en su página: RutSeg no recibe ni guarda los datos de tu tarjeta o cuenta. Colombia. Las donaciones con la llave Bre-B se hacen desde tu banco.', url: 'https://wompi.co/politica-de-privacidad/' },
            { name: 'GitHub', role: 'Copias de seguridad y tareas programadas', desc: 'Guarda una copia semanal de la base de datos, cifrada con AES-256, que se borra sola a los 30 días; y ejecuta los recordatorios por correo. Estados Unidos.', url: 'https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement' },
          ].map(({ name, role, desc, url }) => (
            <div key={name} className="rounded-xl p-4" style={{ background: 'rgba(26,63,150,0.06)', border: '1px solid rgba(26,63,150,0.14)' }}>
              <div className="flex items-start justify-between gap-3 flex-wrap mb-1.5">
                <p><span className="font-mono text-[0.8125rem] font-semibold">{name}</span> <span className="text-[0.75rem]">· {role}</span></p>
                <a href={url} target="_blank" rel="noopener noreferrer" className="font-mono text-[0.6875rem] underline underline-offset-2" style={{ color: '#2596be' }}>
                  Su política<span className="sr-only"> de privacidad de {name} (se abre en otra pestaña)</span> ↗
                </a>
              </div>
              <p className="text-[0.8125rem] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <Box title="transferencia internacional">
            <p>
              Tus datos se guardan principalmente en <strong>Estados Unidos</strong>, país que la Superintendencia de Industria y Comercio
              reconoce con un nivel adecuado de protección de datos (Circular Externa 005 de 2017). Además, al aceptar esta política
              autorizas expresamente ese envío, como permite el artículo 26 de la Ley 1581 de 2012. Los encargados solo pueden usar
              tus datos para prestarnos su servicio.
            </p>
          </Box>
        </div>
      </>
    ),
  },
  {
    id: 'conservacion',
    label: '07',
    title: 'Cuánto tiempo guardamos tus datos y cómo se borran',
    content: (
      <>
        <Bullets items={[
          'Guardamos tus datos mientras tengas cuenta y la uses, con los plazos de la tabla de la sección 02.',
          'Los códigos de verificación (15 minutos) y los enlaces para recuperar la contraseña (1 hora) solo viven en la memoria del servidor.',
          <>Si pides borrar tu cuenta, la borramos con todo lo que depende de ella (progreso, puntos, certificados, rachas, avisos, preferencias) en un máximo de <strong>15 días hábiles</strong>. Tus comentarios del foro quedan sin tu nombre, salvo que pidas borrarlos también.</>,
          'Las copias de seguridad cifradas se borran solas a los 30 días, así que tus datos desaparecen de ellas como máximo un mes después.',
          'Podemos conservar lo indispensable para cumplir una obligación legal o atender un reclamo, solo mientras sea necesario.',
        ]} />
      </>
    ),
  },
  {
    id: 'derechos',
    label: '08',
    title: 'Tus derechos y cómo ejercerlos',
    content: (
      <>
        <p>Según el artículo 8 de la Ley 1581 de 2012, puedes:</p>
        <Bullets items={[
          <><strong>Conocer</strong> los datos que tenemos sobre ti y cómo los usamos.</>,
          <><strong>Actualizar y corregir</strong> tus datos. Usuario, correo, biografía y foto los cambias tú mismo en "Editar perfil".</>,
          <><strong>Pedir prueba</strong> de la autorización que nos diste.</>,
          <><strong>Revocar</strong> la autorización y <strong>pedir que borremos</strong> tus datos, cuando no haya un deber legal de conservarlos.</>,
          <><strong>Presentar quejas</strong> ante la Superintendencia de Industria y Comercio (SIC), después de habernos escrito primero.</>,
          <><strong>Acceder gratis</strong> a tus datos.</>,
        ]} />
        <div className="mt-4">
          <Box title="cómo hacerlo">
            <p>
              Escríbenos a <a href={`mailto:${CONTACT}`} className="underline underline-offset-2 [overflow-wrap:anywhere]" style={{ color: '#2596be' }}>{CONTACT}</a>{' '}
              desde el correo de tu cuenta, con tu nombre de usuario y lo que quieres (consultar, corregir, borrar, etc.). Si escribe tu papá,
              mamá o tutor, que lo diga en el mensaje.
            </p>
            <p>
              <strong>Consultas:</strong> respondemos en máximo 10 días hábiles (si no alcanzamos, te avisamos y respondemos en máximo 5 días hábiles más).
              <strong> Reclamos</strong> (corregir, borrar, revocar o un incumplimiento): máximo 15 días hábiles (prorrogables 8 más, avisándote).
              Si al reclamo le falta información, te pedimos completarla en 5 días; si no la recibimos en 2 meses, entendemos que desististe.
            </p>
          </Box>
        </div>
      </>
    ),
  },
  {
    id: 'seguridad',
    label: '09',
    title: 'Cómo protegemos tus datos',
    content: (
      <>
        <Bullets items={[
          'Contraseñas cifradas con Argon2id; nunca se guardan en texto plano.',
          'Toda la comunicación viaja cifrada (HTTPS).',
          'Sesiones con tokens firmados que vencen a los 7 días.',
          'La base de datos no es accesible desde internet sin las credenciales del servidor (seguridad por filas activa en todas las tablas).',
          'Solo el administrador entra al panel de administración.',
          'Las imágenes del foro se revisan por su contenido real y se les quitan los metadatos.',
          'Copias de seguridad semanales cifradas con AES-256.',
        ]} />
        <p className="mt-3">
          Ningún sistema es infalible. Si ocurre un incidente que afecte tus datos, te avisaremos y lo reportaremos a la SIC, como exige la ley.
          Si encuentras una vulnerabilidad, repórtala de forma responsable a{' '}
          <a href={`mailto:${CONTACT}`} className="underline underline-offset-2 [overflow-wrap:anywhere]" style={{ color: '#2596be' }}>{CONTACT}</a>.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    label: '10',
    title: 'Cookies y almacenamiento en tu navegador',
    content: (
      <>
        <p>
          RutSeg <strong>no pone cookies de seguimiento propias</strong>. Guarda en tu navegador (localStorage) solo lo necesario:
        </p>
        <Bullets items={[
          'Tu sesión (el token y tu usuario), para no pedirte la contraseña en cada página.',
          'El tema claro u oscuro, tu elección del aviso de cookies y tus ajustes de accesibilidad.',
          'Las respuestas de un quiz que aún no envías, para que no se pierdan; se borran al enviarlo o a los 14 días.',
        ]} />
        <p className="mt-3">
          Las visitas se cuentan con Vercel Web Analytics, que no usa cookies ni identifica a las personas. Puedes borrar todo esto
          desde la configuración de tu navegador; cerrar sesión borra la sesión.
        </p>
        <p className="mt-3">
          <strong>Anuncios.</strong> Solo si eliges <strong>"Aceptar todo"</strong> en el aviso de cookies, la página carga los anuncios
          de Google AdSense, que pueden usar cookies e identificadores de publicidad de Google. Con <strong>"Solo esenciales"</strong> no se
          cargan anuncios ni cookies de publicidad. A quien tiene entre 14 y 17 años se le muestran solo anuncios no personalizados, y en
          el panel de administración no hay anuncios. Puedes cambiar tu elección cuando quieras:
        </p>
        <ChangeCookieChoice />
      </>
    ),
  },
  {
    id: 'cambios',
    label: '11',
    title: 'Cambios a esta política',
    content: (
      <>
        <p>
          Cada versión lleva su número y fecha al inicio de esta página. Si cambia algo importante, te avisaremos al entrar a RutSeg y te
          pediremos aceptarla de nuevo; el aviso resume lo que cambió.
        </p>
        <p className="mt-3">
          <strong>Versión {POLICY_VERSION} ({POLICY_DATE}):</strong> anuncios de Google AdSense solo si eliges "Aceptar todo" en el aviso de
          cookies (no personalizados de 14 a 17 años, y nunca en el panel de administración), un botón para cambiar esa elección, Google
          AdSense entre los encargados, y en la tabla de datos lo que anotamos de tu aprendizaje para mejorar los cursos: cuánto tiempo
          pasas en cada lab con la pestaña a la vista, si abres la terminal o ves una pista, y si le preguntas algo a Uchi, sin guardar lo
          que le escribes.
        </p>
        <p className="mt-3">
          <strong>Versión 2.0 (29 de noviembre de 2026):</strong> edad mínima de 14 años con autorización para menores de 18, tabla de datos
          con plazos, encargados y país de cada uno, procedimiento y plazos para ejercer tus derechos, y aceptación explícita de cada versión.
        </p>
      </>
    ),
  },
  {
    id: 'vigencia',
    label: '12',
    title: 'Vigencia',
    content: (
      <p>
        Esta política rige desde el {POLICY_DATE}. Las bases de datos de RutSeg se mantendrán mientras el servicio funcione y mientras
        sea necesario para las finalidades descritas.
      </p>
    ),
  },
]

export default function PrivacyPolicyPage() {
  const { theme } = useTheme()
  const isDark = theme === 'dark'
  // Abiertas por defecto: se leen de corrido y se pueden buscar con Ctrl+F
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const toggle = (id: string) => setClosed(prev => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const allOpen = closed.size === 0

  const textPrimary = isDark ? '#C8D5EE' : '#0A1545'
  const textSecondary = isDark ? '#7B9FE8' : '#2451C8'
  const cardBg = isDark ? 'rgba(13,27,70,0.85)' : '#f8faff'
  const cardBorder = isDark ? 'rgba(26,63,150,0.16)' : 'rgba(26,63,150,0.12)'

  return (
    <div style={{ background: isDark ? '#060D1F' : '#EEF3FC', color: textPrimary }}>
      <Header />
      <main id="contenido" tabIndex={-1}>

        {/* ─── HERO ─── */}
        <section
          className="relative overflow-hidden border-b"
          style={{
            borderColor: isDark ? 'rgba(26,63,150,0.12)' : 'rgba(26,63,150,0.10)',
            background: isDark
              ? 'linear-gradient(180deg, #0D1630 0%, #060D1F 100%)'
              : 'linear-gradient(180deg, #E8EEFA 0%, #EEF3FC 100%)',
          }}
        >
          {isDark && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                backgroundImage: `linear-gradient(rgba(26,63,150,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(26,63,150,0.05) 1px, transparent 1px)`,
                backgroundSize: '48px 48px',
                maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
                WebkitMaskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
              }}
            />
          )}

          <div className="relative max-w-4xl mx-auto px-6 lg:px-10 pt-16 pb-20">
            <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-5 animate-fade-up-1" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
              // politica_de_privacidad.md
            </p>
            <h1
              className="font-display mb-4 animate-fade-up-2"
              style={{ fontSize: 'clamp(2.2rem, 4.5vw, 3.4rem)', lineHeight: 1.1, letterSpacing: '-0.01em' }}
            >
              Política de <span style={{ color: isDark ? '#5585E6' : '#1A3F96' }}>Privacidad</span>
            </h1>
            <p className="text-[1rem] font-light max-w-xl mb-8 animate-fade-up-3" style={{ color: textSecondary, lineHeight: 1.65 }}>
              RutSeg se compromete a proteger tus datos personales de acuerdo con la legislación colombiana
              e internacional vigente.
            </p>
            <div className="flex flex-wrap gap-6 animate-fade-up-4">
              {[
                { label: 'Última actualización', value: POLICY_DATE },
                { label: 'Versión', value: POLICY_VERSION },
                { label: 'Jurisdicción', value: 'Colombia — Ley 1581 de 2012' },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="font-mono text-[0.5625rem] tracking-[0.2em] uppercase mb-1" style={{ color: isDark ? '#7290DC' : '#3A5FBB' }}>{label}</p>
                  <p className="font-mono text-[0.8125rem]" style={{ color: textPrimary }}>{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── CONTENT ─── */}
        <div className="max-w-4xl mx-auto px-6 lg:px-10 py-16 lg:py-24">

          {/* Intro note */}
          <div
            className="hud-panel hud-static px-7 py-6 mb-12"
            style={{
              background: isDark ? 'rgba(37,150,190,0.07)' : 'rgba(37,150,190,0.05)',
              '--hud-border': 'rgba(37,150,190,0.35)',
              '--hud-border-hover': 'rgba(37,150,190,0.35)',
            } as React.CSSProperties}
          >
            <p className="font-mono text-[0.625rem] tracking-[0.2em] uppercase mb-2" style={{ color: '#2596be' }}>// resumen ejecutivo</p>
            <p className="text-[0.875rem] leading-relaxed" style={{ color: isDark ? '#93B0F0' : '#1A3F96' }}>
              Guardamos solo lo necesario para que aprendas en RutSeg: tu cuenta, tu progreso y lo que publicas en el foro.
              No pedimos datos sensibles, no vendemos tus datos ni se los damos a anunciantes; los anuncios de Google solo aparecen si aceptas todas las cookies. RutSeg es para personas de
              14 años o más (de 14 a 17, con autorización de su papá, mamá o tutor). Puedes consultar, corregir o borrar
              tus datos escribiéndonos; respondemos en máximo 10 días hábiles.
            </p>
          </div>

          {/* Sections */}
          <div className="flex justify-end mb-3">
            <button type="button" onClick={() => setClosed(allOpen ? new Set(SECTIONS.map(s => s.id)) : new Set())}
              className="font-mono text-[0.75rem] underline underline-offset-2" style={{ color: textSecondary }}>
              {allOpen ? 'Contraer todo' : 'Expandir todo'}
            </button>
          </div>
          <div className="space-y-4">
            {SECTIONS.map(({ id, label, title, content }) => {
              const isOpen = !closed.has(id)
              return (
                <div
                  key={id}
                  className="hud-panel hud-static"
                  style={{
                    background: cardBg,
                    boxShadow: isOpen
                      ? isDark ? '0 8px 40px rgba(0,0,0,0.25)' : '0 8px 32px rgba(10,21,69,0.07)'
                      : 'none',
                    '--hud-border': isOpen ? 'rgba(26,63,150,0.55)' : cardBorder,
                    '--hud-border-hover': isOpen ? 'rgba(26,63,150,0.55)' : cardBorder,
                  } as React.CSSProperties}
                >
                  {/* Header */}
                  <button
                    type="button"
                    id={`sec-${id}`}
                    aria-expanded={isOpen}
                    aria-controls={`sec-${id}-cuerpo`}
                    className="w-full flex items-center gap-5 px-7 py-6 text-left transition-all"
                    onClick={() => toggle(id)}
                    style={{ background: 'transparent' }}
                  >
                    <span
                      className="font-mono text-[0.6875rem] tracking-[0.14em] shrink-0 w-8"
                      style={{ color: isOpen ? (isDark ? '#F5C500' : '#7A6500') : (isDark ? '#7290DC' : '#3A5FBB') }}
                    >
                      {label}
                    </span>
                    <span
                      className="font-display flex-1 min-w-0 text-left transition-colors [overflow-wrap:anywhere]"
                      style={{
                        fontSize: '1.15rem',
                        color: isOpen ? (isDark ? '#EEF3FC' : '#0A1545') : textSecondary,
                      }}
                    >
                      {title}
                    </span>
                    <span
                      aria-hidden="true"
                      className="shrink-0 font-mono text-[1.125rem] transition-transform duration-300"
                      style={{
                        color: isDark ? '#7290DC' : '#3A5FBB',
                        transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                      }}
                    >
                      +
                    </span>
                  </button>

                  {/* Body */}
                  {isOpen && (
                    <div
                      id={`sec-${id}-cuerpo`}
                      role="region"
                      aria-labelledby={`sec-${id}`}
                      className="px-7 pb-8 text-[0.875rem] leading-relaxed space-y-3"
                      style={{ color: isDark ? '#7B9FE8' : '#2451C8', borderTop: `1px solid ${cardBorder}` }}
                    >
                      <div className="pt-6">{content}</div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Bottom note */}
          <div
            className="hud-panel hud-static mt-16 px-7 py-6 text-center"
            style={{
              background: isDark ? 'rgba(13,27,70,0.6)' : '#f0f4ff',
              '--hud-border': cardBorder,
              '--hud-border-hover': cardBorder,
            } as React.CSSProperties}
          >
            <p className="font-mono text-[0.625rem] tracking-[0.22em] uppercase mb-3" style={{ color: isDark ? '#7290DC' : '#1A3F96' }}>
              // marco legal
            </p>
            <p className="text-[0.8125rem] leading-relaxed max-w-xl mx-auto" style={{ color: isDark ? '#8AA6EA' : '#2451C8' }}>
              Esta política sigue la{' '}
              <strong style={{ color: textPrimary }}>Ley Estatutaria 1581 de 2012</strong>, el capítulo 25 del{' '}
              <strong style={{ color: textPrimary }}>Decreto 1074 de 2015</strong> (que recoge el Decreto 1377 de 2013) y la Circular Única
              de la Superintendencia de Industria y Comercio. La autoridad de protección de datos en Colombia es la{' '}
              <a href="https://www.sic.gov.co" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">SIC</a>.
            </p>
          </div>
        </div>

      </main>
      <Footer />
    </div>
  )
}
