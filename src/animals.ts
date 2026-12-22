// Animais: as espécies, os modelos low poly e as manadas que andam pelo mapa.
// Ligam-se e desligam-se em features.ts.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { Region, type Zone } from "./europe";
import { Island } from "./islands";
import { rng } from "./noise";
import type { Terrain, World } from "./terrain";

export type SpeciesId = "cavalo" | "boi" | "vaca" | "burro" | "ovelha" | "porco" | "veado" | "rena" | "camelo";

// Os que puxam a carroça, cada um com o seu jeito
export interface Pull {
  speed: number;                                // vezes a velocidade a pé
  climbs?: boolean;                             // não abranda nas subidas
  load?: { madeira: number; pedra: number };    // material a mais por cada árvore ou rocha
  what: string;
}
interface Species {
  name: string;
  size: number;                                 // escala geral
  body: [number, number, number];               // largura, altura e comprimento do tronco
  leg: number; legW: number;                    // comprimento e grossura das patas
  neck: number; lean: number;                   // comprimento do pescoço e inclinação para a frente
  head: [number, number, number];               // largura, altura e comprimento da cabeça
  coat: string; limbs: string; muzzle: string; dark: string;
  ears: number;
  extra?: "crina" | "chifres" | "la" | "hastes" | "bossas";
  herd: [number, number];                       // quantos andam juntos
  fem?: boolean;                                // "a vaca", e não "o vaca"
  spots?: string;                               // cor das malhas
  shy?: boolean;                                // foge do jogador
  pull?: Pull;
  ride?: number;                                // pode montar-se: vezes a velocidade a pé
  gives?: { food: number; what: string };       // pode domar-se; dentro de uma cerca, comida por minuto
}
export const SPECIES: Record<SpeciesId, Species> = {
  cavalo: {
    name: "Cavalo", size: 1, body: [0.72, 0.78, 1.75], leg: 0.98, legW: 0.2, neck: 0.85, lean: 0.62, head: [0.3, 0.34, 0.72],
    coat: "#9a5a30", limbs: "#7d4626", muzzle: "#6b3c22", dark: "#2c1c16", ears: 0.2, extra: "crina", herd: [2, 4],
    pull: { speed: 2.6, what: "é o mais rápido" }, ride: 3.2, gives: { food: 3, what: "leite de égua" },
  },
  boi: {
    name: "Boi", size: 1, body: [0.95, 0.95, 1.9], leg: 0.72, legW: 0.25, neck: 0.45, lean: 1.05, head: [0.44, 0.44, 0.66],
    coat: "#c08a4e", limbs: "#a87440", muzzle: "#ead9bd", dark: "#4a3020", ears: 0.18, extra: "chifres", herd: [2, 5],
    pull: { speed: 1.7, load: { madeira: 2, pedra: 1 }, what: "carrega mais: ganhas mais madeira e pedra" }, gives: { food: 3, what: "legumes da terra que lavra" },
  },
  vaca: {
    name: "Vaca", fem: true, size: 0.96, body: [0.95, 0.95, 1.85], leg: 0.72, legW: 0.23, neck: 0.45, lean: 1.05, head: [0.42, 0.42, 0.66],
    coat: "#f4efe6", limbs: "#e4dccf", muzzle: "#e8b4a4", dark: "#2f2a2a", spots: "#2f2a2a", ears: 0.18, extra: "chifres", herd: [2, 5],
    gives: { food: 6, what: "leite" },
  },
  burro: {
    name: "Burro", size: 0.84, body: [0.68, 0.74, 1.5], leg: 0.82, legW: 0.19, neck: 0.68, lean: 0.75, head: [0.32, 0.36, 0.7],
    coat: "#8b8179", limbs: "#7b726b", muzzle: "#eee6da", dark: "#3b332f", ears: 0.44, extra: "crina", herd: [1, 3],
    pull: { speed: 2, climbs: true, what: "sobe as serras sem abrandar" }, gives: { food: 3, what: "leite de burra" },
  },
  ovelha: {
    name: "Ovelha", fem: true, size: 0.72, body: [0.85, 0.85, 1.3], leg: 0.5, legW: 0.15, neck: 0.3, lean: 0.9, head: [0.3, 0.34, 0.5],
    coat: "#f1ece0", limbs: "#4a423d", muzzle: "#4a423d", dark: "#2a2422", ears: 0.18, extra: "la", herd: [3, 6],
    gives: { food: 4, what: "leite e queijo" },
  },
  porco: {
    name: "Porco preto", size: 0.68, body: [0.8, 0.78, 1.45], leg: 0.4, legW: 0.18, neck: 0.2, lean: 1.4, head: [0.44, 0.42, 0.6],
    coat: "#4d4240", limbs: "#3d3432", muzzle: "#8c6f68", dark: "#1f1918", ears: 0.24, herd: [2, 5],
    gives: { food: 4, what: "cogumelos que descobre" },
  },
  veado: {
    name: "Veado", size: 0.92, body: [0.58, 0.64, 1.4], leg: 1, legW: 0.14, neck: 0.72, lean: 0.5, head: [0.27, 0.3, 0.55],
    coat: "#a8683a", limbs: "#8a5430", muzzle: "#e6d3b6", dark: "#3a2a20", ears: 0.24, extra: "hastes", herd: [1, 3], shy: true,
  },
  rena: {
    name: "Rena", fem: true, size: 0.92, body: [0.68, 0.72, 1.5], leg: 0.86, legW: 0.17, neck: 0.6, lean: 0.85, head: [0.3, 0.32, 0.6],
    coat: "#8f7a68", limbs: "#6c5a4c", muzzle: "#f0ebe2", dark: "#3b2f28", ears: 0.18, extra: "hastes", herd: [3, 5], shy: true,
  },
  camelo: {
    name: "Camelo", size: 1.02, body: [0.78, 0.8, 1.7], leg: 1.15, legW: 0.19, neck: 1.05, lean: 0.75, head: [0.28, 0.32, 0.6],
    coat: "#cfa565", limbs: "#b98f52", muzzle: "#dfc08a", dark: "#5f4526", ears: 0.13, extra: "bossas", herd: [2, 4],
    gives: { food: 4, what: "leite de camela" },
  },
};

