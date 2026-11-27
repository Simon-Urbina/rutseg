from frame import emblem
P = "con"
scene = f'''
<defs><linearGradient id="{P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3F96E0"/><stop offset="1" stop-color="#D3ECFB"/></linearGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-bg)"/>
<path d="M30 190 L84 120 L106 142 L140 96 L196 172 L210 180 L210 260 L30 260 Z" fill="#A9C8E6"/>
<path d="M140 96 L196 172 L150 160 L136 130 Z" fill="#7FA8D3"/>
<path d="M84 120 L106 142 L96 150 L78 136 Z" fill="#7FA8D3"/>
<path d="M126 114 L140 96 L156 118 L146 114 L140 122 L132 112 Z" fill="#fff"/>
<path d="M74 134 L84 120 L94 130 L86 128 L80 136 Z" fill="#fff"/>
<path d="M30 206 Q120 192 210 206 L210 260 L30 260 Z" fill="#EAF4FC"/>
<g fill="#fff" opacity=".9"><ellipse cx="66" cy="186" rx="22" ry="7"/><ellipse cx="176" cy="196" rx="20" ry="6"/></g>
'''
wing = '''
<path d="M102 112 Q60 90 18 92 L10 100 L22 104 L8 110 L22 114 L10 122 L26 124 L16 132 L34 132 Q64 146 102 150 Z" fill="#1E1E26"/>
<path d="M100 124 Q70 116 40 120 Q66 132 100 142 Z" fill="#EDEFF4"/>
<path d="M52 122 l8 8 M64 121 l8 9 M76 122 l8 9 M88 124 l6 8" fill="none" stroke="#9BA3B4" stroke-width="1.4"/>
'''
animal = f'''
<g>{wing}</g>
<g transform="translate(240 0) scale(-1 1)">{wing}</g>
<!-- cola -->
<path d="M106 176 L96 206 L120 214 L144 206 L134 176 Z" fill="#1E1E26"/>
<!-- cuerpo -->
<ellipse cx="120" cy="148" rx="25" ry="36" fill="#22222C"/>
<!-- collar blanco -->
<path d="M94 112 Q96 100 108 104 Q112 96 120 100 Q128 96 132 104 Q144 100 146 112 Q144 126 120 128 Q96 126 94 112 Z" fill="#F4F5F8"/>
<!-- cabeza de perfil -->
<ellipse cx="124" cy="84" rx="14" ry="16" fill="#5A4444"/>
<path d="M112 72 Q112 56 124 56 Q134 58 132 70 Q122 66 112 72 Z" fill="#3A2C2C"/>
<path d="M112 82 L96 84 Q88 88 92 96 L98 94 L112 94 Z" fill="#3A2C2C"/>
<path d="M96 84 Q88 88 92 97 L97 93 Q94 89 98 86 Z" fill="#E8DCC4"/>
<circle cx="121" cy="81" r="4.2" fill="#C1502F"/><circle cx="120.5" cy="81" r="2" fill="#111" stroke="none"/><circle cx="121.6" cy="79.8" r="1" fill="#fff" stroke="none"/>
<path d="M126 92 Q130 96 134 92" fill="none" stroke-width="1.6" opacity=".6"/>
'''
open("cima-del-nevado.svg","w").write(emblem(P, "#3D7DD8", scene, animal, cut=160, title="Cima del Nevado"))
