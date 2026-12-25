// Relevo: Portugal, as ilhas, o resto da Europa e o resto do planeta são grelhas independentes, cada uma no seu sítio do mundo.
// Para acrescentar uma ilha basta outra grelha: o continente e os jogos gravados não mudam.

import type { Planet } from "./planet";

export const EXAG = 12;           // exagero vertical (grava-se com o jogo: se mudar, as casas voltam a assentar no chão)
const ISLAND_TOP = 2.2;           // km: a esta altitude as ilhas têm a mesma altura que o resto do mundo
export const SEABED = -0.35;      // altura do fundo do mar

export interface TerrainFile {
  w: number; h: number;
  lon0: number; lat0: number; lon1: number; lat1: number;
  step: number; data: string;
  crater?: { lat: number; lon: number };
}
// Onde fica uma grelha no mundo e quanto se aumenta em relação ao tamanho real
export type Flora = "ilha" | "europa" | "mundo";
export interface Placement {
  id: string; x: number; z: number; scale: number; flora?: Flora;
  moved?: boolean;            // não está no sítio verdadeiro, e à volta não há coordenadas
  dx?: number; dz?: number;   // tamanho da célula, para continuar a grelha de outra
}

export class Terrain {
  readonly w: number; readonly h: number;
  readonly dx: number; readonly dz: number; // km por célula
  readonly meters: Float32Array;            // altitude em metros, -1 = mar
  readonly cx: number; readonly cz: number; // centro, em coordenadas do mundo
  readonly id: string;                      // prefixo dos blocos gravados ("" no continente)
  readonly flora?: Flora;
  readonly moved: boolean;
  constructor(readonly f: TerrainFile, at: Placement = { id: "", x: 0, z: 0, scale: 1 }) {
    this.id = at.id; this.cx = at.x; this.cz = at.z; this.flora = at.flora; this.moved = !!at.moved;
    this.w = f.w; this.h = f.h;
    const midLat = ((f.lat0 + f.lat1) / 2) * Math.PI / 180;
    this.dx = at.dx ?? ((f.lon1 - f.lon0) / (f.w - 1)) * 111.32 * Math.cos(midLat) * at.scale;
    this.dz = at.dz ?? ((f.lat1 - f.lat0) / (f.h - 1)) * 111.32 * at.scale;
    const bytes = Uint8Array.from(atob(f.data), c => c.charCodeAt(0));
    this.meters = new Float32Array(bytes.length);
    bytes.forEach((v, i) => (this.meters[i] = v === 0 ? -1 : (v - 1) * f.step));
  }
  // grelha -> mundo
  x(c: number) { return this.cx + (c - (this.w - 1) / 2) * this.dx; }
  z(r: number) { return this.cz + (r - (this.h - 1) / 2) * this.dz; }
  m(c: number, r: number) { return this.meters[r * this.w + c]; }
  // a célula é desta grelha? (a Europa deixa o sítio de Portugal para a grelha dele)
  hasCell(c: number, r: number) { return !this.inHole(c, r); }
  // Retângulos (em células) onde há uma ilha com relevo próprio: esta grelha não desenha lá nada
  protected readonly holes: [c0: number, r0: number, c1: number, r1: number][] = [];
  protected inHole(c: number, r: number) { return this.holes.some(([c0, r0, c1, r1]) => c >= c0 && c < c1 && r >= r0 && r < r1); }
  // Abre um buraco para uma ilha (o que lá havia passa a mar)
  cut(c0: number, r0: number, cols: number, rows: number) {
    this.holes.push([c0, r0, c0 + cols, r0 + rows]);
    this.blank(c0, r0, cols + 1, rows + 1);
  }
  // Passa a mar um retângulo de vértices
  blank(c0: number, r0: number, cols: number, rows: number) {
    for (let r = Math.max(0, r0); r < Math.min(this.h, r0 + rows); r++)
      for (let c = Math.max(0, c0); c < Math.min(this.w, c0 + cols); c++) this.sink(r * this.w + c);
  }
  protected sink(i: number) { this.meters[i] = -1; }
  // O planeta dá a volta e o relevo dele chega aos pedaços; nas outras grelhas isto não faz diferença
  wrap(c: number) { return c; }                                     // coluna dentro da grelha
  get lastCol() { return this.w - 1; }                              // onde acabam as células
  ready(_c0: number, _r0: number, _size: number) { return true; }   // já se conhece o relevo deste bloco?
  // água acima do nível do mar: tem altitude, mas não é terra
  isLake(_c: number, _r: number) { return false; }
  lakeGreen(_c: number, _r: number) { return false; }                // lago verde em vez de azul
  // célula encostada ao mar
  coastal(c: number, r: number) {
    for (let j = Math.max(0, r - 1); j <= Math.min(this.h - 1, r + 2); j++)
      for (let i = Math.max(0, c - 1); i <= Math.min(this.lastCol, c + 2); i++) if (this.m(i, j) < 0) return true;
    return false;
  }
  // Nas ilhas as encostas do meio sobem mais do que o cume, para o vulcão ser um cone e não uma torre
  y(meters: number) {
    if (meters < 0) return SEABED;
    const km = this.flora === "ilha" ? ISLAND_TOP * (meters / 1000 / ISLAND_TOP) ** 0.72 : meters / 1000;
    return km * EXAG + 0.04;
  }

