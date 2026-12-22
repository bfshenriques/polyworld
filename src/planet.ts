// O resto do planeta à volta da Europa. O relevo vem em pedaços, que só se descarregam quando se chega perto,
// e o mapa fecha sobre si próprio: a coluna a seguir à última é a primeira.
import { unzlibSync } from "fflate";
import { Region, type Europe, type Zone } from "./europe";
import { patches } from "./noise";

export interface PlanetFile {
  w: number; h: number; lon0: number; lat0: number; lon1: number; lat1: number;
  offC: number; offR: number;       // onde começa a Europa
  top: number; tile: number; cols: number; tiles: number[]; v: string; zones: string;
}
interface Tile { code: Uint8Array; lakes: Uint8Array | null; used: number }

// a ordem é a de ZONES em tools/build_world.py
const WORLD_ZONES: Zone[] = ["temperado", "mediterraneo", "boreal", "artico", "estepe", "deserto", "tropical", "savana", "gelo"];
const ZONE_CELLS = 16;
const KEEP = 120;                   // pedaços em memória (uns 70 KB cada)
// Altitude da neve por latitude; perto da Europa passa aos poucos para a de lá, que é mais baixa
const SNOW: [number, number][] = [[-80, 0], [-64, 100], [-55, 700], [-45, 1500], [-35, 3300], [-20, 4900], [0, 4300], [28, 5000], [36, 3900], [43, 2700],
  [50, 1900], [60, 1000], [71, 420], [84, 60]];
const SNOW_BLEND = 700;             // células

const mod = (a: number, n: number) => ((a % n) + n) % n;

export class Planet extends Region {
  readonly turn: number;            // volta ao mundo, em unidades do mapa
  private readonly n: number;       // colunas numa volta
  private readonly size: number;
  private readonly alt: Float32Array;
  private readonly zones: Uint8Array;
  private readonly there: Uint8Array;
  private readonly tiles: (Tile | undefined)[] = [];
  private readonly coming = new Map<number, Promise<void>>();
  private clock = 0;
  private readonly blanks: [c0: number, r0: number, c1: number, r1: number][] = [];
  onLoad: () => void = () => {};
  constructor(private readonly pf: PlanetFile, private readonly eu: Europe,
    private readonly get: (file: string) => Promise<ArrayBuffer>) {
    super({ ...pf, step: 1, data: "" }, {
      id: "mu_", scale: 1, flora: "mundo", dx: eu.dx, dz: eu.dz,
      x: eu.x((pf.w - 1) / 2 - pf.offC), z: eu.z((pf.h - 1) / 2 - pf.offR),
    });
    this.n = pf.w - 1; this.size = pf.tile; this.turn = this.n * this.dx;
    this.alt = Float32Array.from({ length: 256 }, (_, v) => (v === 0 ? -1 : pf.top * ((v - 1) / 254) ** 2));
    this.zones = unzlibSync(Uint8Array.from(atob(pf.zones), c => c.charCodeAt(0)));
    this.there = new Uint8Array(pf.cols * Math.ceil(pf.h / pf.tile));
    for (const i of pf.tiles) this.there[i] = 1;
  }

