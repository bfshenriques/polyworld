// O bando de T-Rex do Montana, em Hell Creek, onde se encontraram fósseis deles a sério.
// Andam em roda à volta de um esqueleto. Param a olhar para quem chega perto e rugem quando são descobertos.
// Quem sabe montar pode levar um dos grandes (TameRex): o lugar dele na roda fica vazio até ser solto.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, joint, v, type Ground, type Model } from "./landmark-parts";

interface Look { skin: string; back: string; belly: string }
// tamanho, raio da roda, lugar na roda e cores: a chefe, dois adultos e uma cria
const PACK: [k: number, r: number, at: number, look: Look][] = [
  [1.45, 11.5, 0, { skin: "#8a4b32", back: "#54291f", belly: "#d3a978" }],
  [1.15, 11, 2.2, { skin: "#6f7a45", back: "#444d2c", belly: "#cfc48f" }],
  [1.2, 11.2, 4.2, { skin: "#94773f", back: "#5b4526", belly: "#dcc793" }],
  [0.55, 7.6, 5.4, { skin: "#a9854a", back: "#6d5230", belly: "#ead9a8" }],
];
const TURN = 0.17;                  // velocidade da roda, em radianos por segundo
const SWING = 0.42, LEG = 3;        // passada: ângulo da coxa e comprimento da perna
const BONE = "#efe4c8", BONE_DARK = "#cfc09c", CLAW = "#2b2422";

