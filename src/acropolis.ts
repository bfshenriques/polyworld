// A Acrópole de Atenas: um rochedo com o Parténon lá em cima. Sobe-se pela rampa do lado sul, passa-se a porta de colunas
// e entra-se no templo pelo lado nascente, onde está a estátua de Atena.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, joint, loft, ring, v, type Ground, type Model } from "./landmark-parts";
import { limb } from "./world-landmarks";

const MARBLE = ["#f3ecdc", "#e8dfcb", "#ddd2ba"], SHADE = "#cbbfa5", BLUE = "#3a6ea5", RED = "#b8453a", GOLD = "#efc04a", IVORY = "#f6ead2";
const ROCK = ["#b3a68f", "#a3957d", "#c0b49d", "#958871"], GRASS = ["#a9b06b", "#bdb88a", "#c9bd98", "#d2c7a6"];

const HX = 23, HZ = 14.5;                       // meio rochedo, em cima
const RAMP = { from: 24, to: -13.5, z0: -13.2, z1: -17.6 };    // a rampa sobe para poente, encostada ao lado sul. Começa, no máximo, em "from"
const LANDING = -19;                            // até onde vai o patamar
// o templo: centro, meia planta e colunas
const T = { x: 3, z: 4, w: 16, d: 7.6, col: 6.6, step: 0.3 };
const COLS = 17, ROWS = 8, CX = T.w - 0.75, CZ = T.d - 0.75;
const CELLA = { w: 11.6, d: 4.7, door: 1.4 };
const GODDESS = T.x - 6.6;
const GATE = { x: -16.2, z: -10.4 };            // os Propileus
const PORCH = { x: -3, z: -9 };                 // o Erecteion, com as cariátides

// contorno do rochedo: quase um retângulo, com os cantos comidos
const edge = (a: number, grow = 1) => {
  const c = Math.cos(a), n = Math.sin(a), r = (Math.abs(c / HX) ** 5 + Math.abs(n / HZ) ** 5) ** -0.2;
  return r * grow * (1 + Math.sin(a * 5 + 1) * 0.018 + Math.sin(a * 11) * 0.012);
};

function column(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, h: number, r: number, tone = 0) {
  P.push(paint(place(cyl(s, h - r, r * 1.62, r * 2, 10), x, y + (h - r) / 2, z), MARBLE[Math.abs(tone) % 2]));
  P.push(paint(place(cyl(s, r * 0.55, r * 2.5, r * 1.6, 10), x, y + h - r * 0.75, z), MARBLE[0]), paint(place(box(s, r * 2.6, r * 0.5, r * 2.6), x, y + h - r * 0.25, z), MARBLE[1]));
}
// figura de pé com túnica até aos pés, virada para +z
function maiden(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, h: number, robe: string, skin: string, hair: string) {
  const k = h / 4;
  P.push(loft(s, ([[0, 0.62], [0.9, 0.5], [1.9, 0.42], [2.2, 0.36], [2.8, 0.46], [3.15, 0.36]]).map(([dy, r]) => ring(v(x, y + dy * k, z), r * k, r * k * 0.78, 10)), (i, n) => (n % 2 && i < 3 ? SHADE : robe), robe));
  P.push(paint(place(ico(s, 0.3 * k), x, y + 3.55 * k, z, 0.95, 1.1, 1), skin), paint(place(ico(s, 0.33 * k), x, y + 3.62 * k, z - 0.08 * k, 1, 1, 1), hair));
}

