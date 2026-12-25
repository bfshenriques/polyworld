// Marcos do resto do mundo: a Muralha da China, o Godzilla em Tóquio, as pirâmides e a Esfinge, a pirâmide asteca e a maia,
// os argentinossauros da Patagónia e o Castelo de Guimarães. No mapa, x cresce para leste e z para norte.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, floorOval, joint, v, type Ground, type Model } from "./landmark-parts";

type Build = (s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground) => Model;
type Point = [x: number, z: number];
const DARK = "#23202a", LEAF = "#3f9a45", WOOD_DARK = "#6d4626";

const lower = (root: B.TransformNode, ground: Ground) => (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
const inBox = (x: number, z: number, cx: number, cz: number, w: number, d: number) => Math.abs(x - cx) < w / 2 && Math.abs(z - cz) < d / 2;
const smooth = (from: number, to: number, k: number) => from + (to - from) * Math.min(1, k);
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
// membro redondo entre dois pontos
export function limb(s: B.Scene, P: B.Mesh[], a: B.Vector3, b: B.Vector3, r0: number, r1: number, hex: string, sides = 8) {
  const d = b.subtract(a), m = cyl(s, d.length(), r1 * 2, r0 * 2, sides);
  m.rotationQuaternion = new B.Quaternion();
  B.Quaternion.FromUnitVectorsToRef(B.Vector3.Up(), d.normalizeToNew(), m.rotationQuaternion);
  m.position.copyFrom(a).addInPlace(b).scaleInPlace(0.5);
  P.push(paint(m, hex));
}
export function palm(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, h: number, lean: number) {
  P.push(beam(s, v(x, y - 0.4, z), v(x + lean * h, y + h, z), 0.28, "#a07a4c"));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    P.push(beam(s, v(x + lean * h, y + h, z), v(x + lean * h + Math.cos(a) * 1.8, y + h - 0.6 + (i % 2) * 0.45, z + Math.sin(a) * 1.8), 0.3, i % 2 ? LEAF : "#58ad52"));
  }
}

// ---------- Muralha da China ----------
// O caminho, a partir do centro: segue as cristas da serra em Badaling, a noroeste de Pequim
export const WALL_PATH: Point[] = [[-66, -12], [-57, -10], [-48, -10], [-42, -12], [-33, -12], [-24, -12], [-15, -12], [-9, -9], [-3, -5], [0, -2], [6, 0],
  [12, 6], [18, 11], [24, 12], [33, 12], [42, 12], [51, 12], [60, 12], [66, 12]];
const GATE = 2;                     // meia largura da passagem, a meio da muralha
export const greatWall: Build = (s, root, mat, ground) => {
  const BRICK = "#c2b598", EDGE = "#a3967c", FLOOR = "#cbbfa6";
  const low = lower(root, ground), P: B.Mesh[] = [];
  // pontos seguidos ao longo do caminho, com a direção em cada um
  const STEP = 0.9, spots: { x: number; z: number; turn: number; at: number }[] = [];
  let walked = 0, gateAt = 0;
  for (let i = 0; i + 1 < WALL_PATH.length; i++) {
    const [ax, az] = WALL_PATH[i], [bx, bz] = WALL_PATH[i + 1], len = Math.hypot(bx - ax, bz - az);
    if (ax === 0) gateAt = walked;
    const first = Math.ceil(walked / STEP) * STEP;
    for (let d = first; d < walked + len; d += STEP) {
      const k = (d - walked) / len;
      spots.push({ x: ax + (bx - ax) * k, z: az + (bz - az) * k, turn: Math.atan2(-(bz - az), bx - ax), at: d });
    }
    walked += len;
  }
  // altura do caminho de cima: a do chão, suavizada, para subir em degraus
  const raw = spots.map(p => low(p.x, p.z));
  const tops = raw.map((_, i) => { const near = raw.slice(Math.max(0, i - 2), i + 3); return near.reduce((a, b) => a + b) / near.length + 3; });
  const piece = (p: { x: number; z: number; turn: number }, along: number, y: number, across: number, w: number, h: number, d: number, hex: string) =>
    P.push(paint(place(box(s, w, h, d), p.x + Math.cos(p.turn) * along + Math.sin(p.turn) * across, y, p.z - Math.sin(p.turn) * along + Math.cos(p.turn) * across, 1, 1, 1, 0, p.turn), hex));
  const towers: { x: number; z: number; y: number }[] = [];
  const tower = (p: (typeof spots)[number], y: number) => {
    towers.push({ x: p.x, z: p.z, y });
    piece(p, 0, y - 1.6, 0, 4.4, 9, 4.4, "#c9bca0");
    piece(p, 0, y + 3, 0, 4.9, 0.4, 4.9, EDGE);
    for (const e of [-1, 1]) for (const t of [-1.3, 0, 1.3]) {
      piece(p, t, y + 1.6, e * 2.2, 0.65, 1, 0.12, DARK);
      piece(p, e * 2.2, y + 1.6, t, 0.12, 1, 0.65, DARK);
    }
    for (const e of [-1, 1]) for (const t of [-2.1, -1.05, 0, 1.05, 2.1]) {
      piece(p, t, y + 3.6, e * 2.2, 0.6, 0.8, 0.4, BRICK);
      if (Math.abs(t) < 2) piece(p, e * 2.2, y + 3.6, t, 0.4, 0.8, 0.6, BRICK);
    }
  };
  let nextTower = 2;
  spots.forEach((p, i) => {
    const off = Math.abs(p.at - gateAt), y = tops[i];
    if (off < GATE) return;
    piece(p, 0, y - 3.5, 0, 1.04, 7, 2.6, BRICK);
    piece(p, 0, y - 0.55, 0, 1.06, 0.25, 2.75, EDGE);
    piece(p, 0, y + 0.03, 0, 1.05, 0.1, 1.9, FLOOR);
    for (const e of [-1, 1]) piece(p, 0, y + (i % 2 ? 0.35 : 0.6), e * 1.2, 1.02, i % 2 ? 0.7 : 1.2, 0.35, BRICK);
    if (p.at >= nextTower && off > 8) { tower(p, y); nextTower = p.at + 19; }
  });
  // a porta: dois pilares, o arco e um pavilhão de telhado curvo
  const gate = spots.reduce((a, b) => (Math.abs(b.at - gateAt) < Math.abs(a.at - gateAt) ? b : a));
  const gy = low(gate.x, gate.z);
  for (const e of [-1, 1]) piece(gate, e * (GATE + 1), gy + 1, 0, 2, 8, 4, "#c9bca0");
  piece(gate, 0, gy + 4.6, 0, 6, 0.9, 4, "#c9bca0");
  piece(gate, 0, gy + 5.15, 0, 6.6, 0.3, 4.6, EDGE);
  for (const x of [-2.4, -0.8, 0.8, 2.4]) for (const z of [-1.3, 1.3]) piece(gate, x, gy + 6.3, z, 0.3, 2.1, 0.3, "#a8322c");
  piece(gate, 0, gy + 6.2, 0, 4.2, 1.9, 1.9, "#c04436");
  for (const [w, d, h, y] of [[7, 4.8, 0.3, 7.4], [6, 3.6, 0.45, 7.75], [5, 2.3, 0.45, 8.15], [4.2, 1, 0.5, 8.55]]) piece(gate, 0, gy + y, 0, w, h, d, "#4d6b5c");
  for (const e of [-1, 1]) for (const f of [-1, 1]) piece(gate, e * 3.4, gy + 7.7, f * 2.3, 0.5, 0.5, 0.5, "#d9a441");
  merge("muralha", P, mat).parent = root;
  let shown = { x: 0, z: 0 };       // a parte da muralha por onde se chegou
  return {
    look: 4,
    star: () => shown,
    solid(x, z) {
      if (towers.some(t => Math.hypot(x - t.x, z - t.z) < 2.6)) return true;
      let near = spots[0], best = Infinity;
      for (const p of spots) { const d = Math.hypot(x - p.x, z - p.z); if (d < best) { best = d; near = p; } }
      if (best > 3) return false;
      const dx = x - gate.x, dz = z - gate.z, along = Math.abs(dx * Math.cos(gate.turn) - dz * Math.sin(gate.turn));
      if (Math.hypot(dx, dz) < 5) return along > GATE - 0.35 && along < GATE + 2.2 && Math.abs(dx * Math.sin(gate.turn) + dz * Math.cos(gate.turn)) < 2.3;
      return Math.hypot(x - near.x, z - near.z) < 1.8;
    },
    animate(_time, _dt, px, pz, since) {
      if (since > 0) return;
      const [x, z] = WALL_PATH.reduce((a, b) => (Math.hypot(b[0] - px, b[1] - pz) < Math.hypot(a[0] - px, a[1] - pz) ? b : a));
      shown = { x, z };
      this.look = low(x, z) + 3;
    },
  };
};

