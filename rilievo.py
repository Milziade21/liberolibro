# python3 rilievo.py: prepara i riquadri del rilievo in public/terrain (numpy, pillow). Si lancia solo per cambiarli; poi alza ?v= in public/mappa.js.
# Scarica gli originali Terrain Tiles, azzera il fondo del mare e spegne i monti allontanandosi dall'Italia: senza sfumatura si vedeva un taglio dritto dove finiscono i riquadri.
import glob, io, json, math, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw

PIENO, ZERO = 15, 85  # km dal confine: fin qui i monti sono interi, da qui in poi non ci sono più
W, S, E, N, P = 0, 30, 23, 56, .05  # area coperta dai riquadri; P = gradi per cella

img = Image.new('L', (round((E - W) / P), round((N - S) / P)))
g = json.load(open('public/italia.geojson'))
for f in g.get('features', [g]):
    geo = f.get('geometry', f)
    for pol in geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]:
        ImageDraw.Draw(img).polygon([((x - W) / P, (N - y) / P) for x, y in pol[0]], fill=1, outline=1)
dentro = np.array(img, bool)
bordo = dentro & ~(np.roll(dentro, 1, 0) & np.roll(dentro, -1, 0) & np.roll(dentro, 1, 1) & np.roll(dentro, -1, 1))
by, bx = np.nonzero(bordo)
lat = N - (np.arange(dentro.shape[0]) + .5) * P
km = np.empty(dentro.shape)
for r in range(dentro.shape[0]):  # forza bruta: poche migliaia di celle di confine, qualche secondo
    dx = (np.arange(dentro.shape[1])[:, None] - bx) * P * 111 * math.cos(math.radians(lat[r]))
    km[r] = np.sqrt(dx ** 2 + ((r - by) * P * 111) ** 2).min(1)
t = np.clip((ZERO - np.where(dentro, 0, km)) / (ZERO - PIENO), 0, 1)
peso = t * t * (3 - 2 * t)

def riquadro(f):
    z, x, y = map(int, f[:-4].split('/')[-3:])
    b = urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png', timeout=60).read()
    a = np.array(Image.open(io.BytesIO(b)).convert('RGB'), float)
    px = (np.arange(256) + .5) / 256
    lon = (x + px) / 2 ** z * 360 - 180
    la = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * (y + px) / 2 ** z))))
    cx, cy = np.clip((lon - W) / P - .5, 0, peso.shape[1] - 1.001), np.clip((N - la) / P - .5, 0, peso.shape[0] - 1.001)
    i, j = cx.astype(int), cy.astype(int); u, v = cx - i, (cy - j)[:, None]
    m = (peso[j][:, i] * (1 - u) + peso[j][:, i + 1] * u) * (1 - v) + (peso[j + 1][:, i] * (1 - u) + peso[j + 1][:, i + 1] * u) * v
    h = np.rint(np.maximum(a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768, 0) * m).astype(int) + 32768  # al metro: i decimali pesavano senza vedersi
    Image.fromarray(np.dstack([h >> 8, h & 255, h * 0]).astype('uint8')).save(f, optimize=True)

with ThreadPoolExecutor(8) as p: list(p.map(riquadro, glob.glob('public/terrain/*/*/*.png')))
# Controllo: ai margini dell'area coperta il rilievo deve essere già a zero, o il taglio si rivede.
for z in {f.split('/')[2] for f in glob.glob('public/terrain/*/*/*.png')}:
    v = {tuple(map(int, f[:-4].split('/')[-2:])): np.array(Image.open(f)).astype(int) for f in glob.glob(f'public/terrain/{z}/*/*.png')}
    for (x, y), a in v.items():
        h = a[..., 0] * 256 + a[..., 1] - 32768
        for vicino, lato in (((x - 1, y), h[:, 0]), ((x + 1, y), h[:, -1]), ((x, y - 1), h[0]), ((x, y + 1), h[-1])):
            assert vicino in v or lato.max() == 0, (z, x, y, lato.max())
print('ok')