  // ---------- Pedaços ----------
  private index(c: number, r: number) { return Math.floor(r / this.size) * this.pf.cols + Math.floor(mod(c, this.n) / this.size); }
  private *around(x: number, z: number, reach: number) {
    const { c, r } = this.toGrid(x, z), nc = reach / this.dx, nr = reach / this.dz, s = this.size;
    for (let j = Math.max(0, Math.floor((r - nr) / s)); j <= Math.min(this.h - 1, r + nr) / s; j++)
      for (let i = Math.floor((c - nc) / s); i <= (c + nc) / s; i++) yield this.index(i * s, j * s);
  }
  // Pede os pedaços que faltam à volta de um ponto. A promessa cumpre-se quando chegarem (ou falharem).
  need(x: number, z: number, reach: number): Promise<unknown> {
    const wait: Promise<void>[] = [];
    this.clock++;
    for (const i of this.around(x, z, reach)) {
      const t = this.tiles[i];
      if (t) t.used = this.clock;
      else if (this.there[i]) wait.push(this.coming.get(i) ?? this.fetch(i));
    }
    return Promise.all(wait);
  }
  private fetch(i: number) {
    const { cols, v } = this.pf, s2 = this.size * this.size;
    const p = this.get(`mundo/${Math.floor(i / cols)}_${i % cols}.bin?v=${v}`).then(buf => {
      const raw = unzlibSync(new Uint8Array(buf)), code = raw.subarray(0, s2);
      // cada byte é a diferença para o da esquerda
      for (let k = 0; k < s2; k++) if (k % this.size) code[k] += code[k - 1];
      const lakes = raw.length > s2 ? raw.subarray(s2) : null;
      this.clearHoles(i, code, lakes);
      this.tiles[i] = { code, lakes, used: this.clock };
      this.forget();
      this.onLoad();
    }).catch(err => console.warn("Falta um bocado do mapa:", err)) // volta a pedir-se no próximo "need"
      .finally(() => { this.coming.delete(i); });
    this.coming.set(i, p);
    return p;
  }
  // o que passou a mar, porque há lá uma ilha com relevo próprio
  private clearHoles(i: number, code: Uint8Array, lakes: Uint8Array | null) {
    const s = this.size, tc = (i % this.pf.cols) * s, tr = Math.floor(i / this.pf.cols) * s;
    for (const [c0, r0, c1, r1] of this.blanks)
      for (let r = Math.max(0, r0 - tr); r < Math.min(s, r1 - tr); r++)
        for (let c = Math.max(0, c0 - tc); c < Math.min(s, c1 - tc); c++) {
          const k = r * s + c;
          code[k] = 0;
          if (lakes) lakes[k >> 3] &= ~(1 << (k & 7));
        }
  }
  // Estas duas chamam-se antes de se pedirem pedaços
  cut(c0: number, r0: number, cols: number, rows: number) {
    super.cut(c0, r0, cols, rows);
    this.eu.cut(c0 - this.pf.offC, r0 - this.pf.offR, cols, rows);
  }
  blank(c0: number, r0: number, cols: number, rows: number) {
    this.blanks.push([c0, r0, c0 + cols, r0 + rows]);
    this.eu.blank(c0 - this.pf.offC, r0 - this.pf.offR, cols, rows);
  }
  private forget() {
    const live = this.tiles.flatMap((t, i) => (t ? [{ i, used: t.used }] : []));
    if (live.length <= KEEP) return;
    live.sort((a, b) => a.used - b.used);
    for (const { i } of live.slice(0, live.length - KEEP)) delete this.tiles[i];
  }
  ready(c0: number, r0: number, size: number) {
    // com uma margem, porque as cores e as árvores olham para as células vizinhas
    for (const r of [Math.max(0, r0 - 2), Math.min(this.h - 1, r0 + size + 2)]) for (const c of [c0 - 2, c0 + size + 2]) {
      const i = this.index(c, r);
      if (this.there[i] && !this.tiles[i]) return false;
    }
    return true;
  }

