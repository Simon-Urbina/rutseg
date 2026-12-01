import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'

interface RankRow {
  rank: number
  id: string
  username: string
  bio: string | null
  points: number
}

/**
 * Los 5 primeros del ranking. Si el servidor no responde o todavía no hay nadie,
 * la sección no se muestra (nada de banners de error en la portada).
 */
export default function TopFiveSection() {
  const [rows, setRows] = useState<RankRow[] | null>(null)

  useEffect(() => {
    let alive = true
    api.get<{ data: RankRow[] }>('/api/ranking?limit=5')
      .then(res => { if (alive) setRows(res.data) })
      .catch(() => { if (alive) setRows([]) })
    return () => { alive = false }
  }, [])

  if (!rows || rows.length === 0) return null

  return (
    <section className="lp-s lp-rank" aria-labelledby="rank-h">
      <div className="lp-wrap">
        <h2 id="rank-h">Quién va adelante</h2>
        <p className="lp-intro">El ranking se actualiza con cada lab aprobado.</p>
        <ol className="lp-board">
          {rows.map(r => (
            <li key={r.id}>
              <Link to={`/u/${r.username}`}>
                <span className="lp-pos" aria-hidden="true">{r.rank}</span>
                <span className="lp-who">
                  <span className="sr-only">Puesto {r.rank}: </span>{r.username}
                  {r.bio && <small>{r.bio}</small>}
                </span>
                <span className="lp-pts">{r.points.toLocaleString('es-CO')} pts</span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
