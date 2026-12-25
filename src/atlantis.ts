// A Atlântida, no meio do Atlântico: a cidade em anéis da lenda antiga (a que Platão contou), com pedra branca, preta e vermelha,
// canais redondos e o templo de Posídon ao centro. O desenho é deste jogo: não pôr aqui nada de filmes, livros ou outros jogos.
// Só existe às horas do desafio lendário (legends.ts): sobe do mar quando alguém se aproxima e volta para o fundo.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, joint, v, type Ground, type Model } from "./landmark-parts";
import { legendHours, legendOpen } from "./legends";
import { dolphin } from "./more-island-landmarks";
import { limb } from "./world-landmarks";

const WHITE = "#f3efe4", CREAM = "#e6dcc6", BLACK = "#474c5e", RED = "#c9614a", SEA = "#2fb0ac", SEA_DARK = "#1f7f8a", GOLD = "#f2c230", COPPER = "#e8794a", GLOW = "#ffe39a";

// ---------- A planta ----------
// Do centro para fora: ilha do templo, canal, anel de dentro, canal, anel de fora com a muralha
const TEMPLE = 7.65, STEPS = 9, HEART = 12, IN0 = 16, IN1 = 22, OUT0 = 26, OUT1 = 33;
const TOP = 2.9, PLAZA = 1.3, INNER = 1.1, OUTER = 0.9;     // alturas do chão, acima do mar
const CANAL = 2.6;                                          // meia largura do canal que vem do mar, pelo sul (antes de a cidade ser rodada)
const BRIDGES = [0, Math.PI / 2, Math.PI].flatMap(a => [
  { a, r0: HEART - 0.4, r1: IN0 + 0.4, h0: PLAZA, h1: INNER },
  { a, r0: IN1 - 0.4, r1: OUT0 + 0.4, h0: INNER, h1: OUTER },
]);
const BRIDGE = 1.5;                                         // meia largura das pontes
const arch = (b: (typeof BRIDGES)[number], t: number) => b.h0 + (b.h1 - b.h0) * t + Math.sin(Math.PI * t) * 1.1;
const inCanal = (x: number, z: number) => z < 0 && Math.abs(x) < CANAL;

// A cidade desenha-se com o canal para sul, mas está rodada para ele ficar a leste, do lado de quem vem de Portugal
const TURN = -Math.PI / 2;
const local = (x: number, z: number): [x: number, z: number] => [z, -x];

// Altura do chão a partir do nível do mar, ou null onde é água
function floorAt(x: number, z: number): number | null {
  const r = Math.hypot(x, z);
  if (r > OUT1) return null;
  if (r < TEMPLE) return TOP;
  if (r < STEPS) return TOP + ((PLAZA - TOP) * (r - TEMPLE)) / (STEPS - TEMPLE);
  for (const b of BRIDGES) {
    const along = x * Math.cos(b.a) + z * Math.sin(b.a), side = z * Math.cos(b.a) - x * Math.sin(b.a);
    if (Math.abs(side) < BRIDGE && along > b.r0 && along < b.r1) return arch(b, (along - b.r0) / (b.r1 - b.r0));
  }
  if (r < HEART) return PLAZA;
  if (inCanal(x, z)) return null;
  return r > IN0 && r < IN1 ? INNER : r > OUT0 ? OUTER : null;
}

// ---------- Subir e descer ----------
const NEAR = 115, FAR = 295;        // sobe quando alguém chega a NEAR, e desce quando se afasta para lá de FAR (antes do VIEW de landmarks.ts)
const FAST = 35;                    // quem vem mais depressa do que isto (de avião) fá-la subir mais cedo e mais depressa, para já lá estar quando chega
const SAFE = 60;                    // acabadas as horas, só vai ao fundo quando já não há ninguém a menos disto
const DEPTH = 25, RISE = 7;         // quanto sobe e em quantos segundos
const HINT = 45;                    // fora de horas, a esta distância do sítio diz quando voltar

