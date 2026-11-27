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
export class CertificateDAO {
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
