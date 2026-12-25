// A escola de magia de Brumalva, nas Terras Altas da Escócia: um castelo com telhados em forma de chapéu de feiticeiro,
// e feiticeiros a voar em vassouras à volta dele. É tudo inventado para este jogo: o nome, o castelo e os feiticeiros.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import { beam, floorOval, joint, v, type Ground, type Model } from "./landmark-parts";
import { limb } from "./world-landmarks";

const WALL = ["#efe3ee", "#e2d3e6", "#d6c5de"], EDGE = "#b79cc9", GOLD = "#f2c230", GLOW = "#ffe07a", DARK = "#3a2b4d", WOOD = "#7d5230";

// ---------- O castelo ----------
const RING = 10.5, KEEP = 2.9;       // distância das torres ao centro e raio da torre do meio
// as cinco torres da muralha, a começar pela do norte. A porta fica a sul, entre a terceira e a quarta
const TOWERS: { h: number; r: number; hat: string; lean: number }[] = [
  { h: 11, r: 1.9, hat: "#2a8f96", lean: 0.4 },
  { h: 8, r: 2.1, hat: "#c4567e", lean: 2.6 },
  { h: 6.2, r: 1.8, hat: "#5a4bb5", lean: 3.6 },
  { h: 7.6, r: 1.8, hat: "#e07b4c", lean: -0.6 },
  { h: 9.6, r: 2, hat: "#6d9a4a", lean: 0.5 },
];
const SPOTS = TOWERS.map((_, i) => { const a = Math.PI / 2 + (i * Math.PI * 2) / 5; return { x: Math.cos(a) * RING, z: Math.sin(a) * RING }; });
const GATE = 1.5;                    // meia largura da porta
const CAULDRON = { x: -5.6, z: -2.2 };

// Chapéu de feiticeiro: aba, fita dourada e um bico que se vai dobrando para o lado "lean"
function hat(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, r: number, h: number, hex: string, lean: number, sides = 10) {
  P.push(paint(place(cyl(s, r * 0.16, r * 2.5, r * 2.9, sides), x, y, z), hex));
  P.push(paint(place(cyl(s, r * 0.3, r * 2.02, r * 2.12, sides), x, y + r * 0.2, z), GOLD));
  const N = 5;
  const at = (i: number) => { const k = i / N, off = k ** 2.6 * h * 0.34; return v(x + Math.cos(lean) * off, y + r * 0.2 + h * (k - 0.13 * k ** 3), z + Math.sin(lean) * off); };
  // o bico é uma peça só, em anéis deitados, para não abrir fendas nas dobras
  const rings = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: sides + 1 }, (_, k) => {
    const a = (-k / sides) * Math.PI * 2, d = r * (1 - i / N) + 0.02;
    return at(i).add(v(Math.cos(a) * d, 0, Math.sin(a) * d));
  }));
  P.push(paint(B.MeshBuilder.CreateRibbon("p", { pathArray: rings }, s), hex));
  return at(N);
}
function star(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, r: number, hex = GOLD) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    P.push(paint(place(cyl(s, r, 0, r * 0.75, 4), x - Math.sin(a) * r * 0.5, y + Math.cos(a) * r * 0.5, z, 1, 1, 0.5, 0, 0, a), hex));
  }
}
// lua em quarto crescente, de pé, aberta para +x
function moon(s: B.Scene, P: B.Mesh[], x: number, y: number, z: number, r: number) {
  const N = 9, at = (i: number) => { const a = Math.PI * (0.3 + (1.4 * i) / N); return v(x + Math.cos(a) * r, y + Math.sin(a) * r, z); };
  const fat = (i: number) => r * 0.34 * Math.sin((Math.PI * i) / N) + 0.03;
  for (let i = 0; i < N; i++) limb(s, P, at(i), at(i + 1), fat(i), fat(i + 1), GOLD, 6);
}