// "o cavalo", "a vaca"
export const theSpecies = (id: SpeciesId) => `${SPECIES[id].fem ? "a" : "o"} ${SPECIES[id].name.toLowerCase()}`;

// ---------- Modelos ----------
// Cada espécie tem três moldes (tronco, cabeça e pata); os animais são instâncias deles, baratas de desenhar.
interface Mould { body: B.Mesh; head: B.Mesh; leg: B.Mesh; harness: B.Mesh }

function buildMould(s: B.Scene, id: SpeciesId, mat: B.Material): Mould {
  const d = SPECIES[id];
  const [w, h, l] = d.body;
  const mid = d.leg + h * 0.42;                 // altura do meio do tronco
  const body: B.Mesh[] = [
    paint(place(ico(s, 0.5), 0, mid, 0, w, h, l), d.coat),
    paint(place(ico(s, 0.5), 0, mid + h * 0.04, l * 0.24, w * 0.98, h * 0.98, l * 0.52), d.coat),   // peito
    paint(place(ico(s, 0.5), 0, mid + h * 0.03, -l * 0.25, w, h * 0.96, l * 0.5), d.coat),          // garupa
  ];
  if (d.extra === "la") {
    // tufos de lã à volta do tronco
    for (let i = 0; i < 12; i++) {
      const a = (i % 6) / 6 * Math.PI * 2, side = i < 6 ? -1 : 1;
      body.push(paint(place(ico(s, 0.24), Math.cos(a) * w * 0.36, mid + Math.sin(a) * h * 0.34, side * l * 0.25), i % 2 ? d.coat : "#e4decf"));
    }
  }
  // malhas: manchas achatadas, encostadas ao tronco
  if (d.spots) for (const [x, y, z, r] of [[1, 0.1, 0.3, 0.5], [1, 0.05, -0.28, 0.62], [-1, 0.12, 0.02, 0.6], [-1, 0, -0.36, 0.44], [-1, 0.05, 0.38, 0.4]]) {
    body.push(paint(place(ico(s, 0.5), x * w * 0.36, mid + y * h, z * l, w * 0.36, r, r * 1.2), d.spots));
  }
  if (d.extra === "bossas") for (const z of [-0.36, 0.28]) body.push(paint(place(cyl(s, 0.5, 0.12, 0.6), 0, mid + h * 0.62, z), d.limbs));
  // cauda
  const longTail = d.extra === "crina" || d.extra === "chifres";
  const tl = longTail ? d.leg * 0.75 : 0.22;
  body.push(paint(place(cyl(s, tl, id === "cavalo" ? 0.14 : 0.07, id === "cavalo" ? 0.2 : 0.09, 5), 0, mid + h * 0.22 - tl * 0.4, -l * (longTail ? 0.52 : 0.47), 1, 1, 1, 0.25), id === "cavalo" ? d.dark : d.limbs));
  if (longTail && id !== "cavalo") body.push(paint(place(ico(s, 0.1, 0), 0, mid + h * 0.2 - tl * 0.9, -l * 0.52 - tl * 0.12, 1, 1.6, 1), d.dark));

  // cabeça e pescoço, com o eixo na base do pescoço
  const up = Math.cos(d.lean), fw = Math.sin(d.lean);
  const [hw, hh, hl] = d.head;
  const ny = up * d.neck, nz = fw * d.neck;
  const head: B.Mesh[] = [
    paint(place(cyl(s, d.neck + 0.25, hw * 1.05, h * 0.62), 0, ny / 2, nz / 2, 0.8, 1, 1, d.lean), d.coat),
    paint(place(ico(s, 0.5), 0, ny + hh * 0.15, nz + hl * 0.1, hw * 1.1, hh * 1.15, hl * 0.75), d.extra === "la" ? d.limbs : d.coat),
    paint(place(cyl(s, hl * 0.62, hw * 0.72, hw * 1.05), 0, ny - hh * 0.05, nz + hl * 0.48, 1, 1, hh / hw * 0.85, Math.PI / 2 + 0.28), d.extra === "la" ? d.limbs : d.coat),
    paint(place(ico(s, 0.5), 0, ny - hh * 0.2, nz + hl * 0.78, hw * 0.82, hh * 0.68, hl * 0.32), d.muzzle),
  ];
  const top = ny + hh * 0.55;
  for (const x of [-1, 1]) {
    head.push(paint(place(ico(s, 0.05, 1), x * hw * 0.5, ny + hh * 0.26, nz + hl * 0.28), "#1a1412"));
    head.push(paint(place(ico(s, 0.022, 0), x * hw * 0.62, ny + hh * 0.34, nz + hl * 0.33), "#ffffff"));
    const flop = d.extra === "chifres" || d.extra === "la" || id === "porco";
    head.push(paint(place(cyl(s, d.ears, 0.05, 0.1 + d.ears * 0.22, 4), x * (hw * 0.36 + (flop ? d.ears * 0.45 : 0.02)), top + (flop ? -hh * 0.12 : d.ears * 0.38), nz - hl * 0.05,
      1, 1, 0.55, 0, 0, x * (flop ? -1.7 : -0.2)), d.limbs));
    if (d.extra === "chifres") {
      head.push(paint(place(cyl(s, 0.36, 0.09, 0.13, 5), x * 0.3, top + 0.03, nz, 1, 1, 1, 0, 0, x * -1.25), "#efe6d0"));
      head.push(paint(place(cyl(s, 0.32, 0, 0.09, 5), x * 0.5, top + 0.2, nz + 0.04, 1, 1, 1, 0.25, 0, x * -0.25), "#d8cbae"));
    }
    if (d.extra === "hastes") {
      head.push(paint(place(cyl(s, 0.62, 0.05, 0.07, 4), x * 0.2, top + 0.27, nz - 0.1, 1, 1, 1, -0.25, 0, x * -0.42), "#cdb893"));
      for (const [y, z, r] of [[0.22, 0.05, 0.9], [0.42, 0.02, 0.8]]) head.push(paint(place(cyl(s, 0.32, 0, 0.06, 4), x * (0.12 + y * 0.42), top + y + 0.08, nz + z, 1, 1, 1, r, 0, x * -0.3), "#cdb893"));
    }
  }
  if (d.extra === "crina") {
    const n = 5;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.7) / n;
      head.push(paint(place(box(s, 0.09, d.neck / n + 0.09, 0.2), 0, ny * k + fw * h * 0.24 * (1.1 - k * 0.45), nz * k - up * h * 0.24 * (1.1 - k * 0.45), 1, 1, 1, d.lean), d.dark));
    }
    head.push(paint(place(ico(s, 0.1, 0), 0, top - 0.02, nz + hl * 0.12, 0.8, 0.8, 1.5), d.dark));
  }

  const leg = [
    paint(place(cyl(s, d.leg * 0.62, d.legW * 0.8, d.legW * 1.35, 5), 0, -d.leg * 0.22, 0, 1, 1, 1, Math.PI), d.limbs),
    paint(place(cyl(s, d.leg * 0.6, d.legW * 0.85, d.legW * 0.75, 5), 0, -d.leg * 0.66, 0), d.limbs),
    paint(place(cyl(s, 0.12, d.legW * 0.95, d.legW * 1.15, 5), 0, -d.leg + 0.06, 0.02), d.dark),
  ];
  // arreios vermelhos, para se ver qual é o animal do jogador
  const strap = (z: number, sw: number, sh: number) => paint(place(cyl(s, 0.13, 1, 1, 8), 0, mid + h * 0.03, z, w * sw, 1, h * sh, Math.PI / 2), "#c8372d");
  const harness = [strap(l * 0.2, 1.05, 1.06), strap(-l * 0.12, 1.05, 1.04)];

  const done = (name: string, parts: B.Mesh[]) => {
    const m = merge(`${id}_${name}`, parts, mat);
    m.isVisible = false;                        // o molde não se vê, só as instâncias
    return m;
  };
  return { body: done("tronco", body), head: done("cabeca", head), leg: done("pata", leg), harness: done("arreios", harness) };
}

