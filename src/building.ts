// Construção em madeira: paredes, portas e telhados numa grelha.
// Cada parede fica numa aresta da grelha (entre dois cantos) e num nível (0 no chão, 1 por cima, ...).
// Tudo o que se constrói é uma lista de peças simples, fácil de gravar e de voltar a montar.
import * as B from "@babylonjs/core";
import type { Res, Theme } from "./crafting";

export const S = 2.2;      // lado de uma célula da grelha (= largura de uma parede)
export const H = 2.0;      // altura de um nível (um pouco mais alto do que o boneco)
const T = 0.26;            // espessura da parede
const FENCE = 1.2;         // altura de uma cerca

// "cerca" e "portao": o que as paredes passam a ser quando fecham um espaço para animais (pens.ts)
export type PieceType = "parede" | "porta" | "telhado" | "cerca" | "portao";
// o = "x": parede de (i, j) a (i+1, j);  o = "z": parede de (i, j) a (i, j+1)
// telhado: cobre as células i..i+w-1 por j..j+d-1, assente no nível l
export interface Piece {
  t: PieceType;
  i: number; j: number; l: number;
  o: "x" | "z";
  y: number;               // altura do chão desta peça (base do nível 0)
  w?: number; d?: number;
  e?: [number, number];    // cerca e portão: altura do chão em cada ponta, porque acompanham a encosta
}
export const pieceKey = (p: Piece) => p.t === "telhado" ? `t,${p.i},${p.j},${p.l}` : `${p.o},${p.i},${p.j},${p.l}`;

// ---------- Modelos ----------
type Seg = [number, number, number, number, number, PieceType]; // ax, az, bx, bz, nível, tipo
interface Template { segs: Seg[]; roofs?: [number, number, number, number, number][]; pivot: [number, number] }
export interface Blueprint {
  id: string; theme: Theme; name: string; what: string;
  cost: Partial<Record<Res, number>>;
  tpl: Template;
}

// Em coordenadas locais: x para o lado, z para a frente do jogador (começa uma célula à frente)
const ring = (x0: number, z0: number, x1: number, z1: number, l: number, door?: [number, number, number, number]): Seg[] => {
  const out: Seg[] = [];
  const isDoor = (s: Seg) => door && s[0] === door[0] && s[1] === door[1] && s[2] === door[2] && s[3] === door[3];
  for (let x = x0; x < x1; x++) { out.push([x, z0, x + 1, z0, l, "parede"]); out.push([x, z1, x + 1, z1, l, "parede"]); }
  for (let z = z0; z < z1; z++) { out.push([x0, z, x0, z + 1, l, "parede"]); out.push([x1, z, x1, z + 1, l, "parede"]); }
  return out.map(s => (isDoor(s) ? [s[0], s[1], s[2], s[3], s[4], "porta"] as Seg : s));
};

export const BLUEPRINTS: Blueprint[] = [
  {
    id: "parede", theme: "casas", name: "Parede de madeira",
    what: "Põe uma parede. Depois toca nela para acrescentar outras com as setas.",
    cost: { madeira: 2 },
    tpl: { segs: [[0, 2, 1, 2, 0, "parede"]], pivot: [0, 2] },
  },
  {
    id: "casa-pequena", theme: "casas", name: "Casa pequena",
    what: "Uma divisão com porta e telhado, já pronta.",
    cost: { madeira: 24 },
    tpl: { segs: ring(-1, 1, 1, 3, 0, [0, 1, 1, 1]), roofs: [[-1, 1, 1, 3, 1]], pivot: [0, 2] },
  },
  {
    id: "casa-grande", theme: "casas", name: "Casa grande",
    what: "Dois andares de altura, com porta e telhado.",
    cost: { madeira: 60, pedra: 8 },
    tpl: { segs: [...ring(-1, 1, 2, 4, 0, [0, 1, 1, 1]), ...ring(-1, 1, 2, 4, 1)], roofs: [[-1, 1, 2, 4, 2]], pivot: [0, 2] },
  },
];
// Retângulo do chão que uma peça ocupa (com folga), para limpar árvores e rochas antes de construir
export function footprint(p: Piece, pad = 0.4): [number, number, number, number] {
  const cs = corners(p);
  const xs = cs.map(c => c[0]), zs = cs.map(c => c[1]);
  return [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad];
}
export const WALL_COST: Partial<Record<Res, number>> = { madeira: 2 };

