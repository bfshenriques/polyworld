"""
Gera as ilhas com detalhe próprio (todas menos o Pico, que vem de build_island.py), para public/ilhas.json,
e pinta-as no mapa-mundo (public/mundo/mapa.png).

Fonte: Terrain Tiles (Mapzen/Tilezen, na AWS Open Data), formato "terrarium":
  https://registry.opendata.aws/terrain-tiles/

Cada ilha é maior do que na realidade ("scale") e tem o dobro do detalhe da grelha do planeta. O retângulo dela
ocupa um número certo de células do planeta, que ficam vazias por baixo, para encaixar sem falhas.
As dos Açores ficam à volta do Pico do jogo, que está mais perto de Portugal: as do grupo central nos sítios
certos entre si, as outras no lado certo mas mais próximas. O resto fica no sítio verdadeiro.

Correr sempre depois de build_world.py:
  pip install numpy scipy pillow
  python3 tools/build_islands.py
"""
import base64
import io
import json
import math
import urllib.request
import zlib
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, label, map_coordinates

KM = 111.32
FINE = 2       # células da ilha por célula do planeta
MARGIN = 5     # mar à volta, em unidades do mundo
OUT = "public/ilhas.json"
MAP = "public/mundo/mapa.png"

# id: caixa com a ilha verdadeira (sul, norte, oeste, leste), quanto se aumenta e onde fica:
#   pico=(x, z)  distância ao centro do Pico do jogo
#   move=(x, z)  desvio em relação ao sítio verdadeiro
#   all=True     fica com todas as ilhas da caixa, e não só com a maior
#   erase        [(lat, lon)] tira do planeta a ilha verdadeira, quando a do jogo não fica por cima dela
#   sea          [(sul, norte, oeste, leste)] terra do continente dentro da caixa, que passa a mar
#   oval         (raio oeste-este, raio norte-sul, altitude) ilha inventada, para as que são só um ilhéu
#   lakes        (nome, cor, lat, lon, raio norte-sul em km, raio oeste-este em km), maiores do que a sério para se verem bem
#   pads         (lat, lon, raio em unidades do mundo[, altitude]): terreiros planos, para os marcos de landmarks.ts
ISLANDS = {
    "faial": dict(box=(38.505, 38.655, -28.85, -28.59), scale=2.5, pico=(-98, 30)),
    "saojorge": dict(box=(38.525, 38.77, -28.33, -27.74), scale=2.5, pico=(57, 77)),
    "graciosa": dict(box=(38.995, 39.105, -28.085, -27.935), scale=2.5, pico=(0, 165)),
    "terceira": dict(box=(38.63, 38.815, -27.39, -27.03), scale=2.5, pico=(115, 165)),
    "saomiguel": dict(box=(37.695, 37.92, -25.87, -25.12), scale=2.5, pico=(90, -132), lakes=[
        ("Lagoa das Sete Cidades", "azul", 37.869, -25.782, 2.2, 1.9), ("Lagoa das Sete Cidades", "verde", 37.836, -25.790, 1.4, 1.4),
        ("Lagoa do Fogo", "azul", 37.766, -25.475, 1.1, 1.4), ("Lagoa das Furnas", "verde", 37.757, -25.334, 1.3, 1.1)]),
    "santamaria": dict(box=(36.92, 37.02, -25.195, -25.005), scale=2.5, pico=(150, -218)),
    "flores": dict(box=(39.36, 39.535, -31.285, -31.115), scale=2.5, pico=(-235, 80),
                   lakes=[("Lagoa Comprida", "azul", 39.440, -31.222, 1.1, 0.8), ("Lagoa Funda", "verde", 39.405, -31.215, 0.9, 0.8)]),
    "corvo": dict(box=(39.66, 39.735, -31.135, -31.075), scale=4, pico=(-208, 156), lakes=[("Lagoa do Caldeirão", "azul", 39.709, -31.110, 0.6, 0.65)]),
    "madeira": dict(box=(32.615, 32.885, -17.28, -16.65), scale=2, move=(-8, -3), pads=[(32.782, -16.885, 8)]),
    "tenerife": dict(box=(27.98, 28.61, -16.94, -16.1), scale=1.15, move=(2, 0), pads=[(28.2751, -16.639, 3)]),
    "santorini": dict(box=(36.325, 36.485, 25.32, 25.49), scale=2.8, all=True, move=(0, -8), pads=[(36.396, 25.455, 8)]),
    "pascoa": dict(box=(-27.21, -27.045, -109.465, -109.205), scale=4, pads=[(-27.122, -109.285, 9)]),
    "galapagos": dict(box=(-1.45, 0.72, -91.75, -89.2), scale=1, all=True, zoom=10, pads=[(-0.70, -90.33, 8)]),
    # as que têm terra muito perto foram um pouco para o largo, e a verdadeira sai do mapa (erase)
    "berlengas": dict(box=(39.406, 39.426, -9.522, -9.498), scale=14, all=True, zoom=13, move=(-10, 6), pads=[(39.4148, -9.5073, 4)]),
    "malta": dict(box=(35.79, 36.09, 14.17, 14.59), scale=1.8, all=True, pads=[(35.885, 14.49, 8)]),
    "skye": dict(box=(57.02, 57.72, -6.82, -5.64), scale=0.85, move=(-10, 0), erase=[(57.35, -6.25)],
                 sea=[(57.285, 57.9, -5.92, -5), (57.2, 57.285, -5.655, -5), (57.13, 57.2, -5.74, -5), (56.9, 57.13, -5.8, -5)], pads=[(57.3, -6.3, 8)]),
    "stromboli": dict(box=(38.765, 38.815, 15.18, 15.245), scale=7, pads=[(38.7925, 15.212, 3)]),
    "liberdade": dict(box=(40.66, 40.72, -74.09, -74.0), scale=5, oval=(9, 7, 25), move=(34, -52)),
    "havai": dict(box=(18.88, 20.3, -156.1, -154.78), scale=1, pads=[(19.7, -155.04, 7, 25)]),
    "noronha": dict(box=(-3.9, -3.8, -32.49, -32.37), scale=5, all=True, pads=[(-3.849, -32.424, 6)]),
    "santiago": dict(box=(14.89, 15.35, -23.8, -23.41), scale=1.6, move=(-8, 0), pads=[(14.935, -23.6, 7)]),
    "zanzibar": dict(box=(-6.49, -5.7, 39.16, 39.6), scale=1, move=(3, 5), pads=[(-6.16, 39.24, 7)]),
    "komodo": dict(box=(-8.76, -8.4, 119.35, 119.58), scale=1.2, move=(-3, -52), erase=[(-8.58, 119.46)], pads=[(-8.562, 119.468, 7)]),
    "miyajima": dict(box=(34.2, 34.325, 132.24, 132.375), scale=2, move=(-29, -73),
                     sea=[(34.26, 34.4, 132, 132.275), (34.29, 34.4, 132, 132.3)], pads=[(34.298, 132.325, 6, 25)]),
    "borabora": dict(box=(-16.56, -16.43, -151.8, -151.69), scale=3.5, all=True, zoom=12, move=(-13, -6), pads=[(-16.495, -151.757, 5, 25)]),
    "tortuga": dict(box=(19.985, 20.105, -73.0, -72.58), scale=2.5, move=(0, 17), pads=[(20.022, -72.74, 6, 25)]),
}

