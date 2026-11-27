from frame import emblem
P = "chi"
scene = f'''
<defs><linearGradient id="{P}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A3C"/><stop offset=".6" stop-color="#FFC861"/><stop offset="1" stop-color="#FFE29A"/></linearGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-sky)"/>
<circle cx="78" cy="122" r="17" fill="#FFF1BE"/><circle cx="78" cy="122" r="25" fill="#FFF1BE" opacity=".35"/>
<path d="M30 152 Q80 146 120 150 T210 148 L210 260 L30 260 Z" fill="#D7A73C"/>
<path d="M30 172 Q90 164 140 170 T210 166 L210 260 L30 260 Z" fill="#B49A35"/>
<path d="M30 196 Q100 186 210 194 L210 260 L30 260 Z" fill="#7E9A3A"/>
<g fill="#5A4E22">
  <rect x="56" y="124" width="3" height="30"/>
  <path d="M57.5 124 l-14 4 l13 -3 l-10 -9 l12 8 l1 -13 l2 13 l11 -9 l-9 10 l14 -1 l-15 3 z"/>
</g>
<g stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"><path d="M96 98 q4 -3 8 0 q4 -3 8 0"/><path d="M112 88 q3 -2 6 0 q3 -2 6 0"/></g>
<g fill="#5F7E2C"><path d="M44 226 l6 -24 l3 24 l5 -19 l2 19 z"/><path d="M60 232 l4 -16 l3 16 z"/></g>
'''
animal = '''<g transform="translate(-14 0)">
<!-- cuerpo sentado, de perfil mirando a la derecha -->
<path d="M58 240 Q46 172 88 142 Q118 120 152 128 Q182 140 184 184 L186 240 Z" fill="#9C6A3A"/>
<path d="M66 240 Q60 196 84 170" fill="none" stroke="#7C4F26" stroke-width="3" opacity=".7"/>
<!-- pecho más claro -->
<path d="M140 132 Q178 142 180 186 L182 240 L150 240 Q150 190 140 170 Z" fill="#B78452" stroke="none"/>
<!-- cuello -->
<path d="M112 148 Q118 116 136 110 L178 112 Q188 140 178 164 Z" fill="#A06E3D" stroke="none"/>
<path d="M178 116 Q188 140 179 162" fill="none"/>
<path d="M113 146 Q117 126 128 116" fill="none"/>
<!-- pata delantera -->
<path d="M136 240 L137 196 Q138 184 148 184 Q158 184 159 196 L160 240" fill="#8C5C2F"/>
<!-- oreja -->
<ellipse cx="112" cy="44" rx="10" ry="8.5" fill="#8C5C2F"/><ellipse cx="112" cy="45" rx="4.8" ry="4" fill="#5A381B" stroke="none"/>
<!-- cabeza larga y cuadrada -->
<path d="M96 66 Q100 38 132 36 L178 42 Q206 50 206 80 L204 104 Q200 124 176 124 L126 122 Q98 118 94 96 Z" fill="#A87442"/>
<path d="M104 56 Q130 44 176 48 Q160 58 130 60 Q112 62 104 56 Z" fill="#94622F" stroke="none"/>
<!-- hocico -->
<path d="M168 66 Q196 62 204 80 L203 104 Q199 122 178 123 L162 122 Q154 96 168 66 Z" fill="#C08C5E" stroke="none"/>
<path d="M188 60 Q198 58 204 66 Q204 74 196 74 Q188 72 188 60 Z" fill="#3B2617"/>
<path d="M195 63 Q199 65 200 69" fill="none" stroke="#120A05" stroke-width="2"/>
<path d="M202 104 Q192 110 176 108" fill="none" stroke-width="2.2"/>
<!-- ojo tranquilo -->
<ellipse cx="148" cy="71" rx="6" ry="6.5" fill="#24160C"/><circle cx="150.5" cy="72.5" r="1.7" fill="#fff" stroke="none"/>
<path d="M141.5 70 Q148 62 154.5 70 Z" fill="#94622F" stroke="none"/>
<path d="M141 70.5 Q148 67 155 70.5" fill="none" stroke-width="2.2"/>
<ellipse cx="158" cy="92" rx="7" ry="4" fill="#E58E6C" opacity=".5" stroke="none"/>
<!-- pajarito en la cabeza -->
<g transform="translate(132 10)">
  <path d="M-4 18 L-12 24 L-2 21 Z" fill="#6B5A1A"/>
  <ellipse cx="4" cy="14" rx="13" ry="9" fill="#F4C21F"/>
  <circle cx="14" cy="6" r="7.5" fill="#F4C21F"/>
  <path d="M21 5 L28 7 L21 9 Z" fill="#E07A1F"/>
  <circle cx="16" cy="4.5" r="1.6" fill="#1A1A1A" stroke="none"/>
  <path d="M-2 12 Q4 8 10 13" fill="none" stroke-width="1.8"/>
  <path d="M2 22 L1 28 M8 22 L8 28" fill="none" stroke-width="1.8"/>
</g>
</g>
'''
open("liga-chiguiro-superada.svg","w").write(emblem(P, "#E0782F", scene, animal, cut=124, title="Liga Chigüiro superada"))
