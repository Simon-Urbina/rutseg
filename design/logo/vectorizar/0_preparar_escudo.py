"""Recorta el escudo original y lo deja cuadrado (640 px). Ejecutar desde esta carpeta:
   python 0_preparar_escudo.py && python 1_mascaras_escudo.py && python 2_escudo_svg.py && python 3_nombre_svg.py
Requiere: pip install pillow numpy scipy vtracer
Los SVG resultantes quedan aquí; se copian a frontend/public/ y backend/src/assets/."""
from PIL import Image
im = Image.open('../original/Escudo de Ruta Digital.png').convert('RGBA')
bb = im.getchannel('A').point(lambda a: 255 if a > 20 else 0).getbbox()
c = im.crop(bb); w, h = c.size; s = max(w, h); pad = int(s * 0.03)
sq = Image.new('RGBA', (s + 2 * pad, s + 2 * pad), (0, 0, 0, 0)); sq.paste(c, ((s - w) // 2 + pad, (s - h) // 2 + pad))
sq.resize((640, 640), Image.LANCZOS).save('escudo_sq.png')
