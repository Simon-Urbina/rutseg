import { Link } from 'react-router-dom'
import { labState } from '../student/outline'
import type { CourseModuleRow } from '../student/useCourseOutline'
import { StateIcon } from '../student/ui'

/** Índice del curso al lado del lab (en PC): en qué módulo y lab vas, con el estado de cada uno. */
export default function LabOutline({ courseSlug, courseTitle, modules, moduleSlug, labSlug, enrolled }: {
  courseSlug: string; courseTitle: string; modules: CourseModuleRow[]; moduleSlug: string; labSlug: string; enrolled: boolean
}) {
  return (
    <nav className="lab-outline" aria-label={`Labs de ${courseTitle}`}>
      <p className="lab-outline-course"><Link to={`/courses/${courseSlug}`}>{courseTitle}</Link></p>
      {modules.map(m => (
        <div key={m.id}>
          <p className="lab-outline-module">Módulo {m.position}. {m.title}</p>
          <ol>
            {m.labs.map(l => {
              const current = m.slug === moduleSlug && l.slug === labSlug
              return (
                <li key={l.id}>
                  <Link to={`/courses/${courseSlug}/${m.slug}/${l.slug}`} aria-current={current ? 'page' : undefined}>
                    <StateIcon state={labState(l, enrolled)} />
                    <span>{l.title}</span>
                  </Link>
                </li>
              )
            })}
          </ol>
        </div>
      ))}
    </nav>
  )
}
