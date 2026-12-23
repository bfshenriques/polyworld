// O pé de feijão, na Dinamarca: o velhote que troca feijões mágicos por uma vaca, o canteiro onde se plantam
// e o pé de feijão que cresce até ao céu. Lá em cima está o castelo dos gigantes (giants.ts).
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, face, floorOval, joint, v, type Ground, type Model } from "./landmark-parts";

// Os jogos gravam isto: ainda não trocou a vaca, tem os feijões por plantar, já há pé de feijão
export const BEAN_STAGES = ["nada", "feijoes", "plantado"] as const;
export type BeanStage = (typeof BEAN_STAGES)[number];

export const TRADER = { x: 5.4, z: 1.6 }, COW = { x: 8, z: -1.6, heading: -0.5 };   // a partir do canteiro
export const GROW = 5;                            // segundos a crescer
const HIGH = 130, STALK = 1.5;                    // altura e raio do pé de feijão
const GREEN = "#4f9a3f", GREEN_DARK = "#37772f", GREEN_LIGHT = "#79bf55";

// Três caules enrolados, com folhas e vagens. A base fica em y = 0.
export function buildStalk(s: B.Scene, mat: B.Material, high: number, name = "peDeFeijao") {
  const P: B.Mesh[] = [];
  const at = (k: number, y: number, r = 0.75) => {
    const a = y * 0.42 + (k * Math.PI * 2) / 3, wide = r * (1.25 - 0.45 * Math.min(1, y / 130));
    return v(Math.cos(a) * wide, y, Math.sin(a) * wide);
  };
  const STEP = 1.6;
  for (let k = 0; k < 3; k++) for (let y = -0.8; y < high; y += STEP) {
    P.push(beam(s, at(k, y), at(k, y + STEP * 1.08), 0.95 - 0.3 * Math.min(1, y / 130), [GREEN, GREEN_DARK, "#5dab49"][k]));
  }
  for (let i = 0, y = 1.4; y < high; i++, y += 1.7) {
    const a = i * 2.4, r = 1.9, x = Math.cos(a) * r, z = Math.sin(a) * r;
    P.push(paint(place(ico(s, 0.95, 1), x, y, z, 1.35, 0.16, 0.8, 0, -a, 0.3), i % 2 ? GREEN_LIGHT : "#66b04a"));
    if (i % 4 === 1) P.push(paint(place(cyl(s, 1.7, 0.12, 0.34, 5), x * 0.95, y - 1.1, z * 0.95, 1, 1, 0.6, 0.15), "#a5d66a"));
  }
  return merge(name, P, mat);
}

function trader(s: B.Scene, root: B.TransformNode, mat: B.Material, y: number) {
  const SKIN = "#e2ac86", COAT = "#6d4a86", WHITE = "#f1eee6";
  const all = joint(s, root, TRADER.x, y, TRADER.z), P: B.Mesh[] = [];
  for (const x of [-1, 1]) P.push(paint(place(box(s, 0.3, 0.24, 0.5), x * 0.24, 0.12, 0.08), "#3b2a20"), paint(place(cyl(s, 0.6, 0.26, 0.24), x * 0.24, 0.45, 0), "#7a6a4a"));
  P.push(paint(place(cyl(s, 1.25, 0.62, 1.2, 8), 0, 1.15, 0, 1, 1, 0.8), COAT));
  P.push(paint(place(cyl(s, 0.14, 0.96, 0.98, 8), 0, 1.1, 0, 1, 1, 0.82), "#c98a2b"));
  P.push(paint(place(ico(s, 0.48), 0, 2.05, 0), SKIN), paint(place(ico(s, 0.13), 0, 2.03, 0.5), "#d8866c"));
  P.push(paint(place(cyl(s, 0.95, 0.72, 0.06, 6), 0, 1.5, 0.3, 1, 1, 0.55, -0.12), WHITE));
  for (const x of [-1, 1]) {
    P.push(paint(place(ico(s, 0.06), x * 0.17, 2.17, 0.42), "#1a1412"));
    P.push(paint(place(box(s, 0.22, 0.08, 0.08), x * 0.18, 2.31, 0.42, 1, 1, 1, 0, 0, x * -0.2), WHITE));
    P.push(paint(place(ico(s, 0.17), x * 0.14, 1.88, 0.43, 1.3, 0.55, 0.6, 0, 0, x * -0.3), WHITE));
  }
  P.push(paint(place(cyl(s, 0.09, 1.5, 1.5, 9), 0, 2.38, 0), GREEN_DARK), paint(place(cyl(s, 0.75, 0.3, 0.86, 8), 0, 2.76, -0.04, 1, 1, 1, -0.12), GREEN_DARK));
  P.push(paint(place(cyl(s, 0.13, 0.82, 0.88, 8), 0, 2.48, 0), "#c98a2b"));
  merge("velhote", P.splice(0), mat).parent = all;
  // acena com o saquinho dos feijões
  const arm = (x: number) => {
    const a = joint(s, all, x * 0.4, 1.62, 0);
    P.push(paint(place(cyl(s, 0.75, 0.24, 0.3), x * 0.06, -0.36, 0), COAT), paint(place(ico(s, 0.14), x * 0.07, -0.8, 0), SKIN));
    return a;
  };
  const left = arm(-1);
  merge("velhoteBraco", P.splice(0), mat).parent = left;
  const right = arm(1);
  P.push(paint(place(ico(s, 0.26), 0.07, -1.1, 0, 1, 1.15, 1), "#c9a46a"), paint(place(cyl(s, 0.14, 0.26, 0.1), 0.07, -0.83, 0), "#8a5a34"));
  merge("velhoteBraco", P.splice(0), mat).parent = right;
  return { all, left, right };
}