// ---------- Os feiticeiros ----------
interface Look { robe: string; trim: string; skin: string; hair: string; beard: boolean }
interface Route { r: number; h: number; speed: number; from: number }     // "speed" negativo: anda para o outro lado
const WIZARDS: (Look & Route)[] = [
  { robe: "#6a3fa0", trim: GOLD, skin: "#f0c39c", hair: "#f4f1ea", beard: true, r: 16, h: 9, speed: 6.5, from: 0 },
  { robe: "#1f8a8c", trim: "#f4f1ea", skin: "#8d5a3a", hair: "#2a1d18", beard: false, r: 18, h: 12, speed: -7.5, from: 1.1 },
  { robe: "#d2603a", trim: "#ffe07a", skin: "#f3cda9", hair: "#b5532a", beard: true, r: 20.5, h: 7.5, speed: 7, from: 2.3 },
  { robe: "#3f7d3f", trim: GOLD, skin: "#c98f63", hair: "#8d8a99", beard: true, r: 17, h: 16, speed: 8.5, from: 3.4 },
  { robe: "#c23f78", trim: "#f4f1ea", skin: "#f0c39c", hair: "#e3b04b", beard: false, r: 22, h: 14, speed: -6.5, from: 4 },
  { robe: "#2f4a8f", trim: "#bfe3ee", skin: "#6b4228", hair: "#f4f1ea", beard: true, r: 15.5, h: 20, speed: -8, from: 5.2 },
  { robe: "#4a4458", trim: "#c4567e", skin: "#f3cda9", hair: "#4a2f1c", beard: false, r: 19, h: 18.5, speed: 7.5, from: 5.9 },
];
const SPARKS = 6;                    // estrelinhas que cada vassoura deixa para trás

// Montado na vassoura e virado para +z
function wizard(s: B.Scene, root: B.TransformNode, mat: B.Material, { robe, trim, skin, hair, beard }: Look) {
  const all = joint(s, root, 0, 0, 0), P: B.Mesh[] = [];
  P.push(beam(s, v(0, 0, -1.3), v(0, 0.12, 2), 0.13, WOOD));
  limb(s, P, v(0, 0, -1.2), v(0, -0.04, -2.6), 0.16, 0.46, "#d9a441", 7);
  limb(s, P, v(0, 0, -1.15), v(0, 0, -1.4), 0.2, 0.22, trim, 7);
  // túnica: a saia cai dos dois lados da vassoura, com as botas para trás
  P.push(paint(place(ico(s, 0.55), 0, 0.12, -0.15, 0.95, 0.75, 1.25), robe));
  limb(s, P, v(0, 0.15, -0.1), v(0, 1.25, 0.2), 0.52, 0.34, robe);
  limb(s, P, v(0, 0.36, -0.05), v(0, 0.5, 0), 0.53, 0.5, trim);
  for (const e of [-1, 1]) {
    limb(s, P, v(e * 0.3, 0.1, 0), v(e * 0.42, -0.65, -0.45), 0.3, 0.26, robe, 6);
    P.push(paint(place(box(s, 0.24, 0.22, 0.52), e * 0.43, -0.78, -0.42, 1, 1, 1, 0.35), DARK));
    limb(s, P, v(e * 0.36, 1.08, 0.2), v(e * 0.16, 0.42, 1), 0.17, 0.24, robe, 6);
    P.push(paint(place(ico(s, 0.14), e * 0.12, 0.26, 1.08), skin));
  }
  // cabeça e chapéu
  P.push(paint(place(ico(s, 0.38), 0, 1.6, 0.32, 1, 1.05, 1), skin), paint(place(ico(s, 0.4), 0, 1.6, 0.18, 1.06, 1.05, 0.9), hair));
  P.push(paint(place(ico(s, 0.09), 0, 1.56, 0.72), skin));
  for (const e of [-1, 1]) P.push(paint(place(ico(s, 0.055, 0), e * 0.15, 1.68, 0.66), "#2a1a14"));
  if (beard) limb(s, P, v(0, 1.42, 0.52), v(0, 0.75, 0.72), 0.27, 0.04, hair, 6);
  else for (const e of [-1, 1]) limb(s, P, v(e * 0.34, 1.6, 0.15), v(e * 0.42, 0.95, 0), 0.15, 0.06, hair, 5);
  hat(s, P, 0, 1.9, 0.24, 0.36, 1.15, robe, -Math.PI / 2, 8);
  merge("feiticeiro", P.splice(0), mat).parent = all;
  // a capa, presa aos ombros
  const cape = joint(s, all, 0, 1.22, -0.05);
  P.push(paint(place(cyl(s, 1.7, 0.6, 1.5, 6), 0, -0.1, -0.8, 1, 1, 0.12, 1.25), trim));
  merge("feiticeiroCapa", P, mat).parent = cape;
  return { all, cape };
}