// ---------- Godzilla, na baía de Tóquio ----------
export const godzilla: Build = (s, root, mat, ground) => {
  const SKIN = "#66736c", BACK = "#47524f", BELLY = "#8d998c", CLAW = "#e9e0c8", PLATE = "#c3dbe3";
  const low = lower(root, ground), P: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode, m: B.Material = mat) => { merge(name, P.splice(0), m).parent = parent; };
  // as placas das costas acendem-se antes do raio
  const glow = new B.StandardMaterial("godzillaPlacas", s);
  glow.specularColor = B.Color3.Black(); glow.backFaceCulling = false;
  const ray = new B.StandardMaterial("godzillaRaio", s);
  ray.disableLighting = true; ray.emissiveColor = new B.Color3(0.12, 0.62, 1); ray.alpha = 0.6; ray.fogEnabled = false; ray.backFaceCulling = false;

  // na água, com a cidade à frente
  const wet = (x: number, z: number) => [0, 1, 2, 3, 4, 5, 6, 7].every(i => low(x + Math.cos(i * 0.785) * 3.5, z + Math.sin(i * 0.785) * 3.5) + root.position.y < 0);
  let gx = 14, gz = 0, best = Infinity;
  for (let x = -20; x <= 24; x++) for (let z = -20; z <= 20; z++) {
    const d = Math.hypot(x, z);
    if (d > 11 && d < best && wet(x, z)) { best = d; gx = x; gz = z; }
  }
  const all = joint(s, root, gx, -root.position.y - 0.7, gz);
  all.rotation.y = Math.atan2(-gx, -gz);

  // pernas e pés
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 2.4, 2), e * 2, 5.4, -0.2, 0.85, 1.35, 1.1, -0.15), SKIN));
    limb(s, P, v(e * 2.1, 4.6, 0.3), v(e * 2.3, 0.9, 0), 1.7, 1.35, SKIN);
    P.push(paint(place(ico(s, 1.5, 2), e * 2.35, 0.5, 0.7, 1, 0.55, 1.4), BACK));
    for (const t of [-1, 0, 1]) P.push(paint(place(cyl(s, 1, 0, 0.5, 5), e * 2.35 + t * 0.8, 0.45, 2.75 - Math.abs(t) * 0.25, 1, 1, 1, Math.PI / 2, t * 0.3), CLAW));
  }
  done("godzillaPernas", all);

  const body = joint(s, all, 0, 7, 0);
  P.push(paint(place(ico(s, 3, 2), 0, 0, 0, 1, 1.05, 1), SKIN), paint(place(ico(s, 2.9, 2), 0, 2.8, 0.1, 0.98, 1.2, 0.95), SKIN), paint(place(ico(s, 2.5, 2), 0, 5.4, 0.2, 1.12, 1, 0.92), SKIN));
  P.push(paint(place(ico(s, 2.3, 2), 0, 1.4, 1, 0.9, 1.7, 0.98), BELLY));
  for (let i = 0; i < 6; i++) P.push(paint(place(box(s, 3 - Math.abs(i - 2) * 0.25, 0.14, 0.4), 0, -1 + i * 0.95, 3.1 - Math.abs(i - 2) * 0.12), SKIN));
  limb(s, P, v(0, 6.2, 0.2), v(0, 9.3, 1), 2.1, 1.35, SKIN);
  done("godzillaCorpo", body);

  const head = joint(s, body, 0, 9.4, 1.1);
  P.push(paint(place(ico(s, 1.5, 2), 0, 0.3, 0.1, 0.95, 0.88, 1.1), SKIN));
  P.push(paint(place(cyl(s, 2, 1.35, 2.15, 7), 0, 0.2, 1.5, 1, 1, 0.68, Math.PI / 2), SKIN), paint(place(ico(s, 0.75), 0, 0.2, 2.4, 0.95, 0.68, 0.7), SKIN));
  P.push(paint(place(box(s, 1.2, 0.1, 2), 0, -0.45, 1.4), "#8c3038"));
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 0.5, 0.36, 1.1), e * 0.78, 0.95, 0.95, 1, 1, 1, 0.2, e * -0.25), BACK));
    P.push(paint(place(ico(s, 0.24), e * 0.98, 0.62, 1.05), "#ffcf3a"), paint(place(ico(s, 0.12, 0), e * 1.13, 0.63, 1.17), DARK));
    P.push(paint(place(ico(s, 0.1, 0), e * 0.28, 0.42, 2.88), DARK));
    for (let i = 0; i < 6; i++) P.push(paint(place(cyl(s, 0.42 - (i % 2) * 0.12, 0.2, 0, 4), e * (0.85 - i * 0.07), -0.58, 0.85 + i * 0.32), "#fff8e6"));
  }
  done("godzillaCabeca", head);
  const jaw = joint(s, head, 0, -0.45, 0.2);
  P.push(paint(place(cyl(s, 2.3, 0.95, 1.7, 7), 0, -0.3, 1.2, 1, 1, 0.38, Math.PI / 2), SKIN), paint(place(box(s, 0.7, 0.1, 1.6), 0, 0.05, 1.2), "#d8697a"));
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) P.push(paint(place(cyl(s, 0.3, 0, 0.17, 4), e * (0.68 - i * 0.07), 0.1, 0.8 + i * 0.34), "#fff8e6"));
  done("godzillaQueixo", jaw);

  const arms = [-1, 1].map(e => {
    const a = joint(s, body, e * 2.5, 5.6, 0.8);
    P.push(paint(place(ico(s, 1.1), e * 0.1, -0.1, 0), SKIN));
    limb(s, P, v(0, 0, 0), v(e * 0.7, -2, 0.8), 0.95, 0.65, SKIN);
    limb(s, P, v(e * 0.7, -2, 0.8), v(e * 0.35, -2.3, 2.5), 0.65, 0.48, SKIN);
    P.push(paint(place(ico(s, 0.6), e * 0.35, -2.3, 2.7), BACK));
    for (const t of [-1, 0, 1]) P.push(paint(place(cyl(s, 0.75, 0, 0.26, 4), e * 0.35 + t * 0.32, -2.45, 3.25, 1, 1, 1, 1.9), CLAW));
    done("godzillaBraco", a);
    return a;
  });

  // cauda em gomos, a sair da água
  const tail: B.TransformNode[] = [];
  const width = [2.3, 1.85, 1.45, 1.1, 0.8, 0.5, 0.12];
  // placa em bico, com três pontas
  const plate = (x: number, y: number, z: number, h: number, lean: number) => {
    for (const [t, k] of [[0, 1], [-0.62, 0.68], [0.62, 0.68]])
      P.push(paint(place(cyl(s, h * k, 0, h * 0.62, 4), x, y + Math.cos(lean) * h * k * 0.4 - Math.sin(lean) * t * h * 0.5, z + Math.sin(lean) * h * k * 0.4 + Math.cos(lean) * t * h * 0.5, 0.24, 1, 1, lean + t * 0.55), PLATE));
  };
  for (let i = 0; i < 6; i++) {
    const t = joint(s, tail[i - 1] ?? body, 0, i ? 0 : -1.4, i ? -2.5 : -1.8);
    limb(s, P, v(0, 0, 0.3), v(0, 0, -2.6), width[i], width[i + 1], SKIN);
    P.push(paint(place(ico(s, width[i] * 0.9), 0, width[i] * 0.2, -1, 0.9, 0.9, 0.5), BACK));
    done("godzillaCauda", t);
    if (i < 5) { plate(0, width[i] * 0.75, -1.2, 2.3 - i * 0.33, -0.4); done("godzillaPlacaCauda", t, glow); }
    tail.push(t);
  }
  for (const [y, z, h, lean] of [[8.6, -0.5, 1.9, -0.9], [6.7, -1.6, 2.9, -1], [4.3, -2.1, 4, -1.05], [1.6, -2.4, 3.7, -1], [-0.7, -2.4, 2.8, -0.85]]) for (const e of [-1, 1]) plate(e * 0.55, y, z, h, lean);
  done("godzillaPlacas", body, glow);

  // o raio azul
  const mouth = joint(s, head, 0, -0.4, 2.4);
  const beamMesh = cyl(s, 26, 1.7, 0.35, 8);
  beamMesh.rotation.x = Math.PI / 2; beamMesh.position.z = 13;
  beamMesh.parent = mouth; beamMesh.material = ray; beamMesh.isPickable = false;
  const core = new B.StandardMaterial("godzillaRaioMeio", s);
  core.disableLighting = true; core.emissiveColor = new B.Color3(0.85, 0.97, 1); core.fogEnabled = false;
  const inner = cyl(s, 26, 0.8, 0.16, 6);
  inner.rotation.x = Math.PI / 2; inner.position.z = 13;
  inner.parent = mouth; inner.material = core; inner.isPickable = false;
  mouth.setEnabled(false);

  // espuma à volta das pernas
  const foam = [0, 1].map(i => {
    const m = B.MeshBuilder.CreateTorus("godzillaEspuma", { diameter: 9.5, thickness: 0.16, tessellation: 22 }, s);
    paint(m, "#f4fbfd");
    m.parent = all; m.material = mat; m.isPickable = false;
    m.position.y = 0.78 + i * 0.03; m.scaling.y = 0.4;
    return m;
  });

  // a cidade em terra: a Torre de Tóquio e prédios com luzes
  const solids: [number, number, number][] = [[gx, gz, 5]];
  const dry = (x: number, z: number, r: number) => [[r, r], [-r, r], [r, -r], [-r, -r]].every(([i, j]) => low(x + i, z + j) + root.position.y > 0);
  const lots: [number, number, number, number, number, string][] = [[-4, 6, 2.6, 2.4, 6.5, "#8fa3b5"], [-7.5, 3.5, 2.4, 2.4, 9, "#b9c4cc"], [-8, -2, 2.8, 2.2, 5, "#c9b79a"], [-4.5, -7, 2.4, 2.6, 7.5, "#7f93a8"], [-9, 8, 2.4, 2.4, 4.5, "#d2cabd"], [-10, -7, 2.4, 2.4, 8, "#9fb0ba"]];
  for (const [x, z, w, d, h, hex] of lots) {
    if (!dry(x, z, 1.6)) continue;
    const y = low(x, z);
    P.push(paint(place(box(s, w, h + 2, d), x, y + h / 2 - 1, z), hex), paint(place(box(s, w + 0.2, 0.25, d + 0.2), x, y + h, z), "#5b6470"));
    for (let f = 0; f * 1.1 < h - 1.2; f++) for (const t of [-0.7, 0, 0.7]) for (const e of [-1, 1]) {
      const lit = (f * 3 + Math.round(t * 2) + e + x) % 3 ? "#ffe08a" : "#4b5866";
      P.push(paint(place(box(s, 0.45, 0.55, 0.08), x + t, y + 1 + f * 1.1, z + (e * d) / 2), lit), paint(place(box(s, 0.08, 0.55, 0.45), x + (e * w) / 2, y + 1 + f * 1.1, z + t), lit));
    }
    solids.push([x, z, 1.7]);
  }
  const tx = -3, tz = 0, ty = low(tx, tz), RED = "#e2492f", WHITE = "#f6f3ec";
  const half = (y: number) => 1.7 * (1 - y / 13) ** 1.6 + 0.12;
  for (let i = 0; i < 9; i++) {
    const y0 = i * 1.3, y1 = y0 + 1.3, a = half(y0), b = half(y1), hex = i % 2 ? WHITE : RED;
    for (const [cx, cz, nx, nz] of [[1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1], [1, -1, 1, 1]]) {
      P.push(beam(s, v(tx + cx * a, ty + y0 - (i ? 0 : 0.5), tz + cz * a), v(tx + cx * b, ty + y1, tz + cz * b), 0.24, hex));
      P.push(beam(s, v(tx + cx * a, ty + y0, tz + cz * a), v(tx + nx * b, ty + y1, tz + nz * b), 0.1, hex));
      P.push(beam(s, v(tx + cx * b, ty + y1, tz + cz * b), v(tx + nx * b, ty + y1, tz + nz * b), 0.12, hex));
    }
  }
  P.push(paint(place(box(s, 1.9, 0.8, 1.9), tx, ty + 5.3, tz), WHITE), paint(place(cyl(s, 2.4, 0.06, 0.2), tx, ty + 12.8, tz), RED));
  solids.push([tx, tz, 2]);
  done("toquio", root);

  let roar = 0;
  return {
    look: 9 - root.position.y,
    star: () => ({ x: gx * 0.8, z: gz * 0.8 }),
    solid: (x, z) => solids.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r),
    animate(time, dt, px, pz, since) {
      const breath = Math.sin(time * 1.1), close = Math.hypot(px - gx, pz - gz) < 60;
      if (close) all.rotation.y += turnTo(all.rotation.y, Math.atan2(px - gx, pz - gz)) * Math.min(1, dt * 0.7);
      // ruge e lança o raio para o céu quando é descoberto, e depois de vez em quando
      const t = since >= 0 && since < 6 ? since : close ? (time % 17) - 10 : -1;
      const charge = t > 0.2 && t < 5.4, fire = t > 1.8 && t < 5;
      roar = smooth(roar, charge ? 1 : 0, dt * 4);
      const shine = roar * (0.75 + Math.sin(time * 20) * 0.2);
      glow.emissiveColor.set(0.1 * shine, 0.55 * shine, 0.9 * shine);
      mouth.setEnabled(fire);
      if (fire) mouth.scaling.set(1 + Math.sin(time * 31) * 0.15, 1 + Math.sin(time * 27) * 0.15, Math.min(1, (t - 1.8) * 3));
      body.position.y = 7 + breath * 0.08;
      body.rotation.set(0.05 - roar * 0.12, 0, breath * 0.015);
      head.rotation.set(0.3 - roar * 0.75, charge ? 0 : Math.sin(time * 0.45) * 0.3, 0);
      jaw.rotation.x = 0.08 + roar * 0.5;
      arms.forEach((a, i) => { a.rotation.x = Math.sin(time * 1.1 + i) * 0.08 - roar * 0.45; });
      tail.forEach((n, i) => { n.rotation.x = i === 0 ? -0.62 : i < 3 ? 0.13 : 0.3 - i * 0.04; n.rotation.y = Math.sin(time * 0.8 - i * 0.6) * 0.16; });
      foam.forEach((m, i) => { const k = (time * 0.35 + i * 0.5) % 1; m.scaling.x = m.scaling.z = 0.85 + k * 0.6; m.visibility = 1 - k; });
    },
  };
};

