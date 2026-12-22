// Cercas: quando as paredes de madeira quase fecham um espaço, pode passar a cerca.
// Lá dentro, os animais domados dão comida, que fica à espera de ser recolhida.
import { SPECIES, stand, turn, type Animal, type AnimalModels, type Footing, type SpeciesId } from "./animals";
import { S, type Builds, type Piece } from "./building";

const MAX_CELLS = 100;       // maior do que isto já não é uma cerca
const PER_CELL = 2;          // animais por cada quadrado da grelha
const FULL_AFTER = 10;       // minutos de produção que cabem na cerca, até alguém a recolher
const VIEW = 70;             // km a que se veem os animais
const MARGIN = 0.8;          // folga até às paredes

type Cell = [number, number];
export interface PenSave { celulas: Cell[]; animais: SpeciesId[]; comida: number }
interface Resident { id: SpeciesId; a: Animal | null; x: number; z: number; heading: number; toX: number; toZ: number; wait: number; walkT: number; pace: number; graze: number }
export interface Pen { cells: Cell[]; residents: Resident[]; food: number; x: number; z: number }

// ---------- Detetar ----------
type Edge = Pick<Piece, "o" | "i" | "j">;
const edgeKey = (e: Edge) => `${e.o},${e.i},${e.j},0`;
const cellKey = (i: number, j: number) => `${i},${j}`;
const sides = (e: Edge): Cell[] => (e.o === "x" ? [[e.i, e.j - 1], [e.i, e.j]] : [[e.i - 1, e.j], [e.i, e.j]]);
const around = (i: number, j: number): { e: Edge; to: Cell }[] => [
  { e: { o: "z", i, j }, to: [i - 1, j] }, { e: { o: "z", i: i + 1, j }, to: [i + 1, j] },
  { e: { o: "x", i, j }, to: [i, j - 1] }, { e: { o: "x", i, j: j + 1 }, to: [i, j + 1] },
];
const ends = (e: Edge): Cell[] => (e.o === "x" ? [[e.i, e.j], [e.i + 1, e.j]] : [[e.i, e.j], [e.i, e.j + 1]]);
const edgesAt = (i: number, j: number): Edge[] => [{ o: "x", i, j }, { o: "x", i: i - 1, j }, { o: "z", i, j }, { o: "z", i, j: j - 1 }];

export interface Enclosure { cells: Cell[]; walls: Piece[]; gate: Edge | null; id: string }   // gate: null se já lá houver uma porta