const smooth = (from: number, to: number, k: number) => from + (to - from) * Math.min(1, k);
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Um T-Rex virado para +z, com os pés em y = 0 e uns 5 de altura
function rex(s: B.Scene, root: B.TransformNode, mat: B.Material, { skin, back, belly }: Look) {
  const all = joint(s, root, 0, 0, 0), P: B.Mesh[] = [];
  const done = (name: string, parent: B.TransformNode) => { merge(name, P.splice(0), mat).parent = parent; };
  const limb = (a: B.Vector3, b: B.Vector3, r0: number, r1: number, hex: string) => {
    const d = b.subtract(a), m = cyl(s, d.length(), r1 * 2, r0 * 2, 7);
    m.rotationQuaternion = new B.Quaternion();
    B.Quaternion.FromUnitVectorsToRef(B.Vector3.Up(), d.normalizeToNew(), m.rotationQuaternion);
    m.position.copyFrom(a).addInPlace(b).scaleInPlace(0.5);
    P.push(paint(m, hex));
  };

  // tronco, com a barriga clara e riscas escuras nas costas
  const body = joint(s, all, 0, 3.1, 0);
  P.push(paint(place(ico(s, 1, 2), 0, 0.15, 0.55, 0.95, 1.08, 1.6, -0.18), skin));
  P.push(paint(place(ico(s, 0.95, 2), 0, 0, -0.75, 0.9, 1, 1.3, 0.05), skin));
  P.push(paint(place(ico(s, 0.9, 2), 0, -0.2, 0.7, 0.86, 1, 1.55, -0.18), belly));
  for (let i = 0; i < 6; i++) P.push(paint(place(ico(s, 0.8), 0, 0.62 - Math.abs(i - 3) * 0.05, 1.45 - i * 0.55, 0.86, 0.72, 0.16, -0.1), back));
  limb(v(0, 0.35, 1.5), v(0, 1.35, 2.45), 0.82, 0.6, skin);
  limb(v(0, 0.05, 1.75), v(0, 1, 2.6), 0.66, 0.46, belly);
  for (const [y, z] of [[1.05, 1.65], [1.5, 2.1]]) P.push(paint(place(ico(s, 0.5), 0, y, z, 0.8, 0.6, 0.24, -0.8), back));
  done("rexTronco", body);

  // cabeça: crânio, focinho, sobrolho e dentes
  const head = joint(s, body, 0, 1.5, 2.5);
  P.push(paint(place(ico(s, 0.72, 2), 0, 0.12, 0.1, 0.92, 0.88, 1.05), skin));
  P.push(paint(place(cyl(s, 1.5, 0.72, 1.12, 7), 0, 0.12, 1.05, 1, 1, 0.78, Math.PI / 2), skin));
  P.push(paint(place(ico(s, 0.4), 0, 0.1, 1.75, 0.92, 0.74, 0.7), skin));
  P.push(paint(place(box(s, 0.42, 0.12, 1.5), 0, 0.53, 0.75, 1, 1, 1, 0.1), back));
  P.push(paint(place(box(s, 0.62, 0.06, 1.4), 0, -0.24, 1.05), "#8c3038"));             // céu da boca
  for (const e of [-1, 1]) {
    P.push(paint(place(box(s, 0.2, 0.2, 0.62), e * 0.47, 0.55, 0.52, 1, 1, 1, 0.16, e * -0.15), back));
    P.push(paint(place(ico(s, 0.15), e * 0.52, 0.34, 0.6), "#ffcf3a"));
    P.push(paint(place(ico(s, 0.075, 0), e * 0.6, 0.35, 0.66, 0.6), CLAW));
    P.push(paint(place(ico(s, 0.05, 0), e * 0.15, 0.24, 1.99, 1, 1, 0.5), CLAW));
    for (let i = 0; i < 6; i++) P.push(paint(place(cyl(s, 0.26 - (i % 2) * 0.07, 0.13, 0, 4), e * (0.44 - i * 0.035), -0.32, 0.55 + i * 0.25), "#fff8e6"));
  }
  done("rexCabeca", head);
  const jaw = joint(s, head, 0, -0.2, 0.15);
  P.push(paint(place(cyl(s, 1.6, 0.5, 0.9, 7), 0, -0.2, 0.85, 1, 1, 0.42, Math.PI / 2), skin));
  P.push(paint(place(cyl(s, 1.5, 0.42, 0.76, 7), 0, -0.29, 0.85, 1, 1, 0.38, Math.PI / 2), belly));
  P.push(paint(place(box(s, 0.34, 0.07, 1.1), 0, -0.02, 0.85), "#d8697a"));             // língua
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) P.push(paint(place(cyl(s, 0.17, 0, 0.1, 4), e * (0.35 - i * 0.035), 0, 0.55 + i * 0.24), "#fff8e6"));
  done("rexQueixo", jaw);

  // os bracinhos
  const arms = [-1, 1].map(e => {
    const a = joint(s, body, e * 0.68, -0.15, 1.75);
    limb(v(0, 0, 0), v(e * 0.1, -0.42, 0.12), 0.17, 0.12, skin);
    limb(v(e * 0.1, -0.42, 0.12), v(e * 0.02, -0.5, 0.5), 0.11, 0.08, skin);
    for (const f of [-1, 1]) P.push(paint(place(cyl(s, 0.2, 0, 0.09, 4), e * 0.02 + f * 0.06, -0.56, 0.58, 1, 1, 1, 2.2), CLAW));
    done("rexBraco", a);
    return a;
  });

  // pernas: coxa, canela e pé
  const legs = [-1, 1].map(e => {
    const hip = joint(s, all, e * 0.72, LEG, -0.35);
    P.push(paint(place(ico(s, 0.75, 2), e * 0.05, -0.4, 0.12, 0.62, 1.25, 0.95, -0.3), skin));
    limb(v(0, -0.7, 0.25), v(0, -1.3, 0.45), 0.44, 0.32, skin);
    for (const y of [-0.05, -0.5]) P.push(paint(place(ico(s, 0.5), e * 0.22, y, 0.05, 0.66, 0.2, 0.95, -0.3), back));
    done("rexCoxa", hip);
    const shin = joint(s, hip, 0, -1.3, 0.45);
    limb(v(0, 0.1, 0.02), v(0, -0.85, -0.6), 0.33, 0.2, skin);
    limb(v(0, -0.8, -0.6), v(0, -1.5, -0.3), 0.2, 0.19, skin);
    done("rexCanela", shin);
    const foot = joint(s, shin, 0, -1.5, -0.3);
    for (const t of [-1, 0, 1]) {
      limb(v(0, 0, 0), v(t * 0.34, -0.12, 0.72 - Math.abs(t) * 0.12), 0.18, 0.12, back);
      P.push(paint(place(cyl(s, 0.26, 0, 0.17, 4), t * 0.4, -0.12, 0.88 - Math.abs(t) * 0.13, 1, 1, 1, Math.PI / 2 + 0.2, t * 0.4), CLAW));
    }
    limb(v(0, 0, 0), v(0, -0.12, -0.32), 0.15, 0.08, back);
    done("rexPe", foot);
    return { hip, shin, foot };
  });

  // cauda em gomos encadeados
  const tail: B.TransformNode[] = [];
  const width = [0.74, 0.58, 0.44, 0.31, 0.19, 0.05];
  for (let i = 0; i < 5; i++) {
    const t = joint(s, tail[i - 1] ?? body, 0, i ? 0 : 0.1, i ? -0.95 : -1.5);
    limb(v(0, 0, 0.12), v(0, 0, -1), width[i], width[i + 1], skin);
    P.push(paint(place(ico(s, width[i] * 0.86), 0, width[i] * 0.26, -0.4, 0.86, 0.86, 0.3), back));
    done("rexCauda", t);
    tail.push(t);
  }
  return { all, body, head, jaw, arms, legs, tail };
}