  // posição do mundo -> índices fracionários da grelha
  toGrid(x: number, z: number) {
    return { c: (x - this.cx) / this.dx + (this.w - 1) / 2, r: (z - this.cz) / this.dz + (this.h - 1) / 2 };
  }
  // está dentro desta grelha? (margin em células)
  covers(x: number, z: number, margin = 0) {
    const { c, r } = this.toGrid(x, z);
    return c >= margin && r >= margin && c <= this.w - 1 - margin && r <= this.h - 1 - margin;
  }
  // distância (em unidades do mundo) até à borda da grelha; 0 lá dentro
  distance(x: number, z: number) {
    const hw = ((this.w - 1) / 2) * this.dx, hh = ((this.h - 1) / 2) * this.dz;
    return Math.hypot(Math.max(0, Math.abs(x - this.cx) - hw), Math.max(0, Math.abs(z - this.cz) - hh));
  }
  // blocos de "size" células com o centro a menos de "reach" de um ponto
  blocksNear(x: number, z: number, reach: number, size: number, each: (c0: number, r0: number, x: number, z: number, d: number) => void) {
    const { c, r } = this.toGrid(x, z);
    const nc = reach / this.dx + size, nr = reach / this.dz + size;
    const from = (v: number) => Math.max(0, Math.floor(v / size) * size);
    for (let r0 = from(r - nr); r0 < Math.min(this.h - 1, r + nr); r0 += size) {
      for (let c0 = from(c - nc); c0 < Math.min(this.w - 1, c + nc); c0 += size) {
        const bx = this.x(Math.min(c0 + size / 2, this.w - 1)), bz = this.z(Math.min(r0 + size / 2, this.h - 1));
        const d = Math.hypot(bx - x, bz - z);
        if (d < reach) each(c0, r0, bx, bz, d);
      }
    }
  }
  isLand(x: number, z: number) {
    const { c, r } = this.toGrid(x, z);
    const ci = Math.round(c), ri = Math.round(r);
    if (ci < 0 || ri < 0 || ci >= this.w || ri >= this.h) return false;
    return this.m(ci, ri) >= 0 && !this.isLake(ci, ri);
  }
  // altura do mundo, interpolada pelos triângulos tal como a malha os desenha
  heightAt(x: number, z: number) {
    const { c, r } = this.toGrid(x, z);
    const c0 = Math.max(0, Math.min(this.w - 2, Math.floor(c)));
    const r0 = Math.max(0, Math.min(this.h - 2, Math.floor(r)));
    const fc = c - c0, fr = r - r0;
    const h = (cc: number, rr: number) => this.y(this.m(cc, rr));
    const a = h(c0, r0), b = h(c0 + 1, r0), d = h(c0, r0 + 1), e = h(c0 + 1, r0 + 1);
    return fc + fr <= 1
      ? a + (b - a) * fc + (d - a) * fr
      : e + (d - e) * (1 - fc) + (b - e) * (1 - fr);
  }
  latLon(x: number, z: number) {
    const { c, r } = this.toGrid(x, z);
    const f = this.f;
    return {
      lon: f.lon0 + (c / (this.w - 1)) * (f.lon1 - f.lon0),
      lat: f.lat0 + (r / (this.h - 1)) * (f.lat1 - f.lat0),
    };
  }
  fromLatLon(lat: number, lon: number) {
    const f = this.f;
    const c = ((lon - f.lon0) / (f.lon1 - f.lon0)) * (this.w - 1);
    const r = ((lat - f.lat0) / (f.lat1 - f.lat0)) * (this.h - 1);
    return { x: this.x(c), z: this.z(r) };
  }
}

