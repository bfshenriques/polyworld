"""
Gera o resto do planeta a partir de dados reais, para public/mundo/.

Fontes:
  - Relevo: Terrain Tiles (Mapzen/Tilezen, na AWS Open Data), formato "terrarium"
    https://registry.opendata.aws/terrain-tiles/
  - Linha de costa: global-land-mask (pip install global-land-mask), ~1 km
  - Gelo da Antártida e da Gronelândia: ETOPO10 (https://github.com/g2e/etopo10), etopo10_ice_g_i2.bin, porque nos
    Terrain Tiles falta o gelo por cima da rocha
  - Climas: mapa de Köppen-Geiger que vem no pacote kgcpy (licença BSD)

A grelha é a do europa.json prolongada para todos os lados: mesmas células, mesmos vértices. Tem um número
inteiro de blocos à volta do planeta, por isso faltam 0,09 graus na linha de mudança de data, onde ela fecha.

Saída:
  - LINHA_COLUNA.bin: pedaços de 256 x 256 células, só os que têm terra. zlib de: um byte por célula
    (0 = mar; altitude = top * ((byte - 1) / 254)^2), guardado como diferença para o da esquerda; e, se houver
    lagos no pedaço, um bit por célula a dizer quais são
  - indice.json: onde está a grelha, que pedaços existem e o clima de cada bloco de 16 células
  - mapa.png: o mapa-mundo que se vê no jogo

Uso (precisa de uns 6 GB de memória):
  pip install numpy scipy pillow global-land-mask
  pip download --no-deps kgcpy && unzip kgcpy-*.whl
  git clone https://github.com/g2e/etopo10
  python3 tools/build_world.py kgcpy/kmz_int_reshape.png etopo10/etopo10_ice_g_i2.bin
"""
import base64
import io
import json
import math
import os
import sys
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from global_land_mask import globe
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, map_coordinates, maximum_filter, minimum_filter

TILE = 256
COLS, ROWS = 54, 28          # pedaços
W, H = COLS * TILE, ROWS * TILE
OFF_C, OFF_R = 5952, 4992    # onde começa o europa.json (múltiplos de 32, o tamanho dos blocos do chão)
TOP = 8400                   # metros no byte 255
ZOOM = 6
BLEND = 6
LAKE_KM2 = 250
# (sul, norte, oeste, leste)
CASPIAN = (36.3, 47.6, 46.0, 55.0)
NOT_LAKES = [(-21.2, -19.0, -69.0, -66.5)]      # o deserto de sal de Uyuni é plano, mas não é água
AZORES = (36.7, 40.0, -31.6, -24.9)             # já estão no jogo, mais perto de Portugal e maiores
OUT = "public/mundo"

with open("public/europa.json") as f:
    eu = json.load(f)
dlon = (eu["lon1"] - eu["lon0"]) / (eu["w"] - 1)
dlat = (eu["lat1"] - eu["lat0"]) / (eu["h"] - 1)
lon0, lat0 = eu["lon0"] - OFF_C * dlon, eu["lat0"] - OFF_R * dlat
lons, lats = lon0 + np.arange(W) * dlon, lat0 + np.arange(H) * dlat  # linha 0 = sul
print("lon", lons[0], lons[-1], "lat", lats[0], lats[-1])

n = 2 ** ZOOM


def tile_y(lat):
    return (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n


y0, y1 = int(tile_y(lats[-1])), int(tile_y(lats[0]))
elev = np.zeros(((y1 - y0 + 1) * 256, n * 256), np.float32)


def fetch(xy):
    x, y = xy
    url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{ZOOM}/{x}/{y}.png"
    for attempt in range(5):
        try:
            raw = urllib.request.urlopen(url, timeout=60).read()
            break
        except OSError:
            if attempt == 4:
                raise
    rgb = np.asarray(Image.open(io.BytesIO(raw)).convert("RGB"), dtype=np.float32)
    elev[(y - y0) * 256:(y - y0 + 1) * 256, x * 256:(x + 1) * 256] = rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768


with ThreadPoolExecutor(32) as pool:
    list(pool.map(fetch, [(x, y) for y in range(y0, y1 + 1) for x in range(n)]))
print("relevo descarregado", elev.shape)

PX = (lons + 180) / 360 * n * 256 - 0.5
PY = (tile_y(lats) - y0) * 256 - 0.5

px_lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * ((np.arange(elev.shape[0]) + 0.5) / 256 + y0) / n))))

