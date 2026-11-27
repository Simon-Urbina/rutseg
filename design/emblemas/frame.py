import math

CX, CY = 120, 140
W, H = 240, 260

def hexpts(r, cx=CX, cy=CY):
    return [(cx + r*math.cos(math.radians(a)), cy + r*math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]

def poly(pts):
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)

def shade(hexcol, f):
    """f>1 aclara, f<1 oscurece."""
    h = hexcol.lstrip('#'); r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    if f >= 1:
        r, g, b = (int(c + (255 - c) * (f - 1)) for c in (r, g, b))
    else:
        r, g, b = (int(c * f) for c in (r, g, b))
    return f"#{r:02X}{g:02X}{b:02X}"

# luz desde arriba a la izquierda: factor por segmento (top-right, right, bottom-right, bottom-left, left, top-left)
FACETS = [1.25, 1.0, 0.78, 0.7, 0.92, 1.4]

def ring(r_out, r_in, base, facets=FACETS):
    o, i = hexpts(r_out), hexpts(r_in)
    out = []
    for k in range(6):
        q = [o[k], o[(k+1) % 6], i[(k+1) % 6], i[k]]
        out.append(f'<polygon points="{poly(q)}" fill="{shade(base, facets[k])}"/>')
    return "\n".join(out)

def emblem(pid, accent, scene, animal, cut=118, title="", rim="#E2B23C", rim_dark="#7A5410"):
    R_GOLD, R_BAND, R_SCENE = 100, 90, 78
    inner = poly(hexpts(R_SCENE))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="{title}">
<title>{title}</title>
<defs>
  <clipPath id="{pid}-scene"><polygon points="{inner}"/></clipPath>
  <clipPath id="{pid}-pop"><polygon points="{inner}"/><rect x="0" y="0" width="{W}" height="{cut}"/></clipPath>
  <linearGradient id="{pid}-gloss" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
  </linearGradient>
  <pattern id="{pid}-tri" width="16" height="14" patternUnits="userSpaceOnUse">
    <path d="M0 14 L8 0 L16 14 Z" fill="#fff" fill-opacity=".10"/><path d="M8 0 L16 14 L24 0 Z" fill="#000" fill-opacity=".05"/>
  </pattern>
  <filter id="{pid}-sh" x="-20%" y="-20%" width="140%" height="140%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="2.2"/><feOffset dy="3" result="b"/>
    <feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer>
    <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>
<!-- sombra del emblema -->
<polygon points="{poly(hexpts(R_GOLD, CX, CY+5))}" fill="#0A1545" fill-opacity=".22"/>
<!-- aro dorado facetado -->
<polygon points="{poly(hexpts(R_GOLD))}" fill="{rim_dark}"/>
{ring(R_GOLD-1.5, R_BAND, rim, [1.35, 1.05, 0.8, 0.72, 0.95, 1.5])}
<!-- banda del color de la liga -->
{ring(R_BAND, R_SCENE, accent)}
<polygon points="{poly(hexpts(R_BAND))}" fill="url(#{pid}-tri)"/>
<polygon points="{poly(hexpts(R_SCENE+1.2))}" fill="none" stroke="{rim_dark}" stroke-width="2.4"/>
<!-- escena del hábitat -->
<g clip-path="url(#{pid}-scene)">
{scene}
<polygon points="{inner}" fill="url(#{pid}-tri)" opacity=".25"/>
</g>
<polygon points="{inner}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
<!-- brillo del aro -->
<polygon points="{poly(hexpts(R_GOLD-1.5))}" fill="url(#{pid}-gloss)" opacity=".5"/>
<!-- animal: dentro del marco abajo, se sale por arriba -->
<g clip-path="url(#{pid}-pop)"><g filter="url(#{pid}-sh)" stroke="#2A2238" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
{animal}
</g></g>
</svg>
'''