// ---------- Pirâmides de Gizé e a Esfinge ----------
export const gizaPyramids: Build = (s, root, mat, ground) => {
  const SAND = ["#d9bd84", "#d1b378", "#e0c68f"], P: B.Mesh[] = [];
  const low = lower(root, ground);
  // de nordeste para sudoeste: Quéops, Quéfren (ainda com o revestimento liso no cimo) e Miquerinos
  const PYRAMIDS: [x: number, z: number, base: number, h: number, cap: boolean][] = [[11.5, 15, 19, 12.5, false], [-8, -3, 18, 12.3, true], [-20, -17, 10, 6.4, false]];
  for (const [x, z, w, h, cap] of PYRAMIDS) {
    const y = Math.min(low(x, z), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => low(x + (i * w) / 2, z + (j * w) / 2) + 0.8));
    const n = Math.round(h / 0.62), smoothFrom = cap ? Math.round(n * 0.72) : n;
    for (let i = 0; i < smoothFrom; i++) P.push(paint(place(box(s, w * (1 - i / n), h / n + (i ? 0.02 : 5), w * (1 - i / n)), x, y + (h * (i + 0.5)) / n - (i ? 0 : 2.5), z), SAND[(i * 2) % 3]));
    if (cap) {
      const k = 1 - smoothFrom / n, top = cyl(s, h * k, 0, w * k * Math.SQRT2 * 1.06, 4);
      P.push(paint(place(top, x, y + h * (1 - k / 2), z, 1, 1, 1, 0, Math.PI / 4), "#f1e6c8"));
    }
  }
  // entrada da maior, a norte
  const ey = low(11.5, 24.4);
  P.push(paint(place(box(s, 1.5, 1.9, 0.5), 11.5, ey + 1.6, 24.4), "#a88a55"), paint(place(box(s, 0.9, 1.3, 0.3), 11.5, ey + 1.5, 24.65), DARK));
  merge("piramides", P.splice(0), mat).parent = root;
  // a Esfinge, deitada a olhar para leste
  const sx = 11, sz = -9, lion = joint(s, root, sx, low(sx, sz), sz);
  lion.rotation.y = Math.PI / 2;
  const L = "#d8b878", L2 = "#c4a262", BLUE = "#3f78a8";
  P.push(paint(place(box(s, 6, 3, 11), 0, -1.4, 0.6), "#b99a62"));
  P.push(paint(place(box(s, 2.7, 2.1, 6.4), 0, 1.2, -1.2), L), paint(place(ico(s, 1.5, 2), 0, 1.7, -3.2, 1.12, 0.95, 1.25), L), paint(place(ico(s, 1.4, 2), 0, 2, 1.4, 1.02, 1.15, 0.95), L));
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 0.85, 0.75, 4.4), e * 1.05, 0.5, 3.5), L), paint(place(ico(s, 0.55), e * 1.05, 0.5, 5.7, 0.95, 0.8, 1), L2));
    P.push(paint(place(ico(s, 1.05), e * 1.45, 0.9, -2.9, 0.6, 1, 1.2), L2));
  }
  for (let i = 0; i < 4; i++) P.push(paint(place(box(s, 2.8, 0.1, 6.3), 0, 0.55 + i * 0.5, -1.2, 1.01), L2));
  P.push(paint(place(cyl(s, 1.5, 1.2, 1.7, 8), 0, 3.3, 1.7), L), paint(place(ico(s, 1.05, 2), 0, 4.6, 1.95, 0.9, 1.08, 0.92), "#e2c48a"));
  // toucado às riscas
  P.push(paint(place(ico(s, 1.25, 2), 0, 4.9, 1.6, 1, 0.92, 0.9), L2));
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) P.push(paint(place(box(s, 0.62, 0.42, 0.8), e * (0.98 + i * 0.1), 4.7 - i * 0.42, 1.6), i % 2 ? BLUE : "#e6c25a"));
  for (const e of [-1, 1]) P.push(paint(place(box(s, 0.3, 0.14, 0.1), e * 0.36, 4.75, 2.86), DARK), paint(place(box(s, 0.36, 0.09, 0.12), e * 0.36, 4.98, 2.84), L2));
  P.push(paint(place(box(s, 0.5, 0.1, 0.1), 0, 4.05, 2.82), "#a07a45"), paint(place(box(s, 0.24, 0.28, 0.14), 0, 4.45, 2.92), L2));
  merge("esfinge", P.splice(0), mat).parent = lion;
  for (const [x, z, h, lean] of [[18, -14, 4.6, 0.14], [20, -11.5, 3.8, -0.1], [19, 1, 4.2, 0.12], [4, -16, 4.4, -0.14], [22, 3, 3.6, 0.1]]) palm(s, P, x, low(x, z), z, h, lean);
  merge("gizePalmeiras", P, mat).parent = root;
  return {
    look: 4,
    solid: (x, z) => PYRAMIDS.some(([cx, cz, w]) => inBox(x, z, cx, cz, w + 0.6, w + 0.6)) || inBox(x, z, sx + 0.6, sz, 11.4, 6.4),
  };
};