with open("public/terrain.json") as f:
    pt = json.load(f)
with open("public/europa.json") as f:
    eu = json.load(f)
with open("public/mundo/indice.json") as f:
    pl = json.load(f)
# tamanho das células do planeta em unidades do mundo (as contas são as de terrain.ts)
DX = (pt["lon1"] - pt["lon0"]) / (pt["w"] - 1) * KM * math.cos(math.radians((pt["lat0"] + pt["lat1"]) / 2))
DZ = (pt["lat1"] - pt["lat0"]) / (pt["h"] - 1) * KM
DLON = (pl["lon1"] - pl["lon0"]) / (pl["w"] - 1)
DLAT = (pl["lat1"] - pl["lat0"]) / (pl["h"] - 1)
col = lambda lon: (lon - pl["lon0"]) / DLON
row = lambda lat: (lat - pl["lat0"]) / DLAT
PICO = (col(-9.5) - 235 / DX, row(38.6))     # ver AZORES em src/azores.ts


def mosaic(box, zoom):
    """Altitudes em mosaicos Web Mercator, e a função que as lê em (lat, lon)."""
    n = 2 ** zoom
    tx = lambda lon: (lon + 180) / 360 * n
    ty = lambda lat: (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n
    s, no, w, e = box
    x0, x1, y0, y1 = int(tx(w)), int(tx(e)), int(ty(no)), int(ty(s))

    def tile(xy):
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{xy[0]}/{xy[1]}.png"
        rgb = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(url, timeout=60).read())).convert("RGB"), dtype=np.float32)
        return rgb[..., 0] * 256 + rgb[..., 1] + rgb[..., 2] / 256 - 32768

    with ThreadPoolExecutor(16) as pool:
        rows = [np.hstack(list(pool.map(tile, [(x, y) for x in range(x0, x1 + 1)]))) for y in range(y0, y1 + 1)]
    pos = lambda lat, lon: ((ty(lat) - y0) * 256 - 0.5, (tx(lon) - x0) * 256 - 0.5)
    return np.vstack(rows), pos


