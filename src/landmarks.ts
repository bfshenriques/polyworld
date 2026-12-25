// Marcos espalhados pelo mundo, para descobrir a andar: um gigante viking, o Pai Natal,
// a Torre Eiffel em madeira e o Coliseu em madeira e pedra. Os do resto do mundo estão em world-landmarks.ts, os das ilhas estão em island-landmarks.ts, os T-Rex em trex.ts, os mamutes em mammoths.ts, o barco pirata em pirate-ship.ts,
// a escola de magia em magic-school.ts e os da Grécia antiga em trojan-horse.ts, colossus.ts e acropolis.ts, e o centro de lançamento da Florida em launch-center.ts.
// Para outro marco: uma função que o constrói e uma linha em SPOTS. Só é um desafio se o id estiver em challenges.ts;
// os outros são cenário: não dão mensagem nem contam no painel.
import * as B from "@babylonjs/core";
import { acropolis } from "./acropolis";
import { atlantis } from "./atlantis";
import { beanPatch, type BeanStage } from "./beanstalk";
import { CHALLENGES, type ChallengeId } from "./challenges";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { colossus } from "./colossus";
import { FEATURES } from "./features";
import { giantTortoises, moaiRow, pirateCove, santanaHouses, santoriniVillage, teideCrater } from "./island-landmarks";
import { berlengaFort, bigWave, jumpingDolphins, knightsGate, komodoDragons, lagoonHuts, libertyStatue, lochMonster, oldTown, seaTorii, spiceMarket, stromboliEruption } from "./more-island-landmarks";
import { magicSchool } from "./magic-school";
import { launchCenter } from "./launch-center";
import type { World } from "./terrain";
import { beam, face, floorOval, joint, v, type Gaze, type Ground, type Model, type Mountable } from "./landmark-parts";
import { mammothHerd } from "./mammoths";
import { pirateShip } from "./pirate-ship";
import { rexPack } from "./trex";
import { trojanHorse } from "./trojan-horse";
import { argentinosaurs, aztecPyramid, gizaPyramids, godzilla, greatWall, guimaraesCastle, mayaPyramid, WALL_PATH } from "./world-landmarks";

interface Spot {
  id: string; lat: number; lon: number;
  island?: string;                               // está numa ilha com relevo próprio: o id dela em islands.ts
  quest?: ChallengeId;                           // o desafio que cumpre, se não for o do próprio id (há desafios com vários sítios)
  earned?: boolean;                              // não basta chegar perto: o desafio cumpre-se de outra maneira
  path?: [x: number, z: number][];               // um marco comprido: a linha que segue. As distâncias contam-se a ela e não ao centro
  found: number;                                 // distância a que conta como visto (o cenário reage a quem chega)
  clear: number;                                 // à volta não há árvores nem se constrói
  build(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model;
}

const WOOD = "#b07a45", WOOD_DARK = "#7d5230", WOOD_LIGHT = "#cf9d5f";
const STONE = "#cbbd9f", STONE_DARK = "#a89a80";
// ---------- Torre Eiffel, em madeira ----------
function eiffel(s: B.Scene, root: B.TransformNode, mat: B.Material): Model {
  const P: B.Mesh[] = [];
  const L1 = 8, L2 = 16, TOP = 34;
  // [altura, distância do eixo ao meio da perna, metade da largura da perna]
  const shape: [number, number, number][] = [
    [0.8, 6, 1.25], [4.4, 4.75, 1.08], [L1, 3.7, 0.92], [12, 2.75, 0.75], [L2, 2.05, 0.6],
  ];
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [sx, sz] of corners) {
    P.push(paint(place(box(s, 3.3, 3, 3.3), sx * 6.1, -0.7, sz * 6.1), STONE_DARK));
    for (let i = 0; i + 1 < shape.length; i++) {
      const ring = ([y, c, h]: [number, number, number]) => corners.map(([cx, cz]) => v(sx * c + cx * h, y, sz * c + cz * h));
      const lo = ring(shape[i]), hi = ring(shape[i + 1]);
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        P.push(beam(s, lo[k], hi[k], 0.34, WOOD));
        P.push(beam(s, lo[k], hi[n], 0.16, WOOD_LIGHT), beam(s, lo[n], hi[k], 0.16, WOOD_LIGHT));
        P.push(beam(s, hi[k], hi[n], 0.2, WOOD_DARK));
      }
    }
  }
  // arcos entre as pernas, por baixo do primeiro andar
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const at = (x: number, y: number) => v(x * Math.cos(a) + 5 * Math.sin(a), y, -x * Math.sin(a) + 5 * Math.cos(a));
    const N = 10;
    const arc = (k: number, r: number) => at(-Math.cos((k / N) * Math.PI) * r, 3.4 + Math.sin((k / N) * Math.PI) * (r + 0.1));
    for (let k = 0; k < N; k++) {
      P.push(beam(s, arc(k, 3.5), arc(k + 1, 3.5), 0.26, WOOD_DARK));
      P.push(beam(s, arc(k, 4), arc(k + 1, 4), 0.2, WOOD));
      P.push(beam(s, arc(k, 3.5), arc(k, 4), 0.14, WOOD_LIGHT));
    }
  }
  // andares, com varanda
  for (const [y, w] of [[L1, 10], [L2, 5.8]]) {
    P.push(paint(place(box(s, w, 0.45, w), 0, y + 0.2, 0), WOOD_LIGHT));
    P.push(paint(place(box(s, w + 0.5, 0.18, w + 0.5), 0, y + 0.5, 0), WOOD_DARK));
    const h = w / 2 + 0.1;
    for (let k = 0; k < 4; k++) {
      const [ax, az] = corners[k], [bx, bz] = corners[(k + 1) % 4];
      P.push(beam(s, v(ax * h, y + 1.2, az * h), v(bx * h, y + 1.2, bz * h), 0.14, WOOD));
      for (let i = 0; i < 8; i++) {
        const x = (ax + ((bx - ax) * i) / 8) * h, z = (az + ((bz - az) * i) / 8) * h;
        P.push(beam(s, v(x, y + 0.5, z), v(x, y + 1.2, z), 0.11, WOOD));
      }
    }
  }
  // parte de cima: as quatro pernas já juntas numa só
  const half = (y: number) => 0.38 + 2.25 * ((TOP - y) / (TOP - L2)) ** 1.7;
  for (let i = 0; i < 8; i++) {
    const y0 = L2 + ((TOP - L2) * i) / 8, y1 = L2 + ((TOP - L2) * (i + 1)) / 8, a = half(y0), b = half(y1);
    for (let k = 0; k < 4; k++) {
      const [x, z] = corners[k], [nx, nz] = corners[(k + 1) % 4];
      P.push(beam(s, v(x * a, y0, z * a), v(x * b, y1, z * b), 0.3, WOOD));
      P.push(beam(s, v(x * a, y0, z * a), v(nx * b, y1, nz * b), 0.13, WOOD_LIGHT), beam(s, v(nx * a, y0, nz * a), v(x * b, y1, z * b), 0.13, WOOD_LIGHT));
      P.push(beam(s, v(x * b, y1, z * b), v(nx * b, y1, nz * b), 0.18, WOOD_DARK));
    }
  }
  P.push(paint(place(box(s, 2.1, 0.3, 2.1), 0, TOP, 0), WOOD_DARK));
  P.push(paint(place(box(s, 1.3, 1.1, 1.3), 0, TOP + 0.7, 0), WOOD_LIGHT));
  P.push(paint(place(cyl(s, 1, 0.2, 1.5, 8), 0, TOP + 1.7, 0), WOOD_DARK));
  P.push(paint(place(cyl(s, 3.4, 0.08, 0.16), 0, TOP + 3.7, 0), WOOD_DARK));
  merge("torreEiffel", P, mat).parent = root;
  const flag = joint(s, root, 0, TOP + 4.7, 0);
  merge("torreBandeira", ["#2b4fa3", "#f4f1ea", "#d6362f"].map((hex, i) => paint(place(box(s, 0.62, 1.2, 0.07), 0.36 + i * 0.62, 0, 0), hex)), mat).parent = flag;
  return {
    look: 15,
    solid: (x, z) => Math.abs(Math.abs(x) - 6) < 1.9 && Math.abs(Math.abs(z) - 6) < 1.9,
    animate: time => { flag.rotation.y = 0.5 + Math.sin(time * 1.8) * 0.35; },
  };
}

