# Vectoriza el nombre "Rut/Seg" y genera las versiones azul (tema claro) y blanca (tema oscuro) con el mismo trazo.
import re, numpy as np, vtracer
from PIL import Image
from scipy import ndimage as ndi
hsv = np.asarray(Image.open('../original/rutseg_azul.png').convert('HSV')).astype(float)
h = hsv[..., 0] * 360 / 255; s = hsv[..., 1] / 255; v = hsv[..., 2] / 255
masks = {
    'letters': (s > 0.5) & (v < 0.7) & (h > 200) & (h < 260),
    'yellow': (h > 25) & (h < 65) & (s > 0.5) & (v > 0.6),
    'cyan': (h > 180) & (h < 205) & (s > 0.5) & (v > 0.6),
}
def trace(m, name):
    m = ndi.gaussian_filter(ndi.binary_fill_holes(m) if name != 'letters' else m.astype(float), 1.8) > 0.5
    Image.fromarray(np.where(m, 0, 255).astype('uint8')).convert('RGB').save(f'_w{name}.png')
    vtracer.convert_image_to_svg_py(f'_w{name}.png', f'_w{name}.svg', colormode='binary', mode='spline',
        filter_speckle=10, corner_threshold=70, length_threshold=4.0, max_iterations=10, splice_threshold=45, path_precision=1)
    svg = open(f'_w{name}.svg').read(); ds = []
    for p in re.findall(r'<path[^>]*/>', svg):
        dd = re.search(r' d="([^"]+)"', p).group(1)
        t = re.search(r'translate\(([-\d.]+),([-\d.]+)\)', p); tx, ty = (float(t.group(1)), float(t.group(2))) if t else (0, 0)
        def shift(mt):
            vals = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', mt.group(0))]
            return ' '.join(f'{round(v + (tx if i % 2 == 0 else ty), 1):g}' for i, v in enumerate(vals))
        ds.append(re.sub(r'-?\d+(?:\.\d+)?(?:[ ,]+-?\d+(?:\.\d+)?)*', shift, dd))
    return ' '.join(ds)
d = {k: trace(m, k) for k, m in masks.items()}
x0, y0, x1, y1 = 354 - 6, 225 - 6, 1292 + 6, 778 + 6
vb = f'{x0} {y0} {x1-x0} {y1-y0}'
for variant, col in [('azul', '#012263'), ('blanco', '#FFFFFF')]:
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">\n'
           f'  <path d="{d["letters"]}" fill="{col}" fill-rule="evenodd"/>\n'
           f'  <path d="{d["yellow"]}" fill="#FDC010"/>\n'
           f'  <path d="{d["cyan"]}" fill="#04BCE1"/>\n</svg>\n')
    open(f'rutseg-{variant}.svg', 'w').write(svg); print(variant, len(svg), vb)