// Chão empedrado em anel, com o corte do canal ("gap" é meia largura) e as paredes até debaixo de água
function ring(s: B.Scene, r0: number, r1: number, y: number, gap: number, tones: string[], side: string) {
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
  const quad = (pts: B.Vector3[], n: B.Vector3, hex: string) => {
    const k = pos.length / 3, c = B.Color3.FromHexString(hex);
    for (const p of pts) { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b, 1); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const N = Math.round(r1 * 4), M = Math.max(1, Math.round((r1 - r0) / 1.1)), LOW = -1.5;
  // t de 0 a 1 vai de uma margem do canal à outra
  const at = (r: number, t: number, h = y) => {
    const cut = gap && r ? Math.asin(gap / r) : 0, a = -Math.PI / 2 + cut + t * 2 * (Math.PI - cut);
    return v(Math.cos(a) * r, h, Math.sin(a) * r);
  };
  const up = B.Vector3.Up();
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N;
    for (let j = 0; j < M; j++) {
      const a = r0 + ((r1 - r0) * j) / M, b = r0 + ((r1 - r0) * (j + 1)) / M;
      const edge = j === M - 1 || (j === 0 && r0 > 0);
      quad([at(a, t0), at(b, t0), at(b, t1), at(a, t1)], up, edge ? WHITE : tones[(i * 5 + j * 3 + ((i * j) % 4)) % tones.length]);
    }
    for (const [r, e] of [[r0, -1], [r1, 1]]) if (r) quad([at(r, t0), at(r, t1), at(r, t1, LOW), at(r, t0, LOW)], at(r, (t0 + t1) / 2, 0).normalize().scale(e), i % 6 < 4 ? side : BLACK);
  }
  if (gap) for (const t of [0, 1]) quad([at(r0, t), at(r1, t), at(r1, t, LOW), at(r0, t, LOW)], v(t ? 1 : -1, 0, 0), side);
  const vd = new B.VertexData();
  vd.positions = pos; vd.normals = nor; vd.colors = col; vd.indices = idx;
  vd.uvs = new Array((pos.length / 3) * 2).fill(0);     // para se poder juntar às outras peças
  const m = new B.Mesh("p", s);
  vd.applyToMesh(m);
  return m;
}

// Cavalo-marinho gigante, virado para o mar (-z), com a cauda enrolada no pedestal
function seahorse(s: B.Scene, P: B.Mesh[], x: number, z: number) {
  const spine: [y: number, z: number, r: number][] = [
    [1.9, -0.9, 0.16], [1.5, -0.4, 0.24], [1.6, 0.25, 0.32], [2.2, 0.6, 0.42], [3, 0.55, 0.58], [3.9, 0.2, 0.85], [4.9, -0.15, 1.08], [5.9, -0.1, 1.02],
    [6.8, 0.25, 0.78], [7.6, 0.4, 0.62], [8.3, 0.15, 0.62],
  ];
  const at = (i: number) => v(x, spine[i][0], z + spine[i][1]);
  P.push(paint(place(cyl(s, 3, 3.4, 4.2, 8), x, -0.3, z), WHITE), paint(place(cyl(s, 0.35, 3.7, 3.7, 8), x, 1.15, z), GOLD));
  for (let i = 0; i + 1 < spine.length; i++) {
    limb(s, P, at(i), at(i + 1), spine[i][2], spine[i + 1][2], i % 2 ? SEA : "#46c4bb", 8);
    const a = at(i + 1), r = spine[i + 1][2];
    P.push(paint(place(cyl(s, 0.6 + r * 0.5, 0, 0.5, 4), x, a.y, a.z + r + 0.15, 0.5, 1, 1, Math.PI / 2), GOLD));     // crista das costas
    if (i > 2 && i < 8) P.push(paint(place(ico(s, r * 0.8), x, a.y - 0.4, a.z - r * 0.42, 0.95, 0.75, 1), "#f6d9a6"));   // barriga
  }
  P.push(paint(place(ico(s, 0.85), x, 8.6, z - 0.1, 0.8, 0.85, 1.05), SEA));
  limb(s, P, v(x, 8.5, z - 0.7), v(x, 8, z - 2.1), 0.4, 0.24, "#46c4bb", 7);
  P.push(paint(place(ico(s, 0.3), x, 7.95, z - 2.2), SEA_DARK));
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 0.22), x + e * 0.62, 8.8, z - 0.45), "#ffffff"), paint(place(ico(s, 0.13), x + e * 0.76, 8.8, z - 0.52), "#1c2233"));
    P.push(paint(place(cyl(s, 1.7, 1.5, 0.3, 5), x + e * 1.05, 5.8, z + 0.3, 0.16, 1, 1, 0.9, 0, -e * 0.5), GOLD));     // barbatanas
  }
  for (const [dz, h] of [[-0.45, 0.8], [0, 1.15], [0.45, 0.85]]) P.push(paint(place(cyl(s, h, 0, 0.36, 5), x, 9.25 + h / 2, z + dz, 1, 1, 1, dz * 0.5), GOLD));
}

