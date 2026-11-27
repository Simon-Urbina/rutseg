from frame import emblem
P = "can"
scene = f'''
<defs><linearGradient id="{P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FE3D3"/><stop offset="1" stop-color="#E4F7EC"/></linearGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-bg)"/>
<!-- copa del manglar -->
<g fill="#2E7D4F"><circle cx="58" cy="92" r="24"/><circle cx="90" cy="76" r="22"/><circle cx="150" cy="76" r="22"/><circle cx="184" cy="92" r="24"/></g>
<g fill="#45AD6E"><circle cx="70" cy="98" r="14"/><circle cx="172" cy="98" r="14"/><circle cx="120" cy="70" r="16"/></g>
<!-- raíces zanco -->
<g fill="none" stroke="#6B4A2E" stroke-width="3.2" stroke-linecap="round">
  <path d="M58 108 L58 120 M58 112 Q44 130 40 176 M58 112 Q66 140 64 176 M58 120 Q78 134 84 176"/>
  <path d="M184 108 L184 116 M184 110 Q200 130 204 176 M184 110 Q174 140 176 176 M184 118 Q164 134 158 176"/>
</g>
<!-- agua -->
<path d="M30 170 Q80 164 120 170 T210 168 L210 260 L30 260 Z" fill="#2C9BB0"/>
<path d="M30 190 Q90 184 210 190 L210 260 L30 260 Z" fill="#23829A"/>
<g stroke="#fff" stroke-opacity=".7" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M56 182 h14 M150 178 h18 M96 200 h12 M168 206 h10"/></g>
'''
def leg(d):
    return f'<path d="{d}" fill="none" stroke="#2A2238" stroke-width="9"/><path d="{d}" fill="none" stroke="#3B77DE" stroke-width="4.5"/>'
legs = "\n".join(leg(d) for d in [
  "M80 172 L58 176 L46 198", "M82 182 L62 192 L56 214", "M88 190 L74 204 L72 226",
  "M160 172 L182 176 L194 198", "M158 182 L178 192 L184 214", "M152 190 L166 204 L168 226"])
def arm(d):
    return f'<path d="{d}" fill="none" stroke="#2A2238" stroke-width="12"/><path d="{d}" fill="none" stroke="#3B77DE" stroke-width="7"/>'
claw_l = '''<g transform="translate(44 64) rotate(-18)">
  <path d="M-22 12 Q-26 -14 -6 -24 Q10 -30 20 -18 L4 -6 L22 -2 Q20 20 0 24 Q-18 26 -22 12 Z" fill="#E6DEFF"/>
  <path d="M-14 6 Q-12 -6 -2 -10" fill="none" stroke="#B7A9EE" stroke-width="3"/>
</g>'''
claw_r = '''<g transform="translate(196 64) rotate(18) scale(-1 1)">
  <path d="M-22 12 Q-26 -14 -6 -24 Q10 -30 20 -18 L4 -6 L22 -2 Q20 20 0 24 Q-18 26 -22 12 Z" fill="#E6DEFF"/>
  <path d="M-14 6 Q-12 -6 -2 -10" fill="none" stroke="#B7A9EE" stroke-width="3"/>
</g>'''
animal = f'''
{legs}
{arm("M82 150 Q56 136 52 90")}
{arm("M158 150 Q184 136 188 90")}
{claw_l}
{claw_r}
<!-- tallos de los ojos -->
<path d="M110 132 L104 108 M130 132 L136 108" fill="none" stroke-width="5"/>
<path d="M110 132 L104 108 M130 132 L136 108" fill="none" stroke="#3B77DE" stroke-width="2" />
<!-- caparazón -->
<path d="M68 166 Q68 126 120 122 Q172 126 172 166 Q168 198 120 200 Q72 198 68 166 Z" fill="#2F66CF"/>
<path d="M84 150 Q90 132 120 130 Q150 132 156 150 Q140 142 120 142 Q100 142 84 150 Z" fill="#6FA6F5" stroke="none"/>
<!-- ojos -->
<circle cx="103" cy="100" r="11" fill="#fff"/><circle cx="105" cy="102" r="5.5" fill="#1A1A2E" stroke="none"/><circle cx="107" cy="99.5" r="1.8" fill="#fff" stroke="none"/>
<circle cx="137" cy="100" r="11" fill="#fff"/><circle cx="135" cy="102" r="5.5" fill="#1A1A2E" stroke="none"/><circle cx="137" cy="99.5" r="1.8" fill="#fff" stroke="none"/>
<!-- boca -->
<path d="M110 158 Q120 166 130 158" fill="none" stroke-width="2.4"/>
<ellipse cx="96" cy="160" rx="6" ry="3.5" fill="#F28FB0" opacity=".6" stroke="none"/><ellipse cx="144" cy="160" rx="6" ry="3.5" fill="#F28FB0" opacity=".6" stroke="none"/>
'''
open("liga-cangrejo-azul-superada.svg","w").write(emblem(P, "#1F8AA8", scene, animal, cut=128, title="Liga Cangrejo azul superada"))