// O espaço fechado, ou a que só falta uma parede, de que a parede p faz parte
export function findEnclosure(builds: Builds, p: Piece, taken: (i: number, j: number) => boolean, land: (e: Edge) => boolean): Enclosure | null {
  if (p.t === "telhado" || p.l) return null;
  const roofs = builds.all().filter(q => q.t === "telhado");
  const roofed = (i: number, j: number) => roofs.some(q => i >= q.i && i < q.i + (q.w ?? 1) && j >= q.j && j < q.j + (q.d ?? 1));
  // enche a partir de uma célula; null se escapar para fora ou se for uma casa ou outra cerca
  const fill = (from: Cell, gap: string): Cell[] | null => {
    const seen = new Set([cellKey(...from)]), cells = [from];
    for (const [i, j] of cells) {
      if (cells.length > MAX_CELLS || roofed(i, j) || taken(i, j)) return null;
      for (const { e, to } of around(i, j)) {
        const k = edgeKey(e), c = cellKey(...to);
        if (k === gap || builds.has(k) || seen.has(c)) continue;
        seen.add(c); cells.push(to);
      }
    }
    return cells;
  };
  const borders = (cells: Cell[], e: Edge) => sides(e).filter(([i, j]) => cells.some(c => c[0] === i && c[1] === j)).length === 1;
  const wallsOf = (cells: Cell[]) => {
    const out = new Map<string, Piece>();
    for (const [i, j] of cells) for (const { e } of around(i, j)) {
      const w = builds.get(edgeKey(e));
      if (w && borders(cells, w)) out.set(edgeKey(w), w);
    }
    return [...out.values()];
  };
  const done = (cells: Cell[], gate: Edge | null): Enclosure =>
    ({ cells, walls: wallsOf(cells), gate, id: cells.map(c => c.join()).sort().join(";") });

  // já fechado por todos os lados: o portão fica nesta parede, ou noutra que não segure nada em cima
  for (const from of sides(p)) {
    const cells = fill(from, "");
    if (!cells || !borders(cells, p)) continue;
    const walls = wallsOf(cells);
    if (walls.some(w => w.t === "porta")) return done(cells, null);
    const gate = [p, ...walls].find(w => canChange(builds, w));
    if (gate) return done(cells, gate);
  }
  // falta uma: experimenta cada aresta vazia entre dois cantos onde já chegam paredes ligadas a esta
  const touched = new Map<string, Cell>(ends(p).map(c => [cellKey(...c), c]));
  for (const [, [i, j]] of touched) {          // cresce enquanto se percorre
    if (touched.size > 400) break;
    for (const e of edgesAt(i, j)) if (builds.has(edgeKey(e))) for (const c of ends(e)) if (!touched.has(cellKey(...c))) touched.set(cellKey(...c), c);
  }
  let best: { cells: Cell[]; gap: Edge } | null = null;
  const tried = new Set<string>();
  for (const [i, j] of touched.values()) for (const gap of edgesAt(i, j)) {
    const k = edgeKey(gap);
    if (tried.has(k)) continue;
    tried.add(k);
    if (builds.has(k) || !ends(gap).every(c => touched.has(cellKey(...c))) || !land(gap)) continue;
    for (const from of sides(p)) {
      const cells = fill(from, k);
      if (cells && borders(cells, p) && borders(cells, gap) && cells.length > (best?.cells.length ?? 0)) best = { cells, gap };
    }
  }
  return best && done(best.cells, best.gap);
}
// Uma parede de madeira pode passar a cerca ou a portão se não segurar um andar de cima nem o telhado de uma casa
export function canChange(builds: Builds, w: Piece) {
  if (w.t !== "parede" || w.m || builds.has(`${w.o},${w.i},${w.j},1`)) return false;
  return !builds.all().some(q => q.t === "telhado" && sides(w).some(([i, j]) => i >= q.i && i < q.i + (q.w ?? 1) && j >= q.j && j < q.j + (q.d ?? 1)));
}

// ---------- As cercas do jogador ----------
export class Pens {
  readonly list: Pen[] = [];
  constructor(private readonly models: AnimalModels, private readonly foot: Footing) {}

  save(): PenSave[] { return this.list.map(p => ({ celulas: p.cells, animais: p.residents.map(r => r.id), comida: p.food })); }
  restore(saved: PenSave[]) {
    for (const s of saved) {
      const pen = this.create(s.celulas);
      pen.food = s.comida || 0;
      for (const id of s.animais) if (SPECIES[id]?.gives) this.put(pen, id);
    }
  }
  create(cells: Cell[]): Pen {
    const mid = (k: 0 | 1) => (cells.reduce((n, c) => n + c[k], 0) / cells.length + 0.5) * S;
    const pen: Pen = { cells, residents: [], food: 0, x: mid(0), z: mid(1) };
    this.list.push(pen);
    return pen;
  }
  dissolve(pen: Pen) { this.list.splice(this.list.indexOf(pen), 1); }

  capacity(pen: Pen) { return pen.cells.length * PER_CELL; }
  room(pen: Pen) { return this.capacity(pen) - pen.residents.length; }
  rate(pen: Pen) { return pen.residents.reduce((n, r) => n + SPECIES[r.id].gives!.food, 0); }
  isFull(pen: Pen) { return pen.residents.length > 0 && pen.food >= this.rate(pen) * FULL_AFTER; }
  holds(i: number, j: number) { return this.list.some(p => p.cells.some(c => c[0] === i && c[1] === j)); }
  // a cerca onde está um ponto, ou a que tem um lado a menos de "reach"
  at(x: number, z: number, reach = 0): Pen | null {
    const gap = (v: number, c: number) => Math.max(0, c * S - v, v - (c + 1) * S);
    let best: Pen | null = null, bd = reach;
    for (const p of this.list) for (const [i, j] of p.cells) {
      const d = Math.hypot(gap(x, i), gap(z, j));
      if (d <= bd) { bd = d; best = p; }
    }
    return best;
  }
  // as cercas a que uma parede pertence
  ofWall(p: Piece) { return this.list.filter(pen => this.touching(pen, p) === 1); }
  // uma parede nova que ficasse a atravessar uma cerca
  crossed(p: Piece) { return this.list.some(pen => this.touching(pen, p) === 2); }
  private touching(pen: Pen, p: Piece) {
    return p.t === "telhado" || p.l ? 0 : sides(p).filter(([i, j]) => pen.cells.some(c => c[0] === i && c[1] === j)).length;
  }

