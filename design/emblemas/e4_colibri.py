from frame import emblem
P = "col"
cherries = "".join(f'<circle cx="{x}" cy="{y}" r="4.2" fill="#D7263D" stroke="#7A1020" stroke-width="1.2"/>' for x, y in
  [(150,214),(157,210),(156,218),(186,204),(192,210),(184,212),(70,222),(76,218)])
scene = f'''
<defs><linearGradient id="{P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ADCF0"/><stop offset="1" stop-color="#E8F8FC"/></linearGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-bg)"/>
<g fill="#fff" opacity=".85"><ellipse cx="80" cy="84" rx="16" ry="6"/><ellipse cx="164" cy="74" rx="12" ry="5"/></g>
<!-- montañas cafeteras -->
<path d="M30 140 Q70 108 110 132 Q150 100 210 128 L210 260 L30 260 Z" fill="#7BBF5A"/>
<path d="M30 164 Q90 132 150 158 Q180 146 210 152 L210 260 L30 260 Z" fill="#4E9E45"/>
<g fill="none" stroke="#2F7A34" stroke-width="2.4" stroke-dasharray="2 5" stroke-linecap="round">
  <path d="M40 176 Q90 150 150 170"/><path d="M36 190 Q100 166 170 184"/><path d="M60 204 Q120 186 200 196"/>
</g>
<!-- casita de finca -->
<g transform="translate(164 132)"><rect x="0" y="6" width="16" height="10" fill="#fff" stroke="#8A4B2A" stroke-width="1"/><path d="M-2 7 L8 -1 L18 7 Z" fill="#C2512E"/><rect x="6" y="10" width="4" height="6" fill="#2E7DB5"/></g>
<!-- rama de café -->
<path d="M140 236 Q170 214 204 200" stroke="#5B3A1E" stroke-width="4" fill="none"/>
<g fill="#2F7A34"><ellipse cx="170" cy="204" rx="10" ry="4.5" transform="rotate(-30 170 204)"/><ellipse cx="200" cy="196" rx="9" ry="4" transform="rotate(-20 200 196)"/></g>
{cherries}
'''
animal = '''
<!-- ala de atrás -->
<path d="M124 102 Q150 42 206 18 Q200 50 176 76 Q156 96 134 114 Z" fill="#8ED1B8"/>
<!-- flor -->
<g transform="translate(74 194) rotate(-20)">
  <path d="M0 0 L-10 -30 Q0 -26 10 -30 Z" fill="#E8457A"/>
  <path d="M-10 -30 Q-18 -40 -8 -42 Q0 -48 8 -42 Q18 -40 10 -30 Q0 -26 -10 -30 Z" fill="#FF6FA0"/>
  <path d="M0 0 L0 22" fill="none" stroke="#2F7A34" stroke-width="3"/>
</g>
<!-- cola -->
<path d="M154 152 L176 206 L166 190 L158 210 L144 162 Z" fill="#146B4A"/>
<!-- cuerpo -->
<path d="M104 82 Q144 84 164 122 Q174 150 160 166 Q134 158 116 138 Q98 122 94 106 Z" fill="#1FA672"/>
<path d="M104 116 Q120 140 156 158 Q132 150 116 134 Q106 124 104 116 Z" fill="#CFF2DA" stroke="none"/>
<!-- pico -->
<path d="M82 104 L60 152 L64 153 L87 108 Z" fill="#26222C"/>
<!-- cabeza -->
<circle cx="96" cy="94" r="20" fill="#1FA672"/>
<path d="M80 104 Q94 124 114 114 Q104 108 100 98 Z" fill="#6A4CE0"/>
<path d="M88 110 Q96 116 104 114" fill="none" stroke="#A891FF" stroke-width="1.6"/>
<circle cx="94" cy="90" r="5" fill="#1A1A2E" stroke="none"/><circle cx="95.6" cy="88.4" r="1.7" fill="#fff" stroke="none"/>
<path d="M100 88 Q106 86 110 90" fill="none" stroke="#fff" stroke-width="1.8" opacity=".9"/>
<!-- ala de adelante -->
<path d="M118 106 Q108 52 134 12 Q152 50 148 82 Q142 100 128 114 Z" fill="#C6F0DE"/>
<path d="M126 100 L132 30 M134 100 L142 40 M140 96 L148 58" fill="none" stroke="#8ED1B8" stroke-width="1.6"/>
'''
open("liga-colibri-superada.svg","w").write(emblem(P, "#B5532E", scene, animal, cut=116, title="Liga Colibrí superada"))