export interface Animal {
  readonly id: SpeciesId;
  readonly root: B.TransformNode;
  // moving: 0 parado, 1 a passo, 2 a correr; graze: 0 cabeça levantada, 1 a pastar
  animate(walkT: number, moving: number, graze: number, time: number): void;
  setHarness(on: boolean): void;
  dispose(): void;
}
export class AnimalModels {
  private readonly moulds = new Map<SpeciesId, Mould>();
  private readonly mat: B.StandardMaterial;
  constructor(private readonly scene: B.Scene) {
    this.mat = new B.StandardMaterial("animais", scene);
    this.mat.specularColor = B.Color3.Black();
  }
  create(id: SpeciesId): Animal {
    let mould = this.moulds.get(id);
    if (!mould) this.moulds.set(id, mould = buildMould(this.scene, id, this.mat));
    const d = SPECIES[id], [w, h, l] = d.body;
    const root = new B.TransformNode(id, this.scene);
    root.scaling.setAll(d.size);
    const add = (m: B.Mesh, x = 0, y = 0, z = 0) => {
      const i = m.createInstance(m.name);
      i.parent = root; i.position.set(x, y, z); i.isPickable = false;
      return i;
    };
    add(mould.body);
    const head = add(mould.head, 0, d.leg + h * 0.6, l * 0.36);
    // diagonais juntas, como a trote
    const legs = [[-1, 1], [1, -1], [1, 1], [-1, -1]].map(([x, z]) => add(mould!.leg, x * w * 0.27, d.leg, z * l * 0.33));
    const harness = add(mould.harness);
    harness.setEnabled(false);
    // até onde a cabeça desce para chegar à erva
    const down = Math.min(1.5, 2.35 - d.lean);
    return {
      id, root,
      animate(walkT, moving, graze, time) {
        const swing = Math.sin(walkT) * Math.min(0.75, 0.4 * moving);
        legs.forEach((g, i) => { g.rotation.x = i < 2 ? swing : -swing; });
        head.rotation.x = graze * (down + Math.sin(time * 3) * 0.05) + Math.sin(walkT * 2) * 0.05 * Math.min(1, moving);
        head.rotation.y = (1 - graze) * (1 - Math.min(1, moving)) * Math.sin(time * 0.7) * 0.2;
      },
      setHarness(on) { harness.setEnabled(on); },
      dispose() { root.dispose(); },
    };
  }
}