  // Um animal entra na cerca. Sem modelo (jogo gravado), só se desenha quando o jogador se aproxima.
  put(pen: Pen, id: SpeciesId, from?: { a: Animal; x: number; z: number; heading: number }) {
    const spot = this.spot(pen);
    const inside = from && pen.cells.some(([i, j]) => Math.floor(from.x / S) === i && Math.floor(from.z / S) === j);
    const at = inside ? from : { ...spot, heading: Math.random() * Math.PI * 2 };
    pen.residents.push({ id, a: from?.a ?? null, x: at.x, z: at.z, heading: at.heading, toX: spot.x, toZ: spot.z, wait: 0, walkT: 0, pace: 0, graze: 0 });
  }
  take(pen: Pen, id: SpeciesId) {
    const i = pen.residents.findIndex(r => r.id === id);
    if (i < 0) return null;
    const [r] = pen.residents.splice(i, 1);
    return { a: r.a ?? this.models.create(id), x: r.x, z: r.z, heading: r.heading };
  }
  collect(pen: Pen) {
    const n = Math.floor(pen.food);
    pen.food -= n;
    return n;
  }
  private spot(pen: Pen) {
    const [i, j] = pen.cells[Math.floor(Math.random() * pen.cells.length)];
    const r = () => MARGIN + Math.random() * (S - 2 * MARGIN);
    return { x: i * S + r(), z: j * S + r() };
  }

  // Todas produzem, mesmo com o jogador longe; só se mexem as que estão à vista. "real": segundos desde a última vez
  update(px: number, pz: number, dt: number, real: number, time: number) {
    for (const pen of this.list) {
      const rate = this.rate(pen);
      // o que já lá está nunca se perde, nem quando se tiram animais
      if (pen.food < rate * FULL_AFTER) pen.food = Math.min(rate * FULL_AFTER, pen.food + rate * real / 60);
      const near = Math.hypot(pen.x - px, pen.z - pz) < VIEW;
      for (const r of pen.residents) {
        if (!near) { r.a?.dispose(); r.a = null; continue; }
        if (!r.a) (r.a = this.models.create(r.id)).setHarness(true);
        this.step(pen, r, r.a, dt, time);
      }
    }
  }
  private step(pen: Pen, r: Resident, a: Animal, dt: number, time: number) {
    let moving = 0;
    const d = Math.hypot(r.toX - r.x, r.toZ - r.z);
    if (r.wait > 0) {
      r.wait -= dt;
      if (r.wait <= 0) { const s = this.spot(pen); r.toX = s.x; r.toZ = s.z; }
    } else if (d > 0.15) {
      const want = Math.atan2(r.toX - r.x, r.toZ - r.z), step = Math.min(d, 1.1 * dt);
      const nx = r.x + Math.sin(want) * step, nz = r.z + Math.cos(want) * step;
      r.heading = turn(r.heading, want, dt * 4);
      if (this.foot.free(r.x, r.z, nx, nz)) { r.x = nx; r.z = nz; moving = 1; }
      else r.wait = 0.5;
    } else r.wait = 3 + Math.random() * 7;
    r.pace += (moving - r.pace) * Math.min(1, dt * 6);
    r.walkT += dt * 5 * r.pace;
    r.graze += ((!moving && r.wait > 0.8 ? 1 : 0) - r.graze) * Math.min(1, dt * 2.5);
    stand(a.root, this.foot, r.x, r.z, r.heading, 0.6);
    a.animate(r.walkT, r.pace, r.graze, time + r.toX);
  }
}
