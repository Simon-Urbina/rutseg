import { Boop } from './Boop'

/**
 * Escudo de RutSeg (isotipo). Es decorativo: donde va solo, el enlace que lo
 * contiene debe tener su propio nombre accesible.
 * Fuente: design/logo/ (escudo.svg); el mismo archivo es el favicon.
 */
export function LogoIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return <img src="/logo.svg" alt="" aria-hidden="true" draggable={false} className={`select-none ${className}`} />
}

/** Nombre "Rut/Seg": azul en el tema claro y blanco en el oscuro. */
export function LogoName({ isDark = true, className = 'h-9 w-auto' }: { isDark?: boolean; className?: string }) {
  return (
    <img
      src={isDark ? '/logo/rutseg-blanco.svg' : '/logo/rutseg-azul.svg'}
      alt="RutSeg"
      draggable={false}
      className={`select-none ${className}`}
    />
  )
}

/** Escudo + nombre: encabezado, pie de página y pantallas de acceso. */
/** `compact`: en pantallas de menos de 400 px (o con mucho zoom) solo se ve el escudo. */
export function LogoWordmark({ isDark = true, size = 'md', compact = false }: { isDark?: boolean; size?: 'sm' | 'md' | 'lg'; compact?: boolean }) {
  const icon = { sm: 'w-8 h-8', md: 'w-9 h-9', lg: 'w-11 h-11' }[size]
  const name = { sm: 'h-8 w-auto', md: 'h-9 w-auto', lg: 'h-10 w-auto' }[size]
  return (
    <div className="flex items-center gap-2.5">
      <Boop rotation={12} scale={1.12}>
        <LogoIcon className={icon} />
      </Boop>
      <LogoName isDark={isDark} className={compact ? `${name} max-[399px]:hidden` : name} />
    </div>
  )
}
