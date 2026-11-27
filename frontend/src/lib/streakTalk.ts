/** Resumen del progreso diario que Uchi usa para hablar de la racha. */
export interface ChatProgress {
  streak: number
  activeToday: boolean
  freezes: number
  freezesPending: number
  /** Días de práctica que faltan para ganar el próximo protector (0 si ya tiene el máximo). */
  nextFreezeIn: number
  todayXp: number
  goal: number
  league: string | null
}

interface DailyResponse {
  goal: number
  today: { xp: number }
  streak: { current: number; activeToday: boolean; freezes: number; freezesPending: number; freezeEvery: number; maxFreezes: number }
  league: { name: string } | null
}

export function toChatProgress(d: DailyResponse): ChatProgress {
  const s = d.streak
  // El protector llega el día en que la racha toque el siguiente múltiplo de 7.
  const remaining = s.freezes >= s.maxFreezes ? 0 : s.freezeEvery - (s.current % s.freezeEvery)
  return {
    streak: s.current,
    activeToday: s.activeToday,
    freezes: s.freezes,
    freezesPending: s.freezesPending,
    nextFreezeIn: remaining,
    todayXp: d.today.xp,
    goal: d.goal,
    league: d.league?.name ?? null,
  }
}

function days(n: number) {
  return `${n} ${n === 1 ? 'día' : 'días'}`
}

/** Saludo corto de Uchi según la racha (se muestra al abrir el chat). */
export function streakGreeting(p: ChatProgress): string {
  if (p.streak === 0) return '¿Arrancamos tu racha hoy? Con enviar un quiz ya cuenta. 🔥'
  if (!p.activeToday && p.freezesPending > 0)
    return `Te perdiste ${p.freezesPending === 1 ? 'un día' : `${p.freezesPending} días`}, pero si practicas hoy tu protector salva tu racha de ${days(p.streak)}. 🛡️`
  if (!p.activeToday) return `Vas ${days(p.streak)} de racha 🔥. Practica hoy para no perderla.`
  const meta = p.todayXp >= p.goal ? '¡ya cumpliste tu meta de hoy!' : `hoy llevas ${p.todayXp}/${p.goal} XP.`
  if (p.nextFreezeIn === 1) return `Vas ${days(p.streak)} de racha 🔥 y ${meta} Si practicas mañana, ganas un protector. 🛡️`
  return `Vas ${days(p.streak)} de racha 🔥 y ${meta}`
}
