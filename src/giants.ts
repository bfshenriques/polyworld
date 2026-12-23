// O castelo dos gigantes, no cimo do pé de feijão. É uma cena à parte, que só existe enquanto lá se está.
// Os gigantes dormem. De vez em quando um deixa de ressonar, abre os olhos e volta a adormecer: quem se mexer
// dentro do círculo dele enquanto está de olhos abertos é apanhado, e volta ao chão sem perder nada.
import * as B from "@babylonjs/core";
import { turn } from "./animals";
import { buildStalk } from "./beanstalk";
import { box, buildCharacter, cyl, ico, merge, paint, place, type CharacterDef } from "./characters";
import type { Face } from "./head";
import { buildEgg, buildHen } from "./hen";
import { setButton } from "./icons";
import { joint } from "./landmark-parts";
import { showBehind } from "./silhouette";

export type Exit = "desceu" | "galinha" | "apanhado";
export interface Realm { readonly scene: B.Scene; act(): void; dispose(): void }
interface Options {
  def: CharacterDef; face?: Face; scale: number;
  hasHen: boolean;                                       // a galinha já é do jogador: o ninho está vazio
  input: () => { x: number; y: number; run: number };    // joystick e teclado
  touch: boolean;
  say: (msg: string, ms?: number) => void;
  leave: (how: Exit) => void;
}

const SPEED = 9;                                         // como cá em baixo
const REACH = 15;                                        // raio do círculo de cada gigante
const DOZE: [number, number] = [4.5, 8], CARRY: [number, number] = [3.5, 6];   // segundos a dormir (com a galinha, dormem pior)
const WARN = 1.5, WATCH = 2.2;                           // segundos a acordar e de olhos abertos
const GRACE = 0.3;                                       // segundos a mexer-se até ser visto
const WALL = 30, BACK = 118, FRONT = 30, HIGH = 26, DOOR = 7;   // a sala: x entre -WALL e WALL, z entre FRONT e BACK
const ISLAND = 31;                                       // raio da nuvem à entrada
const TOP = { x: -7, z: -12 };                            // onde sai o pé de feijão
const NEST = { x: -5, z: 104 };

const STONE = "#c9c2b4", STONE_DARK = "#a39b8c", WOOD = "#a8743f", WOOD_DARK = "#7d5230", GOLD = "#f2c230";
const lying = Math.PI / 2;

// ---------- Gigantes ----------
type Pose = "chao" | "parede" | "mesa" | "cama" | "trono";
interface Look { skin: string; hair: string; shirt: string; trousers: string; beard?: boolean; crown?: boolean; braids?: boolean }
interface GiantDef { x: number; z: number; yaw: number; pose: Pose; look: Look; zed: [x: number, y: number, z: number]; solid: Rect[] }
type Rect = [x0: number, z0: number, x1: number, z1: number];

const GIANTS: GiantDef[] = [
  { x: 25, z: 52, yaw: -lying, pose: "parede", look: { skin: "#dba27c", hair: "#7a3e1d", shirt: "#5c8a4a", trousers: "#5a4636", beard: true }, zed: [23, 13, 52], solid: [[16, 48.5, 30, 55.5]] },
  { x: -18, z: 62, yaw: 0.25, pose: "chao", look: { skin: "#e8b48e", hair: "#d9a441", shirt: "#b5533c", trousers: "#3f5570", braids: true }, zed: [-20, 9, 54], solid: [[-24, 51.5, -13, 66], [-19, 64, -12.5, 73]] },
  { x: 13, z: 88, yaw: Math.PI, pose: "mesa", look: { skin: "#cf9468", hair: "#2f2320", shirt: "#d9a441", trousers: "#4b475c", beard: true }, zed: [13, 17, 83], solid: [[9.5, 85, 16.5, 93]] },
  { x: -22, z: 95, yaw: Math.PI, pose: "cama", look: { skin: "#e3ab82", hair: "#e9e4d8", shirt: "#e9e4d8", trousers: "#8fb0c9", beard: true }, zed: [-22, 14, 104], solid: [[-28.5, 82, -15.5, 113]] },
  { x: 6, z: 110, yaw: Math.PI, pose: "trono", look: { skin: "#dba27c", hair: "#a33d22", shirt: "#7a3f8f", trousers: "#4a2f5e", beard: true, crown: true }, zed: [6, 20, 107], solid: [[0.5, 104.5, 11.5, 117]] },
];