// ---------- O chão, visto pelos animais ----------
export interface Footing {
  height(x: number, z: number): number;
  // pode-se ir de um ponto ao outro? (em terra e sem paredes pelo meio)
  free(x0: number, z0: number, x1: number, z1: number): boolean;
}
export const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

// Assenta um animal no terreno, inclinado com a encosta
export function stand(root: B.TransformNode, foot: Footing, x: number, z: number, heading: number, reach: number) {
  const sx = Math.sin(heading) * reach, sz = Math.cos(heading) * reach;
  const a = foot.height(x + sx, z + sz), b = foot.height(x - sx, z - sz);
  root.position.set(x, Math.max((a + b) / 2, foot.height(x, z)) - 0.03, z);
  root.rotation.set(-Math.atan2(a - b, reach * 2), heading, 0);
}

// ---------- Onde vive cada um ----------
type Mix = [SpeciesId, number][];
const ZONES: Record<Zone, Mix> = {
  temperado: [["cavalo", 3], ["vaca", 3], ["boi", 2], ["ovelha", 2], ["burro", 1], ["veado", 2]],
  mediterraneo: [["burro", 3], ["cavalo", 2], ["vaca", 2], ["boi", 1], ["ovelha", 2], ["porco", 1]],
  boreal: [["veado", 3], ["rena", 2], ["cavalo", 2], ["vaca", 1], ["boi", 1]],
  artico: [["rena", 5], ["ovelha", 2], ["cavalo", 2]],
  estepe: [["cavalo", 4], ["boi", 2], ["ovelha", 2]],
  deserto: [["camelo", 5], ["burro", 2]],
  tropical: [["porco", 3], ["vaca", 1], ["boi", 2], ["veado", 2], ["burro", 1]],
  savana: [["vaca", 1], ["boi", 2], ["cavalo", 2], ["veado", 3], ["burro", 1], ["camelo", 1]],
  gelo: [["rena", 1]],
};
const AMERICA: Mix = [["cavalo", 4], ["burro", 3], ["vaca", 2], ["boi", 2], ["veado", 1]];
function mixAt(t: Terrain, c: number, r: number): Mix {
  if (t instanceof Region) {
    const zone = t.zone(c, r), { lat, lon } = t.latLon(t.x(c), t.z(r));
    if (zone === "gelo" && lat < 0) return [];                                            // na Antártida não há renas
    if (lon < -30 && (zone === "deserto" || zone === "savana")) return AMERICA;           // nem camelos na América
    return ZONES[zone];
  }
  if (t instanceof Island) {
    const zone = t.zoneAt(t.m(c, r));
    if (t.info.herds) return t.info.herds;
    if (zone) return ZONES[zone];
  }
  if (t.flora === "ilha") return [["vaca", 4], ["boi", 2], ["cavalo", 1], ["burro", 1]];              // Açores: vacas por todo o lado
  const { lat, lon } = t.latLon(t.x(c), t.z(r));
  if (lat > 41 && lon > -7.4) return [["burro", 4], ["vaca", 1], ["boi", 2], ["ovelha", 2], ["veado", 2], ["cavalo", 1]];  // Trás-os-Montes
  if (lat > 40.3) return [["vaca", 3], ["boi", 2], ["cavalo", 2], ["ovelha", 2], ["burro", 1], ["veado", 2]];
  if (lat > 38.8) return [["cavalo", 4], ["vaca", 2], ["boi", 1], ["ovelha", 2], ["burro", 1], ["veado", 1]];
  return [["porco", 3], ["cavalo", 2], ["vaca", 2], ["boi", 1], ["burro", 2], ["ovelha", 2]];         // Alentejo e Algarve
}