// ---------- Coliseu, em pedra e madeira ----------
function colosseum(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const P: B.Mesh[] = [];
  const A = 16, C = 13, BAYS = 36, FLOOR = 3.3;
  const DOOR = 1.2;                              // metade da largura das duas entradas, nas pontas do eixo maior
  const at = (k: number, scale: number, y: number) => {
    const t = ((k - 0.5) / BAYS) * Math.PI * 2;
    return v(Math.cos(t) * A * scale, y, Math.sin(t) * C * scale);
  };
  // peça entre dois pontos do anel, deitada ao longo da parede
  const span = (a: B.Vector3, b: B.Vector3, h: number, thick: number, hex: string) => {
    const m = box(s, Math.hypot(b.x - a.x, b.z - a.z) + 0.05, h, thick);
    return paint(place(m, (a.x + b.x) / 2, a.y, (a.z + b.z) / 2, 1, 1, 1, 0, -Math.atan2(b.z - a.z, b.x - a.x), 0), hex);
  };
  // metade do muro ainda tem quatro andares; a outra metade caiu, como em Roma
  const floors = (k: number) => {
    const i = ((k % BAYS) + BAYS) % BAYS;
    if (i >= 19 && i <= 35) return 4;
    return i === 18 || i === 0 ? 3 : 2;
  };
  // a entrada ocupa um arco do muro e, nas bancadas, o espaço de três
  const isDoor = (k: number) => [0, 1, BAYS / 2 - 1].includes(k % (BAYS / 2));
  for (let k = 0; k < BAYS; k++) {
    const mine = floors(k), pier = Math.max(mine, floors(k - 1));
    for (let f = 0; f < pier; f++) {
      const low = f === 0 ? 1.5 : 0;             // o de baixo entra pelo chão, que não é bem plano
      const c = at(k, 1, f * FLOOR + FLOOR / 2 - low / 2), t = Math.atan2(c.z / (C * C), c.x / (A * A));
      P.push(paint(place(box(s, 1.1, FLOOR + low, 0.78), c.x, c.y, c.z, 1, 1, 1, 0, -t, 0), f % 2 ? "#d4c7aa" : STONE));
      const o = at(k, 1.04, f * FLOOR + FLOOR / 2);
      P.push(paint(place(cyl(s, FLOOR, 0.3, 0.36), o.x, o.y, o.z), STONE_DARK));
    }
    for (let f = 0; f < mine; f++) {
      const y = f * FLOOR;
      const a = at(k, 1, y), b = at(k + 1, 1, y), up = (p: B.Vector3, dy: number) => v(p.x, y + dy, p.z);
      if (f === 3) {
        // último andar: parede de pedra com uma janela pequena de madeira
        P.push(span(up(a, 1.5), up(b, 1.5), 3, 0.7, STONE));
        const m1 = up(B.Vector3.Lerp(a, b, 0.36), 1.7), m2 = up(B.Vector3.Lerp(a, b, 0.64), 1.7);
        P.push(span(m1, m2, 0.9, 0.86, WOOD_DARK));
      } else {
        // arco: a verga e dois cantos inclinados
        P.push(span(up(a, 2.75), up(b, 2.75), 0.7, 0.8, STONE));
        const q1 = B.Vector3.Lerp(a, b, 0.14), q2 = B.Vector3.Lerp(a, b, 0.4), q3 = B.Vector3.Lerp(a, b, 0.6), q4 = B.Vector3.Lerp(a, b, 0.86);
        P.push(beam(s, up(q1, 1.75), up(q2, 2.5), 0.5, STONE_DARK), beam(s, up(q4, 1.75), up(q3, 2.5), 0.5, STONE_DARK));
        // varandim de madeira nos arcos de cima
        if (f > 0) P.push(span(up(a, 0.75), up(b, 0.75), 0.16, 0.16, WOOD_DARK), span(up(a, 0.4), up(b, 0.4), 0.12, 0.12, WOOD));
      }
      // cornija de madeira a marcar cada andar
      P.push(span(v(a.x * 1.01, y + FLOOR, a.z * 1.01), v(b.x * 1.01, y + FLOOR, b.z * 1.01), 0.3, 1.5, WOOD));
    }
    // bancadas de madeira em degraus, sobre um muro de pedra à volta da arena
    for (let i = 0; i < 5; i++) {
      const r = 0.6 + i * 0.075, h = 1.3 + i * 0.85, door = isDoor(k);
      if (door && i < 2) continue;               // aqui a entrada é a céu aberto; mais acima passa por baixo das bancadas
      P.push(span(at(k, r, h - 0.1), at(k + 1, r, h - 0.1), 0.2, 1.25, i % 2 ? WOOD : WOOD_LIGHT));
      const tall = door ? 0.65 : h + 1;
      P.push(span(at(k, r - 0.036, h - 0.2 - tall / 2), at(k + 1, r - 0.036, h - 0.2 - tall / 2), tall, 0.16, i ? WOOD_DARK : STONE));
    }
  }
  // muros de pedra de cada lado das entradas, a acompanhar os degraus
  for (const end of [-1, 1]) for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
    const r = 0.6 + i * 0.075, h = 1.15 + i * 0.85, wide = C * r * Math.sin(Math.PI / 12) + 0.15 - DOOR;
    P.push(paint(place(box(s, A * 0.075 + 0.1, h + 1, wide), end * A * r, h / 2 - 0.5, side * (DOOR + wide / 2)), i % 2 ? STONE : STONE_DARK));
  }
  // arena em tábuas
  floorOval(s, root, mat, ground, A * 0.565, C * 0.565, [WOOD_LIGHT, "#d8ab70", "#c4935a"]);
  merge("coliseu", P, mat).parent = root;
  return {
    look: 5,
    solid(x, z) {
      const r = Math.hypot(x / A, z / C);
      return r > 0.52 && r < 1.07 && Math.abs(z) > DOOR - 0.35;
    },
  };
}