def build(name, box, scale, pico=None, move=(0, 0), all=False, zoom=11, lakes=(), pads=(), erase=(), oval=None, sea=()):
    s, n, w, e = box
    mid, lon_mid = (s + n) / 2, (w + e) / 2
    kx = KM * math.cos(math.radians(mid))
    cw = math.ceil(((e - w) * kx * scale + 2 * MARGIN) / DX)
    ch = math.ceil(((n - s) * KM * scale + 2 * MARGIN) / DZ)
    if pico:
        c, r = PICO[0] + pico[0] / DX, PICO[1] + pico[1] / DZ
    else:
        c, r = col(lon_mid) + move[0] / DX, row(mid) + move[1] / DZ
    c, r = round(c - cw / 2), round(r - ch / 2)

    W, H = cw * FINE + 1, ch * FINE + 1
    lons = lon_mid + (np.arange(W) - (W - 1) / 2) * DX / FINE / scale / kx
    lats = mid + (np.arange(H) - (H - 1) / 2) * DZ / FINE / scale / KM
    LON, LAT = np.meshgrid(lons, lats)      # linha 0 = sul

    elev, pos = mosaic((lats[0], lats[-1], lons[0], lons[-1]), zoom)
    # só a ilha: tira as vizinhas que apareçam nas pontas
    py, px = pos(np.array([n, s]), np.array([w, e]))
    inside = np.zeros(elev.shape, bool)
    inside[max(0, int(py[0])):int(py[1]) + 1, max(0, int(px[0])):int(px[1]) + 1] = True
    for a, b, c0, c1 in sea:
        (y1, y0), (x0, x1) = pos(np.array([a, b]), np.array([c0, c1]))
        inside[max(0, int(y0)):max(0, int(y1)), max(0, int(x0)):max(0, int(x1))] = False
    parts, _ = label((elev > 0) & inside)
    size = np.bincount(parts.ravel())
    size[0] = 0
    mine = np.isin(parts, np.flatnonzero(size > 30)) if all else parts == size.argmax()
    elev = np.where(mine, elev, 0)

    pixel = 40075 * math.cos(math.radians(mid)) / 2 ** zoom / 256
    smooth = gaussian_filter(elev, max(0.5, DX / FINE / scale / pixel / 2.5))
    at = pos(LAT, LON)
    land = map_coordinates(mine.astype(np.float32), at, order=1) > 0.5
    h = map_coordinates(smooth, at, order=1)
    if oval:
        d = np.hypot((np.arange(W) - (W - 1) / 2)[None] * DX / FINE / oval[0], (np.arange(H) - (H - 1) / 2)[:, None] * DZ / FINE / oval[1])
        land, h = d <= 1, np.full(d.shape, float(oval[2]))
    assert not (land[0].any() or land[-1].any() or land[:, 0].any() or land[:, -1].any()), f"{name}: há terra na borda"

    unit = np.array([kx, KM]) * scale
    for la, lo, radius, *level in pads:
        d = np.hypot((LON - lo) * unit[0], (LAT - la) * unit[1])
        flat = level[0] if level else h[(d <= radius) & land].mean() if radius > 4 else h[(d <= radius) & land].max()
        k = np.clip((d - radius) / (radius * 0.9), 0, 1)
        h = flat + (h - flat) * k * k * (3 - 2 * k)
        print(f"  terreiro em {la}, {lo}: {flat:.0f} m, terra {land[d <= radius].mean():.0%}")
    step = max(1, math.ceil(h.max() / 250))
    out_lakes = []
    taken = np.zeros(W * H, bool)
    for title, color, la, lo, ry, rx in lakes:
        d = np.hypot((LAT - la) * KM / ry, (LON - lo) * kx / rx)
        cells = np.flatnonzero(((d <= 1) & land).ravel() & ~taken)
        taken[cells] = True
        level = float(h.ravel()[cells].min())      # o fundo da caldeira, onde está a lagoa verdadeira
        h.ravel()[cells] = level
        # as margens nunca ficam abaixo da água
        ring = (d > 1) & (d < 1.9) & ~taken.reshape(H, W)
        h[ring] = np.maximum(h[ring], level + step)
        out_lakes.append({"name": title, "color": color, "cells": cells.tolist()})
    q = np.where(land, np.round(np.clip(h, step, 254 * step) / step).astype(int) + 1, 0).astype(np.uint8)
    print(f"{name}: {W}x{H}, terra {land.sum()}, {cw * DX:.0f}x{ch * DZ:.0f} unidades, {int(h.max())} m")
    island = {
        "w": W, "h": H, "lon0": lons[0], "lat0": lats[0], "lon1": lons[-1], "lat1": lats[-1], "step": step,
        "col": c, "row": r, "cols": cw, "rows": ch,     # as células do planeta que ocupa
        "data": base64.b64encode(q.tobytes()).decode(),
    }
    if out_lakes:
        island["lakes"] = out_lakes
    return island, q