// ---------- Manadas ----------
const BLOCK = 10;        // células por bloco: em cada um há, no máximo, uma manada
const CHANCE = 0.65;
const VIEW = 65;         // km a que as manadas aparecem
const FORGET = 85;       // km a que são deitadas fora
const MAX_SLOPE = 1.1;   // quanto o chão pode subir por cada unidade andada
const MAX_ALT = 1500;    // metros: mais acima só há rocha

export interface Beast {
  a: Animal; x: number; z: number; heading: number;
  homeX: number; homeZ: number;
  toX: number; toZ: number;
  wait: number;            // segundos até voltar a andar
  walkT: number; pace: number; graze: number;
  key: string;             // bloco e número dentro da manada
}

export class Herds {
  private readonly live = new Map<string, { x: number; z: number; beasts: Beast[] }>();
  private readonly gone = new Set<string>();     // os que o jogador levou desta vez
  private freed = 0;                             // quantos o jogador soltou
  private lastX = 1e9; private lastZ = 1e9;
  constructor(private readonly world: World, private readonly models: AnimalModels, private readonly foot: Footing,
    private readonly avoid: { x: number; z: number; r: number }) {}

  // Não sobem paredes de rocha: só andam onde a encosta deixa
  private free(x0: number, z0: number, x1: number, z1: number) {
    const h = this.foot.height;
    return this.foot.free(x0, z0, x1, z1)
      && Math.hypot(h(x1 + 0.8, z1) - h(x1 - 0.8, z1), h(x1, z1 + 0.8) - h(x1, z1 - 0.8)) < 1.6 * MAX_SLOPE;
  }

