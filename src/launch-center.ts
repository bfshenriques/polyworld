// O centro de lançamento de foguetões do Cabo Canaveral, na Florida. Ao ser descoberto lança logo um foguetão; depois,
// lança outro sempre que alguém pisa o botão vermelho. Os dois propulsores voltam e aterram sozinhos, e a plataforma vai
// ao hangar buscar o foguetão seguinte. Sobe-se à torre de elevador, até à porta da cápsula.
// O foguetão "Andorinha", os edifícios e o emblema são inventados para este jogo: não pôr aqui o logótipo de nenhuma agência.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, joint, loft, ring, v, type Gaze, type Ground, type Model } from "./landmark-parts";
import { limb, palm } from "./world-landmarks";

const CREAM = "#f7f1e3", CREAM_DARK = "#e6dcc8", TEAL = "#1f8f8c", TEAL_DARK = "#14605f", ORANGE = "#f2793a", GOLD = "#ffc53d", PLUM = "#43264f";
const RED = "#d8432f", DARK = "#2c3038", GREY = "#8d959c", STEEL = "#b9c0c4", CONCRETE = ["#cfc9bc", "#c4bdae", "#d8d2c6"], GLASS = "#8fd6ea";

// ---------- Onde está cada coisa (x para nascente, onde fica o mar; z para norte) ----------
const DECK = { x0: 4, x1: 24, z0: -8, z1: 12.5, h: 3 };       // a base de lançamento
const RAMP = { from: -8, half: 5 };
const PAD = 14;                                               // x do foguetão, na base. O z é 0
const HANGAR = { x: -27, w: 8, d: 9, h: 48, door: 5.4, top: 44 };
const TOWER = { x: PAD, z: 8.2, half: 2.4 };
const CAB = { x: TOWER.x - TOWER.half - 1.5, z: TOWER.z, half: 1.4 };
const MOVER = { h: 2.4, half: 4.2 };                          // a plataforma que leva o foguetão
const HATCH = 25.4;                                           // altura da porta da cápsula, a contar da base do foguetão
const CONTROL = { x: -6, z: -22, w: 8, d: 4.6, h: 0.5 };
const BUTTON = { x: -6, z: -14.6, r: 1.6 };
const CLOCK = { x: 5, z: -19 };
const LANDING = [{ x: 4, z: 27 }, { x: 19, z: 26 }], LANDING_R = 5;
const SIDE = 3.5;                                             // distância de cada propulsor ao eixo

// ---------- Os tempos, em segundos a contar da ignição ----------
const COUNT = 10, FIRST = 5;           // a contagem do botão, e a da descoberta
const SPLIT = 6;                       // largam-se os propulsores
const GONE = 14;                       // já não se vê o foguetão
const LAND = [19, 20.4];               // aterra cada propulsor
const BACK = [24, 36], SINK = [27, 33], OUT = [39, 53];       // a plataforma volta ao hangar; os propulsores descem; sai o foguetão novo
const CAB_SPEED = 6;

const clamp = (k: number) => Math.max(0, Math.min(1, k));
const part = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const smooth = (t: number, a: number, b: number) => { const k = part(t, a, b); return k * k * (3 - 2 * k); };
// onde vai o foguetão, a contar do sítio de onde saiu
const flightAt = (t: number) => {
  const k = Math.max(0, t), turn = Math.max(0, k - 3);
  return { x: turn * turn * 1.1, y: k * k * 2.3, tilt: -Math.min(0.42, turn * 0.07) };
};

// ---------- O emblema: uma andorinha a subir à frente do sol ----------
// Desenhado num plano, virado para +z, com "k" de raio
function emblem(s: B.Scene, P: B.Mesh[], k: number, put: (m: B.Mesh) => void) {
  const slab = (pts: [number, number][], z0: number, z1: number, hex: string) => {
    const m = paint(loft(s, [z0, z1].map(z => pts.map(([x, y]) => v(x * k, y * k, z * k))), () => hex, hex), hex);
    put(m); P.push(m);
  };
  const hexagon = (r: number) => Array.from({ length: 6 }, (_, i): [number, number] => [Math.sin((i * Math.PI) / 3) * r, Math.cos((i * Math.PI) / 3) * r]);
  slab(hexagon(1), 0, 0.04, GOLD);
  slab(hexagon(0.9), 0.03, 0.07, PLUM);
  const sun = (r: number) => Array.from({ length: 11 }, (_, i): [number, number] => [Math.cos((i * Math.PI) / 10) * r, -0.42 + Math.sin((i * Math.PI) / 10) * r]);
  slab(sun(0.62), 0.06, 0.09, ORANGE);
  slab(sun(0.44), 0.08, 0.11, GOLD);
  for (const [w, y] of [[0.68, -0.48], [0.5, -0.6]]) slab([[-w, y - 0.035], [w, y - 0.035], [w, y + 0.035], [-w, y + 0.035]], 0.08, 0.11, TEAL);
  // o pássaro, virado para cima e para a direita
  const c = Math.cos(-0.5), n = Math.sin(-0.5), bird = (pts: [number, number][], hex = CREAM) => slab(pts.map(([x, y]) => [x * c - y * n, x * n + y * c + 0.08]), 0.11, 0.16, hex);
  bird([[0, 0.5], [0.09, 0.34], [0.09, 0], [0, -0.22], [-0.09, 0], [-0.09, 0.34]]);
  for (const e of [-1, 1]) {
    bird([[e * 0.05, 0.32], [e * 0.34, 0.24], [e * 0.36, 0.1], [e * 0.05, 0.06]]);
    bird([[e * 0.33, 0.24], [e * 0.72, -0.12], [e * 0.36, 0.1]]);
    bird([[0, -0.05], [e * 0.06, -0.12], [e * 0.2, -0.56], [0, -0.22]]);
  }
}
// moldado a um cilindro de raio "r" com o eixo ao alto
const wrap = (r: number, y: number, side: 1 | -1) => (m: B.Mesh) => {
  const p = m.getVerticesData(B.VertexBuffer.PositionKind)!;
  for (let i = 0; i < p.length; i += 3) {
    const a = p[i] / r, out = r + p[i + 2];
    p[i] = Math.sin(a) * out * side; p[i + 1] += y; p[i + 2] = Math.cos(a) * out * side;
  }
  m.setVerticesData(B.VertexBuffer.PositionKind, p);
};
const flat = (x: number, y: number, z: number, turn: number) => (m: B.Mesh) => { place(m, x, y, z, 1, 1, 1, 0, turn); m.bakeCurrentTransformIntoVertices(); };

// ---------- O foguetão ----------
const turned = (s: B.Scene, P: B.Mesh[], shape: [y: number, r: number][], sides: number, tone: (i: number, k: number) => string) =>
  P.push(loft(s, shape.map(([y, r]) => ring(v(0, y, 0), r, r, sides)), tone, DARK));
function bell(s: B.Scene, P: B.Mesh[], x: number, z: number, r: number, y = 1) {
  P.push(paint(place(cyl(s, 1.2, r * 0.9, r * 2, 10), x, y - 0.55, z), GREY), paint(place(cyl(s, 0.12, r * 2.1, r * 2.1, 10), x, y - 1.1, z), DARK));
}
interface Fire { node: B.TransformNode; set(power: number, time: number): void }