built = {name: build(name, **d) for name, d in ISLANDS.items()}
isles = {k: v[0] for k, v in built.items()}

# Nada se pode tapar: nem as ilhas umas às outras, nem o Pico, nem o retângulo de Portugal
rects = {k: (i["col"], i["row"], i["col"] + i["cols"], i["row"] + i["rows"]) for k, i in isles.items()}
with open("public/acores.json") as f:
    pc = json.load(f)
half = ((pc["lon1"] - pc["lon0"]) * KM * math.cos(math.radians((pc["lat0"] + pc["lat1"]) / 2)) * 1.25 / DX, (pc["lat1"] - pc["lat0"]) * KM * 1.25 / DZ)
rects["pico"] = (PICO[0] - half[0], PICO[1] - half[1], PICO[0] + half[0], PICO[1] + half[1])
# (as Berlengas ficam dentro do retângulo de Portugal, no mar)
rects["portugal"] = (pl["offC"] + eu["offC"], pl["offR"] + eu["offR"], pl["offC"] + eu["offC"] + pt["w"], pl["offR"] + eu["offR"] + pt["h"])
names = list(rects)
for i, a in enumerate(names):
    for b in names[i + 1:]:
        if {a, b} == {"berlengas", "portugal"}:
            continue
        A, B = rects[a], rects[b]
        assert A[2] <= B[0] or B[2] <= A[0] or A[3] <= B[1] or B[3] <= A[1], f"{a} e {b} tapam-se"