function buildGiant(s: B.Scene, mat: B.Material, d: GiantDef) {
  const { look, pose } = d, P: B.Mesh[] = [];
  const outer = new B.TransformNode("gigante", s);
  outer.position.set(d.x, 0, d.z); outer.rotation.y = d.yaw;
  const flat = pose === "chao" || pose === "cama";
  const hips = joint(s, outer, 0, { chao: 2.1, cama: 6, parede: 1.7, mesa: 5.6, trono: 5.6 }[pose], 0);
  if (flat) hips.rotation.x = -lying;                    // de barriga para o ar, com a cabeça para trás
  const put = (name: string, parent: B.TransformNode) => { const m = merge(name, P.splice(0), mat); m.parent = parent; return m; };

  P.push(paint(place(cyl(s, 1.8, 4.6, 4.2, 9), 0, 0.2, 0, 1, 1, 0.8), look.trousers));
  put("gigAnca", hips);
  const chest = joint(s, hips, 0, 0.8, 0);
  P.push(paint(place(ico(s, 2.7), 0, 1.2, 0.35, 1, 1.05, 0.9), look.shirt));
  const belly = put("gigBarriga", chest);
  P.push(paint(place(cyl(s, 4, 4.6, 4.8, 9), 0, 2.9, 0, 1, 1, 0.68), look.shirt), paint(place(ico(s, 1.3), -2.1, 4.5, 0, 1, 0.8, 0.95), look.shirt), paint(place(ico(s, 1.3), 2.1, 4.5, 0, 1, 0.8, 0.95), look.shirt));
  P.push(paint(place(cyl(s, 0.6, 4.9, 4.9, 9), 0, -0.4, 0, 1, 1, 0.82), WOOD_DARK), paint(place(box(s, 1.1, 0.9, 0.3), 0, -0.4, 2.05), GOLD));
  put("gigPeito", chest);

  const head = joint(s, chest, 0, 5, 0.1);
  P.push(paint(place(cyl(s, 1.2, 1.5, 1.8, 7), 0, 0.2, 0), look.skin), paint(place(ico(s, 2), 0, 2, 0, 0.95, 1.08, 0.95), look.skin));
  P.push(paint(place(ico(s, 0.62), 0, 1.75, 2), "#d2815f"));
  P.push(paint(place(ico(s, 2.06), 0, 2.5, -0.35, 0.98, 0.9, 0.95), look.hair));
  P.push(paint(place(box(s, 1.1, 0.16, 0.2), 0, 0.95, 1.75), "#8a3b34"));
  for (const x of [-1, 1]) {
    P.push(paint(place(ico(s, 0.5), x * 1.95, 1.9, 0, 0.55, 1.1, 0.9), look.skin));
    P.push(paint(place(box(s, 1, 0.3, 0.4), x * 0.78, 2.95, 1.62, 1, 1, 1, 0, 0, x * 0.1), look.hair));
    if (look.braids) for (let i = 0; i < 4; i++) P.push(paint(place(ico(s, 0.55 - i * 0.06), x * (2 + i * 0.12), 0.9 - i * 0.85, -0.1), i === 3 ? "#d8343c" : look.hair));
  }
  if (look.beard) P.push(paint(place(ico(s, 1.45), 0, 0.5, 0.95, 1.1, 0.95, 0.7), look.hair), paint(place(cyl(s, 1.9, 1.7, 0.2, 6), 0, -0.9, 1.1, 1, 1, 0.6), look.hair),
    paint(place(ico(s, 0.6), 0.55, 1.2, 1.75, 1.3, 0.5, 0.6, 0, 0, -0.25), look.hair), paint(place(ico(s, 0.6), -0.55, 1.2, 1.75, 1.3, 0.5, 0.6, 0, 0, 0.25), look.hair));
  if (look.crown) {
    P.push(paint(place(cyl(s, 0.9, 3.6, 3.3, 10), 0, 3.75, -0.1), GOLD));
    for (let i = 0; i < 6; i++) P.push(paint(place(cyl(s, 1.1, 0, 0.9, 4), Math.sin(i * 1.047) * 1.6, 4.6, Math.cos(i * 1.047) * 1.6 - 0.1), GOLD));
  }
  if (pose === "cama") P.push(paint(place(cyl(s, 3, 0.4, 3.9, 8), 0, 4.4, -0.5, 1, 1, 1, -0.3), "#8fb0c9"), paint(place(ico(s, 0.6), 0, 5.9, -1), "#ffffff"));
  put("gigCabeca", head);
  // olhos: fechados são um risco, abertos são duas bolas
  for (const x of [-1, 1]) P.push(paint(place(ico(s, 0.46), x * 0.78, 2.3, 1.55, 1, 0.8, 0.6), look.skin), paint(place(box(s, 0.8, 0.12, 0.12), x * 0.78, 2.18, 1.86), "#5a3324"));
  const shut = put("gigOlhosFechados", head);
  for (const x of [-1, 1]) P.push(paint(place(ico(s, 0.5, 2), x * 0.78, 2.3, 1.55), "#ffffff"), paint(place(ico(s, 0.24, 1), x * 0.76, 2.28, 1.97), "#1a1412"));
  const open = put("gigOlhosAbertos", head);
  open.setEnabled(false);

  const arms = [-1, 1].map(x => {
    const a = joint(s, chest, x * 2.6, 4.4, 0);
    P.push(paint(place(cyl(s, 3, 1.15, 1.5, 7), x * 0.15, -1.3, 0), look.shirt), paint(place(cyl(s, 2.8, 0.95, 1.1, 7), x * 0.2, -3.8, 0), look.skin), paint(place(ico(s, 0.85), x * 0.2, -5.5, 0.1), look.skin));
    put("gigBraco", a);
    return a;
  });
  const [thigh, knee] = flat ? [0, 0] : pose === "parede" ? [-1.5, 0.08] : [-1.5, 1.5];
  for (const x of [-1, 1]) {
    const leg = joint(s, hips, x * 1.25, 0, 0);
    leg.rotation.set(thigh, 0, x * (flat ? 0.1 : 0.12));
    P.push(paint(place(cyl(s, 4.2, 1.5, 1.95, 7), 0, -2, 0, 1, 1, 1, Math.PI), look.trousers));
    put("gigCoxa", leg);
    const shin = joint(s, leg, 0, -4, 0);
    shin.rotation.x = knee;
    P.push(paint(place(cyl(s, 3.6, 1.4, 1.25, 7), 0, -1.7, 0), look.trousers), paint(place(cyl(s, 1.8, 1.7, 1.5, 7), 0, -3.4, 0), WOOD_DARK), paint(place(box(s, 1.7, 1.1, 3), 0, -4.5, 0.65), "#5b3a20"));
    put("gigCanela", shin);
  }
  // [inclinação do tronco, da cabeça para a frente, da cabeça para o lado]: a dormir e a olhar
  const asleep = { chao: [0, 0, 0.12], cama: [0, 0.1, 0], parede: [0.05, 0.5, 0.2], mesa: [0.75, 0.5, 0.35], trono: [-0.12, 0.35, 0.4] }[pose];
  const awake = { chao: [0.25, 0.85, 0], cama: [0.3, 0.8, 0], parede: [0, 0.15, 0], mesa: [0.15, 0.2, 0], trono: [0.05, 0.25, 0] }[pose];
  const armRest = { chao: [-0.5, 0.35], cama: [-0.15, 0.25], parede: [-0.35, 0.3], mesa: [-1.6, 0.3], trono: [-0.85, 0.35] }[pose];
  let up = 0;
  return {
    // "lift": 0 a dormir, 1 de olhos abertos; "yaw": para onde olha, a partir da frente dele
    animate(time: number, dt: number, lift: number, eyes: boolean, yaw: number, grab: number) {
      up += (lift - up) * Math.min(1, dt * 5);
      const mix = (i: number) => asleep[i] + (awake[i] - asleep[i]) * up;
      const breath = Math.sin(time * 1.5 + d.x) * (1 - up * 0.7);
      belly.scaling.set(1 + breath * 0.03, 1, 1 + breath * 0.07);
      chest.rotation.x = mix(0) + grab * 0.25;
      head.rotation.set(mix(1) - breath * 0.04, turn(head.rotation.y, up > 0.5 ? Math.max(-0.9, Math.min(0.9, yaw)) : 0, dt * 4), mix(2));
      arms.forEach((a, i) => { a.rotation.set(armRest[0] - grab * (i ? 1.3 : 0.2), 0, (i ? 1 : -1) * armRest[1] * (flat ? -1 : 1) * (1 - grab * 0.8)); });
      shut.setEnabled(!eyes); open.setEnabled(eyes);
    },
  };
}

