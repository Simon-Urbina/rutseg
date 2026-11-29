import sql from '../db/index.js'
import type { AgeGroup } from '../utils/policy.js'

export interface ConsentRow {
  version: string | null
  acceptedAt: Date | null
  ageGroup: AgeGroup | null
  guardianAuthorizedAt: Date | null
}

export class ConsentDAO {
  static async get(userId: string): Promise<ConsentRow | null> {
    const [row] = await sql<ConsentRow[]>`
      SELECT privacy_policy_version AS version, privacy_accepted_at AS accepted_at, age_group, guardian_authorized_at
        FROM users WHERE id = ${userId} AND deleted_at IS NULL`
    return row ?? null
  }

  /** Guarda la aceptación en el usuario y en el historial, en una sola transacción. */
  static async record(userId: string, c: { version: string; ageGroup: AgeGroup | null; guardianAuthorized: boolean; source: 'registro' | 'aviso' }) {
    await sql.begin(async tx => {
      await tx`
        UPDATE users SET privacy_policy_version = ${c.version}, privacy_accepted_at = now(),
               age_group = COALESCE(${c.ageGroup}, age_group),
               guardian_authorized_at = CASE WHEN ${c.ageGroup} = 'adolescente' THEN now()
                                             WHEN ${c.ageGroup} = 'adulto' THEN NULL
                                             ELSE guardian_authorized_at END
         WHERE id = ${userId}`
      await tx`
        INSERT INTO policy_acceptances (user_id, version, age_group, guardian_authorized, source)
        VALUES (${userId}, ${c.version}, ${c.ageGroup}, ${c.guardianAuthorized}, ${c.source})`
    })
  }
}