// O mundo todo: Portugal, ilhas, a Europa à volta e o resto do planeta. Onde duas grelhas se tapam, vale a primeira.
export class World {
  readonly all: Terrain[];
  constructor(readonly main: Terrain, readonly islands: Terrain[], readonly europe: Terrain, readonly planet: Planet) {
    this.all = [...islands, main, europe, planet];
  }
  island(id: string) { return this.islands.find(i => i.id === `${id}_`)!; }
  // chão que não é do relevo, por cima do mar (a Atlântida): a altura, ou null onde não há
  deck: (x: number, z: number) => number | null = () => null;
  patchAt(x: number, z: number) { return this.all.find(t => t.covers(x, z)) ?? null; }
  isLand(x: number, z: number) { return this.deck(x, z) !== null || (this.patchAt(x, z)?.isLand(x, z) ?? false); }
  heightAt(x: number, z: number) { return this.deck(x, z) ?? this.patchAt(x, z)?.heightAt(x, z) ?? SEABED; }
  // coordenadas reais; no mar entre Portugal e os Açores não há, porque a viagem foi encurtada
  latLon(x: number, z: number) {
    const t = this.patchAt(x, z);
    if (t === this.europe && x < this.main.x(0) && this.islands.some(i => i.moved && i.distance(x, z) < 170)) return null;
    return t?.latLon(x, z) ?? null;
  }
  metersAt(x: number, z: number) {
    const t = this.patchAt(x, z);
    if (!t) return -1;
    const { c, r } = t.toGrid(x, z);
    return t.m(Math.round(c), Math.round(r));
  }
  // Só se acaba o mapa junto aos polos: para os lados dá a volta
  inMap(x: number, z: number) { return this.planet.covers(x, z, 3); }
  // já chegou o relevo deste sítio?
  ready(x: number, z: number) {
    const t = this.patchAt(x, z);
    if (!t) return true;
    const { c, r } = t.toGrid(x, z);
    return t.ready(Math.floor(c), Math.floor(r), 1);
  }
  // quem passa a borda do mapa aparece do outro lado: quanto é preciso somar a x
  lap(x: number) {
    const { turn } = this.planet, west = this.planet.x(0);
    return x < west ? turn : x >= west + turn ? -turn : 0;
  }
  // de um ponto a outro pelo lado mais curto do planeta
  gap(fromX: number, toX: number) {
    const { turn } = this.planet, d = toX - fromX;
    return d - Math.round(d / turn) * turn;
  }
  // a terra mais próxima de um ponto (entre as que já se conhecem), onde "ok" deixar
  shore(x: number, z: number, reach: number, ok: (x: number, z: number) => boolean = () => true) {
    for (let d = 0; d <= reach; d += 2) {
      const n = Math.max(1, Math.ceil(d * 2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
        if (this.inMap(px, pz) && this.isLand(px, pz) && this.ready(px, pz) && ok(px, pz)) return { x: px, z: pz };
      }
    }
    return null;
  }
  // nome do bloco onde fica um ponto, igual ao que a vegetação usa
  chunkAt(x: number, z: number, size: number) {
    const t = this.patchAt(x, z) ?? this.main;
    const { c, r } = t.toGrid(x, z);
    return `${t.id}${Math.floor(r / size) * size}_${Math.floor(t.wrap(c) / size) * size}`;
  }
  // o contrário: o meio do bloco com esse nome
  chunkCenter(key: string, size: number) {
    const [, id, r, c] = /^(.*?)(\d+)_(\d+)$/.exec(key) ?? [];
    const t = this.all.find(t => t.id === id);
    return t ? { x: t.x(+c + size / 2), z: t.z(+r + size / 2) } : null;
  }
}
