"""
Gera a ilha do Pico (Açores) a partir de dados reais, para public/acores.json.

Fonte: Terrain Tiles (Mapzen/Tilezen, na AWS Open Data), formato "terrarium":
  https://registry.opendata.aws/terrain-tiles/
  altitude em metros = R * 256 + G + B / 256 - 32768

O ficheiro tem o mesmo formato do terrain.json (ver build_terrain.py).
Há uma coisa inventada: a cratera do cimo é muito mais larga do que a verdadeira,
para caber lá a lava (e um dragão) e se ver bem no jogo.

Uso:
  pip install numpy scipy pillow
  python3 tools/build_island.py
"""
import base64
import io
import json
import math
import urllib.request

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, map_coordinates

LON0, LON1 = -28.58, -28.00
LAT0, LAT1 = 38.355, 38.585
W, H = 104, 53  # colunas (oeste-este) x linhas (sul-norte), ~490 m por célula
STEP = 10       # metros por unidade guardada
ZOOM = 11
CRATER = 1.7    # raio da cratera, em km reais
CRATER_DEPTH = 560

n = 2 ** ZOOM


def tile_xy(lat, lon):
    """Posição em mosaicos (Web Mercator), com casas decimais."""
    s = math.radians(lat)
    return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(s)) / math.pi) / 2 * n


x0, y0 = (int(v) for v in tile_xy(LAT1, LON0))
x1, y1 = (int(v) for v in tile_xy(LAT0, LON1))
rows = []
for ty in range(y0, y1 + 1):
    row = []
    for tx in range(x0, x1 + 1):
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{tx}/{ty}.png"
        rgb = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(url).read())).convert("RGB"), dtype=np.float32)
        row.append(rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768)
    rows.append(np.hstack(row))
elev = np.vstack(rows)

# Só a ilha do Pico: tira pedaços do Faial e de São Jorge que apareçam nas pontas
parts, _ = label(elev > 0)
biggest = np.bincount(parts.ravel())[1:].argmax() + 1
elev = np.where(parts == biggest, elev, 0)

lons = np.linspace(LON0, LON1, W)
lats = np.linspace(LAT0, LAT1, H)
LON, LAT = np.meshgrid(lons, lats)  # LAT[0] = sul


def sample(img, lat, lon):
    s = np.radians(lat)
    px = ((lon + 180) / 360 * n - x0) * 256 - 0.5
    py = ((1 - np.arcsinh(np.tan(s)) / np.pi) / 2 * n - y0) * 256 - 0.5
    return map_coordinates(img, [py, px], order=1, mode="nearest")


smooth = gaussian_filter(elev, 2)
land = sample((elev > 0).astype(np.float32), LAT, LON) > 0.5

# Cratera: empurra o cume para fora, em anel, e escava o meio
top = np.unravel_index(smooth.argmax(), smooth.shape)
top_lon = ((top[1] + 0.5) / 256 + x0) / n * 360 - 180
top_lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * ((top[0] + 0.5) / 256 + y0) / n))))
KM = 111.32
kx = KM * math.cos(math.radians(top_lat))
ex, ey = (LON - top_lon) * kx, (LAT - top_lat) * KM
d = np.hypot(ex, ey)
FAR = 6.5  # km: a partir daqui o relevo é o verdadeiro
pull = np.where(d < FAR, np.clip(d - CRATER, 0, None) * FAR / (FAR - CRATER), d) / np.maximum(d, 1e-6)
h = sample(smooth, top_lat + ey * pull / KM, top_lon + ex * pull / kx)
rim = h.max()
wall = np.clip((d / CRATER - 0.72) / 0.28, 0, 1)  # 0 no fundo (plano), 1 no rebordo
h = np.where(d < CRATER, rim - CRATER_DEPTH * (1 - wall), h)

q = np.where(land, np.round(np.clip(h, STEP, 254 * STEP) / STEP).astype(np.int32) + 1, 0).astype(np.uint8)
out = {
    "w": W, "h": H, "lon0": LON0, "lat0": LAT0, "lon1": LON1, "lat1": LAT1,
    "step": STEP, "data": base64.b64encode(q.tobytes()).decode(),
    "crater": {"lat": round(top_lat, 4), "lon": round(top_lon, 4)},
    "source": "Terrain Tiles (Mapzen, AWS Open Data)",
}
with open("public/acores.json", "w") as f:
    json.dump(out, f)
print("terra:", land.mean().round(3), "alt máx (m):", int(h.max()), "cratera:", out["crater"])