export function magicSchool(s: B.Scene, root: B.TransformNode, mat: B.Material, ground: Ground): Model {
  const P: B.Mesh[] = [];
  const low = (x: number, z: number) => ground(root.position.x + x, root.position.z + z) - root.position.y;
  const done = (name: string, parent: B.TransformNode, m: B.Material = mat) => { merge(name, P.splice(0), m).parent = parent; };
  const base = Math.max(low(0, 0), ...SPOTS.map(p => low(p.x, p.z)));
  // o que brilha: janelas, estrelas e o que sai do caldeirão
  const glow = new B.StandardMaterial("escolaBrilho", s);
  glow.specularColor = B.Color3.Black(); glow.emissiveColor = new B.Color3(0.45, 0.4, 0.3);
  const G: B.Mesh[] = [];

  // torre redonda, que alarga no cimo, com janelas em arco e o telhado em chapéu
  const tower = (x: number, z: number, r: number, h: number, hex: string, lean: number, tone: number) => {
    const y0 = low(x, z) - 2, y1 = base + h;
    P.push(paint(place(cyl(s, y1 - y0, r * 1.7, r * 2.2, 10), x, (y0 + y1) / 2, z), WALL[tone % 3]));
    P.push(paint(place(cyl(s, 1.1, r * 2.3, r * 1.7, 10), x, y1 + 0.5, z), EDGE), paint(place(cyl(s, 1.9, r * 2.2, r * 2.2, 10), x, y1 + 2, z), WALL[(tone + 1) % 3]));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), n = Math.sin(a);
      G.push(paint(place(box(s, 0.1, 0.95, 0.55), x + c * r * 1.08, y1 + 1.95, z + n * r * 1.08, 1, 1, 1, 0, -a), GLOW));
    }
    for (let y = base + 2.4, i = tone; y < y1 - 0.8; y += 1.9, i++) {   // as da escada, em caracol
      const a = i * 1.25, k = (y - y0) / (y1 - y0), d = r * (1.1 - 0.25 * k);
      P.push(paint(place(box(s, 0.24, 1.15, 0.72), x + Math.cos(a) * d, y, z + Math.sin(a) * d, 1, 1, 1, 0, -a), EDGE));
      G.push(paint(place(box(s, 0.34, 0.8, 0.42), x + Math.cos(a) * d, y, z + Math.sin(a) * d, 1, 1, 1, 0, -a), GLOW));
    }
    return hat(s, P, x, y1 + 3, z, r * 1.12, r * 3, hex, lean);
  };
  TOWERS.forEach((t, i) => {
    const tip = tower(SPOTS[i].x, SPOTS[i].z, t.r, t.h, t.hat, t.lean, i);
    star(s, G, tip.x, tip.y + 0.1, tip.z, 0.55);
  });
  const tip = tower(0, 0, KEEP, 14, "#4b3a9c", 0.5, 1);

  // a muralha entre as torres, com arcos cegos; a do sul tem a porta
  const top = base + 3.6;
  const wall = (ax: number, az: number, bx: number, bz: number, tone: number) => {
    const len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(bz - az), bx - ax), y0 = Math.min(low(ax, az), low(bx, bz), low((ax + bx) / 2, (az + bz) / 2)) - 1.5;
    const put = (L: B.Mesh[], d: number, y: number, w: number, h: number, thick: number, hex: string) =>
      L.push(paint(place(box(s, w, h, thick), ax + ((bx - ax) * d) / len, y, az + ((bz - az) * d) / len, 1, 1, 1, 0, turn), hex));
    put(P, len / 2, (y0 + top) / 2, len, top - y0, 1, WALL[tone % 3]);
    put(P, len / 2, top, len, 0.3, 1.4, EDGE);
    // em vez de ameias, bolas e bicos
    for (let d = 0.6, i = 0; d < len; d += 1.1, i++) {
      const x = ax + ((bx - ax) * d) / len, z = az + ((bz - az) * d) / len;
      P.push(i % 2 ? paint(place(ico(s, 0.3), x, top + 0.4, z), GOLD) : paint(place(cyl(s, 0.9, 0, 0.6, 6), x, top + 0.6, z), EDGE));
    }
    for (let d = 2.9; d < len - 2.4; d += 2.2) { put(P, d, base + 1.9, 1, 1.5, 1.12, EDGE); put(G, d, base + 1.85, 0.66, 1.1, 1.2, GLOW); }
  };
  for (const i of [0, 1, 3, 4]) { const a = SPOTS[i], b = SPOTS[(i + 1) % 5]; wall(a.x, a.z, b.x, b.z, i); }
  const gz = SPOTS[2].z;
  for (const e of [-1, 1]) {
    wall(e * GATE, gz, SPOTS[e < 0 ? 2 : 3].x, gz, 2);
    P.push(paint(place(cyl(s, 9, 1.1, 1.4, 8), e * (GATE + 0.4), base + 0.8, gz), EDGE));
    hat(s, P, e * (GATE + 0.4), base + 5.4, gz, 0.62, 1.7, "#4b3a9c", e > 0 ? 0 : Math.PI, 8);
  }
  for (let i = 0; i < 8; i++) {      // o arco por cima da porta, com a lua e a estrela da escola
    const at = (k: number) => { const a = (Math.PI * k) / 8; return v(-Math.cos(a) * (GATE + 0.3), base + 3.6 + Math.sin(a) * 1.7, gz); };
    P.push(beam(s, at(i), at(i + 1), 0.55, i % 2 ? EDGE : WALL[0]));
  }
  moon(s, G, 0, base + 6.5, gz, 0.75); star(s, G, 0.35, base + 6.5, gz, 0.42);

  // pontes em arco da torre do meio às outras, por cima do pátio
  SPOTS.forEach((p, i) => {
    const N = 9, c = p.x / RING, n = p.z / RING, rise = Math.min(TOWERS[i].h, 7.2);
    const at = (k: number, dy: number) => { const d = KEEP * 0.8 + (RING - 1.6 - KEEP * 0.8) * (k / N); return v(c * d, base + 6.4 + (rise - 6.4) * (k / N) + Math.sin((Math.PI * k) / N) * 1.2 + dy, n * d); };
    for (let k = 0; k < N; k++) {
      P.push(beam(s, at(k, 0), at(k + 1, 0), 0.75, WALL[k % 2]));
      for (const e of [-1, 1]) {
        const side = v(-n * e * 0.45, 0, c * e * 0.45);
        P.push(beam(s, at(k, 0.75).add(side), at(k + 1, 0.75).add(side), 0.13, GOLD), beam(s, at(k, 0).add(side), at(k, 0.75).add(side), 0.12, EDGE));
      }
    }
  });
  // a porta da torre do meio
  const door = -KEEP * 1.07, dy = low(0, door - 0.6);
  P.push(paint(place(box(s, 1.9, 2.9, 0.5), 0, dy + 1.2, door), EDGE), paint(place(box(s, 1.4, 2.4, 0.6), 0, dy + 1, door), WOOD), paint(place(ico(s, 0.12, 0), 0.45, dy + 1.1, door - 0.34), GOLD));

  // caldeirão no pátio
  const cy = low(CAULDRON.x, CAULDRON.z);
  P.push(paint(place(ico(s, 1.05, 2), CAULDRON.x, cy + 1.05, CAULDRON.z, 1, 0.85, 1), DARK), paint(place(cyl(s, 0.25, 2, 1.9, 12), CAULDRON.x, cy + 1.75, CAULDRON.z), "#55466b"));
  for (let i = 0; i < 3; i++) P.push(beam(s, v(CAULDRON.x + Math.cos(i * 2.1) * 0.7, cy + 0.6, CAULDRON.z + Math.sin(i * 2.1) * 0.7), v(CAULDRON.x + Math.cos(i * 2.1) * 1.05, cy - 0.3, CAULDRON.z + Math.sin(i * 2.1) * 1.05), 0.2, DARK));
  G.push(paint(place(cyl(s, 0.1, 1.7, 1.7, 12), CAULDRON.x, cy + 1.86, CAULDRON.z), "#7be08a"));
  done("escolaMagia", root);
  merge("escolaLuzes", G.splice(0), glow).parent = root;
  floorOval(s, root, mat, (x, z) => ground(x, z) + 0.08, 9.4, 9.4, ["#a79ab8", "#9c8eae", "#b3a7c2"]);

  const bubbles = ["#7be08a", "#b58cf0", "#7be08a", "#f29ac4", "#b58cf0"].map((hex, i) => {
    P.push(paint(ico(s, 0.34), hex));
    const m = joint(s, root, CAULDRON.x, cy + 2, CAULDRON.z);
    done("escolaBolha", m, glow);
    return { m, from: i / 5 };
  });

  // no cimo, a lua e a estrela; à volta do chapéu, dois aros dourados que rodam
  const crown = joint(s, root, tip.x, tip.y + 1.5, tip.z);
  moon(s, P, 0, 0, 0, 1.4); star(s, P, 0.55, 0, 0, 0.75);
  done("escolaLua", crown, glow);
  const rings = [5.1, 4.4].map((r, i) => {
    const n = joint(s, root, 0, base + 20.5, 0);
    P.push(paint(B.MeshBuilder.CreateTorus("p", { diameter: r * 2, thickness: 0.2, tessellation: 30 }, s), GOLD));
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + i;
      P.push(paint(place(ico(s, 0.42, k), Math.cos(a) * r, 0, Math.sin(a) * r), ["#7fd6e8", "#f29ac4", "#c9b3ff"][k]));
    }
    done("escolaAro", n, glow);
    return n;
  });

  // rochedos a flutuar, com cristais
  const rocks = [{ x: 9.5, y: 18, z: 5.5, k: 1 }, { x: -9, y: 16, z: 6.5, k: 0.75 }].map(({ x, y, z, k }) => {
    const n = joint(s, root, x, base + y, z);
    P.push(paint(place(cyl(s, 2.4 * k, 3.4 * k, 0.4 * k, 7), 0, -1.3 * k, 0), "#8b7d96"), paint(place(cyl(s, 0.4 * k, 3.2 * k, 3.5 * k, 7), 0, 0, 0), "#6fae5a"));
    done("escolaRochedo", n);
    for (const [cx, cz, h, hex] of [[0, 0, 2.6, "#7fd6e8"], [0.8, 0.4, 1.6, "#c9b3ff"], [-0.7, 0.5, 1.3, "#f29ac4"]] as [number, number, number, string][]) {
      P.push(paint(place(cyl(s, h * k * 0.7, 0.7 * k, 0.5 * k, 6), cx * k, (0.2 + h * 0.35) * k, cz * k), hex), paint(place(cyl(s, h * k * 0.3, 0, 0.7 * k, 6), cx * k, (0.2 + h * 0.85) * k, cz * k), hex));
    }
    done("escolaCristais", n, glow);
    return { n, y: base + y };
  });

  // a estrelinha de que todas as outras são cópias
  star(s, P, 0, 0, 0, 0.3);
  const spark = merge("escolaFaisca", P.splice(0), glow);
  spark.parent = root; spark.setEnabled(false);
  const flyers = WIZARDS.map((w, i) => {
    // por cima dos montes que houver no caminho
    let hill = -Infinity;
    for (let k = 0; k < 24; k++) for (const d of [-1.5, 1.5]) hill = Math.max(hill, low(Math.cos((k * Math.PI) / 12) * (w.r + d), Math.sin((k * Math.PI) / 12) * (w.r + d)));
    const h = Math.max(base + w.h, hill + 4.5);
    const at = (t: number) => {
      const a = w.from + (t * w.speed) / w.r, r = w.r + Math.sin(a * 3 + i) * 1.4;
      return v(Math.cos(a) * r, h + Math.sin(a * 2 + i * 1.7) * 1.7, Math.sin(a) * r);
    };
    const trail = Array.from({ length: SPARKS }, (_, k) => { const m = spark.createInstance("escolaFaisca"); m.parent = root; m.isPickable = false; return { m, k }; });
    return { ...wizard(s, root, mat, w), w, at, trail, clock: 0 };
  });

  const wallNear = (x: number, z: number) => SPOTS.some((a, i) => {
    const b = SPOTS[(i + 1) % 5], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < 0.95 && !(i === 2 && Math.abs(x) < GATE - 0.35);
  });
  return {
    look: 12,
    solid: (x, z) => wallNear(x, z) || Math.hypot(x, z) < KEEP * 1.1 + 0.4 || Math.hypot(x - CAULDRON.x, z - CAULDRON.z) < 1.5
      || SPOTS.some((p, i) => Math.hypot(x - p.x, z - p.z) < TOWERS[i].r * 1.1 + 0.35),
    animate(time, dt, _px, _pz, since) {
      // ao ser descoberta a escola, aceleram e dão uma volta sobre si próprios, uns a seguir aos outros
      const party = since >= 0 && since < 6 ? Math.min(1, since * 2, 6 - since) : 0;
      flyers.forEach(({ all, cape, w, at, trail }, i) => {
        const f = flyers[i];
        f.clock += dt * (1 + party * 0.9);
        const p = at(f.clock), q = at(f.clock + 0.08), dx = q.x - p.x, dz = q.z - p.z;
        const t = party ? since - 0.8 - i * 0.35 : ((time + i * 4.7) % 33) - 30;
        const spin = t > 0 && t < 1.4 ? (1 - Math.cos((t / 1.4) * Math.PI)) * Math.PI : 0;
        all.position.copyFrom(p);
        all.rotation.set(-Math.atan2(q.y - p.y, Math.hypot(dx, dz)), Math.atan2(dx, dz), Math.sign(w.speed) * (0.32 + spin));
        cape.rotation.x = Math.sin(time * 9 + i) * 0.14 + 0.06;
        for (const { m, k } of trail) {
          const age = (k + ((time * 5) % 1)) / SPARKS;
          m.position.copyFrom(at(f.clock - 0.4 - age * 1.1));
          m.position.y -= age * 0.7;
          m.rotation.y = time * 4 + k;
          m.scaling.setAll((1 - age) * (1 + party * 0.8) + 0.01);
        }
      });
      crown.rotation.y = time * 0.6;
      rings.forEach((n, i) => { n.rotation.set(0.35 * (i ? -1 : 1), time * (i ? -0.5 : 0.35), 0.15); });
      rocks.forEach(({ n, y }, i) => { n.position.y = y + Math.sin(time * 0.8 + i * 2) * 0.5; n.rotation.y = time * 0.1 * (i ? -1 : 1); });
      for (const { m, from } of bubbles) {
        const k = (time * 0.35 + from) % 1;
        m.position.set(CAULDRON.x + Math.sin(k * 7 + from * 9) * 0.45, cy + 1.9 + k * 3.2, CAULDRON.z + Math.cos(k * 6 + from * 5) * 0.4);
        m.scaling.setAll(Math.sin(k * Math.PI) + 0.01);
      }
    },
  };
}