// ---------- O castelo e as nuvens ----------
function buildCastle(s: B.Scene, mat: B.Material) {
  const P: B.Mesh[] = [], solid: Rect[] = [];
  const put = (name: string) => merge(name, P.splice(0), mat);
  const add = (m: B.Mesh, hex: string) => { P.push(paint(m, hex)); };

  // chão: a nuvem da entrada e o lajeado da sala
  add(place(cyl(s, 1.2, 68, 60, 24), 0, -0.7, 0), "#f4f8fc");
  for (let i = 0; i < 18; i++) {   // manchas, para se ver que se anda
    const a = i * 2.4, r = 5 + i * 1.35;
    add(place(cyl(s, 0.06, 3 + (i % 4), 4 + (i % 4), 7), Math.cos(a) * r, -0.08, Math.sin(a) * r, 1.4, 1, 1, 0, i), i % 2 ? "#dfeaf5" : "#e8f0f8");
  }
  for (let i = 0; i < 40; i++) {
    const a = i * 0.785 / 5, r = 33 + (i % 3) * 2.5, z = Math.cos(a) * r;
    if (z > 26 && Math.abs(Math.sin(a) * r) < 32) continue;
    add(place(ico(s, 4.5 + (i % 4)), Math.sin(a) * r, -2.6 - (i % 2), z, 1.3, 0.62, 1.3, 0, i), i % 3 ? "#ffffff" : "#e8f0f8");
  }
  for (let i = 0; i < 34; i++) for (const x of [-1, 1]) if (i % 2 === (x > 0 ? 0 : 1)) add(place(ico(s, 7 + (i % 3)), x * (WALL + 6 + (i % 5)), -5, 28 + i * 2.9, 1.2, 0.6, 1.2, 0, i), i % 3 ? "#ffffff" : "#e8f0f8");
  put("nuvens").isPickable = false;
  const N = 10, M = 15, tw = (WALL * 2) / N, tl = (BACK - FRONT + 2) / M;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    add(place(box(s, tw - 0.12, 1, tl - 0.12), -WALL + (i + 0.5) * tw, -0.5, FRONT - 1 + (j + 0.5) * tl), ["#b9b0a0", "#c4bbab", "#afa695"][(i * 7 + j * 5) % 3]);
  }
  add(place(box(s, WALL * 2, 1, BACK - FRONT + 2), 0, -0.54, (BACK + FRONT) / 2), "#857c6e");
  for (let j = 0; j < 9; j++) add(place(box(s, 9, 0.06, 7.8), 0, 0.03, FRONT + 6 + j * 7.8), j % 2 ? "#a8322c" : "#b53a33");   // passadeira
  put("lajeado");

  // paredes, cada uma à parte: a que ficar entre a câmara e o jogador esconde-se
  const windowAt = (x: number, y: number, z: number, side: boolean) => {
    const [w, d] = side ? [0.5, 5] : [5, 0.5];
    add(place(box(s, w, 9, d), x, y, z), "#8fd0ea");
    add(place(box(s, side ? 0.8 : 0.5, 9, side ? 0.5 : 0.8), x, y, z), WOOD_DARK); add(place(box(s, side ? 0.8 : 5, 0.5, side ? 5 : 0.8), x, y, z), WOOD_DARK);
    add(place(box(s, side ? 1.2 : 6.4, 0.9, side ? 6.4 : 1.2), x, y - 4.9, z), STONE_DARK);
  };
  const crown = (x: number, z: number) => add(place(box(s, 3, 2.6, 3), x, HIGH + 1.3, z), STONE_DARK);
  const long = BACK - FRONT, mid = (BACK + FRONT) / 2;
  const side = (k: number) => {
    add(place(box(s, 2, HIGH, long), k * (WALL + 1), HIGH / 2, mid), STONE);
    for (let i = 0; i < 26; i++) add(place(box(s, 0.3, 1.5, 3.4), k * (WALL - 0.02), 1.5 + (i * 7.3) % (HIGH - 3), FRONT + 3 + (i * 13.7) % (long - 6)), i % 2 ? "#bcb4a5" : "#d4cdbf");
    for (let z = FRONT + 4; z < BACK; z += 6) crown(k * (WALL + 1), z);
    for (const z of [44, 66, 100]) windowAt(k * (WALL - 0.1), 15, z, true);
    return put("parede");
  };
  const left = side(-1), right = side(1);
  add(place(box(s, WALL * 2 + 4, HIGH, 2), 0, HIGH / 2, BACK + 1), STONE);
  for (const x of [-14, 20]) windowAt(x, 16, BACK - 0.1, false);
  for (let x = -WALL + 2; x < WALL; x += 6) crown(x, BACK + 1);
  for (const [x, hex] of [[2, "#7a3f8f"], [10, "#7a3f8f"]] as const) add(place(box(s, 4, 15, 0.3), x, 16, BACK - 0.3), hex);
  const back = put("parede");
  for (const k of [-1, 1]) add(place(box(s, WALL - DOOR + 2, HIGH, 2), k * (DOOR + (WALL - DOOR + 2) / 2), HIGH / 2, FRONT), STONE);
  add(place(box(s, DOOR * 2 + 0.2, HIGH - 18, 2), 0, HIGH - (HIGH - 18) / 2, FRONT), STONE);
  for (let i = 0; i < 20; i++) { const x = (i % 2 ? 1 : -1) * (DOOR + 3 + (i * 5.3) % 19); add(place(box(s, 3.4, 1.5, 0.3), x, 2 + (i * 6.1) % (HIGH - 4), FRONT - 1), i % 3 ? "#bcb4a5" : "#d4cdbf"); }
  for (const k of [-1, 1]) add(place(box(s, 1.4, 18.6, 3), k * (DOOR + 0.3), 9.3, FRONT), STONE_DARK);
  add(place(box(s, DOOR * 2 + 2, 1.5, 3), 0, 18.6, FRONT), STONE_DARK);
  for (let x = -WALL + 2; x < WALL; x += 6) crown(x, FRONT);
  const front = put("parede");
  for (const k of [-1, 1]) {
    // porta de madeira, aberta para dentro
    add(place(box(s, 0.8, 17, 6.4), k * (DOOR - 0.6), 8.6, FRONT + 4.4), WOOD);
    for (const y of [4, 13]) add(place(box(s, 1, 0.9, 6.5), k * (DOOR - 0.6), y, FRONT + 4.4), "#4b475c");
    solid.push([k > 0 ? DOOR - 1.2 : -DOOR, FRONT, k > 0 ? DOOR : 1.2 - DOOR, FRONT + 7.8]);
    // torres
    add(place(cyl(s, HIGH + 10, 11, 12, 10), k * (WALL + 4), (HIGH + 10) / 2 - 2, FRONT), STONE);
    add(place(cyl(s, 1.8, 13, 13, 10), k * (WALL + 4), HIGH + 8, FRONT), STONE_DARK);
    add(place(cyl(s, 13, 0, 14, 10), k * (WALL + 4), HIGH + 15, FRONT), "#7a3f8f");
    add(place(cyl(s, 5, 0.3, 0.3), k * (WALL + 4), HIGH + 23, FRONT), WOOD_DARK); add(place(box(s, 4, 2.2, 0.2), k * (WALL + 4) + 2, HIGH + 24, FRONT), GOLD);
  }
  put("torres");

  // ---------- mobília ----------
  const legs = (x0: number, z0: number, x1: number, z1: number, h: number, w: number, hex: string) => {
    for (const x of [x0 + w / 2, x1 - w / 2]) for (const z of [z0 + w / 2, z1 - w / 2]) {
      add(place(box(s, w, h, w), x, h / 2, z), hex);
      solid.push([x - w / 2, z - w / 2, x + w / 2, z + w / 2]);
    }
  };
  // mesa posta, com o gigante a dormir em cima dela
  legs(3, 69, 25, 83, 8.4, 1.5, WOOD_DARK);
  add(place(box(s, 23, 0.9, 15), 14, 8.8, 76), WOOD);
  for (const x of [6, 21]) { add(place(cyl(s, 0.3, 5, 4, 14), x, 9.4, 75), "#e9e4d8"); add(place(cyl(s, 0.36, 3.2, 3.2, 14), x, 9.42, 75), "#c9dbe6"); }
  add(place(cyl(s, 3.2, 2.4, 2.1, 10), 24, 10.8, 79), WOOD); add(place(cyl(s, 0.5, 2.7, 2.7, 10), 24, 12.3, 79), "#fffaf0");
  add(place(ico(s, 1.5), 13, 10.5, 71.5, 1.8, 0.9, 1), "#c98a45");
  add(place(cyl(s, 1.5, 4.4, 4.4, 3), 6, 10, 80), "#f5cf4a");
  // cadeira da mesa
  legs(9.5, 85.5, 16.5, 92.5, 5.2, 1, WOOD_DARK); add(place(box(s, 7.4, 0.7, 7.4), 13, 5, 89), WOOD); add(place(box(s, 7.4, 8, 0.8), 13, 9, 92.6), WOOD);
  // cama
  add(place(box(s, 12, 3, 28), -22, 2.4, 98), WOOD_DARK); add(place(box(s, 11, 1.4, 27), -22, 4.2, 98), "#f1eee6");
  add(place(box(s, 12.4, 10, 1.2), -22, 5, 112.6), WOOD); add(place(box(s, 12.4, 6, 1.2), -22, 3, 83.6), WOOD);
  add(place(box(s, 8, 1.6, 4), -22, 5.5, 108.5, 1, 1, 1, -0.15), "#ffffff");
  for (let i = 0; i < 6; i++) add(place(box(s, 11.6, 4.5, 2.4), -22, 6.3, 85.7 + i * 2.3), i % 2 ? "#5b86b0" : "#d9a441");   // cobertor
  // trono, num estrado
  add(place(box(s, 12, 0.5, 13), 6, 0.2, 111), "#7a3f8f");
  add(place(box(s, 8, 4.8, 7), 6, 2.6, 113), "#8a5a34"); add(place(box(s, 8.4, 17, 1.4), 6, 8.5, 116.4), "#8a5a34"); add(place(box(s, 6.6, 9, 0.4), 6, 11, 115.6), "#a8322c");
  for (const x of [1.9, 10.1]) { add(place(box(s, 1.2, 1, 7), x, 8.2, 113), GOLD); add(place(box(s, 1, 4, 1), x, 6, 110), GOLD); add(place(ico(s, 1), x, 17.6, 116.4), GOLD); }
  // tapete do que dorme no chão
  add(place(cyl(s, 0.1, 21, 21, 18), -18, 0.05, 61, 0.85, 1, 1.1), "#3f6f73"); add(place(cyl(s, 0.12, 16, 16, 18), -18, 0.06, 61, 0.85, 1, 1.1), "#6fa3a0");
  // lareira acesa
  add(place(box(s, 3, 12, 14), 28.5, 6, 70), STONE_DARK); add(place(box(s, 0.4, 7, 9), 26.9, 3.5, 70), "#2a2320"); add(place(box(s, 4, 1, 15.4), 28.2, 12.2, 70), WOOD_DARK);
  for (const z of [-1.4, 1.4]) add(place(cyl(s, 6, 1, 1, 7), 26.4, 0.8, 70, 1, 1, 1, lying, z * 0.15), WOOD_DARK);
  solid.push([25.8, 62.5, 30, 77.5]);
  // uma bota, um barril, um rato e uma maçã esquecida
  add(place(cyl(s, 5, 2.6, 2.3, 8), -25, 2.8, 41), "#6b4327"); add(place(box(s, 2.7, 1.9, 5), -25, 1.2, 42.4), "#6b4327"); add(place(box(s, 3, 0.4, 5.6), -25, 0.25, 42.2), "#2f2320"); add(place(cyl(s, 0.8, 3, 3, 8), -25, 5.3, 41), "#cbb9a0");
  solid.push([-26.8, 39, -23.2, 45.2]);
  add(place(cyl(s, 5, 4, 4, 11), 25, 2.5, 37), WOOD); for (const y of [1, 4]) add(place(cyl(s, 0.5, 4.3, 4.3, 11), 25, y, 37), "#4b475c");
  solid.push([22.9, 34.9, 27.1, 39.1]);
  add(place(ico(s, 1.5), -11, 1.35, 80, 1, 0.92, 1), "#c9303a"); add(place(cyl(s, 0.9, 0.16, 0.2, 5), -11, 3, 80, 1, 1, 1, 0.2), WOOD_DARK); add(place(ico(s, 0.5, 0), -10.5, 3.1, 80, 1.4, 0.3, 0.8), "#6fa54f");
  solid.push([-12.3, 78.7, -9.7, 81.3]);
  // almofada e ninho da galinha
  add(place(ico(s, 2.3, 2), NEST.x, 0.5, NEST.z, 1, 0.32, 1), "#a8322c");
  for (let i = 0; i < 14; i++) { const a = i * 0.449; add(place(cyl(s, 1.3, 0.12, 0.2, 4), NEST.x + Math.cos(a) * 0.95, 1.3 + (i % 2) * 0.13, NEST.z + Math.sin(a) * 0.95, 1, 1, 1, lying, -a, 0), i % 2 ? "#e2b653" : "#c9993a"); }
  solid.push([NEST.x - 1.7, NEST.z - 1.7, NEST.x + 1.7, NEST.z + 1.7]);
  put("mobilia");
  return { solid, walls: { left, right, back, front } };
}