const polar = (deg: number, r: number) => ({ x: Math.cos((deg * Math.PI) / 180) * r, z: Math.sin((deg * Math.PI) / 180) * r });

export function atlantis(s: B.Scene, root: B.TransformNode, mat: B.Material, _ground: Ground): Model {
  root.rotation.y = TURN;
  root.position.y = 0;                               // assente no nível do mar, e não no fundo
  const city = joint(s, root, 0, -DEPTH, 0);
  const P: B.Mesh[] = [], G: B.Mesh[] = [];          // G: o que brilha
  const round: { x: number; z: number; r: number }[] = [];   // o que não se atravessa
  const glow = new B.StandardMaterial("atlantidaBrilho", s);
  glow.specularColor = B.Color3.Black(); glow.emissiveColor = new B.Color3(0.5, 0.45, 0.38);
  const clear = (name: string, hex: string) => {
    const m = new B.StandardMaterial(name, s);
    m.specularColor = B.Color3.Black(); m.diffuseColor = B.Color3.Black(); m.emissiveColor = B.Color3.FromHexString(hex);
    m.backFaceCulling = false; m.disableLighting = true; m.alpha = 0;
    return m;
  };

  // ---------- chão, degraus e pontes ----------
  const PAVE = [CREAM, "#dccfb4", "#efe6d3", "#e0b7a2", CREAM, "#d5c8ae"];
  P.push(ring(s, OUT0, OUT1, OUTER, CANAL, PAVE, WHITE), ring(s, IN0, IN1, INNER, CANAL, ["#cfe0c4", "#bcd6b4", CREAM, "#c6dabb"], RED), ring(s, STEPS - 0.2, HEART, PLAZA, 0, PAVE, WHITE));
  for (let i = 0; i < 4; i++) P.push(paint(place(cyl(s, 2, (STEPS - i * 0.45) * 2, (STEPS - i * 0.45) * 2, 48), 0, PLAZA + (i + 1) * 0.4 - 1, 0), i % 2 ? CREAM : WHITE));
  P.push(ring(s, 0, TEMPLE - 0.1, TOP + 0.02, 0, [WHITE, "#d9e9e6", "#a9d6d2", WHITE, COPPER], WHITE));
  for (const b of BRIDGES) {
    const N = 8, c = Math.cos(b.a), n = Math.sin(b.a), len = b.r1 - b.r0;
    for (let i = 0; i < N; i++) {
      const h0 = arch(b, i / N), h1 = arch(b, (i + 1) / N), r = b.r0 + (len * (i + 0.5)) / N, slope = Math.atan2(h1 - h0, len / N);
      const put = (w: number, h: number, d: number, dy: number, side: number, hex: string) =>
        P.push(paint(place(box(s, w, h, d), c * r - n * side, (h0 + h1) / 2 + dy, n * r + c * side, 1, 1, 1, 0, -b.a, slope), hex));
      put(len / N + 0.12, 0.35, BRIDGE * 2 + 0.3, -0.17, 0, i % 2 ? WHITE : CREAM);
      for (const e of [-1, 1]) { put(len / N + 0.12, 0.16, 0.2, 0.75, e * (BRIDGE + 0.05), GOLD); put(0.2, 0.75, 0.2, 0.37, e * (BRIDGE + 0.05), WHITE); }
    }
  }

  // ---------- casas, árvores de coral e candeeiros ----------
  const window = (x: number, y: number, z: number, a: number, w = 0.5) => {
    P.push(paint(place(cyl(s, 0.12, w * 1.5, w * 1.5, 10), x, y, z, 1, 1, 1, 0, -a, Math.PI / 2), GOLD));
    G.push(paint(place(cyl(s, 0.18, w, w, 10), x, y, z, 1, 1, 1, 0, -a, Math.PI / 2), GLOW));
  };
  // casa redonda com cúpula. A porta fica virada para o centro da cidade
  const house = (deg: number, r: number, y: number, size: number, tall: number, hex: string, roof: string) => {
    const { x, z } = polar(deg, r), door = ((deg + 180) * Math.PI) / 180;
    round.push({ x, z, r: size + 0.45 });
    P.push(paint(place(cyl(s, tall, size * 1.9, size * 2.05, 12), x, y + tall / 2, z), hex), paint(place(cyl(s, 0.28, size * 2.2, size * 2.2, 12), x, y + tall, z), RED));
    P.push(paint(place(ico(s, size, 2), x, y + tall + 0.05, z, 1, 0.92, 1), roof), paint(place(cyl(s, 0.8, 0, 0.35, 6), x, y + tall + size + 0.2, z), GOLD));
    const dx = Math.cos(door), dz = Math.sin(door);
    P.push(paint(place(box(s, 0.2, 1.7, 0.95), x + dx * size, y + 0.85, z + dz * size, 1, 1, 1, 0, -door), SEA_DARK), paint(place(cyl(s, 0.2, 0.95, 0.95, 10), x + dx * size, y + 1.7, z + dz * size, 1, 1, 1, 0, -door, Math.PI / 2), SEA_DARK));
    for (const e of [-1.1, 1.1, 2.4]) window(x + Math.cos(door + e) * size, y + tall * 0.62, z + Math.sin(door + e) * size, door + e);
  };
  // torre em búzio: anéis cada vez mais pequenos, a rodar
  const whelk = (deg: number, r: number, y: number, size: number, hexes: [string, string]) => {
    const { x, z } = polar(deg, r), N = 11;
    round.push({ x, z, r: size + 0.45 });
    for (let i = 0, h = y; i < N; i++) {
      const k = 1 - i / N, d = size * (0.25 + k * 0.85), step = 0.42 + k * 0.62, a = i * 1.1, off = size * 0.16 * k;
      P.push(paint(place(cyl(s, step + 0.12, d * 1.55, d * 2.05, 11), x + Math.cos(a) * off, h + step / 2, z + Math.sin(a) * off, 1, 1, 1, 0, a), hexes[i % 2]));
      if (i > 0 && i < 7) window(x + Math.cos(a * 2) * d * 0.92 + Math.cos(a) * off, h + step / 2, z + Math.sin(a * 2) * d * 0.92 + Math.sin(a) * off, a * 2, 0.4);
      h += step;
    }
  };
  const coral = (deg: number, r: number, y: number, h: number, hex: string) => {
    const { x, z } = polar(deg, r);
    round.push({ x, z, r: 0.5 });
    limb(s, P, v(x, y - 0.1, z), v(x, y + h * 0.45, z), 0.24, 0.18, hex, 6);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + deg, out = h * 0.32, mid = v(x + Math.cos(a) * out, y + h * (0.62 + (i % 2) * 0.12), z + Math.sin(a) * out), tip = v(x + Math.cos(a) * out * 1.35, y + h * (0.92 + (i % 2) * 0.14), z + Math.sin(a) * out * 1.35);
      limb(s, P, v(x, y + h * 0.4, z), mid, 0.18, 0.14, hex, 5); limb(s, P, mid, tip, 0.14, 0.1, hex, 5);
      P.push(paint(place(ico(s, 0.2), tip.x, tip.y, tip.z), "#ffd9cf"));
    }
  };
  const lamp = (x: number, y: number, z: number) => {
    P.push(paint(place(cyl(s, 1.7, 0.12, 0.2, 6), x, y + 0.85, z), BLACK));
    G.push(paint(place(ico(s, 0.3), x, y + 1.85, z), "#aef3ea"));
  };
  const WALLS = [WHITE, "#f0d9cb", "#d7e8e4", "#f4e7c4"], ROOFS = [SEA, COPPER, "#4f7fc4", SEA_DARK], CORALS = ["#ef6f7b", "#f29a4b", "#b46ad0", "#e8558f"];
  for (let i = 0; i < 16; i++) {      // anel de fora, sem tapar a entrada do canal
    const deg = -90 + 20 + (i * 320) / 15;
    if (i % 4 === 2) whelk(deg, 30, OUTER, 1.6, i % 8 === 2 ? ["#f6d3c4", "#eeb29d"] : ["#f4e7c4", "#e5c98f"]);
    else house(deg, 30, OUTER, 1.35 + (i % 3) * 0.2, 2 + ((i * 5) % 4) * 0.55, WALLS[i % 4], ROOFS[(i * 3 + (i >> 2)) % 4]);
    if (i < 15) coral(deg + 10.7, 30.6, OUTER, 2.2 + (i % 3) * 0.4, CORALS[i % 4]);
  }
  [22, 68, 112, 158, 203, 228, 312, 337].forEach((deg, i) => {     // anel de dentro
    if (i % 3 === 1) whelk(deg, 19.2, INNER, 1.45, ["#d9e6f2", "#a9c6e4"]); else house(deg, 19.2, INNER, 1.5, 2.6 + (i % 2) * 0.9, WALLS[(i + 1) % 4], ROOFS[(i + 1) % 4]);
  });
  [45, 135, 216, 324].forEach((deg, i) => coral(deg, 19.2, INNER, 3.4, CORALS[(i + 2) % 4]));
  for (const e of [-1, 1]) for (const r of [17, 21, 27, 31]) lamp(e * (CANAL + 0.45), r > IN1 ? OUTER : INNER, -r);

  // ---------- muralha, às faixas das três pedras ----------
  const WALL = 32.5, SIDES = 56, open = Math.asin(CANAL / WALL) + 0.02;
  for (let i = 0; i < SIDES; i++) {
    const a = -Math.PI / 2 + open + ((i + 0.5) * 2 * (Math.PI - open)) / SIDES, x = Math.cos(a) * WALL, z = Math.sin(a) * WALL, w = (2 * (Math.PI - open) * WALL) / SIDES + 0.1;
    const put = (y: number, h: number, thick: number, hex: string) => P.push(paint(place(box(s, thick, h, w), x, y, z, 1, 1, 1, 0, -a), hex));
    put(0.1, 3.2, 1, WHITE); put(1.95, 0.5, 1.02, BLACK); put(2.45, 0.5, 1, RED); put(2.85, 0.3, 1.25, GOLD);
    if (i % 7 === 3) {
      P.push(paint(place(cyl(s, 6.2, 2, 2.4, 10), x, 1.9, z), WHITE), paint(place(cyl(s, 0.4, 2.7, 2.7, 10), x, 5, z), GOLD), paint(place(ico(s, 1.12, 2), x, 5.25, z, 1, 0.95, 1), COPPER), paint(place(cyl(s, 0.9, 0, 0.3, 6), x, 6.6, z), GOLD));
      for (const e of [0, 2.1, 4.2]) window(x + Math.cos(a + e) * 1.06, 3.8, z + Math.sin(a + e) * 1.06, a + e, 0.55);
    }
  }
  for (const e of [-1, 1]) { seahorse(s, P, e * 5.2, -35.4); round.push({ x: e * 5.2, z: -35.4, r: 2.4 }); }

  // ---------- templo de Posídon ----------
  const COLUMNS = 12, CR = 6.1, HIGH = 5.6, roof = TOP + HIGH + 0.9;
  for (let i = 0; i < COLUMNS; i++) {
    const a = ((i + 0.5) / COLUMNS) * Math.PI * 2, x = Math.cos(a) * CR, z = Math.sin(a) * CR;
    round.push({ x, z, r: 0.75 });
    P.push(paint(place(cyl(s, HIGH, 0.72, 0.92, 9), x, TOP + HIGH / 2, z), WHITE), paint(place(cyl(s, 0.35, 1.25, 1.25, 9), x, TOP + 0.17, z), RED), paint(place(cyl(s, 0.4, 1.4, 0.9, 9), x, TOP + HIGH - 0.2, z), GOLD));
  }
  P.push(paint(place(cyl(s, 0.7, 14, 14, 36), 0, TOP + HIGH + 0.35, 0), WHITE), paint(place(cyl(s, 0.3, 14.5, 14.5, 36), 0, roof - 0.05, 0), GOLD));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; P.push(paint(place(box(s, 0.12, 0.42, 0.9), Math.cos(a) * 7.02, TOP + HIGH + 0.36, Math.sin(a) * 7.02, 1, 1, 1, 0, -a), i % 2 ? SEA : RED)); }
  P.push(paint(place(cyl(s, 1.1, 11.6, 12, 24), 0, roof + 0.55, 0), CREAM));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; window(Math.cos(a) * 5.9, roof + 0.55, Math.sin(a) * 5.9, a, 0.55); }
  const dome = B.MeshBuilder.CreateSphere("p", { diameter: 11.2, segments: 7, slice: 0.5 }, s);
  P.push(paint(place(dome, 0, roof + 1.1, 0, 1, 0.78, 1), COPPER));
  const lantern = roof + 1.1 + 5.6 * 0.78;
  for (let i = 0; i < 8; i++) {       // nervuras douradas da cúpula
    const a = (i / 8) * Math.PI * 2, at = (k: number) => { const e = (k / 6) * (Math.PI / 2); return v(Math.cos(a) * Math.cos(e) * 5.65, roof + 1.1 + Math.sin(e) * 5.65 * 0.78, Math.sin(a) * Math.cos(e) * 5.65); };
    for (let k = 0; k < 6; k++) P.push(beam(s, at(k), at(k + 1), 0.24, GOLD));
  }
  P.push(paint(place(cyl(s, 0.9, 1.5, 2, 10), 0, lantern + 0.3, 0), WHITE));
  // o tridente
  const T = lantern + 0.6;
  P.push(paint(place(cyl(s, 3.2, 0.34, 0.42, 8), 0, T + 1.6, 0), GOLD), paint(place(box(s, 3, 0.36, 0.4), 0, T + 3.1, 0), GOLD));
  for (const [x, h] of [[-1.35, 1.7], [0, 2.4], [1.35, 1.7]]) P.push(paint(place(cyl(s, h, 0.26, 0.34, 6), x, T + 3.1 + h / 2, 0), GOLD), paint(place(cyl(s, 0.8, 0, 0.8, 4), x, T + 3.4 + h, 0), GOLD));

  // as duas nascentes da lenda, uma quente e outra fria
  for (const [deg, hex] of [[45, "#7fe3f2"], [135, "#ff9a6b"]] as [number, string][]) {
    const { x, z } = polar(deg, 10.5);
    round.push({ x, z, r: 1.3 });
    P.push(paint(place(cyl(s, 0.7, 2, 1.6, 12), x, PLAZA + 0.35, z), WHITE), paint(place(cyl(s, 1.3, 0.3, 0.5, 8), x, PLAZA + 0.9, z), GOLD));
    G.push(paint(place(cyl(s, 0.08, 1.7, 1.7, 12), x, PLAZA + 0.7, z), hex), paint(place(cyl(s, 0.8, 0.12, 0.8, 8), x, PLAZA + 1.5, z), hex), paint(place(ico(s, 0.22), x, PLAZA + 2, z), hex));
  }
  P.push(paint(place(cyl(s, 1.1, 1.3, 1.9, 8), 0, TOP + 0.55, 0), BLACK), paint(place(cyl(s, 0.2, 1.6, 1.6, 8), 0, TOP + 1.15, 0), GOLD));
  round.push({ x: 0, z: 0, r: 1.5 });
  merge("atlantida", P.splice(0), mat).parent = city;
  merge("atlantidaLuzes", G.splice(0), glow).parent = city;

  // o cristal do templo, e a luz que sai do tridente para o céu
  const crystal = joint(s, city, 0, TOP + 2.7, 0);
  P.push(paint(place(cyl(s, 1.3, 0, 1.1, 6), 0, 0.65, 0), "#ff8a5c"), paint(place(cyl(s, 1, 1.1, 0, 6), 0, -0.5, 0), "#ffb27a"));
  merge("atlantidaCristal", P.splice(0), glow).parent = crystal;
  const light = clear("atlantidaLuz", "#c9fff4");
  const ray = B.MeshBuilder.CreateCylinder("atlantidaRaio", { height: 90, diameterTop: 5, diameterBottom: 0.8, tessellation: 14, cap: B.Mesh.NO_CAP }, s);
  ray.position.y = T + 5 + 45; ray.parent = city; ray.material = light; ray.isPickable = false;

  // a água que escorre dos anéis quando a cidade sobe
  const pour = clear("atlantidaCascata", "#e4fbff");
  const falls = [[OUT1 + 0.1, OUTER, 90], [IN1 + 0.1, INNER, 60], [IN0 - 0.1, INNER, 44], [HEART + 0.1, PLAZA, 34], [STEPS, TOP, 24], [7.2, roof, 22]].flatMap(([r, y, n]) =>
    Array.from({ length: n }, (_, i) => i).filter(i => r < HEART + 1 || !inCanal(Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r)).map(i => {
      const a = (i / n) * Math.PI * 2, h = 3 + ((i * 7) % 5) * 1.3;
      return paint(place(box(s, 0.12, h, ((Math.PI * 2 * r) / n) * (0.55 + (i % 3) * 0.2)), Math.cos(a) * r, y - h / 2, Math.sin(a) * r, 1, 1, 1, 0, -a), "#ffffff");
    }));
  const water = merge("atlantidaCascatas", falls, pour);
  water.parent = city;
  // a espuma à volta, em dois grupos que incham à vez
  const foam = [0, 1].map(g => {
    for (let i = 0; i < 40; i++) { const a = ((i + g * 0.5) / 40) * Math.PI * 2, r = OUT1 + 1.2 + ((i * 7 + g) % 5) * 0.7; P.push(paint(place(ico(s, 0.7 + ((i * 3) % 4) * 0.25), Math.cos(a) * r, 0, Math.sin(a) * r), "#effcff")); }
    const m = merge("atlantidaEspuma", P.splice(0), mat);
    m.parent = root;
    return m;
  });
  // golfinhos no canal de fora: saltam entre as pontes
  const pod = [0, 0.13, 1.7, 3.2, 3.33].map((from, i) => ({ d: dolphin(s, root, mat, i % 2 ? "#5f7f9c" : "#54738f"), from, r: 24 + (i % 2 ? 0.7 : -0.6) }));

  let up = 0, wet = 0, last = -Infinity, gap = 0, rise = RISE, hinted = false, news: string | null = null;
  const height = () => { const e = up * up * (3 - 2 * up); return -DEPTH * (1 - e); };
  return {
    look: 8,
    ready: () => up === 1,
    news() { const n = news; news = null; return n; },
    deck(x, z) {
      if (!up) return null;
      const h = floorAt(...local(x, z)), y = h === null ? 0 : h + city.position.y;
      return y > 0.1 ? y : null;
    },
    solid(wx, wz) {
      if (!up) return false;
      const [x, z] = local(wx, wz);
      const r = Math.hypot(x, z);
      if (up < 1) return r < OUT1 + 1.5;             // ninguém entra enquanto sobe ou desce
      return (r > WALL - 0.9 && r < WALL + 0.9 && !inCanal(x, z)) || round.some(o => Math.hypot(x - o.x, z - o.z) < o.r);
    },
    animate(time, dt, px, pz, since) {
      const d = Math.hypot(px, pz), open = legendOpen("atlantida");
      // Acabou de aparecer no mapa: quem já está lá dentro (de um jogo gravado, por exemplo) encontra-a de pé
      if (time - last > 1) { if (d < OUT1 && open) up = 1; else if (d > NEAR) up = 0; gap = d; }
      const speed = (gap - d) / Math.max(dt, 0.001);
      last = time; gap = d;
      const near = speed > FAST ? Math.min(FAR - 5, Math.max(NEAR, OUT1 + speed * RISE)) : NEAR;
      if (!up) rise = speed > FAST ? Math.max(1.5, Math.min(RISE, (0.7 * (d - OUT1)) / speed)) : RISE;
      const want = open ? d < (up ? FAR : near) : up > 0 && d < SAFE, was = up;
      up = Math.max(0, Math.min(1, up + ((want ? 1 : -1) * dt) / (want ? rise : RISE)));
      if (!was && up) news = "O mar está a ferver… Vem aí uma coisa enorme!";
      if (was && !up && !open) news = `A Atlântida voltou para o fundo do mar. Só aparece ${legendHours("atlantida")}.`;
      if (d > HINT * 2) hinted = false;
      else if (!open && !up && d < HINT && !hinted) { hinted = true; news = `Há qualquer coisa lá no fundo… Só aparece ${legendHours("atlantida")}.`; }
      city.setEnabled(up > 0);
      for (const f of foam) f.setEnabled(up > 0 && up < 1);
      for (const { d: n } of pod) n.setEnabled(up === 1);
      if (!up) return;

      const moving = up < 1;
      city.position.y = height();
      wet = moving ? 1 : Math.max(0, wet - dt / 4);
      pour.alpha = wet * 0.6; water.setEnabled(wet > 0);
      water.scaling.y = 1 + Math.sin(time * 11) * 0.03;
      if (moving) foam.forEach((f, i) => { const k = Math.sin(Math.PI * up) * 0.6 + 0.4; f.scaling.set(1 + Math.sin(time * 3 + i) * 0.02, k * (1 + Math.sin(time * 9 + i * Math.PI) * 0.4), 1 + Math.sin(time * 3 + i) * 0.02); });
      const party = since >= 0 && since < 6 ? Math.min(1, since * 2, 6 - since) : 0;
      light.alpha = Math.max(0, up - 0.85) / 0.15 * (0.24 + Math.sin(time * 2) * 0.05 + party * 0.25);
      ray.scaling.x = ray.scaling.z = 1 + party * 0.8;
      crystal.position.y = TOP + 2.7 + Math.sin(time * 1.4) * 0.18;
      crystal.rotation.y = time * (party ? 4 : 0.9);
      if (moving) return;
      pod.forEach(({ d: n, from, r }) => {
        const a = from + time * 0.24, jump = Math.cos(4 * (a - Math.PI / 4));      // o ponto mais alto fica a meio de duas pontes
        n.position.set(Math.cos(a) * r, -1 + Math.max(0, jump) * 2.6, Math.sin(a) * r);
        n.rotation.set(jump > 0 ? Math.sin(4 * (a - Math.PI / 4)) * 0.8 : 0, -a, 0);
      });
    },
  };
}
