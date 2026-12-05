/**
 * Pruebas de los ayudantes de las páginas de estudiante: catálogo (/cursos), índice del curso y lab.
 * Ejecutar desde frontend/:  node --experimental-strip-types tests/studentPages.test.ts
 */
import assert from 'node:assert/strict'
import { courseState, groupCatalog, filterCatalog, newLabsSinceCertificate, newLabsText, type CatalogCourse } from '../src/pages/student/catalog.ts'
import { splitAtPractice } from '../src/pages/student/practice.ts'
import { labState, nextLab, neighbours, type OutlineModule } from '../src/pages/student/outline.ts'

let passed = 0
const test = (name: string, fn: () => void) => { fn(); passed++; console.log('ok', name) }

const course = (slug: string, extra: Partial<CatalogCourse> = {}): CatalogCourse => ({
  id: slug, slug, title: slug, description: null, difficulty: 'intermedio', moduleCount: 2, labCount: 6, totalPoints: 1000,
  isEnrolled: false, ...extra,
})

test('el estado de un curso sale de la inscripción y el avance', () => {
  assert.equal(courseState(course('a')), 'new')
  assert.equal(courseState(course('a', { isEnrolled: true })), 'enrolled')
  assert.equal(courseState(course('a', { isEnrolled: true, completedLabsCount: 2 })), 'doing')
  assert.equal(courseState(course('a', { isEnrolled: true, completedLabsCount: 6 })), 'done')
  assert.equal(courseState(course('a', { isEnrolled: true, completedLabsCount: 1, hasCertificate: true })), 'done')
  assert.equal(courseState(course('a', { isEnrolled: true, labCount: 0, completedLabsCount: 0 })), 'enrolled')
})

test('con certificado y labs agregados después, se cuentan los labs nuevos en vez de solo "Terminado"', () => {
  assert.equal(newLabsSinceCertificate(course('a', { isEnrolled: true, completedLabsCount: 1, hasCertificate: true })), 5)
  assert.equal(newLabsSinceCertificate(course('a', { isEnrolled: true, completedLabsCount: 6, hasCertificate: true })), 0)
  assert.equal(newLabsSinceCertificate(course('a', { isEnrolled: true, completedLabsCount: 6 })), 0)
  assert.equal(newLabsText(1), '1 lab nuevo')
  assert.equal(newLabsText(5), '5 labs nuevos')
})

test('el catálogo sigue el orden de la ruta y lo que no está en ella va en "Más cursos"', () => {
  const groups = groupCatalog([
    course('pentesting-avanzado'), course('owasp-a02-configuracion'), course('curso-nuevo'),
    course('fundamentos-ciberseguridad'), course('owasp-a01-control-acceso'),
  ])
  assert.deepEqual(groups.map(g => g.id), ['base', 'owasp', 'cima', 'mas'])
  assert.deepEqual(groups[1].courses.map(c => c.slug), ['owasp-a01-control-acceso', 'owasp-a02-configuracion'])
  assert.deepEqual(groups[3].courses.map(c => c.slug), ['curso-nuevo'])
  assert.equal(groups[3].title, 'Más cursos')
})

test('los tramos vacíos no aparecen', () => {
  assert.deepEqual(groupCatalog([course('owasp-a05-inyeccion')]).map(g => g.id), ['owasp'])
  assert.deepEqual(groupCatalog([]), [])
})

test('buscar no distingue tildes ni mayúsculas y el nivel filtra', () => {
  const list = [course('a', { title: 'Inyección', difficulty: 'intermedio' }), course('b', { title: 'Criptografía', description: 'cifrado AES', difficulty: 'avanzado' })]
  assert.deepEqual(filterCatalog(list, 'INYECCION', null).map(c => c.slug), ['a'])
  assert.deepEqual(filterCatalog(list, 'aes', null).map(c => c.slug), ['b'])
  assert.deepEqual(filterCatalog(list, '', 'avanzado').map(c => c.slug), ['b'])
  assert.deepEqual(filterCatalog(list, '  ', null).map(c => c.slug), ['a', 'b'])
})

