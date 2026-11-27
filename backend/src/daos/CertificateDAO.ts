import sql from '../db/index.js'

export interface IssuedCertificate {
  id: string
  userId: string
  courseId: string
  labsCountAtIssue: number
  issuedAt: Date
}

/** Certificados ya emitidos. Una vez emitido, el certificado se conserva aunque
 * después se agreguen laboratorios o preguntas al curso. */
export interface UserCertificateSummary {
  courseId: string
  courseTitle: string
  courseSlug: string
  standardReference: string | null
  issuedAt: Date
}

export class CertificateDAO {
  /** Certificados de un usuario con los datos del curso, del más reciente al más antiguo. */
  static async listByUser(userId: string): Promise<UserCertificateSummary[]> {
    return sql<UserCertificateSummary[]>`
      SELECT c.id AS course_id, c.title AS course_title, c.slug AS course_slug,
             c.standard_reference, ct.issued_at
      FROM certificates ct
      JOIN courses c ON c.id = ct.course_id
      WHERE ct.user_id = ${userId}
      ORDER BY ct.issued_at DESC
    `
  }

  static async find(userId: string, courseId: string): Promise<IssuedCertificate | null> {
    const [row] = await sql<IssuedCertificate[]>`
      SELECT * FROM certificates WHERE user_id = ${userId} AND course_id = ${courseId}
    `
    return row ?? null
  }

  /** Emite el certificado si no existía (idempotente) y devuelve el registro guardado. */
  static async issue(userId: string, courseId: string, labsCount: number): Promise<IssuedCertificate> {
    await sql`
      INSERT INTO certificates (user_id, course_id, labs_count_at_issue)
      VALUES (${userId}, ${courseId}, ${labsCount})
      ON CONFLICT (user_id, course_id) DO NOTHING
    `
    return (await CertificateDAO.find(userId, courseId))!
  }
}
