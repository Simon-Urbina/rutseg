from frame import emblem
P = "fra"
def mini(x, y, s):
    return f'''<g transform="translate({x} {y}) scale({s})"><rect x="-3" y="0" width="6" height="20" fill="#6E5A3C"/>
<g fill="#9FAF8C">{"".join(f'<path d="M0 0 Q3 -6 0 -14 Q-3 -6 0 0 Z" transform="rotate({a})"/>' for a in range(-70, 71, 20))}</g></g>'''
scene = f'''
<defs><linearGradient id="{P}-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9A6DE"/><stop offset="1" stop-color="#F1EAF8"/></linearGradient></defs>
<rect x="0" y="0" width="240" height="260" fill="url(#{P}-bg)"/>
<path d="M30 140 L70 96 L92 118 L124 84 L160 124 L184 104 L210 132 L210 260 L30 260 Z" fill="#8C80B4"/>
<path d="M118 90 L124 84 L132 93 L126 92 Z" fill="#fff"/>
<path d="M30 156 L62 126 L96 150 L140 124 L176 150 L210 138 L210 260 L30 260 Z" fill="#6E6498"/>
<rect x="30" y="148" width="180" height="12" fill="#fff" opacity=".45"/>
<path d="M30 172 Q120 160 210 172 L210 260 L30 260 Z" fill="#A99B57"/>
<ellipse cx="164" cy="184" rx="30" ry="7" fill="#6FA8DC"/><ellipse cx="160" cy="183" rx="14" ry="2" fill="#fff" opacity=".6"/>
<path d="M30 200 Q120 190 210 204 L210 260 L30 260 Z" fill="#8E8644"/>
{mini(64, 168, 1)}{mini(196, 170, .8)}{mini(186, 196, 1.2)}
<g fill="#6F6A2E"><path d="M46 226 l4 -16 l3 16 l4 -12 l2 12 z"/></g>
'''
def leaves(angles, L, w, fill, edge):
    out = []
    for a in angles:
        out.append(f'<path transform="translate(120 140) rotate({a})" d="M0 0 Q{w} {-L*0.45} 0 {-L} Q{-w} {-L*0.45} 0 0 Z" fill="{fill}"/>')
        out.append(f'<path transform="translate(120 140) rotate({a})" d="M0 -6 L0 {-L+8}" fill="none" stroke="{edge}" stroke-width="1.4"/>')
    return "\n".join(out)
def flower(x, y, r):
    pet = "".join(f'<ellipse cx="0" cy="{-r}" rx="{r*0.42:.1f}" ry="{r*0.7:.1f}" transform="rotate({a})" fill="#F6C22E"/>' for a in range(0, 360, 30))
    return f'<g transform="translate({x} {y})" stroke-width="1.6">{pet}<circle r="{r*0.6:.1f}" fill="#D9822B"/></g>'
animal = f'''
<!-- tronco con hojas secas -->
<path d="M100 240 L103 146 L137 146 L140 240 Z" fill="#8A6A45"/>
<path d="M108 160 l8 10 M126 158 l-6 12 M110 186 l10 8 M130 182 l-8 10 M112 210 l8 8 M128 206 l-6 12" fill="none" stroke="#5E4529" stroke-width="2"/>
<!-- tallos de flores -->
<path d="M120 130 Q112 80 96 38 M120 130 Q122 70 122 22 M120 130 Q132 84 152 44" fill="none" stroke-width="4"/>
<path d="M120 130 Q112 80 96 38 M120 130 Q122 70 122 22 M120 130 Q132 84 152 44" fill="none" stroke="#8FA06E" stroke-width="2"/>
{flower(96, 38, 11)}{flower(122, 22, 12)}{flower(152, 44, 10)}
<!-- roseta de hojas peludas -->
{leaves([-112, -96, 96, 112], 50, 9, "#7F9270", "#B4C4A0")}
{leaves([-80, -64, -48, 48, 64, 80], 60, 10, "#94A684", "#C9D6B6")}
{leaves([-40, -27, -14, 14, 27, 40], 68, 10, "#B5C6A2", "#E6EEDA")}
{leaves([-6, 6], 58, 9, "#CBD9BA", "#F2F6EA")}
<ellipse cx="120" cy="142" rx="16" ry="8" fill="#9DAF8A"/>
'''
open("liga-frailejon-superada.svg","w").write(emblem(P, "#7E5BA8", scene, animal, cut=132, title="Liga Frailejón superada"))