// ---------- México: a pirâmide asteca e a maia ----------
const flames = (s: B.Scene, root: B.TransformNode, mat: B.Material, at: [number, number, number][]) => at.map(([x, y, z]) => {
  const f = joint(s, root, x, y, z);
  merge("chama", [paint(place(cyl(s, 1, 0, 0.6, 5), 0, 0.5, 0), "#ff8a2b"), paint(place(cyl(s, 0.65, 0, 0.36, 5), 0.08, 0.36, 0.1), "#ffd84f")], mat).parent = f;
  return f;
});
const flicker = (fires: B.TransformNode[]) => (time: number) => fires.forEach((f, i) => f.scaling.set(1, 1 + Math.sin(time * 11 + i * 2) * 0.22, 1));

// Duas escadas e dois templos no cimo, um para a chuva (azul) e outro para a guerra (vermelho). Virada a oeste.
export const aztecPyramid: Build = (s, root, mat, ground) => {
  const P: B.Mesh[] = [], y = lower(root, ground)(0, 0), STONE = ["#a8a093", "#978f82"], EDGE = "#c9bfae", RED = "#b23a2e", BLUE = "#2f7fa6";
  const tiers = 4, H = 1.9;
  for (let i = 0; i < tiers; i++) {
    const w = 17 - i * 2.6;
    P.push(paint(place(box(s, w, H + (i ? 0 : 3), w), 0, y + H * (i + 0.5) - (i ? 0 : 1.5), 0), STONE[i % 2]), paint(place(box(s, w + 0.25, 0.28, w + 0.25), 0, y + H * (i + 1) - 0.14, 0), EDGE));
  }
  const top = y + H * tiers, foot = -11.2, head = -4.6, n = 20;
  for (const z of [-2, 2]) for (let i = 0; i < n; i++) {
    const x = foot + ((head - foot) * i) / n, h = ((i + 1) / n) * H * tiers;
    P.push(paint(place(box(s, (head - foot) / n + 0.02, h + 1, 2.5), x + (head - foot) / n / 2, y + h / 2 - 0.5, z), i % 2 ? "#d8cdb8" : "#c6baa3"));
  }
  for (const z of [-3.55, 0, 3.55]) {
    P.push(beam(s, v(foot - 0.1, y + 0.2, z), v(head, top + 0.1, z), 0.62, EDGE));
    P.push(paint(place(ico(s, 0.7), foot - 0.5, y + 0.5, z, 1.3, 0.8, 0.9), "#4f8f6a"), paint(place(box(s, 0.5, 0.12, 0.8), foot - 1.2, y + 0.45, z), "#f6f0dc"));   // serpentes
    for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.13, 0), foot - 0.85, y + 0.9, z + e * 0.34), "#ffcf3a"));
  }
  for (const [z, hex] of [[-2.1, RED], [2.1, BLUE]] as [number, string][]) {
    P.push(paint(place(box(s, 3.2, 2.2, 3.1), 1.2, top + 1.1, z), "#efe6d2"), paint(place(box(s, 0.15, 1.6, 1.1), -0.45, top + 0.8, z), DARK));
    P.push(paint(place(box(s, 3.6, 0.35, 3.5), 1.2, top + 2.3, z), hex));
    for (let i = 0; i < 3; i++) P.push(paint(place(box(s, 3 - i * 0.55, 0.75, 3.1 - i * 0.4), 1.4, top + 2.8 + i * 0.72, z), i % 2 ? "#efe6d2" : hex));
    for (const e of [-1, 0, 1]) P.push(paint(place(box(s, 0.35, 0.6, 0.4), 1.4, top + 4.85, z + e * 0.9), "#efe6d2"));
  }
  const fires: [number, number, number][] = [[-3.3, top + 0.8, -4.4], [-3.3, top + 0.8, 4.4], [-12.5, y + 1, -6], [-12.5, y + 1, 6]];
  for (const [x, fy, z] of fires) P.push(paint(place(cyl(s, 1.1, 1.1, 0.7, 7), x, fy - 0.35, z), "#6f675c"));
  merge("asteca", P, mat).parent = root;
  return {
    look: 5,
    solid: (x, z) => inBox(x, z, 0, 0, 17.6, 17.6) || inBox(x, z, -9.8, 0, 4.4, 8.2) || fires.some(([fx, , fz]) => Math.hypot(x - fx, z - fz) < 0.9),
    animate: flicker(flames(s, root, mat, fires)),
  };
};

