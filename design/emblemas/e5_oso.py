from frame import emblem
P = "oso"
def palm(x, top, col):
    return f'''<g fill="{col}"><rect x="{x-1.5}" y="{top}" width="3" height="{240-top}"/>
<path d="M{x} {top} l-14 6 l13 -3 l-11 -10 l12 8 l0 -14 l2 14 l11 -9 l-10 10 l14 2 l-16 0 z"/></g>'''
scene = f'''
<defs><linearGradient id="{P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FC1BA"/><stop offset="1" stop-color="#E3F2EE"/></linearGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-bg)"/>
{palm(64, 86, "#7FA9A2")}{palm(178, 78, "#7FA9A2")}
<path d="M30 150 Q50 120 70 140 Q86 112 104 136 Q124 110 144 134 Q162 112 180 138 Q196 120 210 140 L210 260 L30 260 Z" fill="#6FA39B"/>
<rect x="30" y="140" width="180" height="16" fill="#fff" opacity=".45"/>
<path d="M30 180 Q52 152 74 172 Q96 148 118 170 Q142 146 164 170 Q186 150 210 172 L210 260 L30 260 Z" fill="#4E8A80"/>
<rect x="30" y="176" width="180" height="12" fill="#fff" opacity=".4"/>
<!-- bromelia -->
<g transform="translate(184 214)" fill="#D8456B"><path d="M0 0 L-8 -16 L0 -6 L4 -20 L6 -4 L14 -14 L8 2 Z"/></g>
'''
animal = '''
<!-- hombros -->
<path d="M50 240 Q48 150 120 132 Q192 150 190 240 Z" fill="#2E2624"/>
<path d="M96 150 Q120 196 144 150 Q134 176 120 182 Q106 176 96 150 Z" fill="#EADBB8"/>
<!-- patas -->
<g transform="translate(14 -10)"><path d="M66 240 Q62 206 84 200 Q102 200 102 222 L100 240 Z" fill="#3A302D"/>
</g><g transform="translate(-14 -10)"><path d="M174 240 Q178 206 156 200 Q138 200 138 222 L140 240 Z" fill="#3A302D"/>
</g>
<!-- orejas -->
<circle cx="82" cy="50" r="15" fill="#2E2624"/><circle cx="82" cy="51" r="7" fill="#5A4A44" stroke="none"/>
<circle cx="158" cy="50" r="15" fill="#2E2624"/><circle cx="158" cy="51" r="7" fill="#5A4A44" stroke="none"/>
<!-- cabeza -->
<path d="M76 88 Q76 42 120 40 Q164 42 164 88 Q166 132 120 140 Q74 132 76 88 Z" fill="#2E2624"/>
<!-- anteojos color crema -->
<path d="M90 70 Q104 58 116 74 Q118 94 108 100 L104 92 Q112 84 108 76 Q100 70 92 78 Z" fill="#EADBB8" stroke="none"/>
<path d="M150 70 Q136 58 124 74 Q122 94 132 100 L136 92 Q128 84 132 76 Q140 70 148 78 Z" fill="#EADBB8" stroke="none"/>
<!-- hocico -->
<ellipse cx="120" cy="112" rx="24" ry="18" fill="#DCC69C"/>
<ellipse cx="120" cy="102" rx="10" ry="6.5" fill="#1A1414"/>
<path d="M120 108 L120 116 M110 120 Q120 126 130 120" fill="none" stroke-width="2.2"/>
<!-- ojos -->
<circle cx="102" cy="84" r="5.5" fill="#120E0D" stroke="#EADBB8" stroke-width="1.5"/><circle cx="103.8" cy="82.2" r="1.8" fill="#fff" stroke="none"/>
<circle cx="138" cy="84" r="5.5" fill="#120E0D" stroke="#EADBB8" stroke-width="1.5"/><circle cx="139.8" cy="82.2" r="1.8" fill="#fff" stroke="none"/>
'''
open("liga-oso-de-anteojos-superada.svg","w").write(emblem(P, "#5B6CC4", scene, animal, cut=128, title="Liga Oso de anteojos superada"))