  // ---------- Grelha ----------
  wrap(c: number) { return mod(c, this.n); }
  get lastCol() { return Infinity; }
  covers(_x: number, z: number, margin = 0) {
    const r = (z - this.cz) / this.dz + (this.h - 1) / 2;
    return r >= margin && r <= this.h - 1 - margin;
  }
  private inEurope(c: number, r: number, edge: number) {
    const ec = c - this.pf.offC, er = r - this.pf.offR;
    return ec >= 0 && er >= 0 && ec < this.eu.w - edge && er < this.eu.h - edge;
  }
  m(c: number, r: number) {
    c = mod(c, this.n);
    if (r < 0 || r >= this.h) return -1;
    if (this.inEurope(c, r, 0)) return this.eu.m(c - this.pf.offC, r - this.pf.offR);
    const s = this.size, t = this.tiles[this.index(c, r)];
    return t ? this.alt[t.code[(r % s) * s + (c % s)]] : -1;
  }
  isLake(c: number, r: number) {
    c = mod(c, this.n);
    if (r < 0 || r >= this.h) return false;
    const s = this.size, t = this.tiles[this.index(c, r)];
    if (!t?.lakes) return false;
    const k = (r % s) * s + (c % s);
    return (t.lakes[k >> 3] >> (k & 7) & 1) === 1;
  }
  hasCell(c: number, r: number) { c = mod(c, this.n); return !this.inEurope(c, r, 1) && !this.inHole(c, r); }
  // Como na grelha normal, mas as colunas continuam para lá da borda (com a posição seguida, sem dar o salto)
  blocksNear(x: number, z: number, reach: number, size: number, each: (c0: number, r0: number, x: number, z: number, d: number) => void) {
    const { c, r } = this.toGrid(x, z), nc = reach / this.dx + size, nr = reach / this.dz + size;
    // "size" tem de dividir a volta, senão os blocos da borda não batiam certo: o que sobra fica no último
    const first = (v: number) => Math.floor(v / size) * size;
    const seen = new Set<number>();
    for (let r0 = Math.max(0, first(r - nr)); r0 < Math.min(this.h - 1, r + nr); r0 += size) {
      seen.clear();
      for (let k = c - nc; k < c + nc; k += size / 2) {
        const lap = Math.floor(k / this.n) * this.n, c0 = lap + first(k - lap);
        if (seen.has(c0)) continue;
        seen.add(c0);
        const bx = this.x(c0 + size / 2), bz = this.z(Math.min(r0 + size / 2, this.h - 1)), d = Math.hypot(bx - x, bz - z);
        if (d < reach) each(c0, r0, bx, bz, d);
      }
    }
  }
  // o mesmo ponto, dentro da primeira volta
  private lapped(x: number) { const west = this.x(0); return west + mod(x - west, this.turn); }
  isLand(x: number, z: number) { return super.isLand(this.lapped(x), z); }
  heightAt(x: number, z: number) { return super.heightAt(this.lapped(x), z); }
  latLon(x: number, z: number) {
    const { lat, lon } = super.latLon(x, z);
    return { lat, lon: mod(lon + 180, 360) - 180 };
  }

  // ---------- Natureza ----------
  // distância à Europa, em células
  private fromEurope(c: number, r: number) {
    const ec = mod(c, this.n) - this.pf.offC, er = r - this.pf.offR;
    return Math.hypot(Math.max(0, -ec, ec - this.eu.w + 1), Math.max(0, -er, er - this.eu.h + 1));
  }
  zone(c: number, r: number): Zone {
    c = mod(c, this.n);
    // encostado à Europa valem as zonas dela, com uma margem irregular, para não se notar a passagem
    const d = this.fromEurope(c, r);
    if (d < 44 && d < 4 + patches(c, r, 9, 21) * 40) return this.eu.zone(c - this.pf.offC, r - this.pf.offR);
    // fronteiras irregulares entre zonas
    const zc = Math.floor(mod(c + (patches(c, r, 9, 5) - 0.5) * 30, this.n) / ZONE_CELLS);
    const zr = Math.floor(Math.max(0, Math.min(this.h - 1, r + (patches(c, r, 9, 6) - 0.5) * 30)) / ZONE_CELLS);
    return WORLD_ZONES[this.zones[zr * (this.n / ZONE_CELLS) + zc]];
  }
  snowLine(c: number, r: number) {
    const k = Math.min(1, this.fromEurope(c, r) / SNOW_BLEND);
    const far = this.line(SNOW, r);
    return k < 1 ? far * k + this.eu.snowLine(0, r - this.pf.offR) * (1 - k) : far;
  }
}