// El Castillo, em Chichén Itzá: nove andares, quatro escadas e as serpentes de penas no fundo da do norte
export const mayaPyramid: Build = (s, root, mat, ground) => {
  const P: B.Mesh[] = [], y = lower(root, ground)(0, 0), STONE = ["#cfc6b0", "#bdb39b"], EDGE = "#e2dac6", JADE = "#5c8f6c";
  const tiers = 9, H = 1.05, W = 18, top = y + H * tiers;
  for (let i = 0; i < tiers; i++) {
    const w = W - i * 1.3;
    P.push(paint(place(box(s, w, H + (i ? 0 : 3), w), 0, y + H * (i + 0.5) - (i ? 0 : 1.5), 0), STONE[i % 2]), paint(place(box(s, w + 0.12, 0.16, w + 0.12), 0, y + H * (i + 1) - 0.08, 0), EDGE));
  }
  const n = 18, foot = 10.8, head = 3.6;
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2, at = (x: number, up: number, d: number) => v(x * Math.cos(a) + d * Math.sin(a), up, -x * Math.sin(a) + d * Math.cos(a));
    for (let i = 0; i < n; i++) {
      const h = ((i + 1) / n) * H * tiers, c = at(0, y + h / 2 - 0.5, foot - ((foot - head) * (i + 0.5)) / n);
      P.push(paint(place(box(s, 3, h + 1, (foot - head) / n + 0.02), c.x, c.y, c.z, 1, 1, 1, 0, a), i % 2 ? "#e6dec9" : "#d3c9b1"));
    }
    for (const e of [-1, 1]) P.push(beam(s, at(e * 1.7, y + 0.2, foot), at(e * 1.7, top + 0.1, head), 0.45, side ? EDGE : JADE));
  }
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 0.95, 0.85, 1.7), e * 1.7, y + 0.5, foot + 0.7), JADE), paint(place(box(s, 0.75, 0.16, 1), e * 1.7, y + 0.42, foot + 1.2), "#c8372d"));
    for (const f of [-1, 1]) P.push(paint(place(ico(s, 0.15, 0), e * 1.7 + f * 0.36, y + 0.95, foot + 1.1), "#ffcf3a"), paint(place(cyl(s, 0.3, 0, 0.16, 4), e * 1.7 + f * 0.28, y + 0.62, foot + 1.6), "#fff8e6"));
    for (let i = 0; i < 5; i++) P.push(paint(place(cyl(s, 0.8, 0, 0.3, 4), e * 1.7 + (i - 2) * 0.24, y + 1.2, foot + 0.1, 1, 1, 0.5, -0.5, 0, (2 - i) * 0.3), i % 2 ? "#c8372d" : "#3f9a75"));
  }
  P.push(paint(place(box(s, 4.8, 2.2, 4.8), 0, top + 1.1, 0), "#d8cfb9"), paint(place(box(s, 5.1, 0.4, 5.1), 0, top + 2.3, 0), EDGE), paint(place(box(s, 4.3, 0.5, 4.3), 0, top + 2.7, 0), STONE[1]));
  for (const e of [-1, 1]) P.push(paint(place(box(s, 1.2, 1.6, 0.2), 0, top + 0.8, e * 2.36), DARK), paint(place(box(s, 0.2, 1.6, 1.2), e * 2.36, top + 0.8, 0), DARK));
  merge("maia", P, mat).parent = root;
  return { look: 5, solid: (x, z) => inBox(x, z, 0, 0, W + 0.6, W + 0.6) || inBox(x, z, 0, 0, 4.6, 22.2) || inBox(x, z, 0, 0, 22.2, 4.6) || inBox(x, z, 0, 11.6, 5, 2.4) };
};