function rocketModel(s: B.Scene, parent: B.TransformNode, mat: B.Material, fire: (parent: B.TransformNode, y: number, r: number, long: number) => Fire) {
  const all = joint(s, parent, 0, 0, 0), P: B.Mesh[] = [], G: B.Mesh[] = [];
  const done = (name: string, to: B.TransformNode) => { const m = merge(name, P.splice(0), mat); m.parent = to; return m; };
  // [altura, raio, cor do troço que começa aqui]
  const body: [number, number, string][] = [[1, 1.95, DARK], [1.8, 2.15, TEAL], [4.4, 2.3, CREAM], [7, 2.36, CREAM], [15, 2.34, "xadrez"], [16, 2.33, "xadrez"], [17, 2.31, CREAM],
    [18.6, 2.25, ORANGE], [20, 2.02, CREAM], [23.4, 1.95, TEAL], [24, 1.94, CREAM], [27.4, 1.72, CREAM], [29.4, 1.25, ORANGE], [31.2, 0.62, ORANGE], [32.3, 0.12, ORANGE]];
  turned(s, P, body.map(([y, r]) => [y, r]), 16, (i, k) => (body[i][2] === "xadrez" ? ((i + k) % 2 ? DARK : CREAM) : body[i][2] === CREAM && k % 4 === 0 ? CREAM_DARK : body[i][2]));
  limb(s, P, v(0, 32.2, 0), v(0, 34, 0), 0.09, 0.05, RED, 5);
  for (const [x, z] of [[0, 0], [1.05, 0], [-1.05, 0], [0, 1.05], [0, -1.05]]) bell(s, P, x, z, 0.5);
  // quatro asas em cauda de andorinha
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, at = (r: number, y: number, off: number) => v(Math.cos(a) * r - Math.sin(a) * off, y, Math.sin(a) * r + Math.cos(a) * off);
    P.push(loft(s, [-0.13, 0.13].map(o => [at(2.1, 7.4, o), at(2.1, 2, o), at(4.4, 0.3, o), at(4.2, 2.6, o)]), () => TEAL_DARK, TEAL));
    P.push(loft(s, [-0.17, 0.17].map(o => [at(4.2, 2.7, o), at(4.05, 1.3, o), at(4.5, 0.2, o), at(4.6, 1.6, o)]), () => ORANGE, ORANGE));
  }
  for (const e of [1, -1] as const) emblem(s, P, 1.75, wrap(2.37, 11, e));
  // cápsula: a porta, do lado da torre, e janelas à volta
  P.push(paint(place(box(s, 1.15, 1.9, 0.25), 0, HATCH + 1, 1.83), TEAL_DARK), paint(place(box(s, 0.9, 1.6, 0.3), 0, HATCH + 1, 1.85), GOLD));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, x = Math.cos(a), z = Math.sin(a);
    P.push(paint(place(ico(s, 0.42, 1), x * 1.72, 26.5, z * 1.72, 1, 1, 1), STEEL));
    G.push(paint(place(ico(s, 0.34, 1), x * 1.86, 26.5, z * 1.86), GLASS));
  }
  done("andorinha", all);
  const glow = new B.StandardMaterial("andorinhaJanelas", s);
  glow.specularColor = B.Color3.Black(); glow.emissiveColor = new B.Color3(0.4, 0.45, 0.45);
  merge("andorinhaJanelas", G, glow).parent = all;
  const main = fire(all, 0, 1.55, 11);

  const boosters = [-1, 1].map(e => {
    const node = joint(s, parent, e * SIDE, 0, 0);
    turned(s, P, [[1, 0.95], [1.7, 1.02], [3, 1.05], [12.6, 1.05], [13.6, 1.05], [15.4, 0.72], [16.8, 0.1]], 12, (i, k) => [DARK, ORANGE, k % 3 ? CREAM : CREAM_DARK, TEAL, ORANGE, ORANGE][i]);
    bell(s, P, 0, 0, 0.62);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2; P.push(paint(place(box(s, 0.9, 0.14, 0.9), Math.cos(a) * 1.35, 12.2, Math.sin(a) * 1.35, 1, 1, 1, 0, -a), GREY)); }
    for (const y of [4, 11.4]) P.push(beam(s, v(-e * 0.9, y, 0), v(-e * (SIDE - 2.2), y, 0), 0.35, DARK));
    done("propulsor", node);
    // pernas que se abrem para aterrar
    const legs = Array.from({ length: 4 }, (_, i) => {
      const a = (i * Math.PI) / 2, turn = joint(s, node, Math.cos(a) * 1.02, 1.7, Math.sin(a) * 1.02), leg = joint(s, turn, 0, 0, 0);
      turn.rotation.y = -a;
      limb(s, P, v(0.06, 0, 0), v(0.06, 4, 0), 0.24, 0.12, DARK, 5);
      P.push(paint(place(box(s, 0.22, 0.6, 0.6), 0.06, 4, 0), GREY));
      done("propulsorPerna", leg);
      return leg;
    });
    return { e, node, legs, fire: fire(node, 0, 0.75, 7) };
  });
  return { all, main, boosters };
}

// ---------- Gente ----------
function person(s: B.Scene, parent: B.TransformNode, mat: B.Material, x: number, y: number, z: number, turn: number, o: { suit: string; trim: string; skin: string; hair?: string }) {
  const all = joint(s, parent, x, y, z), P: B.Mesh[] = [], astronaut = !o.hair, w = astronaut ? 1.35 : 1;
  all.rotation.y = turn;
  for (const e of [-1, 1]) { limb(s, P, v(e * 0.2, 0.1, 0), v(e * 0.18, 0.85, 0), 0.15 * w, 0.17 * w, astronaut ? o.suit : DARK, 6); P.push(paint(place(box(s, 0.28 * w, 0.2, 0.46), e * 0.2, 0.1, 0.06), astronaut ? o.trim : "#4a3a30")); }
  limb(s, P, v(0, 0.75, 0), v(0, 1.45, 0), 0.32 * w, 0.27 * w, o.suit);
  P.push(paint(place(cyl(s, 0.12, 0.68 * w, 0.68 * w, 8), 0, 0.95, 0), o.trim));
  if (astronaut) {
    P.push(paint(place(box(s, 0.62, 0.85, 0.35), 0, 1.2, -0.42), STEEL), paint(place(box(s, 0.3, 0.2, 0.1), 0, 1.25, 0.38), o.trim));
    P.push(paint(place(ico(s, 0.46, 2), 0, 1.86, 0), o.suit), paint(place(ico(s, 0.36, 2), 0, 1.88, 0.17), GOLD));
  } else {
    P.push(paint(place(ico(s, 0.3, 2), 0, 1.76, 0), o.skin), paint(place(ico(s, 0.32, 1), 0, 1.86, -0.07, 1, 0.85, 1), o.hair!));
    for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.045, 0), e * 0.12, 1.78, 0.28), DARK), paint(place(box(s, 0.1, 0.22, 0.2), e * 0.31, 1.76, 0), DARK));
    P.push(beam(s, v(0.31, 1.7, 0.05), v(0.1, 1.6, 0.32), 0.04, DARK));
  }
  merge("pessoaBase", P.splice(0), mat).parent = all;
  const arms = [-1, 1].map(e => {
    const a = joint(s, all, e * 0.33 * w, 1.38, 0);
    limb(s, P, v(0, 0, 0), v(e * 0.12, -0.6, 0.05), 0.12 * w, 0.09 * w, o.suit, 6);
    P.push(paint(place(ico(s, 0.12 * w), e * 0.13, -0.68, 0.06), astronaut ? o.trim : o.skin));
    merge("pessoaBraco", P.splice(0), mat).parent = a;
    return a;
  });
  return { all, arms, y };
}

