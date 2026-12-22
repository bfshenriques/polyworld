"""
Gera o relevo da Europa a partir de dados reais, para public/europa.json.

Fontes:
  - Relevo: Terrain Tiles (Mapzen/Tilezen, na AWS Open Data), formato "terrarium"
    https://registry.opendata.aws/terrain-tiles/
  - Linha de costa: global-land-mask (pip install global-land-mask), ~1 km

A grelha é a do terrain.json prolongada para todos os lados: mesmas células, mesmos vértices.
Por isso Portugal encaixa sem costuras e os jogos gravados não mudam. Perto da fronteira das
duas grelhas a altitude é acertada aos poucos, para não haver degraus.

Formato: como o terrain.json, mas com três diferenças, para caber em pouco espaço:
  - "offC"/"offR": coluna e linha da Europa onde começa o terrain.json (múltiplos de 16, o tamanho dos blocos)
  - "top": altitude = top * ((byte - 1) / 254)^2, para haver detalhe nas planícies
  - "data": cada byte guarda a diferença para o da esquerda, tudo comprimido com zlib

Uso:
  pip install numpy scipy pillow global-land-mask
  python3 tools/build_europe.py [mapa.png]     (o PNG é só para conferir)
"""
import base64
import io
import json
import math
import sys
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from global_land_mask import globe
from PIL import Image
from scipy.ndimage import gaussian_filter, label, map_coordinates, maximum_filter, minimum_filter

OFF_C, OFF_R = 576, 128      # células a oeste e a sul do terrain.json
W, H = 168 * 16 + 1, 104 * 16 + 1
TOP = 5400                   # metros no byte 255
ZOOM = 7
BLEND = 6                    # células até o acerto com o terrain.json cair para um terço
LAKE_KM2 = 700               # os lagos maiores do que isto ficam com água...
LAKE_TOP = 100               # ...se não forem altos: a água está toda ao nível do mar

with open("public/terrain.json") as f:
    pt = json.load(f)
dlon = (pt["lon1"] - pt["lon0"]) / (pt["w"] - 1)
dlat = (pt["lat1"] - pt["lat0"]) / (pt["h"] - 1)
lon0, lat0 = pt["lon0"] - OFF_C * dlon, pt["lat0"] - OFF_R * dlat
lon1, lat1 = lon0 + (W - 1) * dlon, lat0 + (H - 1) * dlat
lons, lats = lon0 + np.arange(W) * dlon, lat0 + np.arange(H) * dlat  # linha 0 = sul

n = 2 ** ZOOM


def tile_x(lon):
    return (lon + 180) / 360 * n


def tile_y(lat):
    return (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n


x0, x1 = int(tile_x(lon0)), int(tile_x(lon1))
y0, y1 = int(tile_y(lat1)), int(tile_y(lat0))


def tile(xy):
    url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{xy[0]}/{xy[1]}.png"
    for attempt in range(4):
        try:
            raw = urllib.request.urlopen(url, timeout=60).read()
            break
        except OSError:
            if attempt == 3:
                raise
    rgb = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float32)
    return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


with ThreadPoolExecutor(24) as pool:
    tiles = list(pool.map(tile, [(x, y) for y in range(y0, y1 + 1) for x in range(x0, x1 + 1)]))
nx = x1 - x0 + 1
elev = np.vstack([np.hstack(tiles[i:i + nx]) for i in range(0, len(tiles), nx)])

PX = (tile_x(lons) - x0) * 256 - 0.5
PY = (tile_y(lats) - y0) * 256 - 0.5
GY, GX = np.meshgrid(PY, PX, indexing="ij")
LON, LAT = np.meshgrid(lons, lats)


def sample(img, order=1):
    return map_coordinates(img, [GY, GX], order=order, mode="nearest")


h = np.maximum(sample(gaussian_filter(np.maximum(elev, 0), 1.2)), 2)
land = globe.is_land(LAT, LON)

# Lagos grandes: nos dados são manchas perfeitamente planas
flat = (maximum_filter(elev, 5) - minimum_filter(elev, 5) < 0.3) & (elev > 0.5) & (elev < LAKE_TOP)
parts, _ = label(flat)
rows = np.arange(elev.shape[0])
row_lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * ((rows + 0.5) / 256 + y0) / n))))
px_km = 40075 / (n * 256) * np.cos(np.radians(row_lat))
area = np.bincount(parts.ravel(), weights=np.repeat(px_km ** 2, elev.shape[1]))
big = np.flatnonzero(area > LAKE_KM2)
big = big[big != 0]
lake = maximum_filter(np.isin(parts, big), 5)  # devolve a margem que o filtro comeu
land_px = sample(lake.astype(np.float32)) > 0.5
for i in big:
    r, c = (v.mean() for v in np.nonzero(parts == i))
    print(f"lago: {area[i]:.0f} km2, {row_lat[int(r)]:.2f} N, {(c / 256 + x0) / n * 360 - 180:.2f} E, "
          f"{elev[parts == i].mean():.0f} m")
land &= ~land_px

# Encaixe com o terrain.json
raw = np.frombuffer(base64.b64decode(pt["data"]), np.uint8).reshape(pt["h"], pt["w"])
inner = np.where(raw > 0, (raw.astype(np.float32) - 1) * pt["step"], np.nan)
R, C = np.meshgrid(np.arange(H) - OFF_R, np.arange(W) - OFF_C, indexing="ij")
rn, cn = R.clip(0, pt["h"] - 1), C.clip(0, pt["w"] - 1)
gap = np.nan_to_num(inner - h[OFF_R:OFF_R + pt["h"], OFF_C:OFF_C + pt["w"]])
h = np.maximum(h + gap[rn, cn] * np.exp(-np.hypot(R - rn, C - cn) / BLEND), 2)

q = np.where(land, np.round(254 * np.sqrt(np.minimum(h, TOP) / TOP)).astype(np.int32) + 1, 0).clip(0, 255).astype(np.uint8)
q[OFF_R:OFF_R + pt["h"], OFF_C:OFF_C + pt["w"]] = 0  # esta parte vem do terrain.json
delta = np.diff(q, axis=1, prepend=np.uint8(0))      # em uint8 dá a volta, e ao somar volta ao sítio
out = {
    "w": W, "h": H, "lon0": lon0, "lat0": lat0, "lon1": lon1, "lat1": lat1,
    "offC": OFF_C, "offR": OFF_R, "top": TOP,
    "data": base64.b64encode(zlib.compress(delta.tobytes(), 9)).decode(),
    "source": "Terrain Tiles (Mapzen, AWS Open Data) + global-land-mask",
}
with open("public/europa.json", "w") as f:
    json.dump(out, f)
print("terra:", land.mean().round(3), "alt máx (m):", int(h[land].max()), "bytes:", len(out["data"]))

if len(sys.argv) > 1:
    m = np.where(land, h, -1)
    img = np.zeros((H, W, 3), np.uint8)
    for lo, rgb in [(-2, (47, 127, 140)), (0, (156, 197, 95)), (260, (111, 165, 79)), (700, (141, 138, 85)),
                    (1100, (156, 144, 134)), (2000, (244, 243, 238))]:
        img[m >= lo] = rgb
    Image.fromarray(img[::-2, ::2]).save(sys.argv[1])
