import PDFDocument from 'pdfkit'
import SVGtoPDF from 'svg-to-pdfkit'
import { readFileSync } from 'fs'
import { CourseDAO } from '../daos/CourseDAO.js'
import { UserDAO } from '../daos/UserDAO.js'
import { CertificateDAO } from '../daos/CertificateDAO.js'
import { NotFoundError, ForbiddenError } from '../utils/errors.js'
import { generateCertificateCode } from '../utils/certificate.js'
import type { CourseWithStats } from '../daos/CourseDAO.js'
import type { TokenPayload } from '../types.js'

// Copia local del logo y del nombre — el backend y el frontend se despliegan como paquetes
// independientes (Railway / Vercel), así que no puede leer frontend/public/ en producción.
// Si el logo cambia, actualizar también src/assets/logo.svg y src/assets/rutseg-blanco.svg.
const ASSETS = `${import.meta.dir}/../assets`
const LOGO_SVG = readFileSync(`${ASSETS}/logo.svg`, 'utf-8')
const WORDMARK_SVG = readFileSync(`${ASSETS}/rutseg-blanco.svg`, 'utf-8')
// Emblemas de La Ruta (PNG de 180 px hechos desde frontend/public/insignias/webp; PDFKit no lee WEBP)
const EMBLEMS = Object.fromEntries(
  ['ballena', 'cardenal', 'jaguar', 'oso', 'condor'].map(n => [n, readFileSync(`${ASSETS}/emblemas/${n}.png`)]),
) as Record<'ballena' | 'cardenal' | 'jaguar' | 'oso' | 'condor', Buffer>
// Las fuentes de la marca (las mismas de las imágenes para compartir, design/og/fuentes)
const FONTS = {
  display: `${ASSETS}/fonts/Syne-ExtraBold.ttf`,
  body: `${ASSETS}/fonts/DMSans-Regular.ttf`,
  mono: `${ASSETS}/fonts/JetBrainsMono-Medium.ttf`,
} as const

// Paleta "Expedición": la del post de Instagram y la portada
const COLORS = {
  night: '#060D1F',
  navy: '#0A1545',
  deep: '#0F2A6B',
  blue: '#1A3F96',
  sky: '#2451C8',
  hill1: '#8FA8DE',
  hill2: '#5B7FD0',
  hill3: '#2E54B4',
  hill4: '#173A8E',
  ground: '#0B1A4A',
  snow: '#F4F7FD',
  gold: '#F5C500',
  text: '#FFFFFF',
  soft: '#C9D6F2',
  muted: '#9FB2E2',
} as const

/** Tamaño de letra más grande (hasta `max`) con el que el texto cabe en `lines` renglones del ancho dado. */
function fitFontSize(doc: PDFKit.PDFDocument, font: string, text: string, width: number, max: number, min: number, lines: number): number {
  doc.font(font)
  for (let size = max; size > min; size -= 1) {
    doc.fontSize(size)
    if (doc.heightOfString(text, { width, lineGap: 0 }) <= size * 1.25 * lines) return size
  }
  return min
}