# Gelo: onde a superfície dele é mais alta do que a rocha
ice = np.fromfile(sys.argv[2], dtype="<i2").reshape(1081, 2161).astype(np.float32)  # 1/6 de grau, linha 0 = 90 N
px_lon = (np.arange(elev.shape[1]) + 0.5) / (n * 256) * 360 - 180
for b in [(-90, -60, -180, 180), (59, 84, -74, -10)]:
    ys = np.flatnonzero((px_lat >= b[0]) & (px_lat <= b[1]))
    xs = np.flatnonzero((px_lon >= b[2]) & (px_lon <= b[3]))
    gy, gx = np.meshgrid((90 - px_lat[ys]) * 6, (px_lon[xs] + 180) * 6, indexing="ij")
    box = np.s_[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    elev[box] = np.maximum(elev[box], map_coordinates(ice, [gy, gx], order=1, mode="nearest"))

# Lagos: nos dados são manchas perfeitamente planas
flat = (maximum_filter(elev, 3) - minimum_filter(elev, 3) < 0.4) & (elev > 0.5) & (px_lat > -58)[:, None]
parts, _ = label(flat)
km2 = (40075 / (n * 256) * np.cos(np.radians(px_lat))) ** 2
area = np.bincount(parts.ravel(), weights=np.repeat(km2, elev.shape[1]))
big = np.flatnonzero(area > LAKE_KM2)
big = big[big != 0]
lake_px = np.isin(parts, big)
rs, cs = np.nonzero(lake_px)
ids = parts[rs, cs]
found = sorted(((area[i], px_lat[int(rs[ids == i].mean())], cs[ids == i].mean() / (n * 256) * 360 - 180, elev[rs[ids == i][0], cs[ids == i][0]])
                for i in big), reverse=True)
print(len(found), "lagos; os maiores:", *(f"{a:.0f}km2@{la:.1f},{lo:.1f}({m:.0f}m)" for a, la, lo, m in found[:45]))
del parts, flat
lake_px = maximum_filter(lake_px, 3).astype(np.float32)   # devolve a margem que o filtro comeu

smooth = gaussian_filter(np.maximum(elev, 0), 0.6)
inside = lambda lat, lon, b: (lat >= b[0]) & (lat <= b[1]) & (lon >= b[2]) & (lon <= b[3])
raw = np.frombuffer(zlib.decompress(base64.b64decode(eu["data"])), np.uint8).reshape(eu["h"], eu["w"])
code = np.cumsum(raw, axis=1, dtype=np.uint8)
europe = np.where(code > 0, eu["top"] * ((code.astype(np.float32) - 1) / 254) ** 2, np.nan)
with open("public/terrain.json") as f:
    pt = json.load(f)
code = np.frombuffer(base64.b64decode(pt["data"]), np.uint8).reshape(pt["h"], pt["w"])
europe[eu["offR"]:eu["offR"] + pt["h"], eu["offC"]:eu["offC"] + pt["w"]] = np.where(code > 0, (code - 1.0) * pt["step"], np.nan)

q = np.zeros((H, W), np.uint8)
lakes = np.zeros((H, W), bool)
alt = np.zeros((H // 8, W // 8), np.float32)  # para o mapa


def band(r0):
    r = np.arange(r0, r0 + TILE)
    GY, GX = np.meshgrid(PY[r], PX, indexing="ij")
    LON, LAT = np.meshgrid(lons, lats[r])
    h = np.maximum(map_coordinates(smooth, [GY, GX], order=1, mode="nearest"), 2)
    land = globe.is_land(LAT, LON)
    land &= ~(inside(LAT, LON, CASPIAN) & (map_coordinates(elev, [GY, GX], order=1, mode="nearest") < -25))
    land &= ~inside(LAT, LON, AZORES)
    lk = land & (map_coordinates(lake_px, [GY, GX], order=1, mode="nearest") > 0.5)
    for b in NOT_LAKES:
        lk &= ~inside(LAT, LON, b)
    # encaixe com a Europa: perto dela a altitude é acertada aos poucos
    er = r - OFF_R
    ec = np.arange(W) - OFF_C
    if er[-1] > -40 and er[0] < eu["h"] + 40:
        cs = np.flatnonzero((ec > -40) & (ec < eu["w"] + 40))
        R, C = np.meshgrid(er, ec[cs], indexing="ij")
        rn, cn = R.clip(0, eu["h"] - 1), C.clip(0, eu["w"] - 1)
        # altitude que estes dados dão no ponto mais próximo da Europa
        here = np.maximum(map_coordinates(smooth, [PY[rn + OFF_R], PX[cn + OFF_C]], order=1, mode="nearest"), 2)
        gap = np.nan_to_num(europe[rn, cn] - here)
        h[:, cs] = np.maximum(h[:, cs] + gap * np.exp(-np.hypot(R - rn, C - cn) / BLEND), 2)
        mine = (R >= 0) & (C >= 0) & (R < eu["h"]) & (C < eu["w"])
        land[:, cs] &= ~mine
        lk[:, cs] &= ~mine
        full = np.where(mine, np.nan_to_num(europe[rn, cn], nan=-1), np.where(land[:, cs], h[:, cs], -1))
    m = np.where(land, h, -1)
    q[r] = np.where(land, np.round(254 * np.sqrt(np.minimum(h, TOP) / TOP)) + 1, 0).clip(0, 255).astype(np.uint8)
    lakes[r] = lk
    if er[-1] > -40 and er[0] < eu["h"] + 40:
        m[:, cs] = full
    m[lk] = -1
    alt[r0 // 8:(r0 + TILE) // 8] = m[4::8, 4::8]


with ThreadPoolExecutor(4) as pool:
    list(pool.map(band, range(0, H, TILE)))

# Climas, por bloco de 16 células: os grupos de Köppen reduzidos às zonas do jogo (a ordem é a de WORLD_ZONES em planet.ts)
ZONES = ["temperado", "mediterraneo", "boreal", "artico", "estepe", "deserto", "tropical", "savana", "gelo"]
GROUPS = {"tropical": [1, 2], "savana": [3, 4, 5], "estepe": [6], "deserto": [7, 8], "temperado": [9, 10, 11, 15, 16, 17, 18, 19, 22, 23, 26, 27],
          "mediterraneo": [12, 13, 14], "boreal": [20, 21, 24, 25, 28, 29], "gelo": [30], "artico": [31]}
Image.MAX_IMAGE_PIXELS = None
kg = np.array(Image.open(sys.argv[1]))
lut = np.full(256, 255, np.uint8)
for name, codes in GROUPS.items():
    lut[codes] = ZONES.index(name)
zone_px = lut[kg]
KY = lambda lat: np.clip(np.round((90 - lat) * kg.shape[0] / 180 - 0.5).astype(int), 0, kg.shape[0] - 1)
KX = lambda lon: np.clip(np.round((lon + 180) * kg.shape[1] / 360 - 0.5).astype(int), 0, kg.shape[1] - 1)


def filled(step):
    z = zone_px[np.ix_(KY(lats[step // 2::step]), KX(lons[step // 2::step]))]
    near = distance_transform_edt(z == 255, return_distances=False, return_indices=True)
    return z[tuple(near)]


zones = filled(16)

os.makedirs(OUT, exist_ok=True)
for name in os.listdir(OUT):
    os.remove(f"{OUT}/{name}")
have, total, crc = [], 0, 0
for tr in range(ROWS):
    for tc in range(COLS):
        box = np.s_[tr * TILE:(tr + 1) * TILE, tc * TILE:(tc + 1) * TILE]
        t = q[box]
        if not t.any():
            continue
        data = np.diff(t, axis=1, prepend=np.uint8(0)).tobytes()
        if lakes[box].any():
            data += np.packbits(lakes[box], bitorder="little").tobytes()
        data = zlib.compress(data, 9)
        total += len(data)
        crc = zlib.crc32(data, crc)
        have.append(tr * COLS + tc)
        with open(f"{OUT}/{tr}_{tc}.bin", "wb") as f:
            f.write(data)
with open(f"{OUT}/indice.json", "w") as f:
    json.dump({
        "w": W + 1, "h": H, "lon0": lon0, "lat0": lat0, "lon1": lon0 + W * dlon, "lat1": lat0 + (H - 1) * dlat,
        "offC": OFF_C, "offR": OFF_R, "top": TOP, "tile": TILE, "cols": COLS, "tiles": have,
        "v": f"{crc:08x}",   # muda quando os pedaços mudam, para o browser não usar os antigos
        "zones": base64.b64encode(zlib.compress(zones.tobytes(), 9)).decode(),
        "source": "Terrain Tiles (Mapzen, AWS Open Data) + global-land-mask + Koppen-Geiger (kgcpy)",
    }, f)
print("pedaços:", len(have), "MB:", total / 1e6, "terra:", (q > 0).mean().round(3), "alt máx:", int(TOP * ((q.max() - 1) / 254) ** 2))

# O mapa-mundo do jogo
COLORS = np.array([(133, 184, 92), (170, 180, 92), (91, 145, 86), (156, 166, 124), (201, 190, 106), (232, 207, 143),
                   (62, 138, 66), (190, 184, 84), (244, 246, 248)], np.float32)
kind = filled(8)
img = COLORS[kind]
hill = np.clip((alt - 900) / 2600, 0, 0.75)[..., None] * (kind != ZONES.index("gelo"))[..., None]
img = img * (1 - hill) + np.array((150, 138, 122), np.float32) * hill
img[alt < 0] = (79, 163, 193)
Image.fromarray(img[::-1].astype(np.uint8)).quantize(64, dither=Image.Dither.NONE).save(f"{OUT}/mapa.png", optimize=True)