test('el lab se parte en la sección "Pruébalo tú"', () => {
  const md = '## Objetivo\n\nTexto.\n\n## 🧪 Pruébalo tú\n\n1. Haz esto.\n\n## Idea clave\n\nCierre.\n'
  const s = splitAtPractice(md)
  assert.equal(s.before, '## Objetivo\n\nTexto.\n\n')
  assert.equal(s.practice, '## 🧪 Pruébalo tú\n\n1. Haz esto.\n\n')
  assert.equal(s.after, '## Idea clave\n\nCierre.\n')
})

test('"Pruébalo tú" al final, sin tilde o sin emoji también sirve', () => {
  assert.deepEqual(splitAtPractice('Intro\n## Pruebalo tu\nPasos'), { before: 'Intro\n', practice: '## Pruebalo tu\nPasos', after: '' })
  assert.equal(splitAtPractice('## 🧪 Pruébalo tú: el escáner\nx\n## Fin\n').practice, '## 🧪 Pruébalo tú: el escáner\nx\n')
})

test('sin "Pruébalo tú" no se parte, y un "##" dentro de un bloque de código no corta la sección', () => {
  assert.deepEqual(splitAtPractice('## Uno\nTexto'), { before: '## Uno\nTexto', practice: null, after: '' })
  const md = '## Pruébalo tú\n```bash\n## no es un título\n```\nfin\n## Idea clave\nx'
  assert.equal(splitAtPractice(md).practice, '## Pruébalo tú\n```bash\n## no es un título\n```\nfin\n')
  assert.equal(splitAtPractice('```\n## Pruébalo tú\n```\ntexto').practice, null)
})

const L = (slug: string, status?: 'completed' | 'in_progress' | 'not_started') => ({ slug, title: slug, estimatedMinutes: 10, points: 100, progress: status ? { status, bestScorePercent: 80, attemptsCount: 1 } : undefined })
const outline: OutlineModule[] = [
  { slug: 'm1', title: 'Uno', position: 1, labs: [L('a', 'completed'), L('b', 'completed')] },
  { slug: 'm2', title: 'Dos', position: 2, labs: [L('c', 'completed'), L('d', 'in_progress'), L('e')] },
  { slug: 'm3', title: 'Tres', position: 3, labs: [L('f')] },
]

test('el estado de un lab depende de la inscripción', () => {
  assert.equal(labState(L('x', 'completed'), true), 'completed')
  assert.equal(labState(L('x', 'in_progress'), true), 'in_progress')
  assert.equal(labState(L('x'), true), 'available')
  assert.equal(labState(L('x', 'completed'), false), 'locked')
})

test('el siguiente lab es el primero sin completar, en orden', () => {
  assert.deepEqual(nextLab(outline), { moduleSlug: 'm2', slug: 'd', title: 'd' })
  const done = outline.map(m => ({ ...m, labs: m.labs.map(l => ({ ...l, progress: { status: 'completed' as const, bestScorePercent: 100, attemptsCount: 1 } })) }))
  assert.equal(nextLab(done), null)
  assert.deepEqual(nextLab([{ slug: 'm', title: 'M', position: 1, labs: [] }, { slug: 'n', title: 'N', position: 2, labs: [L('z')] }]), { moduleSlug: 'n', slug: 'z', title: 'z' })
})

test('anterior y siguiente cruzan módulos', () => {
  assert.deepEqual(neighbours(outline, 'm2', 'c'), { prev: { moduleSlug: 'm1', slug: 'b', title: 'b' }, next: { moduleSlug: 'm2', slug: 'd', title: 'd' } })
  assert.deepEqual(neighbours(outline, 'm1', 'a').prev, null)
  assert.deepEqual(neighbours(outline, 'm3', 'f'), { prev: { moduleSlug: 'm2', slug: 'e', title: 'e' }, next: null })
  assert.deepEqual(neighbours(outline, 'mx', 'zz'), { prev: null, next: null })
})

console.log(`\n${passed} pruebas pasaron`)
