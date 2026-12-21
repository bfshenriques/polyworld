"""
Gera o terreno do protótipo a partir de dados reais.

Fontes:
  - Relevo: ETOPO10 (derivado do ETOPO1 da NOAA, ~18 km por célula)
    https://github.com/g2e/etopo10  (ficheiro etopo10_bed_g_i2.bin)
  - Linha de costa: global-land-mask (pip install global-land-mask), ~1 km

O relevo de 18 km é suave demais, por isso é interpolado para a grelha
final e recebe algum "ruído" determinístico para dar textura low poly.
O resultado é guardado em public/terrain.json:
  { w, h, lon0, lat0, lon1, lat1, step, data }   (data = base64 de uint8)
Cada byte: 0 = mar; 1..255 = terra, altitude = (byte - 1) * step metros.

Uso:
  python3 tools/build_terrain.py caminho/para/etopo10_bed_g_i2.bin
"""
import base64
import json
import sys

import numpy as np
from global_land_mask import globe
from scipy.ndimage import map_coordinates

# Área: Portugal continental com um pouco de mar e de Espanha à volta
LON0, LON1 = -10.0, -5.6
LAT0, LAT1 = 36.7, 42.4
W, H = 170, 250  # colunas (oeste-este) x linhas (sul-norte), ~2,3 km por célula
STEP = 8  # metros por unidade guardada

src = sys.argv[1] if len(sys.argv) > 1 else "etopo10_bed_g_i2.bin"
ncols, nrows, cell = 2161, 1081, 1 / 6
grid = np.fromfile(src, dtype="<i2").reshape(nrows, ncols).astype(np.float32)
# A grelha ASCII começa no canto superior: linha 0 = latitude 90
lons = np.linspace(LON0, LON1, W)
lats = np.linspace(LAT0, LAT1, H)
LON, LAT = np.meshgrid(lons, lats)  # LAT[0] = sul
col = (LON + 180) / cell
row = (90 - LAT) / cell
elev = map_coordinates(grid, [row, col], order=3, mode="nearest")

land = globe.is_land(LAT, LON)


def noise(seed, scale):
    rng = np.random.default_rng(seed)
    n = rng.standard_normal((H // scale + 3, W // scale + 3)).astype(np.float32)
    r = np.linspace(0, n.shape[0] - 3, H)
    c = np.linspace(0, n.shape[1] - 3, W)
    R, C = np.meshgrid(r, c, indexing="ij")
    return map_coordinates(n, [R, C], order=3)


detail = noise(1, 12) * 0.6 + noise(2, 5) * 0.3 + noise(3, 2) * 0.1
base = np.clip(elev, 0, None)
# Cristas: ruído "ridged" (1 - |n|) que cria cumes afiados, só onde já há serra.
# Não é relevo real ao detalhe: é textura plausível por cima do relevo real de 18 km.
ridge = (1 - np.abs(noise(4, 6))) ** 2 * 0.65 + (1 - np.abs(noise(5, 3))) ** 2 * 0.35
mountain = np.clip((base - 250) / 700, 0, 1)  # 0 abaixo de 250 m, 1 acima de 950 m
# Mais textura nas zonas altas, um pouco nas baixas
h = base * (1 + 0.35 * detail) + 25 * np.abs(detail) + 6
h = h + mountain * ridge * base * 0.55
h = np.where(land, np.clip(h, STEP, 254 * STEP), 0)

q = np.where(land, np.round(h / STEP).astype(np.int32) + 1, 0).clip(0, 255).astype(np.uint8)
out = {
    "w": W, "h": H, "lon0": LON0, "lat0": LAT0, "lon1": LON1, "lat1": LAT1,
    "step": STEP, "data": base64.b64encode(q.tobytes()).decode(),
    "source": "ETOPO10 (NOAA ETOPO1) + global-land-mask",
}
with open("public/terrain.json", "w") as f:
    json.dump(out, f)
print("terra:", land.mean().round(3), "alt máx (m):", int(h.max()), "bytes:", len(out["data"]))