/** Dibuja el paisaje del post: cielo, sol dorado, cordilleras con nieve y la ruta punteada hasta la cima. */
function drawLandscape(doc: PDFKit.PDFDocument, W: number, H: number) {
  const sky = doc.linearGradient(0, 0, 0, H)
  sky.stop(0, COLORS.night).stop(0.45, COLORS.deep).stop(1, COLORS.sky)
  doc.rect(0, 0, W, H).fill(sky)

  // Líneas suaves del cielo, como en el post
  doc.save().lineWidth(0.6).strokeOpacity(0.09).strokeColor('#FFFFFF')
  for (let i = 0; i < 6; i++) {
    const y = 70 + i * 34
    doc.moveTo(0, y + 18).bezierCurveTo(W * 0.3, y - 10, W * 0.65, y + 30, W, y).stroke()
  }
  doc.restore()

  // Sol detrás de la cima
  const sunX = W - 150, sunY = 372
  const glow = doc.radialGradient(sunX, sunY, 0, sunX, sunY, 210)
  glow.stop(0, COLORS.gold, 0.55).stop(0.45, COLORS.gold, 0.18).stop(1, COLORS.gold, 0)
  doc.circle(sunX, sunY, 210).fill(glow)
  doc.save().fillOpacity(0.85).circle(sunX, sunY + 6, 62).fill('#FBD54A').restore()

  // Cordilleras, de la más lejana (clara) a la más cercana (oscura)
  const ridge = (pts: [number, number][], color: string) => {
    doc.moveTo(0, H)
    pts.forEach(([x, y]) => doc.lineTo(x, y))
    doc.lineTo(W, H).closePath().fill(color)
  }
  ridge([[0, 430], [90, 395], [170, 418], [262, 360], [340, 400], [430, 352], [520, 392], [W - 150, 318], [W - 70, 362], [W, 342]], COLORS.hill1)
  // Nieve en los picos
  const cap = (x: number, y: number, w: number) => doc.polygon([x, y], [x - w, y + w * 0.6], [x - w * 0.35, y + w * 0.45], [x, y + w * 0.62], [x + w * 0.4, y + w * 0.44], [x + w, y + w * 0.6]).fill(COLORS.snow)
  cap(262, 360, 22)
  cap(430, 352, 20)
  cap(W - 150, 318, 30)
  ridge([[0, 470], [120, 440], [235, 462], [360, 420], [470, 452], [585, 418], [700, 446], [W, 425]], COLORS.hill2)
  ridge([[0, 505], [150, 478], [290, 498], [430, 468], [560, 492], [690, 470], [W, 488]], COLORS.hill3)
  ridge([[0, 540], [200, 522], [380, 534], [560, 516], [W, 530]], COLORS.hill4)

  // La ruta: franja translúcida y puntos dorados que suben hasta la cima
  type P = [number, number]
  const segs: [P, P, P, P][] = [
    [[46, 530], [170, 503], [250, 488], [360, 468]],
    [[360, 468], [470, 450], [540, 418], [600, 392]],
    [[600, 392], [630, 378], [625, 345], [W - 150, 322]],
  ]
  const path = () => {
    doc.moveTo(...segs[0][0])
    segs.forEach(([, c1, c2, p]) => doc.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p[0], p[1]))
  }
  doc.save().lineWidth(12).strokeOpacity(0.22).strokeColor(COLORS.gold).lineCap('round')
  path(); doc.stroke(); doc.restore()
  doc.save().lineWidth(3.2).strokeColor(COLORS.gold).lineCap('round').dash(0.1, { space: 9 })
  path(); doc.stroke(); doc.undash(); doc.restore()

  // Los emblemas de La Ruta sobre el camino, del Mar (ballena) al Nevado (cóndor), como en el post
  const at = (seg: number, t: number): P => {
    const [a, b, c, d] = segs[seg]
    const u = 1 - t
    const f = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]
    return [f(0), f(1)]
  }
  const emblem = (name: keyof typeof EMBLEMS, [x, y]: P, size: number) => {
    doc.save().fillOpacity(0.28).circle(x, y + size * 0.08, size * 0.46).fill(COLORS.night).restore()
    doc.image(EMBLEMS[name], x - size / 2, y - size / 2, { width: size, height: size })
  }
  emblem('ballena', at(0, 0), 46)
  emblem('cardenal', at(0, 0.62), 42)
  emblem('jaguar', at(1, 0.05), 44)
  emblem('oso', at(1, 0.78), 46)
  emblem('condor', [W - 150, 290], 64)

  // Suelo oscuro abajo, donde van el código y la nota
  doc.rect(0, H - 58, W, 58).fill(COLORS.ground)
}

export class CertificateService {
  /** Verifica matrícula y completitud del curso. Lanza ForbiddenError si el usuario
   * no puede descargar el certificado todavía (no matriculado o curso incompleto).
   * La primera vez que llega al 100 % el certificado queda guardado (tabla certificates):
   * si después se agregan labs o preguntas al curso, lo conserva. */
  static async getCompletionStatus(
    userId: string,
    courseSlug: string,
  ): Promise<{ course: CourseWithStats; isCompleted: boolean; completedLabsCount: number; labCount: number; issuedAt: Date }> {
    const course = await CourseDAO.findBySlugWithStats(courseSlug, userId)
    if (!course) throw new NotFoundError('Curso no encontrado.')
    if (!course.isEnrolled) throw new ForbiddenError('Debes estar matriculado en este curso.')

    let issued = await CertificateDAO.find(userId, course.id)
    if (!issued) {
      const isCompleted = course.labCount > 0 && course.completedLabsCount === course.labCount
      if (!isCompleted)
        throw new ForbiddenError('Debes completar todos los laboratorios del curso para obtener el certificado.')
      issued = await CertificateDAO.issue(userId, course.id, course.labCount)
    }

    return {
      course,
      isCompleted: true,
      completedLabsCount: course.completedLabsCount,
      labCount: course.labCount,
      issuedAt: issued.issuedAt,
    }
  }