// Letras que flutuam por cima de cada gigante: Z a dormir, "?" a acordar, "!" de olhos abertos
function letter(s: B.Scene, text: string, color: string, size: number) {
  const tex = new B.DynamicTexture("letra", 128, s, true);
  tex.hasAlpha = true;
  tex.drawText(text, null, 104, "bold 118px Fredoka, system-ui, sans-serif", color, "transparent", true);
  const m = new B.StandardMaterial("letra", s);
  m.diffuseTexture = tex; m.useAlphaFromDiffuseTexture = true; m.emissiveColor = B.Color3.White(); m.disableLighting = true; m.backFaceCulling = false;
  return () => {
    const p = B.MeshBuilder.CreatePlane("letra", { size }, s);
    p.material = m; p.billboardMode = B.Mesh.BILLBOARDMODE_ALL; p.isPickable = false;
    return p;
  };
}

export function buildRealm(engine: B.Engine, o: Options): Realm {
  const s = new B.Scene(engine);
  s.clearColor = B.Color4.FromHexString("#8ecbe8ff");
  s.ambientColor = new B.Color3(0.3, 0.3, 0.3);
  const hemi = new B.HemisphericLight("ceu", new B.Vector3(0, 1, 0), s);
  hemi.intensity = 0.65; hemi.groundColor = B.Color3.FromHexString("#7d7f90");
  const sun = new B.DirectionalLight("sol", new B.Vector3(-0.45, -1, 0.5), s);
  sun.intensity = 0.8; sun.diffuse = B.Color3.FromHexString("#fff1d6");
  const mat = new B.StandardMaterial("castelo", s);
  mat.specularColor = B.Color3.Black();

  const { solid, walls } = buildCastle(s, mat);
  const stalk = buildStalk(s, mat, 9);
  stalk.position.set(TOP.x, -1.5, TOP.z);
  // chamas da lareira
  const flames = ["#ff6a1a", "#ff9a1f", "#ffcf3a"].map((hex, i) => {
    const f = cyl(s, 4.6 - i, 0, 2.8 - i * 0.6, 6), m = new B.StandardMaterial("chama", s);
    m.emissiveColor = B.Color3.FromHexString(hex); m.disableLighting = true;
    f.material = m; f.position.set(25.9 - i * 0.2, 2.4 - i * 0.3, 70 + (i - 1) * 1.3); f.isPickable = false;
    return f;
  });

  // a galinha no ninho, com uma luz para se ver de longe
  const hen = buildHen(s);
  hen.position.set(NEST.x, 1.35, NEST.z); hen.rotation.y = Math.PI;
  hen.setEnabled(!o.hasHen);
  const glow = cyl(s, 26, 3.4, 3.4, 16), gm = new B.StandardMaterial("brilho", s);
  gm.emissiveColor = B.Color3.FromHexString("#ffe27a"); gm.disableLighting = true; gm.alpha = 0.2; gm.backFaceCulling = false;
  glow.material = gm; glow.position.set(NEST.x, 13, NEST.z); glow.isPickable = false;
  glow.setEnabled(!o.hasHen);
  for (const [x, z] of [[1.4, -0.5], [-1.3, -0.9]]) buildEgg(s, 0.8).position.set(NEST.x + x, 0.95, NEST.z + z);

  const player = buildCharacter(s, o.def, o.face);
  player.root.scaling.setAll(o.scale); player.shadow.scaling.setAll(o.scale);
  showBehind(s, player.root.getChildMeshes());

  // ---------- os que dormem ----------
  const nextNap = () => { const [a, b] = carrying ? CARRY : DOZE; return a + Math.random() * (b - a); };
  const zed = letter(s, "Z", "#ffffff", 2.4), ask = letter(s, "?", "#ffd23a", 5), shout = letter(s, "!", "#ff4a3a", 6);
  let carrying = false;
  const COLORS = { dormir: B.Color3.FromHexString("#5aa7d6"), acordar: B.Color3.FromHexString("#ffd23a"), acordado: B.Color3.FromHexString("#ff3b2a") };
  const giants = GIANTS.map((d, i) => {
    const ring = B.MeshBuilder.CreateDisc("circulo", { radius: REACH, tessellation: 40 }, s), rm = new B.StandardMaterial("circulo", s);
    rm.disableLighting = true; rm.alpha = 0.12; rm.zOffset = -2;
    ring.material = rm; ring.rotation.x = lying; ring.position.set(d.x, 0.1, d.z); ring.isPickable = false;
    const marks = { ask: ask(), shout: shout() };
    for (const m of [marks.ask, marks.shout]) { m.position.set(...d.zed); m.setEnabled(false); }
    return {
      d, body: buildGiant(s, mat, d), rm, marks, zs: [zed(), zed(), zed()],
      state: "dormir" as keyof typeof COLORS, left: 3 + i * 1.7 + Math.random() * 2, seen: 0, close: false,
    };
  });

  const camera = new B.ArcRotateCamera("camara", -lying, 1.27, 24, new B.Vector3(TOP.x + 4, 2, TOP.z), s);
  camera.lowerRadiusLimit = 6; camera.upperRadiusLimit = 60; camera.lowerBetaLimit = 0.35; camera.upperBetaLimit = 1.45;
  camera.wheelDeltaPercentage = 0.01; camera.pinchDeltaPercentage = 0.004; camera.panningSensibility = 0;
  camera.minZ = 0.5; camera.maxZ = 600;
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
  camera.attachControl(document.getElementById("mundo"), true);

  // ---------- andar ----------
  const pos = new B.Vector3(TOP.x + 4, 0, TOP.z);
  let heading = 0, walkT = 0, caught = -1, left = false, by: (typeof giants)[number] | null = null;
  const PAD = 0.7;
  const inRect = (x: number, z: number, [x0, z0, x1, z1]: Rect) => x > x0 - PAD && x < x1 + PAD && z > z0 - PAD && z < z1 + PAD;
  const things = [...solid, ...GIANTS.flatMap(g => g.solid)];
  const free = (x: number, z: number) => {
    const hall = Math.abs(x) < WALL - PAD && z > FRONT + 1 + PAD && z < BACK - PAD;
    const door = Math.abs(x) < DOOR - PAD && z > FRONT - 5 && z < FRONT + 3;
    const cloud = Math.hypot(x, z) < ISLAND && z < FRONT - 1 - PAD;
    return (hall || door || cloud) && Math.hypot(x - TOP.x, z - TOP.z) > 2.3 && !things.some(r => inRect(x, z, r));
  };
  const button = document.getElementById("acao")!, pill = document.getElementById("gigante")!;
  let doing: "descer" | "galinha" | null = null;
  const showAction = () => {
    doing = caught >= 0 || left ? null : Math.hypot(pos.x - TOP.x, pos.z - TOP.z) < 4.6 ? "descer"
      : !o.hasHen && !carrying && Math.hypot(pos.x - NEST.x, pos.z - NEST.z) < 5 ? "galinha" : null;
    button.hidden = !doing;
    if (doing) setButton(button, doing === "descer" ? "descerFeijao" : "galinha", doing === "galinha" ? "Pegar na galinha" : carrying ? "Descer com a galinha" : "Descer", o.touch ? "" : "E");
  };
  const act = () => {
    if (doing === "descer") { left = true; showAction(); pill.hidden = true; o.leave(carrying ? "galinha" : "desceu"); }
    else if (doing === "galinha") {
      carrying = true;
      glow.setEnabled(false);
      hen.parent = player.root; hen.position.set(0, 3.15, -0.05); hen.rotation.set(0, 0, 0); hen.scaling.setAll(1.05);
      // a galinha cacareja: quem está ali ao pé mexe-se, mas nunca no próprio instante
      for (const g of giants) if (g.state === "dormir") g.left = g.close ? 1 + Math.random() : Math.min(g.left, nextNap());
      o.say("Tens a galinha! Agora volta ao pé de feijão, com cuidado.", 4500);
      showAction();
    }
  };
  let shown = "";
  const showPill = (state: keyof typeof COLORS | null) => {
    const text = caught >= 0 ? "Fi, fai, fo, fum!" : state === "acordado" ? "Quieto!" : state === "acordar" ? "Está a acordar… para!" : state ? "A dormir. Podes andar" : "";
    if (shown === text) return;
    shown = text;
    pill.hidden = !text; pill.textContent = text; pill.dataset.sono = caught >= 0 ? "acordado" : state ?? "";
  };

  s.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05), time = performance.now() / 1000;
    // o boneco
    let moving = 0;
    const { x: ix, y: iy, run } = o.input(), mag = Math.min(1, Math.hypot(ix, iy));
    if (mag > 0.05 && caught < 0 && !left) {
      const want = Math.atan2(-Math.cos(camera.alpha) * iy - Math.sin(camera.alpha) * ix, -Math.sin(camera.alpha) * iy + Math.cos(camera.alpha) * ix);
      const step = SPEED * run * mag * dt, dx = Math.sin(want) * step, dz = Math.cos(want) * step;
      // encostado a uma coisa, desliza ao longo dela
      if (free(pos.x + dx, pos.z + dz)) { pos.x += dx; pos.z += dz; }
      else if (free(pos.x + dx, pos.z)) pos.x += dx;
      else if (free(pos.x, pos.z + dz)) pos.z += dz;
      heading = turn(heading, want, dt * 10);
      moving = Math.min(1, mag * run); walkT += dt * 12 * mag * run;
    }
    player.root.position.copyFrom(pos); player.root.rotation.y = heading;
    player.animate(walkT, moving, time);
    player.shadow.position.set(pos.x, 0.12, pos.z);
    if (!carrying) hen.rotation.set(Math.sin(time * 2.2) * 0.06, Math.PI + Math.sin(time * 0.6) * 0.5, 0);
    else hen.rotation.z = Math.sin(walkT) * 0.12 * moving;
    glow.scaling.x = glow.scaling.z = 1 + Math.sin(time * 2) * 0.12;
    flames.forEach((f, i) => { f.scaling.y = 0.85 + Math.sin(time * 9 + i * 2) * 0.15; });

    // os gigantes
    let near: (typeof giants)[number] | null = null, nearD = REACH;
    for (const g of giants) {
      const dx = pos.x - g.d.x, dz = pos.z - g.d.z, d = Math.hypot(dx, dz);
      if (caught < 0 && !left) g.left -= dt;
      if (g.left <= 0) {
        g.state = g.state === "dormir" ? "acordar" : g.state === "acordar" ? "acordado" : "dormir";
        g.left = g.state === "acordar" ? WARN : g.state === "acordado" ? WATCH : nextNap();
        g.seen = 0;
      }
      if (d >= REACH) g.close = false;
      else {
        // quem entra no círculo de um gigante apanha-o quase a mexer-se: nunca se passa sem ter de parar
        if (!g.close) { g.close = true; if (g.state === "dormir") g.left = Math.min(g.left, 0.7 + Math.random() * 1.6); }
        if (g.state === "acordado" && moving > 0.05) g.seen += dt;
        if (g.seen > GRACE && caught < 0 && !left) { caught = 0; by = g; g.seen = 0; showAction(); }
        // se dois círculos se cruzam, conta o do gigante mais acordado
        const rank = (x: typeof g) => ["dormir", "acordar", "acordado"].indexOf(x.state);
        if (!near || rank(g) > rank(near) || (rank(g) === rank(near) && d < nearD)) { near = g; nearD = d; }
      }
      const mine = g === by, up = g.state === "dormir" ? 0 : g.state === "acordar" ? 0.35 : 1;
      const yaw = Math.atan2(Math.sin(Math.atan2(dx, dz) - g.d.yaw), Math.cos(Math.atan2(dx, dz) - g.d.yaw));
      g.body.animate(time, dt, mine ? 1 : up, mine || g.state === "acordado", d < 40 ? yaw : 0, mine ? Math.min(1, caught * 2) : 0);
      g.rm.emissiveColor = COLORS[g.state];
      g.rm.alpha = g.state === "dormir" ? 0.1 : g.state === "acordar" ? 0.24 : 0.36;
      g.marks.ask.setEnabled(g.state === "acordar"); g.marks.shout.setEnabled(g.state === "acordado");
      const [zx, zy, zz] = g.d.zed;
      g.zs.forEach((z, i) => {
        z.setEnabled(g.state === "dormir");
        const k = (time * 0.28 + i / 3 + g.d.x) % 1, kk = k < 0 ? k + 1 : k;
        z.position.set(zx + Math.sin(kk * 5) * 0.8 + kk * 1.5, zy - 1 + kk * 6, zz);
        z.scaling.setAll((0.45 + kk * 0.8) * Math.min(1, (1 - kk) * 4));
      });
    }
    showPill(near?.state ?? null);
    if (caught >= 0 && !left) {
      caught += dt;
      if (caught > 1.7) { left = true; pill.hidden = true; o.leave("apanhado"); }
    }
    showAction();

    // a câmara segue o boneco, e a parede que ficar à frente dela esconde-se
    camera.target.copyFrom(B.Vector3.Lerp(camera.target, new B.Vector3(pos.x, 2, pos.z), Math.min(1, dt * 8)));
    const c = camera.position, inside = pos.z > FRONT;
    walls.left.setEnabled(!(inside && c.x < 1 - WALL)); walls.right.setEnabled(!(inside && c.x > WALL - 1));
    walls.back.setEnabled(c.z < BACK - 1); walls.front.setEnabled(inside === c.z > FRONT);
  });
  o.say(o.hasHen ? "O castelo dos gigantes! Eles continuam a dormir." : "O castelo dos gigantes! Procura a galinha dos ovos de ouro e trá-la sem os acordar.", 5500);
  showAction();
  return { scene: s, act, dispose() { pill.hidden = true; button.hidden = true; s.dispose(); } };
}