// ---------- Argentinossauros, na Patagónia ----------
interface Hide { skin: string; back: string; belly: string }
const HIP = 5.4, STRIDE = 0.26;     // altura da anca e ângulo da passada
// Virado para +z, com os pés em y = 0: uns 25 de comprido e 15 de alto
function argentinosaur(s: B.Scene, root: B.TransformNode, mat: B.Material, { skin, back, belly }: Hide) {
  const all = joint(s, root, 0, 0, 0), P: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode) => { merge(name, P.splice(0), mat).parent = parent; };
  const body = joint(s, all, 0, 6.4, 0);
  P.push(paint(place(ico(s, 2.4, 2), 0, 0, 0, 1, 1.05, 1.75), skin), paint(place(ico(s, 2.1, 2), 0, 0.35, 2.3, 0.95, 1, 1.1), skin), paint(place(ico(s, 2.25, 2), 0, -0.35, 0.1, 0.95, 1, 1.65), belly));
  for (let i = 0; i < 7; i++) P.push(paint(place(ico(s, 1.5), 0, 1.35 - Math.abs(i - 3) * 0.12, 3 - i, 0.85, 0.85, 0.2), back));
  done("argTronco", body);
  const legs = ([[-1, 2.3], [1, 2.3], [-1, -2.3], [1, -2.3]] as Point[]).map(([e, z]) => {
    const hip = joint(s, all, e * 1.45, HIP, z);
    P.push(paint(place(ico(s, 1.2, 2), 0, 0, 0, 0.72, 1.25, 1), skin));
    limb(s, P, v(0, 0, 0), v(e * 0.1, -2.8, 0), 0.95, 0.72, skin);
    done("argCoxa", hip);
    const knee = joint(s, hip, e * 0.1, -2.7, 0);
    limb(s, P, v(0, 0.1, 0), v(0, -2.9, 0), 0.74, 0.7, skin);
    limb(s, P, v(0, -2.35, 0.05), v(0, -2.95, 0.08), 0.8, 0.9, back);
    for (const t of [-1, 0, 1]) P.push(paint(place(ico(s, 0.22), t * 0.42, -2.5, 0.8 - Math.abs(t) * 0.12, 1, 0.9, 0.7), "#e4d8bd"));
    done("argCanela", knee);
    return { hip, knee };
  });
  // pescoço e cauda em gomos encadeados
  const chain = (at: B.Vector3, step: number, width: number[], name: string) => {
    const links: B.TransformNode[] = [];
    for (let i = 0; i + 1 < width.length; i++) {
      const n = i ? joint(s, links[i - 1], 0, 0, step) : joint(s, body, at.x, at.y, at.z);
      limb(s, P, v(0, 0, -0.12 * Math.sign(step)), v(0, 0, step * 1.05), width[i], width[i + 1], skin);
      P.push(paint(place(ico(s, width[i] * 0.88), 0, width[i] * 0.24, step * 0.45, 0.85, 0.88, 0.4), back));
      done(name, n);
      links.push(n);
    }
    return links;
  };
  const neck = chain(v(0, 0.9, 3.6), 2.05, [1.45, 1.12, 0.92, 0.78, 0.66, 0.56, 0.5], "argPescoco");
  const tail = chain(v(0, 0.5, -3.4), -2.1, [1.5, 1.12, 0.82, 0.56, 0.36, 0.2, 0.05], "argCauda");
  const head = joint(s, neck[neck.length - 1], 0, 0, 2.05);
  P.push(paint(place(ico(s, 0.72, 2), 0, 0.12, 0.25, 0.85, 0.85, 1.05), skin), paint(place(ico(s, 0.52, 2), 0, -0.02, 0.95, 0.95, 0.65, 1.05), skin), paint(place(ico(s, 0.4), 0, 0.5, 0.35, 0.75, 0.6, 1), back));
  for (const e of [-1, 1]) {
    P.push(paint(place(ico(s, 0.17), e * 0.55, 0.3, 0.5), "#fffdf5"), paint(place(ico(s, 0.1, 0), e * 0.66, 0.31, 0.56), DARK));
    P.push(paint(place(ico(s, 0.06, 0), e * 0.17, 0.2, 1.42), DARK));
  }
  done("argCabeca", head);
  const jaw = joint(s, head, 0, -0.22, 0.35);
  P.push(paint(place(ico(s, 0.45), 0, -0.08, 0.5, 0.95, 0.4, 1.25), belly));
  done("argQueixo", jaw);
  return { all, body, legs, neck, tail, head, jaw };
}
// tamanho, raio da roda, lugar na roda e cores: três adultos e duas crias
const HERD: [k: number, r: number, at: number, hide: Hide][] = [
  [1, 19, 0, { skin: "#9a7b5a", back: "#6e5339", belly: "#d6bf98" }],
  [0.9, 19, 2.15, { skin: "#7f8a6a", back: "#566046", belly: "#cfcfa8" }],
  [0.85, 19, 4.1, { skin: "#a3886f", back: "#75594a", belly: "#dcc6a8" }],
  [0.34, 10.5, 1, { skin: "#b89a6e", back: "#80663f", belly: "#ead9b4" }],
  [0.3, 10.5, 1.75, { skin: "#93a077", back: "#66734d", belly: "#dcdcb8" }],
];
export const argentinosaurs: Build = (s, root, mat, ground) => {
  const low = lower(root, ground), P: B.Mesh[] = [], TURN = 0.06;
  // araucárias, de onde comem, e um ninho com ovos
  const trees: Point[] = [[0, 2.6], [-3.4, -1.2], [2.8, -2.4]];
  trees.forEach(([x, z], i) => {
    const y = low(x, z), h = 8 + (i * 2.3) % 3;
    P.push(paint(place(cyl(s, h + 1, 0.35, 0.8, 7), x, y + h / 2 - 0.5, z), "#7a5a3c"));
    for (let k = 0; k < 3; k++) P.push(paint(place(cyl(s, 0.7, 4.6 - k * 1.2, 1.2, 9), x, y + h - 1.2 + k * 0.85, z), k % 2 ? "#4f8a4a" : "#3c7440"));
  });
  const nx = 5.4, nz = 2.4, ny = low(nx, nz);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; P.push(paint(place(ico(s, 0.42, 0), nx + Math.cos(a) * 1.4, ny + 0.12, nz + Math.sin(a) * 1.4, 1.1, 0.7, 1, i, i), i % 2 ? "#7d5f3c" : "#94744a")); }
  for (const [x, z] of [[0, 0.4], [0.6, -0.2], [-0.55, -0.15], [0.05, -0.65], [-0.35, 0.75]]) P.push(paint(place(ico(s, 0.36, 2), nx + x, ny + 0.35, nz + z, 1, 1.15, 1), "#efe7d0"));
  merge("argCenario", P, mat).parent = root;

  const herd = HERD.map(([k, r, at, hide], i) => {
    const m = argentinosaur(s, root, mat, hide);
    m.all.scaling.setAll(k);
    return { ...m, i, k, r, at, x: Math.cos(at) * r, z: Math.sin(at) * r, heading: -at, step: i * 1.3, up: 0 };
  });
  let ring = 0, go = 1;             // quanto já rodaram, e se andam (1) ou estão parados (0)
  return {
    look: 8,
    star: () => herd[0],
    solid: (x, z) => trees.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.8) || Math.hypot(x - nx, z - nz) < 1.8
      || herd.some(p => [-2.6, 0, 2.6].some(d => Math.hypot(x - p.x - Math.sin(p.heading) * d * p.k, z - p.z - Math.cos(p.heading) * d * p.k) < 2.5 * p.k)),
    animate(time, dt, px, pz, since) {
      const party = since >= 0 && since < 5;
      // param para não pisar ninguém: são mansos
      const close = herd.some(p => Math.hypot(px - p.x - Math.sin(p.heading) * 3 * p.k, pz - p.z - Math.cos(p.heading) * 3 * p.k) < 6.5 * p.k);
      go = smooth(go, close || party ? 0 : 1, dt * 2);
      ring += TURN * go * dt;
      for (const p of herd) {
        const a = p.at + ring;
        p.x = Math.cos(a) * p.r; p.z = Math.sin(a) * p.r;
        p.heading = -a;
        const dx = Math.sin(p.heading) * 2.3 * p.k, dz = Math.cos(p.heading) * 2.3 * p.k;
        const front = low(p.x + dx, p.z + dz), rear = low(p.x - dx, p.z - dz);
        p.all.position.set(p.x, (front + rear) / 2, p.z);
        p.all.rotation.set(-Math.atan2(front - rear, 4.6 * p.k), p.heading, 0);
        p.step += (TURN * p.r * go * dt * Math.PI) / 2 / (STRIDE * HIP * p.k);
        p.legs.forEach((l, i) => {
          const w = p.step + [0, Math.PI, Math.PI * 0.75, Math.PI * 1.75][i], lift = Math.max(0, -Math.cos(w)) * go;
          l.hip.rotation.x = Math.sin(w) * STRIDE * go - lift * 0.18;
          l.knee.rotation.x = lift * 0.45;
        });
        // o pescoço: uns comem das árvores, outros do chão; quando são descobertos levantam-no todos e chamam
        const call = party && since > 0.3 + p.i * 0.35;
        p.up = smooth(p.up, call ? 1 : 0, dt * 2.5);
        const graze = Math.max(0, Math.sin(time * 0.16 + p.i * 2.1)) * (1 - p.up), sway = Math.sin(time * 0.4 + p.i * 1.7);
        p.neck.forEach((n, i) => {
          n.rotation.x = (i === 0 ? -0.72 + graze * 0.95 : i < 4 ? -0.05 + graze * 0.08 : 0.07) - p.up * 0.06;
          n.rotation.y = sway * 0.07;
        });
        p.head.rotation.x = 0.62 - graze * 0.55 - p.up * 0.45;
        p.jaw.rotation.x = p.up * 0.45 + (graze > 0.5 ? Math.max(0, Math.sin(time * 5)) * 0.18 : 0);
        p.tail.forEach((n, i) => { n.rotation.x = i === 0 ? -0.3 : i < 3 ? 0.05 : 0.08; n.rotation.y = Math.sin(time * 0.7 + p.i - i * 0.5) * 0.1; });
        p.body.position.y = 6.4 + Math.sin(time * 1.1 + p.i) * 0.04 - Math.abs(Math.sin(p.step)) * go * 0.08;
      }
    },
  };
};

