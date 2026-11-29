# Arma escudo.svg por capas con degradados, trazando cada máscara por separado (sin bordes dentados).
import re, numpy as np, vtracer, os
from PIL import Image
from scipy import ndimage as ndi
d = np.load('m.npz'); op, yellow, road, blue, lab, v = d['op'], d['yellow'], d['road'], d['blue'], d['lab'], d['v']

def smooth(m, sigma=2.5, grow=0):
    m = ndi.binary_fill_holes(m) if grow >= 0 else m
    if grow > 0: m = ndi.binary_dilation(m, iterations=grow)
    return ndi.gaussian_filter(m.astype(float), sigma) > 0.5

def trace(m, name):
    Image.fromarray(np.where(m, 0, 255).astype('uint8')).convert('RGB').save(f'_{name}.png')
    vtracer.convert_image_to_svg_py(f'_{name}.png', f'_{name}.svg', colormode='binary', mode='spline',
        filter_speckle=8, corner_threshold=60, length_threshold=4.0, max_iterations=10, splice_threshold=45, path_precision=1)
    svg = open(f'_{name}.svg').read()
    out = []
    for p in re.findall(r'<path[^>]*/>', svg):
        dd = re.search(r' d="([^"]+)"', p).group(1)
        t = re.search(r'transform="translate\(([-\d.]+),([-\d.]+)\)"', p)
        out.append((dd, (float(t.group(1)), float(t.group(2))) if t else (0, 0)))
    return out

def paths(m, name, fill, extra=''):
    s = []
    for dd, (tx, ty) in trace(m, name):
        assert not re.search(r'[a-y]|[HVSQTA]', dd.replace('e-', '')), dd[:80]
        nums = iter(re.findall(r'-?\d+(?:\.\d+)?', dd)); out = []
        def shift(mt):
            seg = mt.group(0); vals = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', seg)]
            return ' '.join(f'{(v + (tx if i % 2 == 0 else ty)):g}' for i, v in enumerate(vals))
        dd = re.sub(r'-?\d+(?:\.\d+)?(?:[ ,]+-?\d+(?:\.\d+)?)*', shift, dd)
        s.append(f'<path d="{dd}" fill="{fill}"{extra}/>')
    return '\n  '.join(s)

sky_id = 1; river_id = 3; squares_ids = [9, 4, 20]
sky = lab == sky_id; river = lab == river_id; squares = np.isin(lab, squares_ids)
navy = op & ~blue & ~road & ~yellow
w = ndi.gaussian_filter(navy.astype(float), 8); vs = ndi.gaussian_filter(np.where(navy, v, 0), 8) / np.maximum(w, 1e-3)
ridge = ndi.binary_opening(navy & (vs > 0.27), iterations=4)
rl, rn = ndi.label(ridge); keep = np.zeros_like(ridge)
for i in range(1, rn + 1):
    c = rl == i; ys, xs = np.where(c)
    if c.sum() > 8000 and ys.mean() < 560: keep |= c   # crestas de arriba, no las manchas del degradado
base = smooth(op & ~squares, 2.0)
layers = [
    paths(base, 'base', 'url(#gBase)'),
    paths(smooth(keep, 7), 'ridge', 'url(#gRidge)'),
    paths(smooth(sky, 2.5), 'sky', 'url(#gSky)'),
    paths(smooth(river, 2.5, grow=3), 'river', 'url(#gRiver)'),
    paths(smooth(road, 2.5), 'road', 'url(#gRoad)'),
    paths(smooth(yellow, 2.0), 'flag', 'url(#gFlag)'),
    paths(smooth(squares, 1.5), 'squares', 'url(#gSq)'),
]
ys, xs = np.where(op); x0, y0, x1, y1 = xs.min() - 8, ys.min() - 8, xs.max() + 8, ys.max() + 8
W, H = x1 - x0, y1 - y0; S = max(W, H); x0 -= (S - W) // 2; y0 -= (S - H) // 2
defs = f'''<defs>
  <linearGradient id="gBase" gradientUnits="userSpaceOnUse" x1="0" y1="{y0}" x2="0" y2="{y0+S}"><stop offset="0" stop-color="#0B2266"/><stop offset=".5" stop-color="#021546"/><stop offset="1" stop-color="#010C33"/></linearGradient>
  <linearGradient id="gRidge" gradientUnits="userSpaceOnUse" x1="0" y1="{y0+200}" x2="0" y2="{y0+560}"><stop offset="0" stop-color="#0D2670"/><stop offset="1" stop-color="#031448"/></linearGradient>
  <linearGradient id="gSky" gradientUnits="userSpaceOnUse" x1="{x0+150}" y1="{y0}" x2="{x0+S}" y2="{y0+450}"><stop offset="0" stop-color="#2468E6"/><stop offset="1" stop-color="#1240B8"/></linearGradient>
  <linearGradient id="gRiver" gradientUnits="userSpaceOnUse" x1="0" y1="380" x2="0" y2="1000"><stop offset="0" stop-color="#42D4F6"/><stop offset=".55" stop-color="#1AB3E3"/><stop offset="1" stop-color="#0A6FC2"/></linearGradient>
  <linearGradient id="gRoad" gradientUnits="userSpaceOnUse" x1="0" y1="760" x2="0" y2="1000"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#B3CBFA"/></linearGradient>
  <linearGradient id="gFlag" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="0" y2="400"><stop offset="0" stop-color="#FFD51C"/><stop offset=".6" stop-color="#FDC80E"/><stop offset="1" stop-color="#F5A00A"/></linearGradient>
  <linearGradient id="gSq" gradientUnits="userSpaceOnUse" x1="0" y1="660" x2="0" y2="900"><stop offset="0" stop-color="#16B0E6"/><stop offset="1" stop-color="#0A84CC"/></linearGradient>
</defs>'''
svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} {y0} {S} {S}">\n{defs}\n  ' + '\n  '.join(layers) + '\n</svg>\n'
# coordenadas enteras: a 1024 px no se nota y el archivo pesa la mitad
svg = re.sub(r'( d=")([^"]+)"', lambda m: m.group(1) + re.sub(r'-?\d+\.\d+', lambda x: '%g' % round(float(x.group(0))), m.group(2)) + '"', svg)
open("escudo.svg", "w").write(svg)
print('bytes', len(svg), 'viewBox', x0, y0, S)
