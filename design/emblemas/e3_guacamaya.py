from frame import emblem
P = "gua"
def leaf(x, y, rot, s, col, vein="#2B7A43"):
    return f'''<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M0 0 Q18 -16 0 -48 Q-18 -16 0 0 Z" fill="{col}"/><path d="M0 -2 L0 -44" stroke="{vein}" stroke-width="1.6" fill="none"/></g>'''
scene = f'''
<defs><linearGradient id="{P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D6A3B"/><stop offset="1" stop-color="#5DBB6E"/></linearGradient>
<radialGradient id="{P}-sun" cx=".5" cy=".3" r=".6"><stop offset="0" stop-color="#E9FFB8" stop-opacity=".8"/><stop offset="1" stop-color="#E9FFB8" stop-opacity="0"/></radialGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-bg)"/>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-sun)"/>
{leaf(52,130,-50,1.3,"#3E9E57")}{leaf(60,170,-80,1.2,"#2F8A4A")}{leaf(190,128,48,1.3,"#3E9E57")}{leaf(184,172,82,1.2,"#2F8A4A")}
{leaf(88,96,-20,0.9,"#4FB065")}{leaf(152,96,22,0.9,"#4FB065")}
<g stroke="#2E6B2F" stroke-width="2" fill="none"><path d="M76 62 Q72 100 80 130"/><path d="M166 62 Q172 96 164 124"/></g>
<path d="M30 200 Q120 186 210 206" stroke="#6B4423" stroke-width="10" fill="none" stroke-linecap="round"/>
<path d="M30 200 Q120 186 210 206" stroke="#8A5C33" stroke-width="5" fill="none" stroke-linecap="round"/>
{leaf(66,226,-30,1.1,"#5CC173")}{leaf(176,228,30,1.1,"#5CC173")}
'''
wing = '''
<path d="M98 112 L30 50 Q20 66 27 80 Q18 90 30 102 Q24 114 38 122 Q36 134 54 138 L98 142 Z" fill="#2F5BD3"/>
<path d="M30 102 L60 112 M38 122 L66 124 M27 80 L56 98" fill="none" stroke="#1E3C96" stroke-width="2"/>
<path d="M98 114 L48 74 Q40 88 47 98 Q42 110 56 118 L98 136 Z" fill="#F7C531"/>
<path d="M98 116 L64 96 Q58 110 70 122 L98 134 Z" fill="#E2302D"/>
'''
animal = f'''
<!-- cola -->
<path d="M110 176 L104 246 L120 252 L136 246 L130 176 Z" fill="#E2302D"/>
<path d="M106 226 L104 246 L120 252 L136 246 L134 226 Z" fill="#2F5BD3"/>
<!-- alas -->
<g>{wing}</g>
<g transform="translate(240 0) scale(-1 1)">{wing}</g>
<!-- cuerpo -->
<ellipse cx="120" cy="146" rx="30" ry="40" fill="#E2302D"/>
<path d="M104 130 Q120 124 136 130" fill="none" stroke="#B51F1F" stroke-width="2"/>
<path d="M106 146 Q120 140 134 146" fill="none" stroke="#B51F1F" stroke-width="2"/>
<!-- patas -->
<path d="M108 182 L106 196 M114 182 L114 196 M126 182 L126 196 M132 182 L134 196" stroke="#5A5A6A" stroke-width="5"/>
<!-- cabeza -->
<circle cx="120" cy="80" r="30" fill="#E2302D"/>
<!-- parche blanco de la cara -->
<path d="M94 74 Q100 64 112 70 L116 98 Q102 102 94 90 Z" fill="#F7F1E6"/>
<path d="M146 74 Q140 64 128 70 L124 98 Q138 102 146 90 Z" fill="#F7F1E6"/>
<path d="M98 86 l6 1 M98 91 l7 1 M142 86 l-6 1 M142 91 l-7 1" stroke="#E7A9A0" stroke-width="1.4"/>
<!-- ojos -->
<circle cx="104" cy="78" r="5.5" fill="#F4D35E"/><circle cx="104.5" cy="78" r="2.8" fill="#1A1A1A" stroke="none"/><circle cx="105.6" cy="76.8" r="1" fill="#fff" stroke="none"/>
<circle cx="136" cy="78" r="5.5" fill="#F4D35E"/><circle cx="135.5" cy="78" r="2.8" fill="#1A1A1A" stroke="none"/><circle cx="136.6" cy="76.8" r="1" fill="#fff" stroke="none"/>
<!-- pico -->
<path d="M110 98 Q120 116 130 98 Q126 110 120 112 Q114 110 110 98 Z" fill="#26222C"/>
<path d="M110 86 Q120 74 130 86 Q132 102 122 112 Q118 106 114 100 Q108 94 110 86 Z" fill="#EFE6D2"/>
<path d="M112 86 Q120 80 128 86" fill="none" stroke="#3A3340" stroke-width="2"/>
<!-- copete -->
<path d="M112 52 Q116 44 122 50 Q126 42 132 50" fill="none" stroke-width="2.2"/>
'''
open("liga-guacamaya-superada.svg","w").write(emblem(P, "#2E8B57", scene, animal, cut=140, title="Liga Guacamaya superada"))