// Roda um ponto 90° r vezes à volta da origem (sentido que leva +z para -x)
const rot = (x: number, z: number, r: number): [number, number] => {
  for (let k = 0; k < r; k++) [x, z] = [-z, x];
  return [x, z];
};
// Rodar para o jogador: 0 olha para +z, 1 para -x, 2 para -z, 3 para +x
export const facingOf = (heading: number) => ((Math.round(-heading / (Math.PI / 2)) % 4) + 4) % 4;

// Peças de um modelo, à frente da célula (oi, oj) onde está o jogador, virado para "face" e rodado "spin" vezes
export function layout(bp: Blueprint, oi: number, oj: number, face: number, spin: number, groundY: (x: number, z: number) => number): Piece[] {
  const [px, pz] = bp.tpl.pivot;
  const place = (x: number, z: number): [number, number] => {
    const [sx, sz] = rot(x - px, z - pz, spin);
    // virar à volta do centro da célula do jogador (0,5; 0,5), para o modelo ficar mesmo à frente dele
    const [fx, fz] = rot(sx + px - 0.5, sz + pz - 0.5, face);
    return [fx + 0.5 + oi, fz + 0.5 + oj];
  };
  const pieces: Piece[] = [];
  for (const [ax, az, bx, bz, l, t] of bp.tpl.segs) {
    const [x0, z0] = place(ax, az), [x1, z1] = place(bx, bz);
    pieces.push(x0 === x1
      ? { t, i: x0, j: Math.min(z0, z1), l, o: "z", y: 0 }
      : { t, i: Math.min(x0, x1), j: z0, l, o: "x", y: 0 });
  }
  for (const [ax, az, bx, bz, l] of bp.tpl.roofs ?? []) {
    const [x0, z0] = place(ax, az), [x1, z1] = place(bx, bz);
    pieces.push({ t: "telhado", i: Math.min(x0, x1), j: Math.min(z0, z1), w: Math.abs(x1 - x0), d: Math.abs(z1 - z0), l, o: "x", y: 0 });
  }
  // Um modelo assenta todo à mesma altura: a do chão à porta, para se entrar sempre de nível.
  // Do lado de baixo da encosta o alicerce desce até ao terreno; do lado de cima a casa fica encaixada no monte.
  const door = pieces.find(p => p.t === "porta");
  const y = door ? doorGround(door, groundY) : Math.min(...pieces.map(p => wallGround(p, groundY)));
  for (const p of pieces) p.y = y;
  return pieces;
}
function doorGround(p: Piece, groundY: (x: number, z: number) => number) {
  const [[ax, az], [bx, bz]] = corners(p);
  return groundY((ax + bx) / 2, (az + bz) / 2) - 0.05;
}

// Obras gravadas quando o relevo tinha outra altura: voltam a assentar no chão.
// "raise" dá a altura nova de um ponto que estava à altura y. As peças de uma casa têm todas o mesmo y e tocam-se nos cantos.
export function reseat(pieces: Piece[], raise: (y: number, x: number, z: number) => number, groundY: (x: number, z: number) => number) {
  const at = new Map<string, Piece[]>();
  const spots = (p: Piece) => corners(p).map(([x, z]) => `${Math.round(x / S)},${Math.round(z / S)},${p.y}`);
  for (const p of pieces) for (const s of spots(p)) at.set(s, [...(at.get(s) ?? []), p]);
  const done = new Set<Piece>();
  const moves: [Piece, number][] = [];
  for (const first of pieces) {
    if (done.has(first)) continue;
    done.add(first);
    const group = [first];
    for (const p of group) for (const s of spots(p)) for (const n of at.get(s)!) if (!done.has(n)) { done.add(n); group.push(n); }
    const door = group.find(p => p.t === "porta" && p.l === 0);
    const y = door ? doorGround(door, groundY) : raise(first.y + 0.05, ...corners(first)[0]) - 0.05;
    for (const p of group) moves.push([p, y]);
  }
  for (const [p, y] of moves) {
    p.y = y;
    if (p.e) p.e = endsGround(p, groundY);
  }
}

