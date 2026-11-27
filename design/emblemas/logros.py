from frame import emblem
SIL, SIL_D = "#C3CCDA", "#5E6779"
def sky(p, a, b):
    return f'<defs><linearGradient id="{p}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs><rect x="0" y="0" width="240" height="260" fill="url(#{p}-bg)"/>'
hills = '<path d="M30 180 Q90 160 140 176 T210 170 L210 260 L30 260 Z" fill="#6DB56A"/><path d="M30 204 Q120 188 210 206 L210 260 L30 260 Z" fill="#4E9A4F"/>'
stars = "".join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff"/>' for x, y, r in [(70,100,1.6),(170,92,1.4),(150,150,1.2),(84,150,1.4),(186,130,1.6),(60,124,1)])
E = {}

# Primer tramo — señal de camino
E["primer-laboratorio"] = ("Primer tramo", "#2E9E5B", sky("pt", "#9ADCF0", "#E8F8FC") + hills +
 '<path d="M120 260 Q150 220 110 196 Q80 180 120 160" fill="none" stroke="#E9D9A8" stroke-width="14" stroke-linecap="round"/>', '''
<rect x="112" y="60" width="16" height="190" fill="#8A5A2E"/>
<path d="M64 48 L160 48 L180 66 L160 84 L64 84 Z" fill="#D9A55B"/>
<text x="112" y="72" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="20" fill="#3A2410" stroke="none">LAB 1</text>
<path d="M76 100 L172 100 L172 126 L76 126 L60 113 Z" fill="#E8C27A"/>
<text x="118" y="119" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="14" fill="#3A2410" stroke="none">RUTSEG</text>
''', 130)

# Jornada cumplida — diana con flecha
E["meta-cumplida"] = ("Jornada cumplida", "#D2463C", sky("jc", "#FFD27A", "#FFF1CF"), '''
<circle cx="120" cy="150" r="66" fill="#fff"/><circle cx="120" cy="150" r="52" fill="#E0453A"/>
<circle cx="120" cy="150" r="38" fill="#fff"/><circle cx="120" cy="150" r="24" fill="#E0453A"/><circle cx="120" cy="150" r="10" fill="#fff"/>
<path d="M124 146 L196 46" fill="none" stroke-width="7"/><path d="M124 146 L196 46" fill="none" stroke="#8A5A2E" stroke-width="3.5"/>
<path d="M196 46 L188 28 L200 36 L206 22 L208 40 L222 38 L204 52 Z" fill="#2F5BD3"/>
<path d="M118 152 L132 140 L128 136 Z" fill="#5A5A6A"/>
''', 108)

# Siete soles — sol con 7 rayos
rays = "".join(f'<path transform="translate(120 112) rotate({a})" d="M-12 -52 L0 -92 L12 -52 Z" fill="#FFB020"/>' for a in [i*360/7 for i in range(7)])
E["racha-7"] = ("Siete soles", "#E0782F", sky("ss", "#FF9A3C", "#FFE29A") + hills, f'''
{rays}
<circle cx="120" cy="112" r="50" fill="#FFD23F"/>
<circle cx="102" cy="104" r="6" fill="#2A2238" stroke="none"/><circle cx="138" cy="104" r="6" fill="#2A2238" stroke="none"/>
<circle cx="104" cy="102" r="2" fill="#fff" stroke="none"/><circle cx="140" cy="102" r="2" fill="#fff" stroke="none"/>
<path d="M102 124 Q120 140 138 124" fill="none" stroke-width="3"/>
<ellipse cx="92" cy="122" rx="7" ry="4" fill="#FF8A5B" opacity=".6" stroke="none"/><ellipse cx="148" cy="122" rx="7" ry="4" fill="#FF8A5B" opacity=".6" stroke="none"/>
<text x="120" y="196" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="34" fill="#fff" stroke="#2A2238" stroke-width="2.5" paint-order="stroke">7</text>
''', 150)