  /** Verificación pública de un certificado. Nunca lanza — un código o curso inválido
   * simplemente resulta en { valid: false }, sin filtrar si el username o el curso existen. */
  static async verify(
    username: string,
    courseSlug: string,
    code: string,
  ): Promise<{ valid: boolean; courseTitle?: string; username?: string }> {
    const user = await UserDAO.findByUsername(username)
    const course = await CourseDAO.findBySlug(courseSlug)
    if (!user || !course) return { valid: false }

    const expectedCode = generateCertificateCode(user.id, course.id)
    if (code.toUpperCase() !== expectedCode) return { valid: false }

    // Válido si ya fue emitido (aunque el curso haya crecido después) o si hoy está al 100 %.
    const issued = await CertificateDAO.find(user.id, course.id)
    if (!issued) {
      const stats = await CourseDAO.findBySlugWithStats(courseSlug, user.id)
      const isCompleted =
        !!stats && stats.isEnrolled && stats.labCount > 0 && stats.completedLabsCount === stats.labCount
      if (!isCompleted) return { valid: false }
    }

    return { valid: true, courseTitle: course.title, username: user.username }
  }

  /** Genera el PDF del certificado (estilo del post de redes: cielo, cordillera y la ruta hasta la cima).
   * No valida completitud — el llamador debe haber pasado por getCompletionStatus() antes. */
  static async generatePdf(user: TokenPayload, course: CourseWithStats, issuedAt: Date = new Date()): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({
        layout: 'landscape', size: 'LETTER', margin: 0,
        info: { Title: `Certificado RutSeg — ${course.title}`, Author: 'RutSeg', Subject: `${user.username} completó ${course.title}` },
      })
      const chunks: Buffer[] = []
      doc.on('data', (chunk: Buffer) => chunks.push(chunk))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)
      doc.registerFont('display', FONTS.display)
      doc.registerFont('body', FONTS.body)
      doc.registerFont('mono', FONTS.mono)

      const W = doc.page.width
      const H = doc.page.height
      const code = generateCertificateCode(user.id, course.id)
      const left = 54
      const textWidth = W - left - 250 // a la derecha queda el sol y la cima

      drawLandscape(doc, W, H)

      // Marca: escudo + nombre Rut/Seg en blanco
      SVGtoPDF(doc, LOGO_SVG, left, 36, { width: 42, height: 42 })
      SVGtoPDF(doc, WORDMARK_SVG, left + 50, 41, { width: 54, height: 32 })

      // Titular
      doc.font('Helvetica-Bold').fontSize(10.5).fillColor(COLORS.gold)
        .text('CERTIFICADO DE FINALIZACIÓN  ·  CIBERSEGURIDAD PRÁCTICA', left, 104, { characterSpacing: 2.2, lineBreak: false })

      doc.font('body').fontSize(13).fillColor(COLORS.soft).text('Se certifica que', left, 134)

      const nameSize = fitFontSize(doc, 'display', user.username, W - left * 2, 44, 24, 1)
      doc.font('display').fontSize(nameSize).fillColor(COLORS.text)
        .text(user.username, left, 152, { width: W - left * 2, lineBreak: false, ellipsis: true })

      const afterName = 152 + nameSize * 1.25 + 4
      doc.font('body').fontSize(13).fillColor(COLORS.soft).text('completó el curso', left, afterName)

      const titleSize = fitFontSize(doc, 'display', course.title, textWidth, 30, 16, 2)
      doc.font('display').fontSize(titleSize).fillColor(COLORS.gold)
        .text(course.title, left, afterName + 22, { width: textWidth, lineGap: 0 })

      // Fecha en que se emitió (completó el curso), no la fecha de descarga.
      const dateStr = new Date(issuedAt).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Bogota' })
      const labs = `${course.labCount} ${course.labCount === 1 ? 'laboratorio' : 'laboratorios'}`
      doc.font('body').fontSize(11.5).fillColor(COLORS.muted)
        .text(`${labs}  ·  Finalizado el ${dateStr}  ·  rutseg.vercel.app`, left, doc.y + 10, { width: textWidth })

      // Abajo, sobre el suelo oscuro: la nota (obligatoria, ver §5 del plan) y el código de verificación
      doc.font('body').fontSize(8.5).fillColor(COLORS.muted)
        .text(
          'Acredita la finalización del contenido del curso en RutSeg, plataforma independiente de laboratorios de ciberseguridad. ' +
          'No constituye una evaluación ni una certificación de competencia profesional.',
          left, H - 47, { width: W - left * 2, align: 'left', lineGap: 1 },
        )
      doc.font('mono').fontSize(8.5).fillColor(COLORS.soft)
        .text(`Código ${code}  ·  Verifícalo en rutseg.vercel.app/verify/${user.username}/${course.slug}/${code}`,
          left, H - 22, { width: W - left * 2, lineBreak: false, ellipsis: true })

      doc.end()
    })
  }
}
