/** Enlaces de LinkedIn sin SDK ni permisos: solo abren LinkedIn con datos ya llenos. */

/** "Añadir a mi perfil" → sección Licencias y certificaciones, con nombre, emisor,
 * fecha, código y URL de verificación prellenados. */
export function linkedInAddCertificationUrl(opts: {
  name: string
  issuedAt: string
  certUrl: string
  certId: string
}): string {
  const d = new Date(opts.issuedAt)
  const params = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME',
    name: opts.name,
    organizationName: 'RutSeg',
    issueYear: String(d.getFullYear()),
    issueMonth: String(d.getMonth() + 1),
    certUrl: opts.certUrl,
    certId: opts.certId,
  })
  return `https://www.linkedin.com/profile/add?${params}`
}

/** Compartir un enlace en una publicación de LinkedIn. */
export function linkedInShareUrl(url: string): string {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`
}