# Terra do planeta que cada ilha substitui, para se ver se alguma apaga (ou corta) uma vizinha
def planet_land(c0, r0, c1, r1):
    T, out = pl["tile"], np.zeros((r1 - r0, c1 - c0), bool)
    raw = np.frombuffer(zlib.decompress(base64.b64decode(eu["data"])), np.uint8).reshape(eu["h"], eu["w"])
    europe = np.cumsum(raw, axis=1, dtype=np.uint8) > 0
    europe[eu["offR"]:eu["offR"] + pt["h"], eu["offC"]:eu["offC"] + pt["w"]] = np.frombuffer(base64.b64decode(pt["data"]), np.uint8).reshape(pt["h"], pt["w"]) > 0
    tiles = {}
    for r in range(r0, r1):
        for c in range(c0, c1):
            ec, er = c - pl["offC"], r - pl["offR"]
            if 0 <= ec < eu["w"] and 0 <= er < eu["h"]:
                out[r - r0, c - c0] = europe[er, ec]
                continue
            key = (r // T, c // T)
            if key not in tiles:
                try:
                    with open(f"public/mundo/{key[0]}_{key[1]}.bin", "rb") as f:
                        code = np.frombuffer(zlib.decompress(f.read())[:T * T], np.uint8).reshape(T, T)
                    tiles[key] = np.cumsum(code, axis=1, dtype=np.uint8) > 0
                except FileNotFoundError:
                    tiles[key] = np.zeros((T, T), bool)
            out[r - r0, c - c0] = tiles[key][r % T, c % T]
    return out


for k in isles:
    c0, r0, c1, r1 = rects[k]
    P = 6
    parts, count = label(planet_land(c0 - P, r0 - P, c1 + P + 1, r1 + P + 1))
    for i in range(1, count + 1):
        rs, cs = np.nonzero(parts == i)
        rs, cs = rs + r0 - P, cs + c0 - P
        ins = ((rs >= r0) & (rs <= r1) & (cs >= c0) & (cs <= c1)).sum()
        if ins:
            print(f"  {k}: substitui {ins} de {len(rs)} células em {pl['lat0'] + rs.mean() * DLAT:.2f}, {pl['lon0'] + cs.mean() * DLON:.2f}")

# A terra verdadeira que sai do planeta, em troços [coluna, linha, células]
for k, d in ISLANDS.items():
    runs = []
    for la, lo in d.get("erase", ()):
        P, c, r = 60, round(col(lo)), round(row(la))
        parts, _ = label(planet_land(c - P, r - P, c + P + 1, r + P + 1))
        near = np.argwhere(parts > 0)
        a, b = near[np.hypot(*(near - P).T).argmin()]
        assert np.hypot(a - P, b - P) < 6, f"{k}: não há terra em {la}, {lo}"
        gone = parts == parts[a, b]
        print(f"  {k}: sai do planeta a ilha com {gone.sum()} células")
        assert not (gone[0].any() or gone[-1].any() or gone[:, 0].any() or gone[:, -1].any()), f"{k}: está pegada ao continente"
        for y, x in np.argwhere(gone):
            if runs and runs[-1][1] == y + r - P and runs[-1][0] + runs[-1][2] == x + c - P:
                runs[-1][2] += 1
            else:
                runs.append([int(x + c - P), int(y + r - P), 1])
    if runs:
        isles[k]["erase"] = runs

with open(OUT, "w") as f:
    json.dump({"fine": FINE, "islands": isles, "source": "Terrain Tiles (Mapzen, AWS Open Data)"}, f)

# Mapa-mundo: 8 células do planeta por píxel
img = np.array(Image.open(MAP).convert("RGB"))
sea, green, dry = (79, 163, 193), (133, 184, 92), (190, 184, 84)
top = img.shape[0] - 1


def paint(q, c0, r0, cw, ch, color):
    H, W = q.shape
    for y in range(int(r0) // 8, int(r0 + ch) // 8 + 1):
        for x in range(int(c0) // 8, int(c0 + cw) // 8 + 1):
            rs = np.clip(((np.arange(8) + y * 8 - r0) / ch * (H - 1)).round().astype(int), -1, H)
            cs = np.clip(((np.arange(8) + x * 8 - c0) / cw * (W - 1)).round().astype(int), -1, W)
            box = np.pad(q, 1)[np.ix_(rs + 1, cs + 1)] > 0
            if box.mean() > 0.2:
                img[top - y, x] = color


for k, (c0, r0, c1, r1) in list(rects.items())[:len(isles)]:
    img[top - r1 // 8 + (r1 % 8 < 4):top - r0 // 8 + 1, c0 // 8:c1 // 8 + 1] = sea
for i in isles.values():
    for c, r, n in i.get("erase", ()):
        img[top - r // 8, c // 8:(c + n - 1) // 8 + 1] = sea
for k, (c0, r0, c1, r1) in list(rects.items())[:len(isles)]:
    paint(built[k][1], c0, r0, c1 - c0, r1 - r0, dry if k in ("santorini", "galapagos", "pascoa") else green)
c0, r0, c1, r1 = rects["pico"]
paint(np.frombuffer(base64.b64decode(pc["data"]), np.uint8).reshape(pc["h"], pc["w"]), c0, r0, c1 - c0, r1 - r0, green)
Image.fromarray(img).quantize(64, dither=Image.Dither.NONE).save(MAP, optimize=True)