// O que há no meio da roda: o esqueleto de um tricerátops, um ninho e rochas às riscas
function scenery(s: B.Scene, root: B.TransformNode, mat: B.Material, low: Ground) {
  const P: B.Mesh[] = [];
  const bone = (a: B.Vector3, b: B.Vector3, thick: number, hex = BONE) => P.push(beam(s, a, b, thick, hex));
  const y = low(0, 0);
  // espinha e costelas, meio enterradas
  for (let i = 0; i < 8; i++) {
    const z = 1.6 - i * 0.55, h = y + 1.25 - Math.abs(i - 2.5) * 0.12, w = 0.95 - Math.abs(i - 2) * 0.12;
    P.push(paint(place(ico(s, 0.2, 0), 0, h, z, 1, 1, 1.2), BONE));
    if (i < 6) for (const e of [-1, 1]) {
      bone(v(0, h, z), v(e * w, h - 0.25, z - 0.05), 0.12);
      bone(v(e * w, h - 0.25, z - 0.05), v(e * w * 0.95, y - 0.2, z + 0.05), 0.11, BONE_DARK);
    }
  }
  // caveira com a gola e os três cornos
  P.push(paint(place(cyl(s, 0.16, 2.1, 1.9, 9), 0, y + 1.1, 2.2, 1, 1, 0.85, 1.1), BONE_DARK));
  P.push(paint(place(ico(s, 0.55), 0, y + 0.62, 2.75, 0.85, 0.8, 1.35, 0.25), BONE));
  P.push(paint(place(cyl(s, 0.6, 0.1, 0.5, 5), 0, y + 0.3, 3.5, 0.8, 1, 1, 2), BONE_DARK));
  P.push(paint(place(cyl(s, 0.45, 0, 0.2, 5), 0, y + 0.95, 3.3, 1, 1, 1, 0.5), BONE));
  for (const e of [-1, 1]) {
    P.push(paint(place(cyl(s, 1.2, 0, 0.24, 5), e * 0.36, y + 1.4, 3.05, 1, 1, 1, 0.95, 0, e * -0.15), BONE));
    P.push(paint(place(ico(s, 0.15, 0), e * 0.4, y + 0.72, 2.95), CLAW));
  }
  // ninho com ovos
  const nx = -3.2, nz = -1.6, ny = low(nx, nz);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    P.push(paint(place(ico(s, 0.38, 0), nx + Math.cos(a) * 1.1, ny + 0.12, nz + Math.sin(a) * 1.1, 1.1, 0.7, 1, i, i), i % 2 ? "#7d5f3c" : "#94744a"));
  }
  for (const [x, z, t] of [[0, 0.3, 0.1], [0.42, -0.2, -0.3], [-0.4, -0.15, 0.3], [0.02, -0.5, 0.2]]) P.push(paint(place(ico(s, 0.27, 2), nx + x, ny + 0.32, nz + z, 1, 1.4, 1, t, 0, t), "#e9e0c4"));
  // rochas em camadas, como as de lá
  for (const [x, z, r, n] of [[3.3, -1.5, 1.5, 4], [2.6, -3.3, 1, 3], [3.7, 1.2, 0.8, 2]]) {
    const ry = low(x, z);
    for (let i = 0; i < n; i++) P.push(paint(place(cyl(s, 0.55, (r - (i + 1) * r * 0.2) * 2, (r - i * r * 0.2) * 2, 7), x, ry + 0.1 + i * 0.55, z, 1, 1, 0.85, 0, x + i * 0.2), ["#b59a7c", "#8d6f5c", "#cdb794", "#7d6a63"][i]));
  }
  // fetos
  for (const [x, z] of [[-1.9, 2.6], [-3.7, 0.9], [1.7, -4.4], [-1.3, -4]]) {
    const fy = low(x, z);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + x, dx = Math.cos(a), dz = Math.sin(a);
      bone(v(x, fy, z), v(x + dx * 0.45, fy + 0.6, z + dz * 0.45), 0.13, "#4f7d3a");
      bone(v(x + dx * 0.45, fy + 0.6, z + dz * 0.45), v(x + dx * 0.95, fy + 0.45, z + dz * 0.95), 0.1, "#6a9a48");
    }
  }
  merge("rexCenario", P, mat).parent = root;
}