export function beanPatch(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  floorOval(s, root, mat, ground, 2.7, 2.7, ["#7a5233", "#6b4629", "#86603c"]);
  const P: B.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, x = Math.cos(a) * 2.8, z = Math.sin(a) * 2.8;
    P.push(paint(place(ico(s, 0.34, 0), x, low(x, z) + 0.08, z, 1, 0.8, 1, 0, i), i % 2 ? "#a89f95" : "#8f877e"));
  }
  // a banca do velhote, com sacos de feijões
  const bx = 7.2, bz = 2.6, by = low(bx, bz);
  P.push(paint(place(box(s, 1.1, 1.1, 2.6), bx, by + 0.4, bz), "#a8743f"), paint(place(box(s, 1.35, 0.14, 2.9), bx, by + 1, bz), "#cf9d5f"));
  for (const [x, z] of [[-0.75, -1.4], [0.75, -1.4], [-0.75, 1.4], [0.75, 1.4]]) P.push(paint(place(cyl(s, 3.4, 0.14, 0.16), bx + x, by + 1.3, bz + z), "#7d5230"));
  for (let i = 0; i < 6; i++) P.push(paint(place(box(s, 2.2, 0.12, 0.54), bx, by + 3.05, bz - 1.35 + i * 0.54, 1, 1, 1, 0, 0, 0.16), i % 2 ? "#f4f1ea" : "#c8302b"));
  for (const [x, z, r] of [[-0.1, -0.8, 0.34], [0.1, 0, 0.4], [-0.1, 0.85, 0.32]]) {
    P.push(paint(place(ico(s, r), bx + x, by + 1.07 + r * 0.8, bz + z, 1, 0.95, 1), "#d8b985"));
    P.push(paint(place(ico(s, r * 0.62, 0), bx + x, by + 1.07 + r * 1.55, bz + z, 1, 0.45, 1), GREEN_LIGHT));
  }
  merge("bancaFeijoes", P, mat).parent = root;

  const old = trader(s, root, mat, low(TRADER.x, TRADER.z));
  const stalk = buildStalk(s, mat, HIGH);
  stalk.parent = root; stalk.setEnabled(false);
  // a nuvem onde o pé de feijão entra
  const white = new B.StandardMaterial("nuvemFeijao", s);
  white.specularColor = B.Color3.Black(); white.emissiveColor = new B.Color3(0.35, 0.37, 0.4); white.fogEnabled = false;
  const cloud = merge("nuvemFeijao", Array.from({ length: 13 }, (_, i) =>
    paint(place(ico(s, 8), Math.cos(i * 2.4) * (4 + i * 1.5), HIGH - 6 + (i % 3) * 2, Math.sin(i * 2.4) * (4 + i * 1.5), 1.2, 0.55, 1.2, 0, i), "#ffffff")), white);
  cloud.parent = root; cloud.setEnabled(false);

  let stage: BeanStage = "nada", k = 0;
  return {
    look: 14,
    solid: (x, z) => Math.hypot(x - TRADER.x, z - TRADER.z) < 0.9 || (Math.abs(x - bx) < 1.1 && Math.abs(z - bz) < 1.8) || (stage === "plantado" && Math.hypot(x, z) < STALK),
    bean(next, grow) { stage = next; k = next === "plantado" && !grow ? 1 : 0; },
    animate(time, dt, px, pz) {
      const up = stage === "plantado";
      k = up ? Math.min(1, k + dt / GROW) : 0;
      stalk.setEnabled(up); cloud.setEnabled(up && k > 0.8);
      const e = 1 - (1 - k) ** 2.2, wide = 0.25 + 0.75 * k + (k < 1 ? Math.sin(time * 18) * 0.03 : 0);
      stalk.scaling.set(wide, Math.max(0.01, e), wide);
      stalk.rotation.y = (1 - k) * -3;
      const near = Math.hypot(px - TRADER.x, pz - TRADER.z) < 30;
      if (near) face(old.all, px - TRADER.x, pz - TRADER.z, dt * 3);
      old.all.scaling.y = 1 + Math.sin(time * 2.2) * 0.012;
      old.left.rotation.set(0, 0, -0.3 - Math.sin(time * 1.7) * 0.04);
      old.right.rotation.set(-0.5, 0, near && stage === "nada" ? 2.2 + Math.sin(time * 6) * 0.3 : 0.35);
    },
  };
}