export function acropolis(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  // mais alto do que qualquer monte que lhe fique por baixo
  let H = 8.5;
  for (let x = -HX; x <= HX; x += 2) for (let z = -HZ; z <= HZ; z += 2) H = Math.max(H, low(x, z) + 1.2);
  const P: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode, m: B.Material = mat) => { const all = merge(name, P.splice(0), m); all.parent = parent; return all; };
  const glow = new B.StandardMaterial("acropoleFogo", s);
  glow.disableLighting = true; glow.emissiveColor = new B.Color3(1, 0.72, 0.25);

  // ---- o rochedo: falésias em socalcos ----
  const N = 44;
  const rim = (y: number, grow: number, rough: number) => Array.from({ length: N }, (_, k) => {
    const a = (-k / N) * Math.PI * 2, r = edge(a, grow) + Math.sin(k * 7.3 + y) * rough;
    return v(Math.cos(a) * r, y + Math.sin(k * 3.7 + y * 2) * rough * 0.5, Math.sin(a) * r);
  });
  P.push(loft(s, [rim(-4, 1.3, 0.9), rim(H * 0.3, 1.17, 0.9), rim(H * 0.42, 1.1, 0.8), rim(H * 0.8, 1.05, 0.5), rim(H, 1.012, 0)], (i, k) => ROCK[(i * 3 + k * 5 + ((i * k) % 3)) % 4]));
  // o cimo, em anéis, com terra e pedra
  P.push(loft(s, [1.012, 0.75, 0.45, 0.12].map(g => rim(H, g, 0).map(p => v(p.x, H, p.z))), (i, k) => GRASS[(i + k * 3 + ((k * i) % 2)) % 4]));
  P.push(paint(place(cyl(s, 0.1, 6, 6, 10), 0, H - 0.05, 0), GRASS[3]));
  // muro baixo na beira, menos onde chega a rampa
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2, b = ((k + 1) / 72) * Math.PI * 2, r = edge(a, 0.985), q = edge(b, 0.985);
    const p0 = v(Math.cos(a) * r, H + 0.25, Math.sin(a) * r), p1 = v(Math.cos(b) * q, H + 0.25, Math.sin(b) * q);
    if (p0.z < -HZ * 0.5 && p0.x < RAMP.to + 1 && p0.x > LANDING - 2) continue;
    P.push(beam(s, p0, p1, 0.75, ROCK[2 - (k % 2) * 2]));
  }
  // ---- a rampa, em degraus largos ----
  const mid = (RAMP.z0 + RAMP.z1) / 2, wide = RAMP.z0 - RAMP.z1;
  // começa o mais longe que der, sem passar por dentro de nenhum monte
  const climb = (from: number) => { const foot = low(from, mid) - 0.1; return (x: number) => (x <= RAMP.to ? H : foot + ((H - foot) * (from - x)) / (from - RAMP.to)); };
  let start = RAMP.from;
  for (; start > 8; start--) {
    const at = climb(start), xs = Array.from({ length: Math.floor(start - RAMP.to) }, (_, i) => start - 1 - i);
    if (root.position.y + low(start, mid) > 0 && xs.every(x => Math.max(low(x, RAMP.z0), low(x, RAMP.z1)) < at(x))) break;
  }
  const rampAt = climb(start);
  for (let x = start - 0.4, i = 0; x > LANDING; x -= 0.8, i++) {
    const h = rampAt(x), y0 = Math.min(-2, low(x, RAMP.z1) - 2);
    P.push(paint(place(box(s, 0.82, h - y0, wide), x, (h + y0) / 2, mid), i % 2 ? MARBLE[2] : "#d0c3a6"));
    P.push(paint(place(box(s, 0.84, h - y0 + 0.65, 0.6), x, (h + y0) / 2 + 0.32, RAMP.z1 - 0.1), ROCK[i % 2 ? 0 : 2]));
  }
  P.push(paint(place(box(s, 0.6, H + 3, wide + 0.4), LANDING, (H - 1.7) / 2, mid), ROCK[2]));
  // braseiros na rampa
  const flames: B.Mesh[] = [];
  const brazier = (x: number, y: number, z: number) => {
    P.push(paint(place(cyl(s, 1.1, 0.4, 0.7, 6), x, y + 0.55, z), MARBLE[1]), paint(place(cyl(s, 0.35, 1.1, 0.6, 8), x, y + 1.25, z), "#b8863a"));
    const f = paint(place(cyl(s, 1.1, 0, 0.7, 6), 0, 0.55, 0), "#ffffff");
    f.parent = root; f.material = glow; f.isPickable = false; f.position.set(x, y + 1.4, z);
    flames.push(f);
  };
  for (const x of [14, 6, -2, -10]) if (x < start - 1) brazier(x, rampAt(x) + 0.5, RAMP.z1 - 0.1);

  // ---- Propileus: a porta de colunas ----
  for (const e of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) for (const z of [-1, 1]) column(s, P, GATE.x + e * 1.75 * (Math.abs(e) > 1 ? 0.86 : 1.35), H, GATE.z + z, 4.2, 0.36, z);
  P.push(paint(place(box(s, 8.8, 0.6, 3), GATE.x, H + 4.5, GATE.z), MARBLE[0]), paint(place(box(s, 9.1, 0.25, 3.3), GATE.x, H + 4.9, GATE.z), MARBLE[2]));
  P.push(paint(place(box(s, 8.82, 0.28, 3.02), GATE.x, H + 4.62, GATE.z), BLUE));
  P.push(loft(s, [-1.6, 1.6].map(z => [v(GATE.x - 4.6, H + 5, GATE.z + z), v(GATE.x + 4.6, H + 5, GATE.z + z), v(GATE.x, H + 6.7, GATE.z + z)]), (_, k) => ["#c98a63", "#c98a63", "#bb7b55"][k], MARBLE[0]));
  brazier(GATE.x - 4.9, H, GATE.z + 2.6); brazier(GATE.x + 4.9, H, GATE.z + 2.6);

  // ---- o Parténon ----
  const F = H + T.step * 3;                     // o chão do templo
  for (let i = 0; i < 3; i++) P.push(paint(place(box(s, T.w * 2 + (2 - i) * 0.7, T.step + (i ? 0 : 0.6), T.d * 2 + (2 - i) * 0.7), T.x, H + T.step * (i + 0.5) - (i ? 0 : 0.3), T.z), MARBLE[2 - i]));
  const posts: [number, number][] = [];
  for (let i = 0; i < COLS; i++) for (const e of [-1, 1]) posts.push([T.x - CX + (2 * CX * i) / (COLS - 1), T.z + e * CZ]);
  for (let j = 1; j < ROWS - 1; j++) for (const e of [-1, 1]) posts.push([T.x + e * CX, T.z - CZ + (2 * CZ * j) / (ROWS - 1)]);
  posts.forEach(([x, z], i) => column(s, P, x, F, z, T.col, 0.45, i));
  // as paredes de dentro, com a porta a nascente
  const wallH = T.col, block = (x: number, z: number, w: number, d: number) => { for (let i = 0; i < 6; i++) P.push(paint(place(box(s, w, wallH / 6 + 0.01, d), x, F + (wallH * (i + 0.5)) / 6, z), MARBLE[(i + 1) % 3])); };
  for (const e of [-1, 1]) {
    block(T.x, T.z + e * CELLA.d, CELLA.w * 2, 0.5);
    block(T.x + CELLA.w, T.z + e * (CELLA.d + CELLA.door) / 2, 0.5, CELLA.d - CELLA.door);
    for (let i = 0; i < 3; i++) column(s, P, T.x + CELLA.w + 1.6, F, T.z + e * (1.55 + i * 1.55), T.col, 0.32, i);
    for (let i = 0; i < 9; i++) column(s, P, T.x - 8.4 + i * 2.2, F, T.z + e * 3.6, T.col - 0.4, 0.22, i);
  }
  block(T.x - CELLA.w, T.z, 0.5, CELLA.d * 2);
  P.push(paint(place(box(s, 0.6, 1.2, CELLA.door * 2), T.x + CELLA.w, F + wallH - 0.6, T.z), MARBLE[2]));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) P.push(paint(place(box(s, 1.9, 0.06, 2.2), T.x - 10.5 + i * 1.92, F + 0.02, T.z - 3.4 + j * 2.25), (i + j) % 2 ? "#d9cdb2" : "#c9b48e"));
  // arquitrave e friso azul e vermelho, a toda a volta
  const E = F + T.col;
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, T.w * 2, 0.75, 1.15), T.x, E + 0.37, T.z + e * CZ), MARBLE[0]), paint(place(box(s, 1.15, 0.75, T.d * 2), T.x + e * CX, E + 0.37, T.z), MARBLE[0]));
    P.push(paint(place(box(s, T.w * 2 - 0.1, 0.8, 1.05), T.x, E + 1.15, T.z + e * CZ), RED), paint(place(box(s, 1.05, 0.8, T.d * 2 - 0.1), T.x + e * CX, E + 1.15, T.z), RED));
    for (let i = 0; i < 33; i++) P.push(paint(place(box(s, 0.42, 0.8, 0.12), T.x - CX + (2 * CX * i) / 32, E + 1.15, T.z + e * (CZ + 0.54)), BLUE));
    for (let i = 0; i < 15; i++) P.push(paint(place(box(s, 0.12, 0.8, 0.42), T.x + e * (CX + 0.54), E + 1.15, T.z - CZ + (2 * CZ * i) / 14), BLUE));
  }
  done("acropole", root);

  // o telhado sai da frente quando se está lá dentro
  const R = E + 1.55, RIDGE = 2.9, eave = T.d + 0.45, long = T.w + 0.45;
  P.push(paint(place(box(s, long * 2, 0.3, eave * 2), T.x, R + 0.15, T.z), MARBLE[0]));
  for (const e of [-1, 1]) {
    // telhas em fiadas
    for (let i = 0; i < 22; i++) {
      const x0 = T.x - long + (2 * long * i) / 22, x1 = x0 + (2 * long) / 22, a = v(x0, R + 0.3, T.z + e * eave), b = v(x1, R + 0.3, T.z + e * eave);
      P.push(loft(s, [[a, b, b.add(v(0, 0.22, 0)), a.add(v(0, 0.22, 0))], [v(x0, R + RIDGE, T.z), v(x1, R + RIDGE, T.z), v(x1, R + RIDGE + 0.22, T.z), v(x0, R + RIDGE + 0.22, T.z)]], () => (i % 2 ? "#d18f66" : "#c27f58")));
    }
    // frontão: fundo azul, moldura e figuras
    const x = T.x + e * (long - 0.5);
    P.push(loft(s, [0, 0.2].map(d => [v(x - e * d, R + 0.3, T.z - eave), v(x - e * d, R + 0.3, T.z + eave), v(x - e * d, R + RIDGE, T.z)]), () => MARBLE[1], BLUE));
    for (const f of [-1, 1]) P.push(beam(s, v(x + e * 0.3, R + 0.42, T.z + f * eave), v(x + e * 0.3, R + RIDGE + 0.1, T.z), 0.5, MARBLE[0]));
    for (let i = -4; i <= 4; i++) {
      const h = 2 - Math.abs(i) * 0.38, z = T.z + i * 1.18;
      P.push(paint(place(cyl(s, h * 0.75, 0.3, 0.62, 6), x + e * 0.28, R + 0.3 + h * 0.37, z), i % 2 ? MARBLE[0] : GOLD), paint(place(ico(s, 0.2), x + e * 0.28, R + 0.42 + h * 0.75, z), IVORY));
    }
    // enfeites dourados no cimo e nas pontas
    for (const [y, z] of [[R + RIDGE + 0.75, T.z], [R + 0.95, T.z - eave + 0.2], [R + 0.95, T.z + eave - 0.2]]) P.push(paint(place(cyl(s, 1.1, 0.1, 0.75, 5), T.x + e * (long - 0.25), y, z), GOLD), paint(place(ico(s, 0.26), T.x + e * (long - 0.25), y + 0.55, z), GOLD));
  }
  const roof = done("partenonTelhado", root);

  // ---- Atena, em ouro e marfim, virada para a porta ----
  const athena = joint(s, root, GODDESS, F, T.z);
  athena.rotation.y = Math.PI / 2;
  P.push(paint(place(box(s, 2.6, 0.7, 2), 0, 0.35, 0), MARBLE[1]), paint(place(box(s, 2.7, 0.14, 2.1), 0, 0.7, 0), GOLD));
  P.push(loft(s, [[0.75, 0.86, 0.72], [1.9, 0.74, 0.62], [3, 0.62, 0.5], [3.35, 0.54, 0.44], [4.2, 0.72, 0.52], [4.6, 0.56, 0.4]].map(([y, a, b]) => ring(v(0, y, 0), a, b, 14)), (i, k) => (k % 2 ? GOLD : i < 3 ? "#d29f30" : "#f7d470"), GOLD));
  P.push(paint(place(cyl(s, 0.16, 1.2, 1.24, 12), 0, 3.35, 0, 1, 1, 0.82), "#3f8f6b"), paint(place(ico(s, 0.3), 0, 4.05, 0.46, 1, 1, 0.4), IVORY));
  limb(s, P, v(0, 4.5, 0), v(0, 4.95, 0.02), 0.2, 0.18, IVORY);
  P.push(paint(place(ico(s, 0.4, 2), 0, 5.2, 0.04, 0.9, 1.08, 0.95), IVORY), paint(place(box(s, 0.09, 0.2, 0.1), 0, 5.18, 0.43), IVORY));
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 0.06, 0), e * 0.15, 5.27, 0.39), "#3a6ea5"));
    P.push(paint(place(cyl(s, 0.75, 0.12, 0.24, 5), e * 0.33, 4.8, -0.08), "#8c5a2b"));
  }
  P.push(paint(place(ico(s, 0.45), 0, 5.37, -0.05, 1, 0.95, 1), GOLD));
  for (let i = 0; i < 7; i++) { const a = 0.75 - i * 0.38; P.push(paint(place(box(s, 0.12, 0.42, 0.28), 0, 5.37 + Math.cos(a) * 0.55, Math.sin(a) * 0.55 - 0.05, 1, 1, 1, a), i % 2 ? RED : "#d9604e")); }
  // a mão direita segura a Vitória; a esquerda, o escudo e a lança
  limb(s, P, v(-0.66, 4.35, 0), v(-1.05, 3.5, 0.35), 0.2, 0.16, IVORY); limb(s, P, v(-1.05, 3.5, 0.35), v(-1.05, 3.55, 1.05), 0.16, 0.12, IVORY);
  maiden(s, P, -1.05, 3.66, 1.12, 1.15, "#f7d470", IVORY, GOLD);
  for (const e of [-1, 1]) P.push(paint(place(cyl(s, 0.8, 0, 0.45, 4), -1.05 + e * 0.3, 4.75, 0.98, 1, 1, 0.3, 0, 0, -e * 0.6), GOLD));
  limb(s, P, v(0.66, 4.35, 0), v(1.1, 3.4, 0.15), 0.2, 0.16, IVORY); limb(s, P, v(1.1, 3.4, 0.15), v(1.25, 2.7, 0.4), 0.16, 0.12, IVORY);
  P.push(paint(place(cyl(s, 0.14, 2, 2, 16), 1.3, 1.75, 0.45, 1, 1, 1, Math.PI / 2, 0.35), GOLD), paint(place(cyl(s, 0.2, 1.4, 1.4, 14), 1.31, 1.75, 0.47, 1, 1, 1, Math.PI / 2, 0.35), BLUE), paint(place(ico(s, 0.3), 1.34, 1.75, 0.58, 1, 1, 0.6), GOLD));
  P.push(beam(s, v(1.55, 0.7, 0), v(1.35, 6.1, 0), 0.08, "#8c5a2b"), paint(place(cyl(s, 0.5, 0, 0.2, 4), 1.34, 6.3, 0), GOLD));
  done("atena", athena);

  // ---- Erecteion: um templo pequeno, com seis raparigas de pedra a segurar o telhado ----
  P.push(paint(place(box(s, 9, 0.5, 5.2), PORCH.x + 0.5, H + 0.2, PORCH.z), MARBLE[2]));
  for (let i = 0; i < 4; i++) P.push(paint(place(box(s, 7.6, 0.96, 3), PORCH.x + 1, H + 0.9 + i * 0.95, PORCH.z + 0.9), MARBLE[i % 3]));
  P.push(paint(place(box(s, 8, 0.5, 3.4), PORCH.x + 1, H + 4.45, PORCH.z + 0.9), MARBLE[0]), paint(place(box(s, 8.02, 0.22, 3.42), PORCH.x + 1, H + 4.4, PORCH.z + 0.9), BLUE));
  P.push(loft(s, [-4.2, 4.2].map(x => [v(PORCH.x + 1 + x, H + 4.7, PORCH.z - 1), v(PORCH.x + 1 + x, H + 4.7, PORCH.z + 2.8), v(PORCH.x + 1 + x, H + 6, PORCH.z + 0.9)]), (_, k) => ["#c98a63", "#c27f58", "#d18f66"][k], MARBLE[1]));
  P.push(paint(place(box(s, 5.6, 0.7, 2), PORCH.x + 0.5, H + 0.75, PORCH.z - 1.5), MARBLE[1]));
  done("erecteion", root);
  for (const [x, z] of [[-1.7, -2.1], [-0.2, -2.1], [1.2, -2.1], [2.7, -2.1], [-1.7, -1], [2.7, -1]]) {
    const at = joint(s, root, PORCH.x + x, H + 1.1, PORCH.z + z);
    at.rotation.y = Math.PI;
    maiden(s, P, 0, 0, 0, 2.35, MARBLE[0], MARBLE[1], SHADE);
    P.push(paint(place(cyl(s, 0.28, 0.75, 0.4, 8), 0, 2.4, 0), MARBLE[2]));
    done("cariatide", at);
  }
  P.push(paint(place(box(s, 6, 0.5, 2.3), PORCH.x + 0.5, H + 3.85, PORCH.z - 1.45), MARBLE[0]), paint(place(box(s, 6.2, 0.18, 2.5), PORCH.x + 0.5, H + 4.15, PORCH.z - 1.45), GOLD));
  // a oliveira de Atena e outras, mais ciprestes
  const trees: [number, number, number][] = [[-9.3, -9.6, 1.15], [8.6, -9.6, 1], [13, -9.2, 0.85], [-18.6, 3, 0.95], [-17.4, 9.4, 0.8]];
  for (const [x, z, k] of trees) {
    limb(s, P, v(x, H - 0.1, z), v(x + 0.25 * k, H + 1.3 * k, z), 0.34 * k, 0.22 * k, "#7f6a50", 6);
    for (const [dx, dy, dz, r] of [[0.1, 2.1, 0, 1.1], [0.9, 1.8, 0.4, 0.8], [-0.7, 1.75, -0.3, 0.8], [0.3, 1.8, -0.8, 0.7]]) P.push(paint(place(ico(s, r * k), x + dx * k, H + dy * k, z + dz * k, 1, 0.8, 1), dx > 0.5 ? "#8fa36b" : "#7d9460"));
  }
  const cypress: [number, number][] = [[18.6, -8.2], [20, -5.6], [-20.3, -2.6]];
  for (const [x, z] of cypress) P.push(paint(place(cyl(s, 4.8, 0.1, 1.4, 7), x, H + 2.9, z), "#4d6f45"), paint(place(cyl(s, 0.8, 0.3, 0.35), x, H + 0.3, z), "#7a5a3c"));
  done("acropoleJardim", root);

  const inTemple = (x: number, z: number, pad = 0) => Math.abs(x - T.x) < T.w + pad && Math.abs(z - T.z) < T.d + pad;
  const onRock = (x: number, z: number) => Math.hypot(x, z) < edge(Math.atan2(z, x), 0.97);
  const near = (list: readonly (readonly number[])[], x: number, z: number, r: number) => list.some(([a, b]) => Math.hypot(x - a, z - b) < r);
  const gatePosts = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].flatMap(e => [-1, 1].map(z => [GATE.x + e * 1.75 * (Math.abs(e) > 1 ? 0.86 : 1.35), GATE.z + z]));
  return {
    look: H + 3, far: 52,
    star: () => ({ x: T.x, z: T.z }),
    hill: true,
    solid(x, z, y) {
      if (y < H - 1) return false;                // cá em baixo e na rampa: as beiras chegam
      if (inTemple(x, z)) {
        const dx = x - T.x, dz = z - T.z, ax = Math.abs(dx), az = Math.abs(dz);
        if (ax < CELLA.w + 0.55 && Math.abs(az - CELLA.d) < 0.55) return true;
        if (dx > -CELLA.w - 0.55 && dx < -CELLA.w + 0.55 && az < CELLA.d) return true;
        if (Math.abs(dx - CELLA.w) < 0.55 && az < CELLA.d && az > CELLA.door - 0.3) return true;
        if (Math.abs(x - GODDESS) < 1.5 && az < 1.8) return true;
        return near(posts, x, z, 0.62);
      }
      return near(gatePosts, x, z, 0.55) || near(trees, x, z, 0.7) || near(cypress, x, z, 0.8)
        || (Math.abs(x - PORCH.x - 0.5) < 4.9 && z > PORCH.z - 3.1 && z < PORCH.z + 3);
    },
    floors(x, z) {
      if (inTemple(x, z)) return [F];
      if (inTemple(x, z, 0.35)) return [H + T.step * 2];
      if (inTemple(x, z, 0.7)) return [H + T.step];
      if (onRock(x, z)) return [H];
      if (x > LANDING + 0.5 && x < start && z < RAMP.z0 + 0.6 && z > RAMP.z1 + 0.3) return [rampAt(x)];
      // as falésias: ninguém entra no rochedo
      return Math.hypot(x, z) < edge(Math.atan2(z, x), 1.1) ? [H] : [];
    },
    animate(time, _dt, px, pz, since, py) {
      roof.setEnabled(!(inTemple(px, pz) && py > H - 1 && py < H + 4));
      flames.forEach((f, i) => { f.scaling.y = 1 + Math.sin(time * 11 + i * 2) * 0.22 + (since >= 0 && since < 5 ? 0.6 : 0); });
    },
  };
}