// ---------- Castelo de Guimarães ----------
export const guimaraesCastle: Build = (s, root, mat, ground) => {
  const GRANITE = ["#c6bfb1", "#b7b0a2", "#d2cbbd"], EDGE = "#ddd7ca", P: B.Mesh[] = [], low = lower(root, ground);
  // as muralhas fazem um escudo, com a porta a oeste e a torre de menagem no meio
  const WALLS: Point[] = [[-9, -3.4], [-7, -8], [0, -9], [7.5, -7], [10.5, 0], [7.5, 7], [0, 9], [-7, 8], [-9, 3.4]];
  const base = Math.max(...WALLS.map(([x, z]) => low(x, z)), low(0, 0)), top = base + 4.2;
  const merlon = (x: number, y: number, z: number, turn: number) => {
    P.push(paint(place(box(s, 0.62, 0.75, 0.42), x, y + 0.37, z, 1, 1, 1, 0, turn), EDGE), paint(place(cyl(s, 0.42, 0, 0.72, 4), x, y + 0.95, z, 1, 1, 0.7, 0, turn), EDGE));
  };
  const block = (x: number, z: number, w: number, y1: number, tone: number, turn = 0) => {
    const y0 = low(x, z) - 1.5;
    P.push(paint(place(box(s, w, y1 - y0, w), x, (y0 + y1) / 2, z, 1, 1, 1, 0, turn), GRANITE[tone % 3]), paint(place(box(s, w + 0.3, 0.3, w + 0.3), x, y1, z, 1, 1, 1, 0, turn), EDGE));
    const n = Math.max(2, Math.round(w / 1.05));
    for (let i = 0; i <= n; i++) for (const e of [-1, 1]) {
      const t = -w / 2 + (w * i) / n;
      for (const [lx, lz, r] of [[t, (e * w) / 2, 0], ...(i && i < n ? [[(e * w) / 2, t, Math.PI / 2]] : [])])
        merlon(x + lx * Math.cos(turn) + lz * Math.sin(turn), y1 + 0.1, z - lx * Math.sin(turn) + lz * Math.cos(turn), turn + r);
    }
  };
  for (let i = 0; i + 1 < WALLS.length; i++) {
    const [ax, az] = WALLS[i], [bx, bz] = WALLS[i + 1], len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax);
    const y0 = Math.min(low(ax, az), low(bx, bz)) - 1.5;
    P.push(paint(place(box(s, len, top - y0, 1.1), (ax + bx) / 2, (top + y0) / 2, (az + bz) / 2, 1, 1, 1, 0, turn), GRANITE[i % 3]));
    for (let d = 1.6; d < len - 1.2; d += 1.05) merlon(ax + ((bx - ax) * d) / len, top, az + ((bz - az) * d) / len, turn);
    // pedras mais escuras e mais claras, para se ver que é granito
    for (let k = 0; k < len * 1.3; k++) {
      const t = ((k * 0.618) % 1) * 0.84 + 0.08, y = base + ((k * 0.37) % 1) * 3.6;
      P.push(paint(place(box(s, 0.75, 0.36, 1.16), ax + (bx - ax) * t, y, az + (bz - az) * t, 1, 1, 1, 0, turn), GRANITE[(k + i + 1) % 3]));
    }
  }
  WALLS.forEach(([x, z], i) => { if (i % 2 === 0 || i === 1 || i === 7) block(x, z, 2.7, top + (i === 0 || i === 8 ? 2.2 : 1.5), i, Math.atan2(x, z)); });
  // a porta, aberta: entre as duas torres da frente, com um arco por cima
  P.push(paint(place(box(s, 1.1, 1.3, 4.6), -9, top - 0.3, 0), GRANITE[1]));
  for (const z of [-1.6, -0.55, 0.55, 1.6]) merlon(-9, top + 0.3, z, Math.PI / 2);
  // torre de menagem
  const KEEP = 5, tall = base + 11;
  block(1.2, 0, KEEP, tall, 0);
  for (let k = 0; k < 34; k++) {
    const side = k % 4, t = (((k * 0.618) % 1) - 0.5) * 3.8, y = base + ((k * 0.29) % 1) * 10.2, d = KEEP / 2;
    const [x, z] = [[t, d], [d, t], [t, -d], [-d, t]][side];
    P.push(paint(place(box(s, side % 2 ? 0.08 : 0.85, 0.38, side % 2 ? 0.85 : 0.08), 1.2 + x, y, z), GRANITE[1 + (k % 2)]));
  }
  P.push(paint(place(box(s, 0.12, 1.9, 1.1), 1.2 - KEEP / 2, base + 4.6, 0), WOOD_DARK), paint(place(box(s, 0.2, 0.3, 1.5), 1.2 - KEEP / 2, base + 5.7, 0), EDGE));
  for (let i = 0; i < 8; i++) {      // a escada de madeira até à porta da torre
    P.push(paint(place(box(s, 0.9, 0.16, 0.5), -1.85, base + 0.4 + i * 0.44, -3.6 + i * 0.45), "#a87f4f"));
  }
  P.push(beam(s, v(-1.45, base - 0.3, -3.9), v(-1.45, base + 3.7, 0), 0.18, WOOD_DARK), beam(s, v(-2.25, base - 0.3, -3.9), v(-2.25, base + 3.7, 0), 0.18, WOOD_DARK), paint(place(box(s, 1.2, 0.18, 1.6), -1.85, base + 3.65, 0.4), "#a87f4f"));
  for (const [z, y] of [[-1, 7.6], [1, 7.6], [0, 9.3]]) for (const e of [-1, 1]) P.push(paint(place(box(s, 0.1, 0.9, 0.3), 1.2 + (e * KEEP) / 2, base + y, z), DARK), paint(place(box(s, 0.3, 0.9, 0.1), 1.2 + z, base + y, (e * KEEP) / 2), DARK));
  P.push(paint(place(cyl(s, 5, 0.14, 0.2), 1.2, tall + 2.5, 0), WOOD_DARK));
  merge("castelo", P.splice(0), mat).parent = root;
  // a bandeira de D. Afonso Henriques: branca com a cruz azul
  const flag = joint(s, root, 1.2, tall + 4.1, 0);
  P.push(paint(place(box(s, 2.7, 1.7, 0.06), 1.4, 0, 0), "#f7f5ef"), paint(place(box(s, 2.7, 0.42, 0.1), 1.4, 0, 0), "#2456a6"), paint(place(box(s, 0.46, 1.7, 0.1), 1.2, 0, 0), "#2456a6"));
  merge("casteloBandeira", P.splice(0), mat).parent = flag;
  floorOval(s, root, mat, ground, 7, 6.4, ["#a89a72", "#9d9069", "#b0a27a"]);
  const wall = (x: number, z: number) => WALLS.slice(1).some(([bx, bz], i) => {
    const [ax, az] = WALLS[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < 0.95;
  });
  return {
    look: 5,
    solid: (x, z) => wall(x, z) || inBox(x, z, 1.2, 0, KEEP + 0.7, KEEP + 0.7) || inBox(x, z, -1.85, -1.6, 1.5, 5.4) || WALLS.some(([wx, wz], i) => i !== 3 && i !== 5 && Math.hypot(x - wx, z - wz) < 1.75),
    animate(time) { flag.rotation.y = Math.sin(time * 0.7) * 0.35 + Math.sin(time * 3.1) * 0.06; },
  };
};