export function rexPack(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  scenery(s, root, mat, low);
  const pack = PACK.map(([k, r, at, look], i) => {
    const m = rex(s, root, mat, look);
    m.all.scaling.setAll(k);
    return { ...m, i, k, r, at, x: Math.cos(at) * r, z: Math.sin(at) * r, heading: -at, step: i * 1.7, roar: 0 };
  });
  let ring = 0, go = 1;             // quanto já rodaram, e se andam (1) ou estão parados (0)
  let lent: number | null = null;   // o que anda com o jogador
  const here = () => pack.filter(p => p.i !== lent);
  return {
    look: 4.5,
    star: () => pack[0],             // a chefe: num telemóvel não cabem todos no ecrã
    solid: (x, z) => Math.hypot(x, z) < 1.7 || Math.hypot(x, z - 2.4) < 1.2 || Math.hypot(x + 3.2, z + 1.6) < 1.5 || Math.hypot(x - 3.3, z + 1.5) < 1.5
      || Math.hypot(x - 2.6, z + 3.3) < 1 || Math.hypot(x - 3.7, z - 1.2) < 0.8 || here().some(p => Math.hypot(x - p.x, z - p.z) < 1.3 * p.k),
    pack: {
      // o mais próximo que aguenta com uma pessoa: a cria não
      nearest(x, z, reach) {
        const far = (p: { x: number; z: number; k: number }) => Math.hypot(x - p.x, z - p.z) - 1.3 * p.k;
        const [best] = here().filter(p => p.k > 1 && far(p) < reach).sort((a, b) => far(a) - far(b));
        return best ? { which: best.i, x: best.x, z: best.z, heading: best.heading } : null;
      },
      lend(which) { lent = which; for (const p of pack) p.all.setEnabled(p.i !== lent); },
    },
    animate(time, dt, px, pz, since) {
      const party = since >= 0 && since < 5;
      const near = pack.map(p => p.i !== lent && (party || Math.hypot(px - p.x, pz - p.z) < 4 + 4 * p.k));
      // andam todos ao mesmo tempo, para nunca chocarem, e só depois de voltarem a olhar para o caminho
      const ready = !near.includes(true) && here().every(p => Math.abs(turnTo(p.heading, -(p.at + ring))) < 0.3);
      go = smooth(go, ready ? 1 : 0, dt * 2.5);
      ring += TURN * go * dt;
      for (const p of pack) {
        const a = p.at + ring, watch = near[p.i];
        p.x = Math.cos(a) * p.r; p.z = Math.sin(a) * p.r;
        const want = watch ? Math.atan2(px - p.x, pz - p.z) : -a, off = turnTo(p.heading, want);
        p.heading += off * Math.min(1, dt * 1.8);
        p.all.position.set(p.x, low(p.x, p.z), p.z);
        p.all.rotation.y = p.heading;

        // a passada acompanha o caminho andado, para os pés não patinarem; ao virar-se no sítio também mexe os pés
        const turning = Math.min(1, Math.abs(off) * 1.5) * (1 - go), pace = Math.max(go, turning * 0.5);
        p.step += (TURN * p.r * go + turning * 1.5 * p.k) * dt * stride(p.k);

        // rugem um a seguir ao outro quando são descobertos, e de vez em quando a quem fica por perto
        const now = party ? since > 0.4 + p.i * 0.45 && since < 3.6 + p.i * 0.3 : watch && Math.sin(time * 0.7 + p.i * 2) > 0.8;
        p.roar = smooth(p.roar, now ? 1 : 0, dt * 5);
        pose(p, time, p.i, p.step, pace, p.roar, watch ? 0 : Math.sin(time * 0.5 + p.i * 2) * 0.3);
      }
    },
  };
}