// Cantos (no mundo) que uma peça ocupa
export function corners(p: Piece): [number, number][] {
  if (p.t === "telhado") {
    const w = p.w ?? 1, d = p.d ?? 1;
    return [[p.i * S, p.j * S], [(p.i + w) * S, p.j * S], [p.i * S, (p.j + d) * S], [(p.i + w) * S, (p.j + d) * S]];
  }
  return p.o === "x" ? [[p.i * S, p.j * S], [(p.i + 1) * S, p.j * S]] : [[p.i * S, p.j * S], [p.i * S, (p.j + 1) * S]];
}
// Altura do chão para uma parede solta: a do ponto mais baixo das duas pontas
export function wallGround(p: Piece, groundY: (x: number, z: number) => number) {
  const [[ax, az], [bx, bz]] = corners(p);
  return Math.min(groundY(ax, az), groundY(bx, bz)) - 0.05;
}

export const endsGround = (p: Piece, groundY: (x: number, z: number) => number) =>
  corners(p).map(([x, z]) => groundY(x, z)) as [number, number];

// ---------- Desenho ----------
export interface Mats { planks: B.StandardMaterial[]; dark: B.StandardMaterial; roof: B.StandardMaterial }
export function makeMats(scene: B.Scene, ghost = false): Mats {
  const m = (name: string, hex: string) => {
    const mat = new B.StandardMaterial(name, scene);
    mat.diffuseColor = B.Color3.FromHexString(hex);
    mat.specularColor = B.Color3.Black();
    if (ghost) { mat.alpha = 0.5; mat.emissiveColor = new B.Color3(0.35, 0.35, 0.35); }
    return mat;
  };
  return {
    planks: [m("tabua0", "#a8743f"), m("tabua1", "#946535"), m("tabua2", "#b8814a")],
    dark: m("tabuaEscura", "#6e4a28"),
    roof: m("telha", "#b5532f"),
  };
}

// Monta a peça como um nó com caixas low poly (tábuas). As malhas levam metadata para se poderem tocar.
export function buildPiece(p: Piece, scene: B.Scene, mats: Mats, pickable: boolean, groundY: (x: number, z: number) => number): B.TransformNode {
  const node = new B.TransformNode("peca", scene);
  const key = pieceKey(p);
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, mat: B.Material) => {
    const b = B.MeshBuilder.CreateBox("tabua", { width: w, height: h, depth: d }, scene);
    b.position.set(x, y, z); b.material = mat; b.parent = node;
    b.isPickable = pickable;
    if (pickable) b.metadata = { build: key };
    return b;
  };
  const base = p.y + p.l * H;
  if (p.t === "telhado") {
    const w = (p.w ?? 1) * S, d = (p.d ?? 1) * S, rh = H * 0.75;
    const roof = B.MeshBuilder.CreateCylinder("telhado", { height: rh, diameterTop: 0, diameterBottom: Math.SQRT2, tessellation: 4 }, scene);
    roof.bakeTransformIntoVertices(B.Matrix.RotationY(Math.PI / 4));
    roof.convertToFlatShadedMesh();
    roof.scaling.set(w + 0.7, 1, d + 0.7);
    roof.position.set(p.i * S + w / 2, base + rh / 2, p.j * S + d / 2);
    roof.material = mats.roof; roof.parent = node;
    roof.isPickable = pickable;
    if (pickable) roof.metadata = { build: key };
    box(w + 0.1, 0.12, d + 0.1, p.i * S + w / 2, base + 0.06, p.j * S + d / 2, mats.dark).isPickable = false;
    return node;
  }
  if (p.t === "cerca" || p.t === "portao") {
    // desenhada da ponta mais baixa da grelha para a outra, com as tábuas inclinadas como o chão
    const [ya, yb] = p.e ?? endsGround(p, groundY);
    node.position.set(p.i * S, ya, p.j * S);
    if (p.o === "z") node.rotation.y = -Math.PI / 2;
    const gate = p.t === "portao", tall = gate ? FENCE + 0.55 : FENCE;
    for (const [x, y] of [[0, 0], [S, yb - ya]]) {
      box(0.24, tall + 0.6, 0.24, x, y + tall / 2 - 0.3, 0, mats.dark);
      if (gate) box(0.34, 0.14, 0.34, x, y + tall, 0, mats.roof);
    }
    const slope = Math.atan2(yb - ya, S), length = Math.hypot(S, yb - ya);
    const rail = (y: number, k: number) => {
      const b = box(length, 0.17, 0.1, S / 2, (yb - ya) / 2 + y, 0, mats.planks[k]);
      b.rotation.z = slope;
      return b;
    };
    if (!gate) { rail(0.35, 1); rail(0.7, 0); rail(1.05, 2); return node; }
    // a folha do portão roda à volta do primeiro poste (ver Builds.swing)
    const leaf = new B.TransformNode("folha", scene);
    leaf.parent = node;
    const cross = rail(0.7, 1);
    cross.rotation.z += 0.28;
    for (const b of [rail(0.35, 2), rail(1.05, 2), cross]) { b.parent = leaf; b.scaling.x = 0.88; }
    return node;
  }
  // a peça é desenhada ao longo de x e depois rodada se for "z"
  const len = S + T;
  if (p.t === "parede") {
    for (let k = 0; k < 3; k++) box(len, H / 3, T, 0, H / 6 + (k * H) / 3, 0, mats.planks[k]);
  } else {
    const post = S * 0.25 + T / 2;
    for (const side of [-1, 1]) box(post, H, T, side * (len - post) / 2, H / 2, 0, mats.planks[0]);
    box(len, H * 0.25, T, 0, H * 0.875, 0, mats.planks[1]);
  }
  // alicerce: só no nível do chão, desce até ao terreno para tapar a folga nas encostas
  if (p.l === 0) {
    const deep = Math.max(0.9, base - wallGround(p, groundY) + 0.4);
    box(len, deep, T + 0.08, 0, 0.03 - deep / 2, 0, mats.dark);
  }
  if (p.o === "x") { node.position.set(p.i * S + S / 2, base, p.j * S); }
  else { node.position.set(p.i * S, base, p.j * S + S / 2); node.rotation.y = Math.PI / 2; }
  return node;
}