// ---------- Gigante viking ----------
function viking(s: B.Scene, root: B.TransformNode, mat: B.Material): Model {
  const SKIN = "#e3ab82", BEARD = "#c4622a", TUNIC = "#3d5f7d", FUR = "#6b4a30", FUR_LIGHT = "#8a6543", IRON = "#9aa3ab", GOLD = "#e0b13a", BONE = "#f3e6c8";
  // laje de pedra, para as botas assentarem mesmo com o chão inclinado
  merge("vikingLaje", [paint(place(cyl(s, 2, 7.4, 8.6, 9), 0, -0.75, 0), "#8f877e")], mat).parent = root;
  const all = joint(s, root, 0, 0.25, 0);
  all.rotation.y = Math.PI;
  const P: B.Mesh[] = [];
  for (const x of [-1, 1]) {
    P.push(paint(place(box(s, 1.7, 0.9, 2.5), x * 1.15, 0.45, 0.35), FUR));
    P.push(paint(place(cyl(s, 2.2, 1.6, 1.45, 7), x * 1.15, 1.7, 0), FUR));
    P.push(paint(place(cyl(s, 0.5, 1.95, 1.95, 7), x * 1.15, 2.7, 0), FUR_LIGHT));
    P.push(paint(place(cyl(s, 1.9, 1.6, 1.4, 7), x * 1.1, 3.7, 0), "#5a4a3a"));
  }
  merge("vikingPernas", P.splice(0), mat).parent = all;
  // tronco: túnica, cinto e pele aos ombros
  const chest = joint(s, all, 0, 4.2, 0);
  P.push(paint(place(cyl(s, 1.6, 3.7, 4.5, 9), 0, 0.5, 0, 1, 1, 0.74), TUNIC));
  P.push(paint(place(cyl(s, 3.4, 4.5, 3.8, 9), 0, 2.9, 0, 1, 1, 0.72), TUNIC));
  P.push(paint(place(cyl(s, 0.55, 4, 4, 9), 0, 1.35, 0, 1, 1, 0.76), "#4a2f1c"));
  P.push(paint(place(box(s, 0.95, 0.8, 0.2), 0, 1.35, 1.5), GOLD));
  P.push(paint(place(box(s, 0.5, 0.4, 0.24), 0, 1.35, 1.52), "#4a2f1c"));
  P.push(paint(place(cyl(s, 5.6, 3.9, 5.2, 7), 0, 1.9, -1.15, 1, 1, 0.35, 0.08), "#8c2f2a"));   // capa
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2;
    P.push(paint(place(ico(s, 0.85), Math.sin(a) * 1.95, 4.5 - Math.cos(a) * 0.15, Math.cos(a) * 1.15, 1, 0.72, 1, 0, i), i % 2 ? FUR : FUR_LIGHT));
  }
  merge("vikingTronco", P.splice(0), mat).parent = chest;
  // cabeça: elmo com cornos, barba e tranças
  const head = joint(s, chest, 0, 5.1, 0.15);
  P.push(paint(place(ico(s, 1.45), 0, 1.2, 0, 1, 1.05, 0.95), SKIN));
  P.push(paint(place(ico(s, 1.5), 0, 0.85, -0.35, 1.02, 1.15, 0.85), BEARD));                      // cabelo
  P.push(paint(place(ico(s, 0.33), 0, 1.15, 1.45, 1, 0.9, 0.9), "#d69670"));
  P.push(paint(place(ico(s, 1.2), 0, 0.15, 0.6, 1.1, 0.95, 0.85), BEARD));
  P.push(paint(place(cyl(s, 2, 1.5, 0.2, 6), 0, -0.95, 0.95, 1, 1, 0.7, -0.15), BEARD));
  P.push(paint(place(cyl(s, 0.22, 0.75, 0.75, 6), 0, -1.35, 1.05, 1, 1, 0.8, -0.15), GOLD));
  for (const x of [-1, 1]) {
    P.push(paint(place(ico(s, 0.2), x * 0.5, 1.42, 1.2), "#2a1a14"));
    P.push(paint(place(ico(s, 0.07, 0), x * 0.5 + 0.07, 1.52, 1.38), "#ffffff"));
    P.push(paint(place(box(s, 0.75, 0.24, 0.3), x * 0.52, 1.8, 1.25, 1, 1, 1, 0, 0, x * 0.16), BEARD));
    P.push(paint(place(ico(s, 0.5), x * 0.5, 0.78, 1.3, 1.25, 0.5, 0.6, 0, 0, x * -0.3), "#d9773a"));       // bigode
    P.push(paint(place(cyl(s, 2.4, 0.5, 0.3, 6), x * 1.3, -0.4, 0.35, 1, 1, 1, 0, 0, x * 0.12), BEARD));     // tranças
    P.push(paint(place(cyl(s, 0.2, 0.5, 0.5, 6), x * 1.42, -1.35, 0.35), GOLD));
    // corno em três gomos, a curvar para cima
    P.push(paint(place(cyl(s, 0.4, 0.8, 0.85, 7), x * 1.5, 2.3, 0, 1, 1, 1, 0, 0, x * -1.3), GOLD));
    P.push(paint(place(cyl(s, 1, 0.52, 0.7, 7), x * 2.05, 2.5, 0, 1, 1, 1, 0, 0, x * -1.15), BONE));
    P.push(paint(place(cyl(s, 1, 0.34, 0.52, 7), x * 2.65, 3.05, 0, 1, 1, 1, 0, 0, x * -0.5), BONE));
    P.push(paint(place(cyl(s, 1.1, 0, 0.34, 7), x * 2.83, 4, 0, 1, 1, 1, 0, 0, x * 0.1), BONE));
  }
  P.push(paint(place(cyl(s, 1.15, 0.7, 3, 9), 0, 2.75, 0), IRON));
  P.push(paint(place(cyl(s, 0.45, 3.1, 3.1, 9), 0, 2.05, 0), "#6f7880"));
  P.push(paint(place(box(s, 0.34, 1.2, 0.2), 0, 1.75, 1.52), "#6f7880"));
  merge("vikingCabeca", P.splice(0), mat).parent = head;
  // braços: no direito um machado, no esquerdo um escudo de madeira
  const arm = (x: number) => {
    const a = joint(s, chest, x * 2.35, 4.05, 0);
    P.push(paint(place(cyl(s, 1.9, 1.15, 1.3, 7), x * 0.25, -0.8, 0), TUNIC));
    P.push(paint(place(cyl(s, 1.9, 0.85, 1, 7), x * 0.35, -2.4, 0.1), SKIN));
    P.push(paint(place(cyl(s, 0.75, 1.1, 1.05, 7), x * 0.36, -2.85, 0.1), "#4a2f1c"));
    P.push(paint(place(ico(s, 0.65), x * 0.38, -3.55, 0.15), SKIN));
    return a;
  };
  const right = arm(-1);
  P.push(paint(place(cyl(s, 7.6, 0.32, 0.36), -0.4, -3.55, 1, 1, 1, 1, Math.PI / 2), WOOD_DARK));
  for (const k of [-1, 1]) {
    // lâmina: triângulo com o bico no cabo
    const blade = paint(place(cyl(s, 0.28, 3, 3, 3), 0, 0, 0, 1, 1, 1, 0, k > 0 ? Math.PI : 0), IRON);
    P.push(paint(place(blade, -0.4, -3.55 + k * 1.15, 3.95, 1, 1, 1, 0, 0, Math.PI / 2), IRON));
  }
  P.push(paint(place(box(s, 0.55, 0.9, 0.8), -0.4, -3.55, 3.95), "#6f7880"));
  merge("vikingBracoMachado", P.splice(0), mat).parent = right;
  const left = arm(1);
  const disc = (h: number, d: number, off: number, hex: string) => paint(place(cyl(s, h, d, d, 12), 0.95 + off, -2.7, 0.3, 1, 1, 1, 0, 0, Math.PI / 2), hex);
  P.push(disc(0.3, 4.4, 0, "#5b3a20"), disc(0.34, 3.9, 0.05, "#c23b2e"), disc(0.6, 1.15, 0.12, IRON));
  for (const a of [0, Math.PI / 2]) P.push(paint(place(box(s, 0.4, 3.9, 0.5), 1.02, -2.7, 0.3, 1, 1, 1, a), "#f0dfb8"));
  merge("vikingBracoEscudo", P.splice(0), mat).parent = left;
  return {
    look: 8,
    solid: (x, z) => Math.hypot(x, z) < 3.9,
    animate(time, dt, px, pz, since) {
      const breath = Math.sin(time * 1.3);
      chest.position.y = 4.2 + breath * 0.05;
      if (since >= 0) face(all, px, pz, dt * 1.6);
      // ao ser descoberto levanta o machado e ruge; depois fica só a olhar
      const cheer = since >= 0 && since < 5 ? Math.min(1, since * 1.6, (5 - since) * 1.2) : 0;
      right.rotation.x = -0.12 - breath * 0.03 - cheer * (2.1 + Math.sin(time * 7) * 0.22);
      right.rotation.z = -0.12 - cheer * 0.25;
      left.rotation.x = -0.1 + breath * 0.03 - cheer * 0.5;
      left.rotation.z = 0.14;
      head.rotation.x = -cheer * 0.25 + (since >= 0 ? 0.22 : 0.05);
      head.rotation.y = since < 0 ? Math.sin(time * 0.5) * 0.45 : 0;
    },
  };
}

