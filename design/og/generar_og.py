"""Genera las tarjetas para compartir (Open Graph, 1200 × 630) de RutSeg.

Salen en frontend/public/og/:
  og-default.jpg      la página principal y cualquier enlace sin tarjeta propia
  og-certificado.jpg  /s/c/<código> (certificados)
  og-liga-1..9.jpg    /s/u/<usuario>, según la liga en la que va

Usa el logo de design/logo/ y las ilustraciones WEBP de frontend/public/insignias/webp/,
así que basta volver a correrlo cuando cambie alguno de los dos:

    pip install pillow
    python design/og/generar_og.py

Fuentes (OFL, en design/og/fuentes/): Syne ExtraBold, DM Sans y JetBrains Mono, las mismas de la web.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'frontend' / 'public' / 'og'
BADGES = ROOT / 'frontend' / 'public' / 'insignias' / 'webp'
LOGO = ROOT / 'design' / 'logo'
FONTS = Path(__file__).resolve().parent / 'fuentes'

W, H = 1200, 630
NAVY_TOP, NAVY_BOTTOM = (11, 31, 92), (2, 10, 40)      # degradado del fondo (azules del escudo)
WHITE, SOFT = (255, 255, 255), (200, 214, 240)
CYAN, YELLOW = (4, 188, 225), (253, 192, 16)
URL = 'rutseg.vercel.app'

# tier → (nombre, hábitat, insignia, color del hábitat): igual que share.ts y frontend/src/lib/leagues.ts
LEAGUES = {
    1: ('Ballena jorobada', 'Mar', 'liga-ballena-jorobada-superada', (77, 163, 232)),
    2: ('Cangrejo azul', 'Manglar', 'liga-cangrejo-azul-superada', (62, 201, 196)),
    3: ('Delfín rosado', 'Río', 'liga-delfin-rosado-superada', (240, 136, 176)),
    4: ('Cardenal guajiro', 'Desierto', 'liga-cardenal-guajiro-superada', (245, 166, 90)),
    5: ('Tití cabeciblanco', 'Bosque seco', 'liga-titi-cabeciblanco-superada', (214, 164, 104)),
    6: ('Chigüiro', 'Llanura', 'liga-chiguiro-superada', (247, 158, 92)),
    7: ('Jaguar', 'Amazonía', 'liga-jaguar-superada', (88, 196, 128)),
    8: ('Oso de anteojos', 'Bosque andino', 'liga-oso-de-anteojos-superada', (150, 164, 240)),
    9: ('Cóndor', 'Nevado', 'cima-del-nevado', (140, 190, 245)),
}


def font(name, size):
    return ImageFont.truetype(str(FONTS / name), size)


def background():
    img = Image.new('RGB', (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            t = min(1, max(0, (y / H) * 0.75 + (1 - x / W) * 0.25))
            px[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(NAVY_TOP, NAVY_BOTTOM))
    # los tres "píxeles" del escudo, en la esquina inferior derecha
    d = ImageDraw.Draw(img, 'RGBA')
    for x, y, s in [(1110, 548, 26), (1146, 578, 18), (1078, 590, 12)]:
        d.rounded_rectangle([x, y, x + s, y + s], radius=s // 5, fill=CYAN + (70,))
    return img


def paste_art(img, art, box, shadow=True):
    """Pega una imagen con transparencia centrada en box = (x, y, lado), con sombra suave."""
    x, y, side = box
    art = art.convert('RGBA')
    art.thumbnail((side, side), Image.LANCZOS)
    ox, oy = x + (side - art.width) // 2, y + (side - art.height) // 2
    if shadow:
        sh = Image.new('RGBA', img.size, (0, 0, 0, 0))
        a = art.getchannel('A').point(lambda v: v * 0.55)
        sh.paste(Image.new('RGBA', art.size, (0, 4, 20, 255)), (ox + 6, oy + 14), a)
        img.paste(sh.filter(ImageFilter.GaussianBlur(14)), (0, 0), sh.filter(ImageFilter.GaussianBlur(14)))
    img.paste(art, (ox, oy), art)


def tracked(d, xy, text, fnt, fill, tracking):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=fnt, fill=fill)
        x += d.textlength(ch, font=fnt) + tracking
    return x


def wrap(d, text, fnt, width):
    lines, cur = [], ''
    for word in text.split():
        test = f'{cur} {word}'.strip()
        if d.textlength(test, font=fnt) <= width or not cur:
            cur = test
        else:
            lines.append(cur); cur = word
    return lines + [cur]


def text_column(img, kicker, kicker_color, title, desc, x=600, width=540):
    d = ImageDraw.Draw(img)
    # logo: escudo + nombre en blanco
    icon = Image.open(LOGO / 'escudo-1024.png').convert('RGBA').resize((66, 66), Image.LANCZOS)
    name = Image.open(LOGO / 'rutseg-blanco-1024.png').convert('RGBA')
    name = name.resize((round(name.width * 62 / name.height), 62), Image.LANCZOS)
    y = 78
    img.paste(icon, (x, y), icon)
    img.paste(name, (x + 80, y + 2), name)

    # bloque de texto centrado verticalmente en el espacio que queda
    f_k, f_d, f_u = font('JetBrainsMono-Medium.ttf', 19), font('DMSans-Regular.ttf', 25), font('JetBrainsMono-Medium.ttf', 21)
    for size in (56, 52, 48, 46, 44, 42, 40):   # el más grande en que el título quepa en 3 líneas
        f_t = font('Syne-ExtraBold.ttf', size)
        t_lines = wrap(d, title, f_t, width)
        if len(t_lines) <= 3 and max(d.textlength(l, font=f_t) for l in t_lines) <= width:
            break
    d_lines = wrap(d, desc, f_d, width)
    t_lh, d_lh = round(f_t.size * 1.1), 35
    block = 28 + 16 + len(t_lines) * t_lh + 18 + len(d_lines) * d_lh + 30 + 24
    y = 170 + max(0, (H - 70 - 170 - block) // 2)

    tracked(d, (x, y), kicker.upper(), f_k, kicker_color, 3.2)
    y += 28 + 16
    for line in t_lines:
        d.text((x, y), line, font=f_t, fill=WHITE)
        y += t_lh
    y += 18
    for line in d_lines:
        d.text((x, y), line, font=f_d, fill=SOFT)
        y += d_lh
    y += 30
    d.text((x, y), URL, font=f_u, fill=YELLOW)


def save(img, name):
    img.save(OUT / name, 'JPEG', quality=88, optimize=True, progressive=True)
    print(name, (OUT / name).stat().st_size // 1024, 'KB')


def card_default():
    img = background()
    b = lambda s: Image.open(BADGES / f'{s}.webp')
    # tres paradas de La Ruta: del mar a la selva y al nevado
    paste_art(img, b('liga-ballena-jorobada-superada'), (40, 250, 260))
    paste_art(img, b('cima-del-nevado'), (290, 60, 270))
    paste_art(img, b('liga-jaguar-superada'), (250, 300, 280))
    text_column(img, 'Ciberseguridad práctica y gratis', CYAN,
                'El camino seguro hacia el aprendizaje de hacking ético',
                'Labs del OWASP Top 10:2025 con terminal en el navegador, rachas diarias y ligas semanales por La Ruta.')
    save(img, 'og-default.jpg')


def card_certificado():
    img = background()
    paste_art(img, Image.open(LOGO / 'escudo-1024.png'), (85, 95, 440))
    text_column(img, 'Certificado verificable', YELLOW, 'Curso completado en RutSeg',
                'Cada certificado tiene su código y enlace de verificación públicos.')
    save(img, 'og-certificado.jpg')


def card_liga(tier):
    name, habitat, slug, color = LEAGUES[tier]
    img = background()
    paste_art(img, Image.open(BADGES / f'{slug}.webp'), (70, 85, 460))
    text_column(img, f'La Ruta · {habitat}', color, f'Compitiendo en la Liga {name}',
                'Ciberseguridad práctica con labs del OWASP Top 10:2025, rachas diarias y ligas semanales.')
    save(img, f'og-liga-{tier}.jpg')


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    card_default()
    card_certificado()
    for t in LEAGUES:
        card_liga(t)