// ---------- Tudo o que está construído ----------
export class Builds {
  private pieces = new Map<string, { p: Piece; node: B.TransformNode }>();
  private mats: Mats;
  constructor(private scene: B.Scene, private groundY: (x: number, z: number) => number) { this.mats = makeMats(scene); }

  has(key: string) { return this.pieces.has(key); }
  get(key: string) { return this.pieces.get(key)?.p; }
  all() { return [...this.pieces.values()].map(v => v.p); }
  add(p: Piece) {
    const key = pieceKey(p);
    if (this.pieces.has(key)) return false;
    this.pieces.set(key, { p, node: buildPiece(p, this.scene, this.mats, true, this.groundY) });
    return true;
  }
  remove(key: string) {
    const v = this.pieces.get(key);
    if (!v) return null;
    v.node.dispose();
    this.pieces.delete(key);
    return v.p;
  }

  // Uma parede passa a cerca ou a portão
  change(key: string, t: "cerca" | "portao") {
    const p = this.remove(key);
    if (p) this.add({ ...p, t, e: endsGround(p, this.groundY) });
  }
  // Os portões abrem-se quando o jogador se aproxima
  swing(x: number, z: number, dt: number) {
    for (const { p, node } of this.pieces.values()) {
      if (p.t !== "portao") continue;
      const near = Math.hypot(x - node.position.x - (p.o === "x" ? S / 2 : 0), z - node.position.z - (p.o === "z" ? S / 2 : 0)) < 3.2;
      const leaf = node.getChildTransformNodes(true).find(n => n.name === "folha");
      if (leaf) leaf.rotation.y += ((near ? 1.5 : 0) - leaf.rotation.y) * Math.min(1, dt * 6);
    }
  }

  // As paredes do chão e as cercas travam o boneco (as portas e os portões deixam passar).
  // Testa se andar de (x0, z0) para (x1, z1) atravessa uma delas, com uma folga r. "gates": os portões também travam.
  blocks(x0: number, z0: number, x1: number, z1: number, r: number, gates = false) {
    const wall = (o: "x" | "z", i: number, j: number) => {
      const t = this.pieces.get(`${o},${i},${j},0`)?.p.t;
      return t === "parede" || t === "cerca" || (gates && t === "portao");
    };
    const cross = (a0: number, a1: number, other: number, o: "x" | "z") => {
      if (a1 === a0) return false;
      const e = a1 + Math.sign(a1 - a0) * r;
      const lo = Math.min(a0, e), hi = Math.max(a0, e);
      for (let k = Math.ceil(lo / S); k * S <= hi; k++) {
        if (k * S === a0) continue;
        const cell = Math.floor(other / S);
        if (o === "z" ? wall("z", k, cell) : wall("x", cell, k)) return true;
      }
      return false;
    };
    return cross(x0, x1, z1, "z") || cross(z0, z1, x1, "x");
  }
}