// ---------- Pai Natal ----------
function santa(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const RED = "#c8302b", WHITE = "#f7f4ee", GREEN = "#2f7d46", GOLD = "#f2c230";
  const GIFTS = [RED, GREEN, "#2b6fb3", GOLD, "#8a4bb0"];
  const P: B.Mesh[] = [];
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  const gift = (x: number, y: number, z: number, size: number, n: number, turn = 0) => {
    P.push(paint(place(box(s, size, size, size), x, y + size / 2, z, 1, 1, 1, 0, turn), GIFTS[n % 5]));
    const bow = GIFTS[n % 5] === GOLD ? RED : GOLD;
    P.push(paint(place(box(s, size * 1.03, size * 1.03, size * 0.18), x, y + size / 2, z, 1, 1, 1, 0, turn), bow));
    P.push(paint(place(ico(s, size * 0.17, 0), x, y + size * 1.08, z), bow));
  };

  floorOval(s, root, mat, ground, 10.5, 8.5, ["#f4f7f8", "#eef3f5", "#f8fafa"]);  // neve à volta da casa

  // cabana de troncos com neve no telhado
  const hx = -5.2, hz = -3.6, hy = low(hx, hz);
  for (let i = 0; i < 7; i++) {
    const y = hy - 0.6 + i * 0.6;
    for (const k of [-1, 1]) {
      P.push(paint(place(cyl(s, 5.4, 0.64, 0.64), hx, y, hz + k * 2, 1, 1, 1, 0, 0, Math.PI / 2), i % 2 ? "#8a5a34" : "#96653b"));
      P.push(paint(place(cyl(s, 4.6, 0.64, 0.64), hx + k * 2.35, y, hz, 1, 1, 1, Math.PI / 2), i % 2 ? "#96653b" : "#8a5a34"));
    }
  }
  for (const k of [-1, 1]) {
    P.push(paint(place(cyl(s, 0.4, 4.6, 4.6, 3), hx + k * 2.3, hy + 4.15, hz, 1, 1, 1, 0, 0, Math.PI / 2), "#8a5a34"));  // empena
    P.push(paint(place(box(s, 6.4, 0.5, 3.7), hx, hy + 4.65, hz + k * 1.42, 1, 1, 1, k * 0.72), WHITE));
  }
  P.push(paint(place(box(s, 0.8, 1.9, 0.8), hx - 1.5, hy + 5.8, hz - 1), STONE_DARK));
  P.push(paint(place(box(s, 0.95, 0.25, 0.95), hx - 1.5, hy + 6.85, hz - 1), WHITE));
  P.push(paint(place(box(s, 1.4, 2.5, 0.2), hx - 0.9, hy + 1.2, hz + 2.33), "#a8322c"));
  P.push(paint(place(ico(s, 0.1, 0), hx - 0.45, hy + 1.2, hz + 2.48), GOLD));
  P.push(paint(place(box(s, 1.2, 1.1, 0.2), hx + 1.2, hy + 1.9, hz + 2.33), WHITE), paint(place(box(s, 0.95, 0.85, 0.24), hx + 1.2, hy + 1.9, hz + 2.34), "#ffd978"));

  // pinheiro de Natal
  const tx = 4.6, tz = -3.2, ty = low(tx, tz);
  P.push(paint(place(cyl(s, 1.6, 0.6, 0.7), tx, ty + 0.4, tz), "#7a5233"));
  for (const [y, d, h] of [[2.2, 4.6, 2.6], [3.9, 3.7, 2.4], [5.4, 2.7, 2.2], [6.8, 1.7, 1.9]]) {
    P.push(paint(place(cyl(s, h, 0.1, d, 8), tx, ty + y, tz), "#2c6e42"));
    const n = Math.round(d * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + y;
      P.push(paint(place(ico(s, 0.2), tx + Math.cos(a) * d * 0.45, ty + y - h * 0.4, tz + Math.sin(a) * d * 0.45), GIFTS[i % 5]));
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    P.push(paint(place(cyl(s, 0.75, 0, 0.4, 4), tx - Math.sin(a) * 0.33, ty + 8.05 + Math.cos(a) * 0.33, tz, 1, 1, 0.6, 0, 0, a), GOLD));
  }
  [[3.2, -1.5, 0.8], [4.3, -0.9, 0.6], [5.5, -1.1, 0.95], [2.4, -2.7, 0.6]].forEach(([x, z, d], i) => gift(x, low(x, z) - 0.05, z, d, i, i * 0.7));

  // trenó carregado de prendas
  const sx = -3.6, sz = 2.2, sy = low(sx, sz);
  for (const k of [-1, 1]) {
    P.push(beam(s, v(sx + k * 0.85, sy + 0.12, sz - 1.7), v(sx + k * 0.85, sy + 0.12, sz + 1.6), 0.16, GOLD));
    P.push(beam(s, v(sx + k * 0.85, sy + 0.12, sz + 1.6), v(sx + k * 0.85, sy + 0.85, sz + 2.2), 0.16, GOLD));
    for (const z of [-1, 0.9]) P.push(beam(s, v(sx + k * 0.85, sy + 0.12, sz + z), v(sx + k * 0.8, sy + 0.7, sz + z), 0.13, GOLD));
    P.push(paint(place(box(s, 0.16, 0.95, 3), sx + k * 0.95, sy + 1.05, sz - 0.1), RED));
  }
  P.push(paint(place(box(s, 1.9, 0.16, 3), sx, sy + 0.68, sz - 0.1), WOOD_DARK));
  P.push(paint(place(box(s, 2.05, 1.6, 0.18), sx, sy + 1.4, sz - 1.6), RED), paint(place(box(s, 2.05, 0.7, 0.18), sx, sy + 1, sz + 1.4), RED));
  P.push(paint(place(ico(s, 0.95), sx, sy + 1.45, sz - 0.8, 0.9, 1.1, 0.75), "#8a6543"));
  gift(sx - 0.35, sy + 0.75, sz + 0.5, 0.85, 2, 0.2); gift(sx + 0.45, sy + 0.75, sz + 0.75, 0.6, 3, 0.5); gift(sx + 0.3, sy + 1.4, sz + 0.35, 0.6, 1, 0.9);
  merge("natalCenario", P.splice(0), mat).parent = root;

  // o próprio
  const all = joint(s, root, 0, low(0, 0), 0);
  for (const x of [-1, 1]) {
    P.push(paint(place(box(s, 0.6, 0.45, 0.95), x * 0.42, 0.22, 0.12), "#23202a"));
    P.push(paint(place(cyl(s, 0.85, 0.66, 0.56), x * 0.42, 0.8, 0), RED));
  }
  P.push(paint(place(ico(s, 1.12), 0, 1.95, 0, 1, 1.02, 0.92), RED));
  P.push(paint(place(cyl(s, 0.28, 2.3, 2.36, 10), 0, 1.02, 0, 1, 1, 0.88), WHITE));
  P.push(paint(place(cyl(s, 0.28, 2.24, 2.24, 10), 0, 1.8, 0, 1, 1, 0.95), "#23202a"));
  P.push(paint(place(box(s, 0.46, 0.4, 0.14), 0, 1.8, 1.06), GOLD));
  P.push(paint(place(box(s, 0.26, 0.9, 0.12), 0, 2.4, 0.92, 1, 1, 1, -0.45), WHITE));
  merge("natalCorpo", P.splice(0), mat).parent = all;
  const head = joint(s, all, 0, 2.95, 0.05);
  P.push(paint(place(ico(s, 0.72), 0, 0.42, 0), "#eab48f"));
  P.push(paint(place(ico(s, 0.7), 0, -0.02, 0.3, 1.05, 0.95, 0.72), WHITE));
  P.push(paint(place(cyl(s, 0.8, 0.85, 0.1, 6), 0, -0.6, 0.5, 1, 1, 0.6, -0.15), WHITE));
  P.push(paint(place(ico(s, 0.15), 0, 0.42, 0.73), "#dd7f68"));
  for (const x of [-1, 1]) {
    P.push(paint(place(ico(s, 0.09), x * 0.24, 0.58, 0.63), "#2a1a14"));
    P.push(paint(place(ico(s, 0.03, 0), x * 0.24 + 0.03, 0.62, 0.71), "#ffffff"));
    P.push(paint(place(ico(s, 0.13), x * 0.4, 0.36, 0.56, 1, 0.7, 0.5), "#e98b78"));
    P.push(paint(place(ico(s, 0.22), x * 0.2, 0.25, 0.7, 1.25, 0.5, 0.6, 0, 0, x * -0.25), WHITE));
    P.push(paint(place(box(s, 0.28, 0.09, 0.1), x * 0.25, 0.77, 0.62, 1, 1, 1, 0, 0, x * -0.15), WHITE));
  }
  P.push(paint(place(cyl(s, 0.3, 1.5, 1.52, 9), 0, 0.92, -0.02), WHITE));
  P.push(paint(place(cyl(s, 0.75, 0.75, 1.36, 8), 0, 1.35, -0.05), RED));
  P.push(paint(place(cyl(s, 0.85, 0.16, 0.72, 7), 0.26, 1.88, -0.12, 1, 1, 1, -0.15, 0, -0.75), RED));
  P.push(paint(place(ico(s, 0.22), 0.66, 2.12, -0.2), WHITE));
  merge("natalCabeca", P.splice(0), mat).parent = head;
  const arms = [-1, 1].map(x => {
    const a = joint(s, all, x * 0.92, 2.55, 0);
    P.push(paint(place(cyl(s, 1.05, 0.52, 0.44, 7), x * 0.08, -0.45, 0), RED));
    P.push(paint(place(cyl(s, 0.22, 0.58, 0.58, 7), x * 0.1, -1, 0), WHITE));
    P.push(paint(place(ico(s, 0.27), x * 0.1, -1.25, 0), GREEN));
    merge("natalBraco", P.splice(0), mat).parent = a;
    return a;
  });
  return {
    look: 2.6,
    solid: (x, z) => Math.hypot(x, z) < 1.7 || Math.hypot(x - tx, z - tz) < 1.8
      || (Math.abs(x - hx) < 3.1 && Math.abs(z - hz) < 2.8) || (Math.abs(x - sx) < 1.4 && Math.abs(z - sz) < 2.2),
    animate(time, dt, px, pz, since) {
      face(all, px, pz, dt * 2.5);
      const wave = Math.hypot(px, pz) < 45 ? 1 : 0, happy = since >= 0 && since < 5 ? 1 : 0;
      arms[0].rotation.z = -0.35; arms[0].rotation.x = Math.sin(time * 1.6) * 0.05;
      arms[1].rotation.z = wave ? 2.45 + Math.sin(time * 7) * 0.3 : 0.35;
      all.scaling.y = 1 + Math.sin(time * (happy ? 9 : 2)) * (happy ? 0.03 : 0.01);  // ho ho ho
      head.rotation.z = Math.sin(time * 1.4) * 0.05;
    },
  };
}

// ---------- Onde estão ----------
const SPOTS: Spot[] = [
  // na ilha de Odense, a terra do Hans Christian Andersen
  ...(FEATURES.feijao ? [{ id: "feijao", quest: "galinha", earned: true, lat: 55.3, lon: 10.4, found: 14, clear: 9, build: beanPatch } as Spot] : []),
  { id: "viking", lat: 62.4, lon: 10.5, found: 18, clear: 6, build: viking },
  { id: "natal", lat: 66.5, lon: 25.73, found: 13, clear: 9, build: santa },
  { id: "eiffel", lat: 48.86, lon: 2.35, found: 18, clear: 9, build: eiffel },
  { id: "coliseu", lat: 41.9, lon: 12.5, found: 23, clear: 18, build: colosseum },
  { id: "trex", lat: 47.5, lon: -106.7, found: 24, clear: 17, build: rexPack },
  { id: "guimaraes", lat: 41.448, lon: -8.29, found: 19, clear: 12.5, build: guimaraesCastle },
  { id: "escolamagia", lat: 57.32, lon: -3.67, found: 24, clear: 14, build: magicSchool },
  { id: "muralha", lat: 40.36, lon: 116.02, path: WALL_PATH, found: 13, clear: 4, build: greatWall },
  { id: "godzilla", lat: 35.6, lon: 139.74, found: 26, clear: 11, build: godzilla },
  { id: "piramides", lat: 29.98, lon: 31, found: 36, clear: 27, build: gizaPyramids },
  { id: "asteca", quest: "mexico", lat: 19.47, lon: -99.04, found: 22, clear: 14, build: aztecPyramid },
  { id: "maia", quest: "mexico", lat: 20.683, lon: -88.569, found: 22, clear: 14, build: mayaPyramid },
  { id: "barcopirata", lat: 17.55, lon: -77.5, found: 38, clear: 12, build: pirateShip },
  // no Cabo Canaveral, com o mar a nascente
  { id: "canaveral", lat: 28.55, lon: -80.99, found: 46, clear: 38, build: launchCenter },
  { id: "argentinossauros", lat: -38.93, lon: -69.2, found: 32, clear: 25, build: argentinosaurs },
  { id: "partenon", lat: 37.98, lon: 23.72, found: 34, clear: 27, build: acropolis },
  { id: "cavalotroia", lat: 39.77, lon: 26.39, found: 27, clear: 21, build: trojanHorse },
  { id: "colosso", lat: 36.44, lon: 28.3, found: 30, clear: 13, build: colossus },
  // no mar alto, longe de tudo. Só lá está às horas de legends.ts
  { id: "atlantida", lat: 33.5, lon: -41, found: 46, clear: 34, build: atlantis },
  // no planalto, que ali é liso, à vista de quem chega de avião à estação Vostok
  { id: "mamutes", lat: -78.03, lon: 106.4, found: 50, clear: 40, build: mammothHerd },
  // nas ilhas, o sítio é o de um terreiro plano ("pads" em tools/build_islands.py)
  { id: "santana", island: "madeira", lat: 32.782, lon: -16.885, found: 13, clear: 7, build: santanaHouses },
  { id: "teide", island: "tenerife", lat: 28.2751, lon: -16.639, found: 6, clear: 4, build: teideCrater },
  { id: "santorini", island: "santorini", lat: 36.396, lon: 25.455, found: 13, clear: 8, build: santoriniVillage },
  { id: "moai", island: "pascoa", lat: -27.122, lon: -109.285, found: 14, clear: 9, build: moaiRow },
  { id: "tartarugas", island: "galapagos", lat: -0.7, lon: -90.33, found: 13, clear: 11, build: giantTortoises },
  { id: "tesouro", island: "tortuga", lat: 20.022, lon: -72.74, found: 7, clear: 6, build: pirateCove },
  { id: "berlengas", island: "berlengas", lat: 39.4148, lon: -9.5073, found: 10, clear: 5, build: berlengaFort },
  { id: "cavaleiros", island: "malta", lat: 35.885, lon: 14.49, found: 13, clear: 8, build: knightsGate },
  { id: "monstro", island: "skye", lat: 57.3, lon: -6.3, found: 14, clear: 11, build: lochMonster },
  { id: "stromboli", island: "stromboli", lat: 38.7925, lon: 15.212, found: 6, clear: 4, build: stromboliEruption },
  { id: "liberdade", island: "liberdade", lat: 40.69, lon: -74.045, found: 13, clear: 6, build: libertyStatue },
  { id: "surf", island: "havai", lat: 19.7, lon: -155.04, found: 12, clear: 10, build: bigWave },
  { id: "golfinhos", island: "noronha", lat: -3.849, lon: -32.424, found: 11, clear: 9, build: jumpingDolphins },
  { id: "cidadevelha", island: "santiago", lat: 14.935, lon: -23.6, found: 12, clear: 11, build: oldTown },
  { id: "especiarias", island: "zanzibar", lat: -6.16, lon: 39.24, found: 11, clear: 10, build: spiceMarket },
  { id: "komodo", island: "komodo", lat: -8.562, lon: 119.468, found: 12, clear: 10, build: komodoDragons },
  { id: "torii", island: "miyajima", lat: 34.298, lon: 132.325, found: 11, clear: 5, build: seaTorii },
  { id: "lagoa", island: "borabora", lat: -16.495, lon: -151.757, found: 11, clear: 9, build: lagoonHuts },
];
const VIEW = 300;       // mais longe do que isto o nevoeiro já os esconde
const PARTY = 5;        // segundos em que a câmara mostra o que se descobriu
const STEP = 0.9;       // o degrau mais alto que se sobe, e o mais fundo que se desce, nos chãos dos marcos
const HEAD = 2;         // o espaço de que o boneco precisa por cima da cabeça

// distância de um ponto (a partir do centro do marco) ao marco
function away(spot: Spot, x: number, z: number) {
  if (!spot.path) return Math.hypot(x, z);
  let best = Infinity;
  for (let i = 0; i + 1 < spot.path.length; i++) {
    const [ax, az] = spot.path[i], dx = spot.path[i + 1][0] - ax, dz = spot.path[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

export function buildLandmarks(scene: B.Scene, world: World, ground: Ground, seen: Set<string>) {
  const mat = new B.StandardMaterial("marcos", scene);
  mat.specularColor = B.Color3.Black();
  mat.backFaceCulling = false;
  const list = SPOTS.map(spot => {
    const { x, z } = (spot.island ? world.island(spot.island) : world.europe).fromLatLon(spot.lat, spot.lon);
    const root = new B.TransformNode("marco_" + spot.id, scene);
    root.position.set(x, 0, z);
    root.setEnabled(false);
    const quest = CHALLENGES.find(c => c.id === (spot.quest ?? spot.id))?.id ?? null;
    return {
      spot, x, z, root, quest,
      model: null as Model | null,                       // só se constrói quando alguém lá chega perto
      since: seen.has(quest ?? spot.id) ? Infinity : -1,
    };
  });
  type Landmark = (typeof list)[number];
  let lent: number | null = null;                        // o T-Rex que anda com o jogador
  let bean: BeanStage = "nada";                          // em que ponto está o pé de feijão
  let party: { mark: Landmark; center: B.Vector3 } | null = null;
  let gaze: (Gaze & { center: B.Vector3 }) | null = null;   // o que um marco pede para se ver, como uma descolagem
  const reach = (l: Landmark, x: number, z: number) => away(l.spot, x - l.x, z - l.z) < Math.max(30, l.spot.clear + 6);
  // Altura a que se fica neste ponto: a do terreno ou a do chão de um marco.
  // "y" é a altura a que já se está, para saber em que andar; sem ela só contam os montes.
  const level = (x: number, z: number, y = -Infinity) => {
    let best = ground(x, z);
    for (const l of list) {
      if (!l.model?.floors || !reach(l, x, z)) continue;
      for (const f of l.model.floors(x - l.x, z - l.z)) {
        const at = f + l.root.position.y;
        if (at > best && (l.model.hill || at <= y + STEP)) best = at;
      }
    }
    return best;
  };
  const over = (px: number, pz: number) => list.find(l => l.model?.deck && Math.hypot(px - l.x, pz - l.z) < l.spot.clear);
  world.deck = (px, pz) => { const l = over(px, pz); return l?.model!.deck!(px - l.x, pz - l.z) ?? null; };
  return {
    onHill: () => {},                                    // apareceu um monte: o que lá está em cima tem de subir
    list: list.map(({ spot, quest, x, z }) => ({ id: spot.id, quest, x, z })),
    // retângulos sem árvores
    clearings: list.flatMap(({ spot: { path, clear }, x, z }): [x0: number, z0: number, x1: number, z1: number][] => (path ?? [[0, 0]]).flatMap(([px, pz], i) => {
      // ao longo de um caminho, um por cada bocado de 3
      const [nx, nz] = path?.[i + 1] ?? [px, pz], n = Math.max(1, Math.ceil(Math.hypot(nx - px, nz - pz) / 3));
      return Array.from({ length: n }, (_, k): [number, number, number, number] => {
        const cx = x + px + ((nx - px) * k) / n, cz = z + pz + ((nz - pz) * k) / n;
        return [cx - clear, cz - clear, cx + clear, cz + clear];
      });
    })),
    // quantos km faltam até este desafio contar como encontrado (null se não estiver em sítio nenhum). Com vários sítios, vale o mais próximo
    distance(id: ChallengeId, px: number, pz: number) {
      const all = list.filter(l => l.quest === id).map(l => Math.max(0, away(l.spot, world.gap(l.x, px), pz - l.z) - l.spot.found));
      return all.length ? Math.min(...all) : null;
    },
    // o desafio por descobrir que está mesmo ali, se houver
    near: (px: number, pz: number) => list.find(l => l.quest && !l.spot.earned && l.model && l.since < 0 && (l.model.ready?.() ?? true) && away(l.spot, px - l.x, pz - l.z) < l.spot.found)?.quest ?? null,
    find(id: ChallengeId, px: number, pz: number) {
      const same = list.filter(l => l.quest === id), gap = (l: Landmark) => Math.hypot(px - l.x, pz - l.z);
      if (!same.length) return;
      const mark = same.reduce((a, b) => (gap(b) < gap(a) ? b : a));
      for (const l of same) l.since = l === mark ? 0 : Infinity;
      const { x, z } = mark.model?.star?.() ?? { x: 0, z: 0 };
      party = { mark, center: mark.root.position.add(v(x, mark.model?.look ?? 3, z)) };
    },
    rexNear(px: number, pz: number, reach: number): Mountable | null {
      for (const l of list) {
        const r = l.model?.pack && Math.hypot(px - l.x, pz - l.z) < 40 ? l.model.pack.nearest(px - l.x, pz - l.z, reach) : null;
        if (r) return { ...r, x: r.x + l.x, z: r.z + l.z };
      }
      return null;
    },
    lendRex(which: number | null) { lent = which; for (const l of list) l.model?.pack?.lend(lent); },
    setBean(stage: BeanStage, grow = false) { bean = stage; for (const l of list) l.model?.bean?.(stage, grow); },
    // para onde olha a câmara enquanto dura a festa da descoberta
    get showing() { return gaze ? gaze.center : party && party.mark.since < PARTY ? party.center : null; },
    get showingFrom() { return gaze ? gaze.far : (party && party.mark.since < PARTY && party.mark.model?.far) || 0; },
    // o ângulo de onde se vê melhor, se o marco pedir algum
    get showingSide() { return gaze ? gaze.side : null; },
    // não se atravessam, mas quem estiver lá dentro (de um jogo gravado, por exemplo) consegue sair
    // "y" é a altura de quem passa, para os marcos com vários andares
    blocks: (x0: number, z0: number, x1: number, z1: number, y?: number) => list.some(l => {
      if (!l.model || !reach(l, x1, z1)) return false;
      const from = level(x0, z0, y), h = from - l.root.position.y;
      if (l.model.solid(x1 - l.x, z1 - l.z, h) && !l.model.solid(x0 - l.x, z0 - l.z, h)) return true;
      if (!l.model.floors) return false;
      const to = level(x1, z1, from), here = l.model.floors(x0 - l.x, z0 - l.z), there = l.model.floors(x1 - l.x, z1 - l.z);
      // uma beira: nem se cai dela nem se trepa por ela
      if (here.length + there.length && Math.abs(to - from) > STEP + Math.hypot(x1 - x0, z1 - z0) * 1.6) return true;
      // por baixo de uma rampa só se passa onde se cabe de pé
      const low = (floors: number[], at: number) => floors.some(f => f + l.root.position.y > at + STEP && f + l.root.position.y < at + HEAD);
      return low(there, to) && !low(here, from);
    }),
    level,
    occupied: (px: number, pz: number) => list.some(l => away(l.spot, px - l.x, pz - l.z) < l.spot.clear),
    // aterra-se nos marcos que têm chão próprio, longe do que não se atravessa
    canLand(px: number, pz: number) {
      const l = over(px, pz);
      return !!l?.model!.ready?.() && [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].every(([i, j]) => {
        const x = px - l.x + i, z = pz - l.z + j;
        return l.model!.deck!(x, z) !== null && !l.model!.solid(x, z, ground(px, pz) - l.root.position.y);
      });
    },
    // o que um marco tem para dizer ao jogador, se houver alguma coisa
    news() {
      for (const l of list) { const n = l.root.isEnabled() ? l.model?.news?.() : null; if (n) return n; }
      return null;
    },
    animate(time: number, dt: number, px: number, pz: number, py = 0) {
      gaze = null;
      for (const l of list) {
        const on = Math.hypot(px - l.x, pz - l.z) < VIEW;
        if (on !== l.root.isEnabled()) l.root.setEnabled(on);
        if (!on) continue;
        if (!l.model) {
          // longe da Europa o relevo chega aos pedaços: só se assenta o marco quando já se conhece o chão dele
          const { x, z, spot: { clear, path = [[0, 0]] } } = l;
          if (!path.every(([a, b]) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([i, j]) => world.ready(x + a + i * clear, z + b + j * clear)))) continue;
          l.root.position.y = ground(x, z);
          l.model = l.spot.build(scene, l.root, mat, ground);
          l.model.pack?.lend(lent);
          l.model.bean?.(bean, false);
          if (l.model.hill) this.onHill();
        }
        if (l.since >= 0) l.since += dt;
        else if (!l.quest && away(l.spot, px - l.x, pz - l.z) < l.spot.found) l.since = 0;
        l.model.animate?.(time, dt, px - l.x, pz - l.z, l.since, py - l.root.position.y);
        const g = l.model.gaze?.();
        if (g) gaze = { ...g, center: l.root.position.add(v(g.x, g.y, g.z)) };
      }
    },
  };
}