export function launchCenter(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  // tudo o que é cimento fica à mesma altura, um nada acima do ponto mais alto do chão, que ali é quase liso
  let base = 0;
  for (let x = -36; x <= 26; x += 2) for (let z = -28; z <= 32; z += 2) base = Math.max(base, low(x, z));
  base += 0.1;
  const deck = base + DECK.h, top = deck + MOVER.h + HATCH;     // o chão da base e o cimo da torre
  const roadAt = (x: number) => base + DECK.h * part(x, RAMP.from, DECK.x0);
  const P: B.Mesh[] = [], G: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode, m: B.Material = mat) => { const all = merge(name, P.splice(0), m); all.parent = parent; return all; };
  const lit = (name: string, r: number, g: number, b: number, alpha = 1) => {
    const m = new B.StandardMaterial(name, s);
    m.disableLighting = true; m.emissiveColor = new B.Color3(r, g, b); m.alpha = alpha;
    return m;
  };
  const lamps = lit("canaveralLuzes", 1, 1, 1);
  const solids: [x: number, z: number, w: number, d: number][] = [];         // centro e meia largura
  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, hex: string, deep = 1.2) =>
    P.push(paint(place(box(s, x1 - x0, deep, z1 - z0), (x0 + x1) / 2, y - deep / 2, (z0 + z1) / 2), hex));

  // ---- a estrada do hangar e a rampa ----
  for (let x = HANGAR.x + HANGAR.w, i = 0; x < RAMP.from; x += 2.2, i++) slab(x, Math.min(RAMP.from, x + 2.2), -RAMP.half, RAMP.half, base, CONCRETE[i % 3]);
  const climb = [RAMP.from, DECK.x0].map(x => [v(x, base - 2, -RAMP.half), v(x, base - 2, RAMP.half), v(x, roadAt(x), RAMP.half), v(x, roadAt(x), -RAMP.half)]);
  P.push(loft(s, climb, () => CONCRETE[1], CONCRETE[1]));
  for (const e of [-1, 1]) {
    // os trilhos por onde passam as lagartas, e a faixa da borda
    for (const [z, w, hex] of [[2.9, 1.9, "#a89f8f"], [4.8, 0.3, GOLD]] as const) {
      slab(HANGAR.x + HANGAR.w, RAMP.from, e * z - w / 2, e * z + w / 2, base + 0.03, hex, 0.1);
      P.push(loft(s, [RAMP.from, DECK.x0].map(x => [-1, 1].flatMap(k => [0, 0.04].map(y => v(x, roadAt(x) + (k > 0 ? 0.04 - y : y), e * z + (k * w) / 2)))), () => hex));
      slab(DECK.x0, PAD + 4, e * z - w / 2, e * z + w / 2, deck + 0.03, hex, 0.1);
    }
  }
  // ---- a base, com a boca por onde saem as chamas, virada a sul ----
  const { x0, x1, z0, z1 } = DECK, wide = x1 - x0;
  slab(x0, x1, z0 + 2, z1, deck, CONCRETE[2], DECK.h + 2);
  for (const [a, b] of [[x0, PAD - 3.6], [PAD + 3.6, x1]]) slab(a, b, z0, z0 + 2, deck, CONCRETE[0], DECK.h + 2);
  slab(PAD - 3.6, PAD + 3.6, z0, z0 + 2, deck, CONCRETE[1], 0.5);
  P.push(paint(place(box(s, 7.2, DECK.h + 0.5, 0.1), PAD, base + 1.2, z0 + 1.94), "#241f22"));
  for (const e of [-1, 1]) P.push(loft(s, [z0 - 5, z0].map((z, i) => [v(PAD + e * 3.6, base - 1, z), v(PAD + e * 4.3, base - 1, z), v(PAD + e * 4.3, i ? deck : base + 0.3, z), v(PAD + e * 3.6, i ? deck : base + 0.3, z)]), () => CONCRETE[1], CONCRETE[1]));
  slab(PAD - 3.6, PAD + 3.6, z0 - 6, z0 + 2, base + 0.02, "#6f665f", 0.8);
  for (let i = 0; i < 16; i++) for (const z of [z0, z1]) P.push(paint(place(box(s, wide / 16, 0.35, 0.12), x0 + (wide * (i + 0.5)) / 16, deck - 0.22, z), i % 2 ? DARK : GOLD));
  // guardas à volta, menos onde chega a rampa
  const rail = (a: B.Vector3, b: B.Vector3, n: number, hex = GOLD) => {
    for (const y of [0.55, 1.05]) P.push(beam(s, a.add(v(0, y, 0)), b.add(v(0, y, 0)), 0.09, hex));
    for (let i = 0; i <= n; i++) { const p = B.Vector3.Lerp(a, b, i / n); P.push(beam(s, p, p.add(v(0, 1.05, 0)), 0.1, hex)); }
  };
  const c = (x: number, z: number, y = deck) => v(x, y, z);
  rail(c(x0 + 0.2, z0 + 0.2), c(x1 - 0.2, z0 + 0.2), 10); rail(c(x1 - 0.2, z0 + 0.2), c(x1 - 0.2, z1 - 0.2), 10); rail(c(x1 - 0.2, z1 - 0.2), c(x0 + 0.2, z1 - 0.2), 10);
  rail(c(x0 + 0.2, z1 - 0.2), c(x0 + 0.2, RAMP.half + 0.2), 4); rail(c(x0 + 0.2, z0 + 0.2), c(x0 + 0.2, -RAMP.half - 0.2), 2);
  // tanques brancos no canto
  for (const [i, z] of [-5.4, -2.2].entries()) {
    P.push(paint(place(ico(s, 1.35, 2), 21.6, deck + 1.9, z), CREAM), paint(place(cyl(s, 0.3, 2.74, 2.74, 12), 21.6, deck + 1.9, z), i ? ORANGE : TEAL), paint(place(cyl(s, 1, 1.2, 1.7, 8), 21.6, deck + 0.5, z), GREY));
    solids.push([21.6, z, 1.7, 1.7]);
  }
  for (const y of [0.35, 0.8]) P.push(beam(s, v(21.6, deck + y, -1), v(21.6, deck + y, 7.6), 0.22, STEEL), beam(s, v(21.6, deck + y, 7.6), v(TOWER.x + 2.4, deck + y, 7.6), 0.22, STEEL));

  // ---- postes de luz e para-raios ----
  for (const [x, z] of [[2, 14.6], [25.4, 14], [25.4, -9.6], [2, -10]]) {
    const y = low(x, z) - 0.5;
    limb(s, P, v(x, y, z), v(x, y + 21, z), 0.42, 0.24, STEEL, 6);
    P.push(paint(place(box(s, 2.6, 1.5, 0.4), x, y + 20.4, z, 1, 1, 1, 0, Math.atan2(PAD - x, -z)), DARK));
    const dx = PAD - x, dz = -z, l = Math.hypot(dx, dz);
    for (const e of [-0.65, 0.65]) for (const h of [20.05, 20.75]) G.push(paint(place(cyl(s, 0.1, 0.55, 0.55, 8), x + (dx / l) * 0.24 + (dz / l) * e, y + h, z + (dz / l) * 0.24 - (dx / l) * e, 1, 1, 1, Math.PI / 2, Math.atan2(dx, dz)), "#fff3c4"));
    solids.push([x, z, 0.6, 0.6]);
  }

  // ---- o hangar ----
  const H = HANGAR, hx0 = H.x - H.w, hx1 = H.x + H.w, roof = base + H.h;
  const wall = (x: number, z: number, w: number, d: number, y0: number, y1: number, hex: string) => P.push(paint(place(box(s, w, y1 - y0, d), x, (y0 + y1) / 2, z), hex));
  wall(hx0 + 0.3, 0, 0.6, H.d * 2, base - 1.5, roof, CREAM_DARK);
  for (const e of [-1, 1]) {
    wall(H.x, e * (H.d - 0.3), H.w * 2, 0.6, base - 1.5, roof, CREAM);
    wall(hx1 - 0.3, e * (H.door + H.d) / 2, 0.6, H.d - H.door, base - 1.5, roof, CREAM);
    // faixas ao alto e riscas em baixo
    for (const [x, hex] of [[hx0 + 0.9, TEAL], [hx1 - 0.9, TEAL], [hx0 + 2.5, ORANGE], [hx1 - 2.5, ORANGE]] as const) wall(x, e * H.d, x === hx0 + 0.9 || x === hx1 - 0.9 ? 1.6 : 0.5, 0.35, base - 1, roof - 1, hex);
    wall(hx1, e * (H.door + 0.35), 0.4, 0.7, base - 1, base + H.top, ORANGE);
    wall(hx1, e * (H.d - 0.8), 0.35, 1.4, base - 1, roof - 1, TEAL);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) wall(H.x - 3 + i * 1.5, e * H.d, 0.9, 0.2, base + 3 + j * 3.4, base + 5.2 + j * 3.4, "#5b8fa3");
    emblem(s, P, 6.4, flat(H.x, base + 27, e * H.d, e > 0 ? 0 : Math.PI));
    P.push(paint(place(box(s, H.w * 2 + 1.2, 1, 1), H.x, roof, e * H.d), TEAL));
    // anexo mais baixo
    wall(H.x - 3, e * (H.d + 1.6), 9, 3.2, base - 1, base + 1.9, CREAM_DARK);
    P.push(paint(place(box(s, 9.5, 0.4, 3.7), H.x - 3, base + 2.1, e * (H.d + 1.6)), ORANGE));
    solids.push([H.x - 3, e * (H.d + 1.6), 4.9, 2]);
  }
  wall(hx1 - 0.3, 0, 0.6, H.door * 2, base + H.top, roof, CREAM);
  emblem(s, P, 1.7, flat(hx1, base + H.top + 2, 0, Math.PI / 2));
  P.push(paint(place(box(s, H.w * 2, 0.6, H.d * 2), H.x, roof, 0), CREAM_DARK), paint(place(box(s, 1, 1, H.d * 2 + 1), hx0, roof, 0), TEAL), paint(place(box(s, 1, 1, H.d * 2 + 1), hx1, roof, 0), TEAL));
  P.push(paint(place(box(s, 7, 2.4, 8), H.x - 2, roof + 1.4, 0), CREAM), paint(place(box(s, 7.5, 0.5, 8.5), H.x - 2, roof + 2.7, 0), ORANGE));
  limb(s, P, v(H.x + 5, roof, 5), v(H.x + 5, roof + 7, 5), 0.16, 0.06, RED, 5);
  // as costas, viradas a quem chega de Orlando: nervuras, juntas e uma onda pintada
  for (let i = 0; i < 5; i++) wall(hx0, -7.2 + i * 3.6, 0.35, i % 4 ? 0.4 : 1.4, base - 1, roof - 1, i % 4 ? CREAM : TEAL);
  for (let i = 1; i < 6; i++) wall(hx0, 0, 0.12, H.d * 2, base + i * 8, base + i * 8 + 0.2, STEEL);
  for (const [k, hex] of [[0, TEAL], [1, GOLD], [2, ORANGE]] as const) for (let i = 0; i < 12; i++) {
    const y = (z: number) => base + 9 + k * 1.7 + Math.sin(z * 0.35) * 2.2, z = (i - 6) * 1.45;
    P.push(loft(s, [z, z + 1.45].map(q => [v(hx0 - 0.25, y(q), q), v(hx0 - 0.25, y(q) + 1.3, q), v(hx0, y(q) + 1.3, q), v(hx0, y(q), q)]), () => hex, hex));
  }
  emblem(s, P, 5.2, flat(hx0 - 0.1, base + 31, 0, -Math.PI / 2));
  // por dentro: escuro, com luzes nos andaimes
  P.push(paint(place(box(s, 0.1, H.h - 1, H.d * 2 - 1.3), hx0 + 0.7, base + H.h / 2, 0), "#3a3f49"), paint(place(box(s, H.w * 2 - 1, 0.1, H.d * 2 - 1), H.x, base + 0.02, 0), "#6c6a68"));
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, H.w * 2 - 1, H.h - 1, 0.1), H.x, base + H.h / 2, e * (H.d - 0.7)), "#444a55"));
    for (let i = 1; i < 6; i++) {
      wall(H.x, e * (H.d - 1.7), H.w * 2 - 2, 1.8, base + i * 7, base + i * 7 + 0.4, ORANGE);
      G.push(paint(place(box(s, H.w * 2 - 4, 0.25, 0.25), H.x, base + i * 7 - 0.2, e * (H.d - 0.95)), "#ffe9a8"));
    }
  }
  solids.push([H.x, 0, H.w + 0.5, H.d + 0.5]);
  done("canaveralBase", root);
  const LEAVES = 7, leafH = H.top / LEAVES;
  const leaves = Array.from({ length: LEAVES }, (_, i) => {
    P.push(paint(place(box(s, 0.3, leafH, H.door * 2), 0, leafH / 2, 0), i % 2 ? TEAL : "#249e9a"), paint(place(box(s, 0.36, 0.25, H.door * 2), 0, 0.12, 0), CREAM));
    for (const z of [-3.4, 0, 3.4]) P.push(paint(place(box(s, 0.38, 1.6, 2), 0, leafH / 2 + 0.2, z), GLASS));
    const m = done("hangarPorta", root);
    m.position.set(hx1 - 0.8 - (i % 2) * 0.05, 0, 0);
    return m;
  });
  const openDoor = (k: number) => leaves.forEach((m, i) => { m.position.y = base + Math.max(i * leafH, k * (H.top - leafH)); });

  // ---- a torre ----
  const T = TOWER, crown = top + 6.5, floorsN = 6, story = (top - deck) / floorsN;
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]], at = (i: number, y: number) => v(T.x + corners[i % 4][0] * T.half, y, T.z + corners[i % 4][1] * T.half);
  for (let i = 0; i < 4; i++) {
    P.push(beam(s, at(i, deck), at(i, crown), 0.42, RED));
    P.push(beam(s, at(i, crown), at(i + 1, crown), 0.35, RED));
    for (let f = 0; f < floorsN; f++) {
      const y = deck + f * story;
      P.push(beam(s, at(i, y), at(i + 1, y + story), 0.17, "#f0907a"), beam(s, at(i + 1, y), at(i, y + story), 0.17, "#f0907a"), beam(s, at(i, y + story), at(i + 1, y + story), 0.26, RED));
    }
  }
  for (let f = 1; f < floorsN; f++) P.push(paint(place(box(s, T.half * 2, 0.12, T.half * 2), T.x, deck + f * story, T.z), GREY));
  P.push(paint(place(box(s, T.half * 2 + 0.3, 0.3, T.half * 2 + 0.3), T.x, top - 0.15, T.z), STEEL));
  const h = T.half;
  rail(v(T.x - h, top, T.z + h), v(T.x + h, top, T.z + h), 4); rail(v(T.x + h, top, T.z + h), v(T.x + h, top, T.z - h), 4);
  rail(v(T.x - h, top, T.z - h), v(T.x - 1, top, T.z - h), 1); rail(v(T.x + 1, top, T.z - h), v(T.x + h, top, T.z - h), 1);
  for (const e of [-1, 1]) rail(v(T.x - h, top, T.z + e * h), v(T.x - h, top, T.z + e * CAB.half), 1);
  // telhado, grua e para-raios
  P.push(paint(place(box(s, 6, 0.4, 6), T.x, crown + 0.2, T.z), CREAM), beam(s, v(T.x, crown + 1.2, T.z + 4), v(T.x, crown + 1.2, T.z - 8.6), 0.5, GOLD), paint(place(box(s, 1.6, 1.2, 1.6), T.x, crown + 1, T.z), ORANGE));
  P.push(beam(s, v(T.x, crown + 1.2, T.z - 8.2), v(T.x, crown - 0.1, T.z - 8.2), 0.09, DARK), paint(place(box(s, 0.5, 0.4, 0.5), T.x, crown - 0.2, T.z - 8.2), DARK));
  limb(s, P, v(T.x, crown, T.z), v(T.x, crown + 13, T.z), 0.3, 0.06, STEEL, 6);
  for (let i = 0; i < 3; i++) P.push(paint(place(cyl(s, 0.8, 0.62 - i * 0.1, 0.66 - i * 0.1, 6), T.x, crown + 4 + i * 3, T.z), RED));
  // as calhas do elevador
  for (const e of [-1, 1]) {
    P.push(beam(s, v(CAB.x - 1.5, deck, CAB.z + e * 1.55), v(CAB.x - 1.5, top + 3.2, CAB.z + e * 1.55), 0.24, TEAL_DARK));
    P.push(beam(s, v(CAB.x - 1.5, top + 3.2, CAB.z + e * 1.55), v(T.x - h, top + 3.2, CAB.z + e * 1.55), 0.24, TEAL_DARK));
    for (let f = 1; f < floorsN; f++) P.push(beam(s, v(CAB.x - 1.5, deck + f * story, CAB.z + e * 1.55), v(T.x - h, deck + f * story, CAB.z + e * 1.55), 0.18, TEAL_DARK));
  }
  P.push(paint(place(box(s, 3.4, 0.3, 3.5), CAB.x, top + 3.4, CAB.z), TEAL));
  done("canaveralTorre", root);
  const cab = joint(s, root, CAB.x, deck, CAB.z);
  P.push(paint(place(box(s, 2.7, 0.14, 2.7), 0, 0.05, 0), GOLD), paint(place(box(s, 1.6, 0.04, 1.6), 0, 0.14, 0), DARK), paint(place(box(s, 2.7, 0.16, 2.7), 0, 2.75, 0), ORANGE));
  for (const [a, b] of corners) P.push(beam(s, v(a * 1.28, 0, b * 1.28), v(a * 1.28, 2.75, b * 1.28), 0.14, ORANGE));
  for (const e of [-1, 1]) P.push(paint(place(box(s, 2.6, 0.9, 0.08), 0, 0.55, e * 1.3), TEAL));
  done("canaveralElevador", cab);
  // os braços: o de cima, por onde se entra na cápsula, e dois com mangueiras
  const arms = [top, deck + MOVER.h + 19, deck + MOVER.h + 8.5].map((y, i) => {
    const a = joint(s, root, T.x + (i ? 1.6 : 0), y, T.z - h), long = 3.7;
    if (!i) {
      P.push(paint(place(box(s, 1.9, 0.25, long), 0, -0.12, -long / 2), STEEL));
      for (const e of [-1, 1]) rail(v(e * 0.9, 0, 0), v(e * 0.9, 0, -long), 3, CREAM);
      for (const z of [-long + 0.1, -long + 1.3]) for (const e of [-1, 1]) P.push(beam(s, v(e * 0.95, 0, z), v(e * 0.95, 2.6, z), 0.16, CREAM));
      P.push(paint(place(box(s, 2.2, 0.2, 1.6), 0, 2.7, -long + 0.7), TEAL));
    } else {
      P.push(beam(s, v(0, 0, 0), v(-1.2, 0, -long + 0.2), 0.45, STEEL), beam(s, v(0, -0.9, 0), v(-1.2, -0.1, -long + 0.5), 0.2, STEEL));
      limb(s, P, v(-0.2, 0.35, 0), v(-1.2, 0.35, -long + 0.1), 0.17, 0.17, i > 1 ? ORANGE : TEAL, 6);
    }
    done("canaveralBraco", a);
    return a;
  });

  // ---- o controlo da missão ----
  const C = CONTROL, cy = base + C.h, back = C.z - C.d + 0.4;
  slab(C.x - C.w, C.x + C.w, C.z - C.d, C.z + C.d, cy, CONCRETE[2], 1.8);
  slab(C.x - C.w + 0.4, C.x + C.w - 0.4, C.z - C.d + 0.4, C.z + C.d - 0.4, cy + 0.03, "#5e7f86", 0.1);
  P.push(paint(place(box(s, C.w * 2, 5.4, 0.5), C.x, cy + 2.7, back), PLUM), paint(place(box(s, C.w * 2 + 1.4, 0.35, 5.4), C.x, cy + 5.5, back + 2.1, 1, 1, 1, -0.06), CREAM), paint(place(box(s, C.w * 2 + 1.5, 0.5, 0.3), C.x, cy + 5.66, back + 4.8), ORANGE));
  solids.push([C.x, back, C.w, 0.9]);
  for (const e of [-1, 1]) { P.push(beam(s, v(C.x + e * (C.w - 0.3), cy, back + 4.5), v(C.x + e * (C.w - 0.3), cy + 5.5, back + 4.5), 0.28, TEAL)); solids.push([C.x + e * (C.w - 0.3), back + 4.5, 0.4, 0.4]); }
  // ecrãs: o mapa com a volta à Terra, o foguetão e um gráfico
  const face = back + 0.3;
  for (const [x, w] of [[-5.3, 4], [0, 5.6], [5.3, 4]]) {
    P.push(paint(place(box(s, w + 0.3, 3.3, 0.15), C.x + x, cy + 3, face), DARK));
    G.push(paint(place(box(s, w, 3, 0.1), C.x + x, cy + 3, face + 0.06), "#17464f"));
  }
  for (let i = 0; i < 16; i++) {
    const wave = (k: number) => v(C.x - 2.6 + (5.2 * k) / 16, cy + 3 + Math.sin((k / 16) * Math.PI * 4) * 0.9, face + 0.15);
    G.push(beam(s, wave(i), wave(i + 1), 0.09, "#ffd76a"));
  }
  for (const [x, y, w, d] of [[-1.7, 0.5, 1.1, 0.7], [-1.3, -0.4, 0.5, 0.8], [0.3, 0.5, 0.9, 0.8], [0.4, -0.3, 0.6, 0.9], [1.7, 0.5, 1.3, 0.8], [2, -0.6, 0.6, 0.4]]) G.push(paint(place(box(s, w, d, 0.05), C.x + x, cy + 3 + y, face + 0.12), "#3fae9b"));
  for (let i = 0; i < 7; i++) G.push(paint(place(box(s, 0.34, 0.5 + i * 0.3, 0.05), C.x + 3.8 + i * 0.5, cy + 1.75 + (0.5 + i * 0.3) / 2, face + 0.12), i % 2 ? "#ff9a5c" : "#7fe0d0"));
  G.push(paint(place(cyl(s, 1.5, 0.42, 0.5, 10), C.x - 5.3, cy + 2.9, face + 0.1, 1, 1, 0.1), "#ffffff"), paint(place(cyl(s, 0.7, 0, 0.42, 10), C.x - 5.3, cy + 4, face + 0.1, 1, 1, 0.1), "#ff9a5c"));
  for (const e of [-1, 1]) G.push(paint(place(cyl(s, 1, 0.24, 0.24, 8), C.x - 5.3 + e * 0.45, cy + 2.6, face + 0.1, 1, 1, 0.1), "#7fe0d0"));
  // mesas com computadores, e quem lá trabalha virado para a base
  const DESKS = [-5.4, -1.8, 1.8, 5.4], deskZ = C.z + 1.2;
  for (const x of DESKS) {
    P.push(paint(place(box(s, 2.7, 0.9, 0.9), C.x + x, cy + 0.45, deskZ), CREAM), paint(place(box(s, 2.8, 0.12, 1.1), C.x + x, cy + 0.95, deskZ), TEAL));
    for (const e of [-0.6, 0.6]) {
      P.push(paint(place(box(s, 1, 0.65, 0.1), C.x + x + e, cy + 1.4, deskZ + 0.3, 1, 1, 1, 0.12), DARK));
      G.push(paint(place(box(s, 0.86, 0.52, 0.04), C.x + x + e, cy + 1.4, deskZ + 0.23, 1, 1, 1, 0.12), e > 0 ? "#7fe0d0" : "#ffd76a"));
    }
    solids.push([C.x + x, deskZ, 1.6, 0.8]);
  }
  // ---- o botão ----
  P.push(paint(place(cyl(s, 1.3, BUTTON.r * 2, BUTTON.r * 2.3, 16), BUTTON.x, base + 0.25 - 0.65, BUTTON.z), DARK));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; P.push(paint(place(box(s, 0.62, 0.06, 0.36), BUTTON.x + Math.cos(a) * 1.4, base + 0.27, BUTTON.z + Math.sin(a) * 1.4, 1, 1, 1, 0, -a + Math.PI / 2), i % 2 ? GOLD : DARK)); }

  done("canaveralControlo", root);

  // ---- o relógio da contagem, virado para quem vê do sudoeste ----
  const clockY = low(CLOCK.x, CLOCK.z);
  const board = joint(s, root, CLOCK.x, clockY, CLOCK.z);
  board.rotation.y = Math.PI + 0.4;
  for (const e of [-1, 1]) P.push(paint(place(box(s, 0.5, 3.6, 0.5), e * 2.6, 1.4, 0), GREY));
  P.push(paint(place(box(s, 8, 4.2, 0.7), 0, 5.2, 0), DARK), paint(place(box(s, 8.4, 0.35, 0.9), 0, 7.4, 0), ORANGE), paint(place(box(s, 8.4, 0.35, 0.9), 0, 3, 0), ORANGE));
  done("canaveralRelogio", board);
  solids.push([CLOCK.x, CLOCK.z, 3.2, 1.6]);
  const digits = lit("canaveralDigitos", 1, 0.72, 0.2);
  const bar = (x: number, y: number, up: boolean) => {
    P.push(paint(place(box(s, up ? 0.34 : 1.3, up ? 1.3 : 0.34, 0.1), x, 5.2 + y, 0.4), "#ffffff"));
    const m = done("canaveralDigito", board, digits);
    return m;
  };
  // Do lado de quem lê, +x fica à esquerda. As sete barras: cima, meio, baixo, e os dois pares dos lados
  const number = (x: number) => [bar(x, 1.45, false), bar(x, 0, false), bar(x, -1.45, false), bar(x + 0.72, 0.74, true), bar(x - 0.72, 0.74, true), bar(x + 0.72, -0.74, true), bar(x - 0.72, -0.74, true)];
  const LIT = ["1011111", "0000101", "1110110", "1110101", "0101101", "1111001", "1111011", "1000101", "1111111", "1111101"];
  const minus = bar(2.7, 0, false), shown = [number(0.4), number(-2.4)];
  let was = NaN;
  const write = (n: number) => {
    if (n === was) return;
    was = n;
    const text = String(Math.min(99, Math.abs(n))).padStart(2, "0");
    minus.setEnabled(n < 0);
    shown.forEach((d, i) => d.forEach((m, k) => m.setEnabled(LIT[+text[i]][k] === "1")));
  };

  // ---- onde aterram os propulsores ----
  for (const l of LANDING) {
    P.push(paint(place(cyl(s, 1.4, LANDING_R * 2, LANDING_R * 2, 24), l.x, base - 0.66, l.z), CONCRETE[1]));
    for (const [r, hex] of [[LANDING_R - 0.4, CREAM], [LANDING_R - 0.9, "#a39b8d"], [2.5, GOLD], [2.1, "#8f877a"]] as const) P.push(paint(place(cyl(s, 0.06, r * 2, r * 2, 24), l.x, base + 0.05 + (LANDING_R - r) * 0.012, l.z), hex));
    for (const a of [Math.PI / 4, -Math.PI / 4]) P.push(paint(place(box(s, 3, 0.05, 0.5), l.x, base + 0.13, l.z, 1, 1, 1, 0, a), CREAM));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; G.push(paint(place(ico(s, 0.16, 1), l.x + Math.cos(a) * (LANDING_R - 0.1), base + 0.12, l.z + Math.sin(a) * (LANDING_R - 0.1)), i % 2 ? "#ff8a5c" : "#fff3c4")); }
  }
  // ---- o jardim dos foguetões antigos ----
  const old = (x: number, z: number, build: (y: number) => void) => {
    const y = low(x, z);
    P.push(paint(place(cyl(s, 1.4, 4, 4.4, 10), x, y - 0.3, z), CONCRETE[0]));
    build(y + 0.4);
    solids.push([x, z, 2, 2]);
  };
  const shape = (x: number, y: number, z: number, rows: [number, number, string][], sides = 10) => P.push(loft(s, rows.map(([dy, r]) => ring(v(x, y + dy, z), r, r, sides)), i => rows[i][2], DARK));
  old(-16, 17, y => {      // o charuto vermelho das histórias
    shape(-16, y, 17, [[1.2, 0.6, DARK], [1.6, 0.9, RED], [4, 1.45, CREAM], [6.5, 1.45, RED], [9, 0.9, RED], [11, 0.05, RED]]);
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; limb(s, P, v(-16 + Math.cos(a) * 1, y + 3, 17 + Math.sin(a)), v(-16 + Math.cos(a) * 2.1, y, 17 + Math.sin(a) * 2.1), 0.35, 0.16, RED, 4); }
  });
  old(-10, 23, y => {      // fino, às riscas
    shape(-10, y, 23, [[0, 0.8, DARK], [0.8, 0.8, CREAM], [3, 0.8, ORANGE], [4, 0.8, CREAM], [7, 0.8, ORANGE], [8, 0.8, CREAM], [10.5, 0.55, TEAL], [13, 0.05, TEAL]]);
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; P.push(paint(place(box(s, 0.9, 1.8, 0.14), -10 + Math.cos(a) * 1.1, y + 0.9, 23 + Math.sin(a) * 1.1, 1, 1, 1, 0, -a), TEAL)); }
  });
  old(-18, 25, y => {      // uma cápsula queimada pela descida, com o paraquedas aberto por cima
    shape(-18, y, 25, [[0, 1.2, "#5a3d30"], [0.5, 1.85, "#7a5a46"], [2.6, 0.9, CREAM_DARK], [3.2, 0.5, CREAM_DARK], [3.3, 0.05, DARK]]);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; P.push(beam(s, v(-18, y + 3.2, 25), v(-18 + Math.cos(a) * 2.7, y + 7, 25 + Math.sin(a) * 2.7), 0.06, CREAM)); }
    P.push(loft(s, [[7, 2.75], [8.2, 2.4], [9.1, 1.4], [9.4, 0.1]].map(([dy, r]) => ring(v(-18, y + dy, 25), r, r, 16)), (_, k) => (Math.floor(k / 2) % 2 ? ORANGE : CREAM)));
  });
  // ---- o depósito de água ----
  const wx = -5, wz = 14, wy = low(wx, wz);
  for (const [a, b] of corners) P.push(beam(s, v(wx + a * 1.9, wy - 0.5, wz + b * 1.9), v(wx + a * 1.2, wy + 11, wz + b * 1.2), 0.3, STEEL));
  for (const y of [3.5, 7]) for (let i = 0; i < 4; i++) { const r = 1.9 - (y / 11) * 0.7, [a, b] = corners[i], [d, e] = corners[(i + 1) % 4]; P.push(beam(s, v(wx + a * r, wy + y, wz + b * r), v(wx + d * r, wy + y, wz + e * r), 0.16, STEEL)); }
  P.push(paint(place(ico(s, 2.9, 2), wx, wy + 13, wz, 1, 0.85, 1), CREAM), paint(place(cyl(s, 0.7, 5.9, 5.9, 18), wx, wy + 13, wz), TEAL), paint(place(cyl(s, 11, 0.6, 0.6, 6), wx, wy + 5.5, wz), GREY));
  solids.push([wx, wz, 2.3, 2.3]);
  for (const [x, z, tall] of [[-23, -17, 6], [-19, -26, 7.5], [-26, -23, 5], [8, -28, 6.5], [-30, 17, 7], [-4, 33, 6], [-27, 27, 5.5], [11, 34, 6.5], [-13, 8.5, 5]]) {
    const y = low(x, z);
    if (root.position.y + y < 0.02) continue;                // aí já é mar
    palm(s, P, x, y, z, tall, ((x * 7) % 5) * 0.04);
    solids.push([x, z, 0.5, 0.5]);
  }
  done("canaveralChao", root);
  merge("canaveralLuzes", G.splice(0), lamps).parent = root;
  P.push(paint(place(cyl(s, 0.4, 1.7, 2.1, 16), 0, 0.2, 0), "#ffffff"));
  const press = done("canaveralBotao", root, lit("canaveralBotao", 1, 0.2, 0.15));
  press.position.set(BUTTON.x, base + 0.2, BUTTON.z);
  // a antena às voltas, no telhado do controlo
  P.push(paint(place(cyl(s, 1.4, 0.3, 0.5, 6), 0, 0.7, 0), GREY));
  P.push(loft(s, [[0.1, 0.15], [0.35, 1], [0.95, 1.8]].map(([z, r]) => ring(v(0, 2 + z * 0.35, z), r, r, 12, v(1, 0, 0), v(0, 0.94, -0.34))), (_, k) => (k % 2 ? CREAM : CREAM_DARK)), beam(s, v(0, 2, 0), v(0, 2.7, 1.8), 0.1, DARK), paint(place(ico(s, 0.2), 0, 2.7, 1.8), RED));
  const dish = done("canaveralAntena", root);
  dish.position.set(C.x - 5, cy + 5.6, back + 1.4);

  // ---- a plataforma de lagartas e o foguetão ----
  const mover = joint(s, root, PAD, deck, 0), m0 = MOVER.half;
  P.push(paint(place(box(s, m0 * 2, 0.9, m0 * 2), 0, MOVER.h - 0.45, 0), STEEL), paint(place(box(s, m0 * 2 + 0.2, 0.25, m0 * 2 + 0.2), 0, MOVER.h - 0.5, 0), ORANGE), paint(place(cyl(s, 0.04, 6.4, 6.4, 16), 0, MOVER.h + 0.01, 0), "#3a3432"));
  for (const [a, b] of corners) {
    P.push(paint(place(box(s, 0.9, 0.7, 0.9), a * 1.7, MOVER.h + 0.35, b * 1.7), DARK), paint(place(cyl(s, 1.5, 0.7, 0.7, 8), a * 2.9, 1.1, b * 2.9), GREY));
    P.push(paint(place(box(s, 1.1, 0.8, 1), a * 3.5, MOVER.h + 0.35, b * 3.6), a > 0 ? TEAL : CREAM));
  }
  done("canaveralPlataforma", mover);
  const trucks = corners.map(([a, b]) => {
    const t = joint(s, mover, a * 2.9, 0, b * 2.9);
    P.push(paint(place(box(s, 2.3, 0.7, 1.7), 0, 0.5, 0), "#4a4f58"));
    for (const e of [-1, 1]) for (const z of [-0.45, 0.45]) P.push(paint(place(cyl(s, 0.6, 1, 1, 10), e * 1.1, 0.5, z, 1, 1, 1, Math.PI / 2), DARK));
    done("canaveralLagarta", t);
    return { t, a };
  });
  const flames: B.StandardMaterial[] = ["#ff6a1a", "#ffab2e", "#fff0a8"].map((hex, i) => {
    const c3 = B.Color3.FromHexString(hex), m = lit("canaveralChama" + i, c3.r, c3.g, c3.b, i < 2 ? 0.8 : 1);
    m.fogEnabled = false;
    return m;
  });
  const halo = lit("canaveralClarao", 1, 0.72, 0.3, 0.22);
  const fire = (parent: B.TransformNode, y: number, r: number, long: number): Fire => {
    const node = joint(s, parent, 0, y, 0);
    flames.forEach((m, i) => {
      const k = 1 - i * 0.27;
      P.push(loft(s, [[0, 0.8], [-0.12, 1.05], [-0.35, 0.85], [-0.7, 0.4], [-1, 0.02]].map(([d, w]) => ring(v(0, d * long * k, 0), w * r * k, w * r * k, 9)), () => "#ffffff"));
      done("canaveralChama", node, m);
    });
    P.push(paint(place(ico(s, r * 2.3, 2), 0, -r, 0), "#ffffff"));
    done("canaveralClarao", node, halo);
    node.setEnabled(false);
    return { node, set(power, time) {
      node.setEnabled(power > 0.02);
      const w = 0.7 + power * 0.3 + Math.sin(time * 47) * 0.05;
      node.scaling.set(w, power * (0.92 + Math.sin(time * 39) * 0.1 + Math.sin(time * 67) * 0.07), w);
    } };
  };
  const ship = joint(s, mover, 0, MOVER.h + 0.5, 0), rocket = rocketModel(s, ship, mat, fire);
  // Os propulsores saem do foguetão e passam a mexer-se sozinhos
  const free = (i: number, on: boolean) => { const { node, e } = rocket.boosters[i]; node.parent = on ? root : ship; if (!on) { node.position.set(e * SIDE, 0, 0); node.rotation.set(0, 0, 0); } };

  // ---- gente ----
  const crew = DESKS.map((x, i) => person(s, root, mat, C.x + x, cy + 0.04, deskZ - 1.2, 0, [
    { suit: CREAM, trim: TEAL, skin: "#8d5a3a", hair: "#2a1c18" }, { suit: ORANGE, trim: PLUM, skin: "#f0c39c", hair: "#c4622a" },
    { suit: TEAL, trim: GOLD, skin: "#c98f63", hair: "#3a2720" }, { suit: GOLD, trim: PLUM, skin: "#f3cda9", hair: "#8f8a86" }][i]));
  const astronauts = [-1, 1].map(e => person(s, root, mat, RAMP.from - 1.5, low(RAMP.from - 1.5, e * 6.6), e * 6.6, -Math.PI / 2, { suit: e > 0 ? CREAM : ORANGE, trim: e > 0 ? ORANGE : TEAL, skin: CREAM }));

  // ---- fumo ----
  const cloud = new B.StandardMaterial("canaveralFumo", s);
  cloud.specularColor = B.Color3.Black(); cloud.emissiveColor = new B.Color3(0.3, 0.29, 0.28);
  const master = paint(ico(s, 1, 1), "#efe9e0");
  master.name = "canaveralFumo"; master.material = cloud; master.isPickable = false; master.isVisible = false; master.parent = root;
  const puffs = Array.from({ length: 180 }, () => {
    const m = (master as B.Mesh).createInstance("canaveralFumo");
    m.parent = root; m.isPickable = false; m.setEnabled(false);
    return { m, age: 0, life: 0, size: 1, vx: 0, vy: 0, vz: 0 };
  });
  let next = 0;
  const puff = (x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, life: number) => {
    const p = puffs[next = (next + 1) % puffs.length];
    Object.assign(p, { age: 0, life, size, vx, vy, vz });
    p.m.position.set(x, y, z); p.m.rotation.set(Math.random() * 6, Math.random() * 6, 0); p.m.scaling.setAll(0.01); p.m.setEnabled(true);
  };
  const drift = (dt: number) => {
    for (const p of puffs) {
      if (!p.m.isEnabled(false)) continue;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) { p.m.setEnabled(false); continue; }
      const slow = Math.exp(-p.age * 0.9);
      p.m.position.addInPlaceFromFloats(p.vx * slow * dt, p.vy * dt, p.vz * slow * dt);
      // cresce depressa e, no fim, encolhe até desaparecer
      p.m.scaling.setAll(p.size * Math.min(1, 0.25 + k * 3) * (k > 0.55 ? Math.sqrt((1 - k) / 0.45) : 1));
    }
  };
  let owed = 0;                                               // bolas de fumo por largar
  const each = (rate: number, dt: number, make: () => void) => { owed = Math.min(6, owed + rate * dt); for (; owed >= 1; owed--) make(); };
  const some = (r: number) => (Math.random() - 0.5) * 2 * r;

  // ---- o que se está a passar ----
  let clock: number | null = null;                            // segundos a contar da ignição; null com o foguetão à espera
  let pushed = false, onButton = false, told = false, held = false;
  let before: number | null = null;                           // o "since" da imagem anterior
  let cabY = deck, cabTo = deck, wait = 0, fresh = true;
  let gaze: Gaze | null = null, spot: { x: number; z: number } | null = null;
  const says: string[] = [];
  const start = (from: number) => { clock = -from; held = false; spot = null; };
  const moverX = () => clock === null || clock < BACK[0] ? PAD : clock < OUT[0] ? PAD + (HANGAR.x - PAD) * smooth(clock, BACK[0], BACK[1]) : HANGAR.x + (PAD - HANGAR.x) * smooth(clock, OUT[0], OUT[1]);
  const armsIn = () => clock === null;
  const onPad = (x: number, z: number) => x > DECK.x0 - 1 && x < DECK.x1 + 1 && z > DECK.z0 - 1 && z < DECK.z1 + 1;
  // onde está cada propulsor desde que se larga, e quanto do motor leva ligado
  const glide = (i: number, t: number) => {
    const e = i ? 1 : -1, from = flightAt(SPLIT), l = LANDING[i], sky = 150, down = LAND[i] - 6;
    const y0 = deck + MOVER.h + 0.5 + from.y;
    if (t < down) {
      const k = part(t, SPLIT, down), q = k * k * (3 - 2 * k);
      return { x: PAD + from.x + e * SIDE + (l.x - PAD - from.x - e * SIDE) * q, y: y0 + (sky - y0) * q + Math.sin(k * Math.PI) * 45, z: l.z * q, lean: -e * Math.sin(k * Math.PI) * 1.1, power: 0 };
    }
    const k = part(t, down, LAND[i]), left = 1 - k;
    return { x: l.x, y: base + 1.1 + (sky - base) * left ** 2.2 - 22 * smooth(t, SINK[0], SINK[1]), z: l.z, lean: 0, power: k < 1 ? smooth(t, down + 1, down + 2) : 0 };
  };

  const place3 = (time: number) => {
    const t = clock ?? -99, mx = moverX(), f = flightAt(t), flying = t > 0 && t < BACK[1] + 1;
    mover.position.set(mx, roadAt(mx), 0);
    for (const { t: truck, a } of trucks) {
      const x = mx + a * 2.9;
      truck.position.y = roadAt(x) - roadAt(mx);
      truck.rotation.z = x > RAMP.from && x < DECK.x0 ? Math.atan2(DECK.h, DECK.x0 - RAMP.from) : 0;
    }
    const shake = t > -2.5 && t < 2 ? 0.05 : 0;
    ship.position.set((flying ? f.x : 0) + some(shake), MOVER.h + 0.5 + (flying ? f.y : 0), some(shake));
    ship.rotation.z = flying ? f.tilt : 0;
    rocket.all.setEnabled(!flying || t < GONE);
    const power = t > -2.5 && t < GONE ? smooth(t, -2.5, 0.3) : 0;
    rocket.main.set(power, time);
    rocket.boosters.forEach((b, i) => {
      const alone = t > SPLIT && t < BACK[1] + 1;
      if (alone !== (b.node.parent === root)) free(i, alone);
      if (!alone) { b.fire.set(power, time + i); b.node.setEnabled(true); for (const l of b.legs) l.rotation.z = 0; return; }
      const g = glide(i, t);
      b.node.position.set(g.x, g.y, g.z); b.node.rotation.set(0, 0, g.lean);
      b.fire.set(g.power, time + i);
      b.node.setEnabled(t < SINK[1]);
      // as pernas estão encostadas, viradas para cima, e abrem-se para baixo
      for (const l of b.legs) l.rotation.z = -2.3 * smooth(t, LAND[i] - 3, LAND[i] - 1.4);
    });
    openDoor(t > BACK[0] - 3 ? smooth(t, BACK[0] - 3, BACK[0] + 3) * (1 - smooth(t, OUT[0] + 8, OUT[0] + 12)) : 0);
    const swing = t > -4.2 ? smooth(t, -4.2, -2.4) * (1 - smooth(t, OUT[1], OUT[1] + 2)) : 0;
    arms.forEach((a, i) => { a.rotation.y = -swing * (i ? 1.5 : 1.7); });
    write(t < -90 ? -COUNT : t < 0 ? Math.floor(t) : t < BACK[0] ? Math.floor(t) : -COUNT);
  };
  place3(0);

  return {
    look: deck + 17, far: 80,
    gaze: () => gaze,
    solid(x, z, y) {
      if (solids.some(([a, b, w, d]) => Math.abs(x - a) < w && Math.abs(z - b) < d) && y < top - 1) return true;
      if (y > top - 1) return false;                           // lá em cima, quem segura são as guardas (floors)
      if (x > DECK.x0 && x < DECK.x1 && z > DECK.z0 && z < DECK.z1 && y < deck - 1) return true;
      if (x > RAMP.from && x <= DECK.x0 && Math.abs(z) < RAMP.half && y < roadAt(x) - 1) return true;
      if (Math.abs(x - PAD) < 4.6 && z > DECK.z0 - 5 && z <= DECK.z0 && y < deck - 1) return true;    // a boca das chamas
      if (Math.abs(x - TOWER.x) < TOWER.half + 0.3 && Math.abs(z - TOWER.z) < TOWER.half + 0.3) return true;
      if (Math.abs(x - CAB.x) < CAB.half + 0.2 && Math.abs(z - CAB.z) < CAB.half + 0.2 && Math.abs(y - cabY) > 1) return true;
      if (Math.abs(x - moverX()) < MOVER.half + 0.5 && Math.abs(z) < MOVER.half + 0.5) return true;
      const t = clock ?? 0;
      return LANDING.some((l, i) => t > LAND[i] - 0.5 && t < SINK[1] - 1 && Math.hypot(x - l.x, z - l.z) < 1.6);
    },
    floors(x, z) {
      const out: number[] = [];
      if (x > HANGAR.x + HANGAR.w && x < DECK.x0 && Math.abs(z) < RAMP.half) out.push(roadAt(x));
      if (x >= DECK.x0 && x < DECK.x1 && z > DECK.z0 && z < DECK.z1) out.push(deck);
      if (Math.abs(x - CAB.x) < CAB.half + 0.05 && Math.abs(z - CAB.z) < CAB.half) out.push(cabY + 0.14);
      const dx = Math.abs(x - TOWER.x), n = z - TOWER.z;
      if ((dx < TOWER.half && Math.abs(n) < TOWER.half) || (armsIn() && dx < 0.8 && n <= -TOWER.half && n > -TOWER.half - 3.5)) out.push(top);
      if (Math.abs(x - CONTROL.x) < CONTROL.w && Math.abs(z - CONTROL.z) < CONTROL.d) out.push(cy);
      if (Math.hypot(x - BUTTON.x, z - BUTTON.z) < BUTTON.r) out.push(base + 0.28);
      if (LANDING.some(l => Math.hypot(x - l.x, z - l.z) < LANDING_R)) out.push(base + 0.1);
      return out;
    },
    news: () => says.shift() ?? null,
    animate(time, dt, px, pz, since, py) {
      dt = Math.min(dt, 0.1);
      // ---- o elevador: sobe ou desce com quem lá entra; vazio, vem ter com quem está à espera ----
      const inside = Math.abs(px - CAB.x) < CAB.half - 0.35 && Math.abs(pz - CAB.z) < CAB.half - 0.35 && Math.abs(py - cabY) < 1.2;
      if (cabY === cabTo) {
        if (!inside) { fresh = true; wait = 0; cabTo = onPad(px, pz) && py > top - 2 ? top : deck; }
        else if (fresh && (wait += dt) > 0.6) { fresh = false; wait = 0; cabTo = cabY === deck ? top : deck; }
      }
      cabY += Math.max(-CAB_SPEED * dt, Math.min(CAB_SPEED * dt, cabTo - cabY));
      cab.position.y = cabY;

      // ---- o botão, e a descoberta, que lança logo o primeiro ----
      const close = Math.hypot(px - BUTTON.x, pz - BUTTON.z), ground0 = py < deck;
      const on = close < BUTTON.r - 0.3 && ground0;
      if (before !== null && before < 0 && since >= 0 && clock === null) { start(FIRST); pushed = false; }
      else if (on && !onButton && since >= 0) {
        if (clock === null) { start(COUNT); pushed = true; says.push("Contagem decrescente! Dez, nove, oito…"); }
        else if (clock > 0) says.push("Ainda não há foguetão na base. Espera pelo próximo.");
      } else if (clock === null && !told && close < 9 && ground0 && since > 6) { told = true; says.push("Pisa o botão vermelho para lançar o foguetão."); }
      onButton = on; before = since;

      // ---- o tempo só anda se não houver ninguém em perigo nem à frente da plataforma ----
      if (clock !== null) {
        const mx = moverX(), t = clock, rolling = (t > BACK[0] && t < BACK[1]) || (t > OUT[0] && t < OUT[1]);
        const danger = t < -0.1 && onPad(px, pz), front = rolling && Math.abs(px - mx) < MOVER.half + 2.2 && Math.abs(pz) < MOVER.half + 1 && py < top - 2;
        if (danger || front) {
          if (!held) says.push(danger ? "Contagem parada: sai da base de lançamento!" : "A plataforma está à espera que saias da frente.");
          held = true;
        } else {
          held = false;
          clock += dt;
          for (const l of LAND) if (t < l && clock >= l && l === LAND[1]) says.push("Os dois propulsores aterraram sozinhos!");
          if (clock > OUT[1] + 2) { clock = null; if (Math.hypot(px, pz) < 60) says.push("Há um foguetão novo na base. Lança-o no botão vermelho!"); }
        }
      }
      const t = clock ?? -99;
      place3(time);

      // ---- fumo ----
      if (!held) {
        if (t > -2.5 && t < 3.5) each(t < 0 ? 34 : 46, dt, () => {
          if (Math.random() < 0.7) puff(PAD + some(3), base + 1 + Math.random(), DECK.z0 - 3, some(9), 0.6 + Math.random() * 1.6, -10 - Math.random() * 16, 2 + Math.random() * 2.6, 4 + Math.random() * 3);
          else { const a = Math.random() * Math.PI * 2; puff(PAD + Math.cos(a) * 4, deck + 1, Math.sin(a) * 4, Math.cos(a) * 12, 0.8, Math.sin(a) * 12, 1.6 + Math.random() * 1.7, 2.5 + Math.random() * 2); }
        });
        else if (t >= 3.5 && t < 12) each(18, dt, () => puff(PAD + ship.position.x + some(0.6), deck + ship.position.y - 9, some(0.6), some(1), -2, some(1), 2 + (t - 3) * 0.35, 5));
        LANDING.forEach((l, i) => { if (t > LAND[i] - 1.6 && t < LAND[i] + 0.2) each(16, dt, () => { const a = Math.random() * Math.PI * 2; puff(l.x + Math.cos(a), base + 0.5, l.z + Math.sin(a), Math.cos(a) * 9, 0.5, Math.sin(a) * 9, 0.9 + Math.random(), 2 + Math.random()); }); });
      }
      drift(dt);

      // ---- para onde olha a câmara: a subida e, depois, a aterragem. Quem se puser a andar fica com ela de volta ----
      const up = t > -FIRST && t < 8, landing = t > LAND[0] - 5 && t < LAND[1] + 1.6;
      const near = Math.hypot(px, pz) < 75;
      if (!(up || landing) || held) { gaze = null; spot = null; }
      else if (near) {
        const forced = !pushed && t < 1;                       // na descoberta quem chega ainda vem a andar
        if (forced || !spot) spot = { x: px, z: pz };
        if (Math.hypot(px - spot.x, pz - spot.z) > 1.5) gaze = null;
        else if (up) gaze = { x: PAD + ship.position.x * 0.5, y: deck + 17 + Math.min(100, flightAt(t).y * 0.9), z: 0, far: 80, side: -Math.PI / 2 - 0.38 };
        else gaze = { x: 11, y: base + 6 + Math.max(0, glide(0, t).y - 24) * 0.45, z: 24, far: 60, side: 2 };
      } else gaze = null;

      // ---- gente e luzes ----
      const party = t > 0.4 && t < 9, ready = clock === null;
      crew.forEach((p, i) => {
        const beat = time * 8 + i * 1.7;
        p.all.position.y = p.y + (party ? Math.abs(Math.sin(beat)) * 0.45 : 0);
        p.arms.forEach((a, k) => { a.rotation.x = party ? -2.8 + Math.sin(beat + k) * 0.3 : -1.1 + Math.sin(time * 6 + i * 2 + k * 3) * 0.12; });
      });
      astronauts.forEach((p, i) => {
        const seen = Math.hypot(px - p.all.position.x, pz - p.all.position.z) < 30, want = party ? Math.PI / 2 : seen ? Math.atan2(px - p.all.position.x, pz - p.all.position.z) : -Math.PI / 2, d = want - p.all.rotation.y;
        p.all.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3);
        p.arms[1].rotation.z = seen || party ? 2.5 + Math.sin(time * 6 + i) * 0.35 : 0.1;
        p.arms[0].rotation.z = party ? -2.5 - Math.sin(time * 6 + i) * 0.35 : -0.1;
      });
      dish.rotation.y = time * 0.5;
      const k = ready ? 0.75 + Math.sin(time * 4) * 0.25 : 0.35;
      (press.material as B.StandardMaterial).emissiveColor.set(k, k * 0.16, k * 0.12);
      press.position.y = base + (on || !ready ? 0.06 : 0.2);
      digits.emissiveColor.set(1, t > -4 && t < 0 ? 0.3 : 0.72, 0.2);
    },
  };
}