  private spawn(t: Terrain, c0: number, r0: number, key: string): Beast[] {
    let h = 7;
    for (const ch of key) h = Math.imul(h, 31) + ch.charCodeAt(0) | 0;
    const rand = rng(h);
    if (rand() > CHANCE) return [];
    const c = c0 + rand() * BLOCK, r = r0 + rand() * BLOCK, x = t.x(c), z = t.z(r);
    if (this.world.patchAt(x, z) !== t || !this.world.isLand(x, z)) return [];
    const alt = this.world.metersAt(x, z);
    if (alt < 10 || alt > MAX_ALT) return [];
    if (Math.hypot(x - this.avoid.x, z - this.avoid.z) < this.avoid.r) return [];
    const ci = Math.min(t.lastCol, Math.floor(c)), ri = Math.min(t.h - 1, Math.floor(r));
    const mix = mixAt(t, ci, ri);
    if (!mix.length) return [];
    let pick = rand() * mix.reduce((n, [, k]) => n + k, 0);
    const id = mix.find(([, k]) => (pick -= k) <= 0)?.[0] ?? mix[0][0];
    // na neve só ficam as renas
    if (id !== "rena" && t instanceof Region && alt > t.snowLine(ci, ri)) return [];
    const [min, max] = SPECIES[id].herd;
    const n = min + Math.floor(rand() * (max - min + 1));
    const out: Beast[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(), d = n > 1 ? 1.8 + rand() * 2.4 : 0;
      const bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, heading = rand() * Math.PI * 2;
      if (this.gone.has(`${key}#${i}`) || !this.free(x, z, bx, bz)) continue;
      out.push(this.beast(this.models.create(id), bx, bz, heading, `${key}#${i}`));
    }
    return out;
  }
  private beast(a: Animal, x: number, z: number, heading: number, key: string): Beast {
    const b: Beast = { a, x, z, heading, homeX: x, homeZ: z, toX: x, toZ: z, wait: Math.random() * 6, walkT: 0, pace: 0, graze: 0, key };
    stand(a.root, this.foot, x, z, heading, 0.6);
    return b;
  }

  update(px: number, pz: number, dt: number, time: number) {
    if (Math.hypot(px - this.lastX, pz - this.lastZ) > 4) {
      this.lastX = px; this.lastZ = pz;
      for (const [key, g] of this.live) {
        if (Math.hypot(g.x - px, g.z - pz) < FORGET) continue;
        g.beasts.forEach(b => b.a.dispose());
        this.live.delete(key);
      }
      for (const t of this.world.all) t.blocksNear(px, pz, VIEW, BLOCK, (c0, r0, x, z) => {
        if (!t.ready(c0, r0, BLOCK)) return;
        const key = `${t.id}${r0}_${t.wrap(c0)}`;
        if (!this.live.has(key)) this.live.set(key, { x, z, beasts: this.spawn(t, c0, r0, key) });
      });
    }
    for (const g of this.live.values()) for (const b of g.beasts) this.step(b, px, pz, dt, time);
  }

