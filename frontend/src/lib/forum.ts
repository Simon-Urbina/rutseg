/** Motivos para reportar un comentario del foro (los mismos que acepta el backend). */
export const REPORT_REASONS: { id: string; label: string }[] = [
  { id: 'spam', label: 'Spam o publicidad' },
  { id: 'ofensivo', label: 'Ofensivo, acoso o discriminación' },
  { id: 'spoiler', label: 'Da la respuesta de un quiz o actividad' },
  { id: 'fuera_de_tema', label: 'No tiene que ver con RutSeg o la ciberseguridad' },
  { id: 'otro', label: 'Otro motivo' },
]

export const reasonLabel = (id: string) => REPORT_REASONS.find(r => r.id === id)?.label ?? id