# Luna llena — 30 días
E["racha-30"] = ("Luna llena", "#3E4A9E", sky("ll", "#1B2259", "#4B4F9E") + stars + '<path d="M30 200 Q120 186 210 202 L210 260 L30 260 Z" fill="#2E3A6E"/>', '''
<circle cx="120" cy="100" r="58" fill="#F4EFD8"/>
<circle cx="96" cy="78" r="9" fill="#E2DBBB" stroke="none"/><circle cx="148" cy="122" r="12" fill="#E2DBBB" stroke="none"/><circle cx="140" cy="72" r="5" fill="#E2DBBB" stroke="none"/>
<path d="M98 102 Q104 96 110 102 M130 102 Q136 96 142 102" fill="none" stroke-width="3"/>
<path d="M108 120 Q120 128 132 120" fill="none" stroke-width="2.6"/>
<text x="120" y="198" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="32" fill="#fff" stroke="#2A2238" stroke-width="2.5" paint-order="stroke">30</text>
''', 150)

# Cien días de camino — llama con 100
E["racha-100"] = ("Cien días de camino", "#B8322E", sky("cd", "#3A1F4F", "#B4456B"), '''
<path d="M120 22 Q160 70 168 120 Q174 176 120 196 Q66 176 72 120 Q78 82 100 60 Q100 92 112 100 Q104 62 120 22 Z" fill="#FF7A1A"/>
<path d="M120 80 Q148 116 148 146 Q146 180 120 186 Q94 180 92 146 Q94 120 110 104 Q112 126 122 128 Q114 104 120 80 Z" fill="#FFC531" stroke="none"/>
<text x="120" y="172" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="36" fill="#fff" stroke="#2A2238" stroke-width="2.5" paint-order="stroke">100</text>
''', 140)

# Primera cumbre — montaña con bandera
E["primer-curso"] = ("Primera cumbre", "#3D7DD8", sky("pc", "#4FA3E8", "#D3ECFB"), '''
<path d="M26 230 L120 92 L214 230 Z" fill="#8C96AE"/>
<path d="M120 92 L214 230 L150 230 L128 150 Z" fill="#6D7790"/>
<path d="M120 92 L100 122 L110 118 L118 128 L128 116 L140 122 Z" fill="#fff"/>
<path d="M120 94 L120 24" fill="none" stroke-width="5"/><path d="M120 94 L120 24" fill="none" stroke="#8A5A2E" stroke-width="2"/>
<path d="M122 26 Q144 20 162 30 Q144 40 122 52 Z" fill="#F5C500"/>
<path d="M122 40 Q140 36 154 40" fill="none" stroke="#2F5BD3" stroke-width="3"/>
''', 140)

# Cordillera OWASP — 10 picos y escudo
peaks = "".join(f'<path d="M{x-22} 210 L{x} {y} L{x+22} 210 Z" fill="{c}"/>' for x, y, c in [(52,150,"#7A86A3"),(76,130,"#8C96AE"),(100,140,"#7A86A3"),(124,120,"#9AA4BA"),(148,136,"#7A86A3"),(172,126,"#8C96AE"),(196,150,"#7A86A3")])
E["owasp-top10-completo"] = ("Cordillera OWASP", "#1A3F96", sky("co", "#2E6FCF", "#CDE6FA") + peaks + '<path d="M30 210 L210 210 L210 260 L30 260 Z" fill="#EAF4FC"/>', '''
<path d="M120 20 L178 40 L178 96 Q178 146 120 170 Q62 146 62 96 L62 40 Z" fill="#0A1545"/>
<path d="M120 32 L168 48 L168 96 Q168 138 120 158 Q72 138 72 96 L72 48 Z" fill="#1A3F96" stroke="#F5C500" stroke-width="3"/>
<text x="120" y="116" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="44" fill="#F5C500" stroke="none">10</text>
<text x="120" y="138" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="12" letter-spacing="2" fill="#fff" stroke="none">OWASP</text>
''', 176)

for slug, (name, band, scene, art, cut) in E.items():
    open(f"{slug}.svg", "w").write(emblem(slug[:3] + str(len(slug)), band, scene, art, cut=cut, title=name, rim=SIL, rim_dark=SIL_D))
print("ok")
