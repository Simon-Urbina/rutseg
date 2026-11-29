# Separa el escudo en máscaras (escudo, cielo, río, camino, bandera, cuadros). Los números de componente
# (sky_id, river_id, squares_ids) que usa 2_escudo_svg.py salen de lo que imprime este script.
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
im = np.asarray(Image.open('escudo_sq.png').convert('RGBA').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255
rgb = im[..., :3]; a = im[..., 3]
hsv = np.asarray(Image.fromarray((rgb * 255).astype('uint8')).convert('HSV')).astype(float)
h = hsv[..., 0] * 360 / 255; s = hsv[..., 1] / 255; v = hsv[..., 2] / 255
op = a > 0.5
yellow = op & (h > 25) & (h < 65) & (s > 0.4) & (v > 0.5)
road = op & (s < 0.4) & (v > 0.7)
blue = op & (h > 180) & (h < 240) & (s > 0.45) & (v > 0.42) & ~yellow
lab, n = ndi.label(blue)
sizes = ndi.sum(blue, lab, range(1, n + 1))
comps = {}
for i, sz in enumerate(sizes, 1):
    if sz < 300: continue
    ys, xs = np.where(lab == i)
    comps[i] = (int(sz), int(ys.min()), int(xs.min()), int(ys.max()), int(xs.max()), float(h[lab == i].mean()))
for k, c in sorted(comps.items(), key=lambda x: -x[1][0]): print(k, c)
mount = op & ~blue & ~yellow & ~road & (v > 0.27)
np.savez_compressed('m.npz', op=op, yellow=yellow, road=road, blue=blue, lab=lab, mount=mount, h=h, v=v)
def show(m, n): Image.fromarray((m * 255).astype('uint8')).resize((384, 384)).save(n)
row = np.concatenate([op, yellow, road, blue, mount], axis=1)
show(row.astype(float), 'masks.png')
Image.fromarray((row * 255).astype('uint8')).resize((1600, 320)).save('masks.png')