// passada por cada unidade andada
const stride = (k: number) => Math.PI / 2 / (SWING * LEG * k);
// Põe um T-Rex a andar, a respirar e a rugir. "i" desencontra uns dos outros; "look": para que lado vira a cabeça
function pose(p: ReturnType<typeof rex>, time: number, i: number, step: number, pace: number, roar: number, look: number) {
  p.legs.forEach((l, side) => {
    const w = step + side * Math.PI, lift = Math.max(0, -Math.cos(w)) * pace;
    l.hip.rotation.x = Math.sin(w) * SWING * pace - lift * 0.3;
    l.shin.rotation.x = lift * 0.75;
    l.foot.rotation.x = -l.hip.rotation.x - l.shin.rotation.x + lift * 0.45;
  });
  const breath = Math.sin(time * 1.5 + i), sway = Math.sin(step) * pace;
  p.body.position.y = 3.1 + breath * 0.03 - Math.abs(sway) * 0.08;
  p.body.rotation.set(-roar * 0.2, 0, sway * 0.04);
  p.head.rotation.set(0.12 - roar * 0.3 + breath * 0.02, look, roar * Math.sin(time * 16) * 0.05);
  p.jaw.rotation.x = 0.06 + roar * 0.62 + Math.max(0, breath) * 0.04;
  p.arms.forEach((arm, side) => (arm.rotation.x = Math.sin(time * 2 + side + i) * 0.12 - roar * 0.5));
  p.tail.forEach((t, n) => (t.rotation.set(n ? -0.05 : 0.08, Math.sin(time * 1.3 + i - n * 0.6) * (0.08 + 0.04 * pace), 0)));
}

export const isRex = (which: unknown): which is number => typeof which === "number" && PACK[which]?.[0] > 1;
// O T-Rex que saiu do bando para andar com o jogador, com uma sela vermelha
export class TameRex {
  readonly root: B.TransformNode;
  private readonly model: ReturnType<typeof rex>;
  private readonly k: number;
  private readonly mat: B.StandardMaterial;
  private step = 0; private pace = 0; private roar = 0; private roarFor = 0;
  constructor(s: B.Scene, readonly which: number) {
    const [k, , , look] = PACK[which];
    this.k = k;
    this.mat = new B.StandardMaterial("trexManso", s);
    this.mat.specularColor = B.Color3.Black();
    this.root = new B.TransformNode("trexManso", s);
    this.model = rex(s, this.root, this.mat, look);
    this.model.all.scaling.setAll(k);
    merge("trexSela", [
      paint(place(ico(s, 1, 2), 0, 0.28, 0, 1.0, 1.07, 0.55), "#c8372d"),
      paint(place(box(s, 0.9, 0.16, 0.8), 0, 1.36, 0), "#6e4a28"),
      paint(place(box(s, 0.8, 0.34, 0.14), 0, 1.5, -0.42), "#8a5a34"),
    ], this.mat).parent = this.model.body;
  }
  shout() { this.roarFor = 1.6; }
  // "speed": unidades por segundo
  animate(speed: number, dt: number, time: number) {
    this.pace = smooth(this.pace, speed > 0.3 ? 1 : 0, dt * 6);
    this.step += Math.min(13, speed * stride(this.k)) * dt;
    this.roarFor -= dt;
    this.roar = smooth(this.roar, this.roarFor > 0 ? 1 : 0, dt * 6);
    pose(this.model, time, this.which, this.step, this.pace, this.roar, this.pace > 0.5 ? 0 : Math.sin(time * 0.5) * 0.3);
  }
  // o sítio da sela, no mundo
  saddle() {
    this.root.computeWorldMatrix(true); this.model.all.computeWorldMatrix(true);
    return B.Vector3.TransformCoordinates(v(0, 1.5, 0), this.model.body.computeWorldMatrix(true));
  }
  dispose() { this.root.dispose(); this.mat.dispose(); }
}