  // Um animal: pasta, dá uns passos à volta do seu sítio; os mansos param a olhar, os outros fogem
  private step(b: Beast, px: number, pz: number, dt: number, time: number) {
    const d = SPECIES[b.a.id], far = Math.hypot(px - b.x, pz - b.z);
    let speed = 0, want = b.heading;
    if (d.shy && far < 10) {
      const away = Math.atan2(b.x - px, b.z - pz);
      // se for dar ao mar ou a uma parede, tenta desviar-se
      want = [0, 0.8, -0.8, 1.6, -1.6].map(o => away + o).find(w => this.free(b.x, b.z, b.x + Math.sin(w) * 2, b.z + Math.cos(w) * 2)) ?? away;
      speed = 11; b.wait = 1;
      b.homeX = b.toX = b.x; b.homeZ = b.toZ = b.z;
    } else if (!d.shy && far < 1.7) {
      // o jogador está em cima dele: afasta-se um passo
      want = Math.atan2(b.x - px, b.z - pz);
      speed = 2; b.wait = 1;
      b.toX = b.x; b.toZ = b.z;
    } else if (!d.shy && far < 5) {
      want = Math.atan2(px - b.x, pz - b.z);
      b.wait = Math.max(b.wait, 1);
      b.toX = b.x; b.toZ = b.z;
    } else if (b.wait > 0) {
      b.wait -= dt;
      if (b.wait <= 0) {
        const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 5;
        b.toX = b.homeX + Math.cos(a) * r; b.toZ = b.homeZ + Math.sin(a) * r;
      }
    } else if (Math.hypot(b.toX - b.x, b.toZ - b.z) > 0.3) {
      want = Math.atan2(b.toX - b.x, b.toZ - b.z);
      speed = 1.3;
    } else b.wait = 3 + Math.random() * 7;

    b.heading = turn(b.heading, want, dt * (speed > 2 ? 8 : 3));
    if (speed) {
      const nx = b.x + Math.sin(b.heading) * speed * dt, nz = b.z + Math.cos(b.heading) * speed * dt;
      if (this.free(b.x, b.z, nx, nz)) { b.x = nx; b.z = nz; b.walkT += dt * (speed > 2 ? 14 : 5); }
      else { speed = 0; b.wait = 1; b.toX = b.x; b.toZ = b.z; }
    }
    b.pace += ((speed > 2 ? 2 : speed ? 1 : 0) - b.pace) * Math.min(1, dt * 6);
    const eating = !speed && far > 5 && b.wait > 0.8;
    b.graze += ((eating ? 1 : 0) - b.graze) * Math.min(1, dt * 2.5);
    if (speed || b.pace > 0.02 || far < 5.5) stand(b.a.root, this.foot, b.x, b.z, b.heading, 0.6);
    b.a.animate(b.walkT, b.pace, b.graze, time + b.homeX);
  }

  // o animal que se pode domar mais perto do jogador
  nearestTame(x: number, z: number, reach: number): Beast | null {
    let best: Beast | null = null, bd = reach;
    for (const g of this.live.values()) for (const b of g.beasts) {
      const d = Math.hypot(b.x - x, b.z - z);
      if (d < bd && SPECIES[b.a.id].gives) { bd = d; best = b; }
    }
    return best;
  }
  // sai da manada: passa a ser do jogador
  take(b: Beast) {
    this.gone.add(b.key);
    for (const g of this.live.values()) {
      const i = g.beasts.indexOf(b);
      if (i >= 0) g.beasts.splice(i, 1);
    }
  }
  // volta a ser livre, no sítio onde está
  release(a: Animal, x: number, z: number, heading: number) {
    a.setHarness(false);
    const key = `solto${this.freed++}`;
    this.live.set(key, { x, z, beasts: [this.beast(a, x, z, heading, `${key}#0`)] });
  }
}
