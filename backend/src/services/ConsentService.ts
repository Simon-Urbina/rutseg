import { ConsentDAO } from '../daos/ConsentDAO.js'
import { AGE_GROUPS, CURRENT_POLICY_VERSION, type AgeGroup } from '../utils/policy.js'
import { BadRequestError, NotFoundError } from '../utils/errors.js'

/** Valida la edad declarada: 18 o más, o de 14 a 17 con autorización del adulto responsable. */
export function parseAge(ageGroup: unknown, guardianAuthorized: unknown, required: boolean): { ageGroup: AgeGroup | null; guardianAuthorized: boolean } {
  if (ageGroup === undefined || ageGroup === null) {
    if (required) throw new BadRequestError('Cuéntanos tu edad: RutSeg es para personas de 14 años o más.')
    return { ageGroup: null, guardianAuthorized: false }
  }
  if (!AGE_GROUPS.includes(ageGroup as AgeGroup))
    throw new BadRequestError('RutSeg es para personas de 14 años o más.')
  if (ageGroup === 'adolescente' && guardianAuthorized !== true)
    throw new BadRequestError('Si tienes entre 14 y 17 años, tu papá, mamá o tutor debe autorizar que uses RutSeg.')
  return { ageGroup: ageGroup as AgeGroup, guardianAuthorized: ageGroup === 'adolescente' }
}

export class ConsentService {
  static async status(userId: string) {
    const row = await ConsentDAO.get(userId)
    if (!row) throw new NotFoundError('Usuario no encontrado.')
    return {
      current: CURRENT_POLICY_VERSION,
      version: row.version,
      acceptedAt: row.acceptedAt,
      ageGroup: row.ageGroup,
      required: row.version !== CURRENT_POLICY_VERSION || row.ageGroup === null,
    }
  }

  static async accept(userId: string, body: { version?: unknown; ageGroup?: unknown; guardianAuthorized?: unknown }) {
    if (body.version !== CURRENT_POLICY_VERSION)
      throw new BadRequestError('La política cambió mientras la leías. Recarga la página y vuelve a aceptarla.')
    const age = parseAge(body.ageGroup, body.guardianAuthorized, true)
    await ConsentDAO.record(userId, { version: CURRENT_POLICY_VERSION, ...age, source: 'aviso' })
    return ConsentService.status(userId)
  }
}
