// Personagens low poly feitas só com formas simples (sem modelos 3D externos).
// Cada personagem é descrita por uma ficha (CharacterDef): proporções, cabelo e cores.
import * as B from "@babylonjs/core";
import type { Pose } from "./aura-moves";
import type { Face, Part } from "./head";

export interface CharacterDef {
  id: string;                         // fica nos jogos gravados: não mudar
  label: string;                      // o tema, por baixo do boneco no ecrã de escolha e nas Opções
  size: number;                       // altura relativa (1 = o mais alto)
  skin: string;
  hair: string;
  hairStyle: "espetado" | "farto" | "trancas" | "rabo";
  headband?: string;
  smile: "fechado" | "aberto";
  shirt: string;                      // cor principal da camisola
  shirtPanel?: string;                // faixa larga ao centro, à frente
  shirtStripe?: string;               // filetes de cada lado da faixa
  collar: string;
  sleeve: string;                     // manga curta
  undersleeve?: string;               // manga comprida por baixo (braço todo)
  shorts: string;
  socks: string;
  sockBand?: string;
  sockHigh: boolean;
  shoe: string;
  shoeAccent: string;
  shoeSole: string;
  // o que só alguns têm
  lashes?: boolean;                   // pestanas
  hat?: { color: string; band: string };   // chapéu de palha
  trousers?: string;                  // calças compridas, em vez de pernas à mostra e meias
  bib?: string;                       // peitilho e alças das jardineiras
  scarf?: string;
  backpack?: string;
}

// Os bonecos, pela ordem do menu rotativo. São todos inventados: não pôr aqui parecenças com personagens conhecidas.
// Um boneco novo vai para o fim da lista.
export const CHARACTERS: CharacterDef[] = [
  {
    id: "azul", label: "Futebol", size: 0.86,
    skin: "#e0a77a", hair: "#3b2418", hairStyle: "espetado", smile: "fechado",
    shirt: "#22389a", shirtPanel: "#d6263a", shirtStripe: "#f4f4f4", collar: "#1a2a78", sleeve: "#22389a",
    shorts: "#23232b", socks: "#f2f2f0", sockBand: "#f2c230", sockHigh: false,
    shoe: "#f1f1f4", shoeAccent: "#3550c8", shoeSole: "#e7e7ea",
  },
  {
    id: "roxo", label: "Basquete", size: 1,
    skin: "#e6ad84", hair: "#3a2417", hairStyle: "farto", headband: "#eeeeee", smile: "aberto",
    shirt: "#1d1b22", collar: "#5b2a91", sleeve: "#1d1b22", undersleeve: "#5b2a91",
    shorts: "#2f9a8c", socks: "#151418", sockHigh: true,
    shoe: "#f2f0f2", shoeAccent: "#e889a8", shoeSole: "#3b4ea8",
  },
  {
    id: "quinta", label: "Quinta", size: 0.8, lashes: true,
    skin: "#b97a4e", hair: "#2a1a16", hairStyle: "trancas", smile: "aberto",
    shirt: "#f0b43c", collar: "#d9952a", sleeve: "#f0b43c",
    shorts: "#3f7f78", trousers: "#3f7f78", bib: "#3f7f78", socks: "#f2f2f0", sockHigh: false,
    shoe: "#8a4b2c", shoeAccent: "#6b3820", shoeSole: "#3d2a20",
    hat: { color: "#e6c878", band: "#3f7f78" },
  },
  {
    id: "montanha", label: "Montanha", size: 1, lashes: true,
    skin: "#f0c4a4", hair: "#d9a441", hairStyle: "rabo", smile: "fechado",
    shirt: "#c43d6b", shirtPanel: "#f4d35e", collar: "#8f2a4c", sleeve: "#c43d6b", undersleeve: "#c43d6b",
    shorts: "#2f3d63", trousers: "#2f3d63", socks: "#f2f2f0", sockHigh: false,
    shoe: "#7b5a42", shoeAccent: "#f4d35e", shoeSole: "#3a2c24",
    scarf: "#5fb3c9", backpack: "#e07b39",
  },
];

// ---------- peças (também usadas pelos animais e pela carroça) ----------
type Piece = B.Mesh;
export function paint(mesh: B.Mesh, hex: string): Piece {
  mesh.bakeCurrentTransformIntoVertices();
  mesh.convertToFlatShadedMesh();
  const c = B.Color3.FromHexString(hex);
  const n = mesh.getTotalVertices();
  const colors = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b, 1], i * 4);
  mesh.setVerticesData(B.VertexBuffer.ColorKind, colors);
  return mesh;
}
const M = B.MeshBuilder;
export function place(m: B.Mesh, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
  m.position.set(x, y, z); m.scaling.set(sx, sy, sz); m.rotation.set(rx, ry, rz);
  return m;
}
export function cyl(s: B.Scene, h: number, dTop: number, dBot: number, tess = 6) {
  return M.CreateCylinder("p", { height: h, diameterTop: dTop, diameterBottom: dBot, tessellation: tess }, s);
}
export function ico(s: B.Scene, r: number, sub = 1) { return M.CreateIcoSphere("p", { radius: r, subdivisions: sub }, s); }
export function box(s: B.Scene, w: number, h: number, d: number) { return M.CreateBox("p", { width: w, height: h, depth: d }, s); }

// cone a apontar numa direção, com a base em "at" (para madeixas de cabelo)
function spike(s: B.Scene, at: B.Vector3, dir: B.Vector3, len: number, width: number, hex: string) {
  const m = cyl(s, len, 0, width, 4);
  m.bakeTransformIntoVertices(B.Matrix.Translation(0, len / 2, 0));
  const q = new B.Quaternion();
  B.Quaternion.FromUnitVectorsToRef(B.Vector3.Up(), dir.normalize(), q);
  m.rotationQuaternion = q;
  m.position.copyFrom(at);
  return paint(m, hex);
}

export function merge(name: string, parts: Piece[], mat: B.Material) {
  const m = B.Mesh.MergeMeshes(parts, true, true)!;
  m.name = name; m.material = mat; m.isPickable = false;
  return m;
}

// Triângulos já com cor (a cabeça feita a partir de uma foto)
function fromPart(s: B.Scene, part: Part, soft: number): Piece {
  const n = part.p.length / 3, v = new B.VertexData();
  const colors = new Float32Array(n * 4), indices = Array.from({ length: n }, (_, i) => i), normals: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = Math.floor(i / 3) * 3;
    colors.set([part.c[t] / 255, part.c[t + 1] / 255, part.c[t + 2] / 255, 1], i * 4);
  }
  B.VertexData.ComputeNormals(part.p, indices, normals);
  // luz mais suave: a forma lê-se pelas cores da foto, e as sombras de cada face não a podem tapar
  for (let i = 0; i < n * 3; i += 3) {
    const out = new B.Vector3(part.p[i], part.p[i + 1] - 2.45, part.p[i + 2] + 0.1).normalize();
    const v = new B.Vector3(normals[i], normals[i + 1], normals[i + 2]).scale(1 - soft).addInPlace(out.scale(soft)).normalize();
    normals[i] = v.x; normals[i + 1] = v.y; normals[i + 2] = v.z;
  }
  v.positions = part.p; v.indices = indices; v.normals = normals; v.colors = colors; v.uvs = new Float32Array(n * 2);
  const m = new B.Mesh("p", s);
  v.applyToMesh(m);
  return m;
}

// Como vai sentado: no banco da carroça (ou no avião), num cavalo ou no lombo largo de um T-Rex
export type Seat = "banco" | "cavalo" | "trex";
const SIT: Record<Seat, { fwd: number; out: number; arms: number }> = {
  banco: { fwd: -1.45, out: 0, arms: -0.85 }, cavalo: { fwd: -0.55, out: 0.62, arms: -0.8 }, trex: { fwd: -1, out: 0.75, arms: -0.9 },
};

export interface Character {
  root: B.TransformNode;
  setLook(def: CharacterDef, face?: Face): void;     // muda de personagem, com a cabeça da foto ou, sem ela, a de origem
  shadow: B.Mesh;
  animate(walkT: number, moving: number, time: number, seat?: Seat | null): void;
  kick(time: number): void;   // um chuto, com a perna direita
  pose(p: Pose): void;        // depois de animate, em cada imagem: as mãos e o corpo noutra posição
  dispose(): void;
}

// Constrói a personagem com os pés em y = 0, virada para +z. Altura total ≈ 3,2 × size.
export function buildCharacter(scene: B.Scene, first: CharacterDef, photo?: Face): Character {
  const s = scene;
  let d = first, face = photo;
  const wear = (base: CharacterDef, f?: Face) => { face = f; d = f ? { ...base, skin: f.skin } : base; };
  wear(first, photo);
  const mat = new B.StandardMaterial("pers_" + d.id, s);
  mat.specularColor = B.Color3.Black();
  const root = new B.TransformNode("jogador", s);
  const body = new B.TransformNode("corpo", s);
  body.parent = root;

  const HIP = 1.05, CHEST = 1.5, HEAD = 2.55;
  // Cada malha guarda a receita das suas peças, para se poder refazer com outra cara
  const made: { mesh: B.Mesh; parts: () => Piece[] }[] = [];
  const make = (name: string, parent: B.TransformNode, parts: () => Piece[]) => {
    const mesh = merge(name + "_" + d.id, parts(), mat);
    mesh.parent = parent;
    made.push({ mesh, parts });
  };

  // ----- cabeça da foto -----
  const photoHead = (f: Face): Piece[] => {
    const P = [paint(place(ico(s, 0.6), 0, HEAD + 0.02, -0.1, 1, 1.04, 0.95), f.skin)];
    for (const x of [-1, 1]) P.push(paint(place(ico(s, 0.13, 0), x * f.earX, HEAD - 0.04, -0.04, 0.6, 1.1, 1), f.skin));
    P.push(fromPart(s, f.face, 0.7));
    if (f.hair.p.length) P.push(fromPart(s, f.hair, 0.35));
    if (f.showBeard && f.beard.p.length) P.push(fromPart(s, f.beard, 0.4));
    return P;
  };

  // ----- cabeça de origem -----
  const ownHead = (): Piece[] => {
    const P: Piece[] = [];
    // cabeça grande, ao estilo boneco
    P.push(paint(place(ico(s, 0.64), 0, HEAD, 0, 1, 1.06, 0.96), d.skin));
    for (const x of [-1, 1]) {
      P.push(paint(place(ico(s, 0.13, 0), x * 0.63, HEAD - 0.02, -0.02, 0.6, 1, 1), d.skin));        // orelhas
      P.push(paint(place(ico(s, 0.085, 1), x * 0.21, HEAD + 0.03, 0.56), "#2a1a14"));                // olhos
      P.push(paint(place(ico(s, 0.03, 0), x * 0.21 + 0.03, HEAD + 0.07, 0.635), "#ffffff"));         // brilho
      P.push(paint(place(box(s, 0.2, 0.05, 0.05), x * 0.22, HEAD + 0.2, 0.55, 1, 1, 1, 0, 0, x * -0.12), d.hair)); // sobrancelhas
    }
    if (d.lashes) for (const x of [-1, 1]) for (const i of [0, 1]) {
      P.push(paint(place(box(s, 0.1, 0.03, 0.03), x * (0.285 + i * 0.015), HEAD + 0.085 - i * 0.05, 0.575, 1, 1, 1, 0, x * 0.4, x * (0.6 - i * 0.45)), "#2a1a14"));
    }
    P.push(paint(place(ico(s, 0.08, 0), 0, HEAD - 0.08, 0.63, 1, 0.9, 0.8), d.skin));               // nariz
    // sorriso: meio disco virado para baixo
    const mouthR = d.smile === "aberto" ? 0.19 : 0.13;
    const mouth = M.CreateDisc("p", { radius: mouthR, arc: 0.5, tessellation: 10 }, s);
    P.push(paint(place(mouth, 0, HEAD - 0.22, 0.6, 1, d.smile === "aberto" ? 0.75 : 0.45, 1, 0, Math.PI, Math.PI), "#7a2a2a"));
    if (d.smile === "aberto") P.push(paint(place(box(s, 0.3, 0.06, 0.02), 0, HEAD - 0.245, 0.612), "#ffffff"));
    // bochechas rosadas
    for (const x of [-1, 1]) P.push(paint(place(ico(s, 0.08, 1), x * 0.36, HEAD - 0.12, 0.49, 1, 0.6, 0.5), "#e98b78"));

    // ----- cabelo -----
    const top = new B.Vector3(0, HEAD + 0.05, -0.04);
    if (d.hairStyle === "espetado") {
      P.push(paint(place(ico(s, 0.67), 0, HEAD + 0.2, -0.06, 1, 0.62, 1), d.hair));
      for (let i = 0; i < 16; i++) {
        const phi = (i / 16) * Math.PI * 2 + (i % 2) * 0.2;
        const theta = 0.3 + (i % 3) * 0.3;                 // ângulo a partir da vertical
        const dir = new B.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta), Math.sin(theta) * Math.cos(phi) - 0.15);
        P.push(spike(s, top.add(dir.scale(0.5)), dir, 0.3 + (i % 4) * 0.05, 0.3, d.hair));
      }
      // franja curta para a frente
      for (const x of [-0.28, -0.08, 0.12, 0.3]) P.push(spike(s, new B.Vector3(x, HEAD + 0.38, 0.4), new B.Vector3(x * 0.4, 0.35, 1), 0.3, 0.22, d.hair));
    } else if (d.hairStyle === "farto") {
      P.push(paint(place(ico(s, 0.71), 0, HEAD + 0.18, -0.1, 1.05, 0.78, 1.05), d.hair));
      for (let i = 0; i < 22; i++) {
        const phi = (i / 22) * Math.PI * 2 + (i % 2) * 0.25;
        const theta = 0.7 + (i % 4) * 0.3;                  // sobretudo para os lados e para trás: cabelo farto
        const back = Math.cos(phi) < -0.2 ? 0.45 : 0.1;     // atrás cai mais
        const dir = new B.Vector3(Math.sin(theta) * Math.sin(phi), Math.cos(theta) - back, Math.sin(theta) * Math.cos(phi) - 0.25);
        P.push(spike(s, top.add(dir.scale(0.55)), dir, 0.4 + (i % 3) * 0.1, 0.36, d.hair));
      }
      // franja a cair sobre a testa
      for (const x of [-0.32, -0.12, 0.1, 0.3]) P.push(spike(s, new B.Vector3(x, HEAD + 0.5, 0.3), new B.Vector3(x * 0.5, -0.15, 1), 0.32, 0.24, d.hair));
    } else {
      // cabelo liso: uma touca que deixa a testa à mostra, e o resto conforme o penteado
      P.push(paint(place(ico(s, 0.68), 0, HEAD + 0.15, -0.12, 1.02, 0.9, 0.98), d.hair));
      if (d.hairStyle === "trancas") for (const x of [-1, 1]) {
        for (let i = 0; i < 4; i++) P.push(paint(place(ico(s, 0.16 - i * 0.015), x * (0.62 + i * 0.03), HEAD - 0.26 - i * 0.2, 0.08), d.hair));
        P.push(paint(place(cyl(s, 0.08, 0.17, 0.17), x * 0.71, HEAD - 0.98, 0.08), d.hat?.band ?? d.collar));
        P.push(paint(place(cyl(s, 0.18, 0.16, 0.04), x * 0.71, HEAD - 1.1, 0.08), d.hair));
      }
      if (d.hairStyle === "rabo") {
        P.push(paint(place(cyl(s, 0.12, 0.24, 0.24), 0, HEAD - 0.02, -0.78, 1, 1, 1, Math.PI / 2 - 0.4), d.collar));
        for (const [y, z, w] of [[-0.12, -0.9, 0.24], [-0.4, -0.96, 0.22], [-0.66, -0.94, 0.15]]) P.push(paint(place(ico(s, w), 0, HEAD + y, z, 1, 1.2, 0.9), d.hair));
        for (const x of [-1, 1]) P.push(paint(place(ico(s, 0.15), x * 0.57, HEAD - 0.1, 0.2, 0.7, 1.9, 0.8), d.hair));
      }
    }
    if (d.hat) {
      P.push(paint(place(cyl(s, 0.07, 2.1, 2.2, 14), 0, HEAD + 0.4, -0.08, 1, 1, 1, -0.12), d.hat.color));
      P.push(paint(place(cyl(s, 0.14, 1.28, 1.34, 12), 0, HEAD + 0.48, -0.09, 1, 1, 1, -0.12), d.hat.band));
      P.push(paint(place(cyl(s, 0.36, 0.94, 1.26, 12), 0, HEAD + 0.7, -0.12, 1, 1, 1, -0.12), d.hat.color));
    }
    if (d.headband) {
      const band = M.CreateTorus("p", { diameter: 1.34, thickness: 0.11, tessellation: 10 }, s);
      P.push(paint(place(band, 0, HEAD + 0.4, -0.08, 1, 1, 1, -0.3, 0, 0.05), d.headband));
      // nó da fita, de lado
      for (const a of [0.5, -0.2]) P.push(paint(place(box(s, 0.06, 0.34, 0.16), 0.64, HEAD + 0.22, -0.42, 1, 1, 1, a, 0, 0.3), d.headband));
    }
    return P;
  };

  // ----- tronco e cabeça (parte fixa) -----
  make("tronco", body, () => {
    const P: Piece[] = [];
    P.push(paint(place(box(s, 0.74, 0.28, 0.44), 0, HIP + 0.02, 0), d.shorts));
    P.push(paint(place(cyl(s, 0.88, 0.8, 0.74, 6), 0, CHEST, 0, 1, 1, 0.62), d.shirt));
    if (d.shirtPanel) P.push(paint(place(box(s, 0.32, 0.84, 0.04), 0, CHEST, 0.235), d.shirtPanel));
    if (d.shirtStripe) for (const x of [-0.18, 0.18]) P.push(paint(place(box(s, 0.045, 0.84, 0.045), x, CHEST, 0.232), d.shirtStripe));
    P.push(paint(place(cyl(s, 0.08, 0.42, 0.5, 6), 0, CHEST + 0.44, 0.02, 1, 1, 0.8), d.collar));
    if (d.bib) {
      P.push(paint(place(cyl(s, 0.3, 0.81, 0.78, 6), 0, CHEST - 0.28, 0, 1, 1, 0.65), d.bib));
      P.push(paint(place(box(s, 0.46, 0.36, 0.05), 0, CHEST + 0.02, 0.24), d.bib));
      P.push(paint(place(box(s, 0.26, 0.16, 0.03), 0, CHEST + 0.02, 0.27), d.collar));         // bolso
      for (const x of [-0.19, 0.19]) for (const z of [-0.235, 0.235]) P.push(paint(place(box(s, 0.09, z > 0 ? 0.3 : 0.62, 0.05), x, CHEST + (z > 0 ? 0.3 : 0.14), z), d.bib));
    }
    if (d.scarf) {
      P.push(paint(place(cyl(s, 0.2, 0.62, 0.7, 8), 0, CHEST + 0.46, 0.02, 1, 1, 0.9), d.scarf));
      P.push(paint(place(box(s, 0.17, 0.5, 0.07), 0.17, CHEST + 0.16, 0.29, 1, 1, 1, 0, 0, 0.08), d.scarf));
    }
    if (d.backpack) {
      P.push(paint(place(box(s, 0.62, 0.72, 0.3), 0, CHEST + 0.02, -0.4), d.backpack));
      P.push(paint(place(box(s, 0.44, 0.28, 0.1), 0, CHEST - 0.12, -0.58), d.collar));
      for (const x of [-0.27, 0.27]) P.push(paint(place(box(s, 0.08, 0.72, 0.05), x, CHEST + 0.04, 0.25), d.backpack));
    }
    P.push(paint(place(cyl(s, 0.22, 0.2, 0.24, 6), 0, CHEST + 0.55, 0), d.skin));         // pescoço
    return P.concat(face ? photoHead(face) : ownHead());
  });

  // ----- braços e pernas (rodam no ombro e na anca) -----
  const limbs: B.TransformNode[] = [];
  const makeLimb = (name: string, pivot: B.Vector3, parts: () => Piece[]) => {
    const node = new B.TransformNode(name, s);
    node.parent = body; node.position.copyFrom(pivot);
    make(name, node, parts);
    limbs.push(node);
    return node;
  };
  const ELBOW = 0.46, HAND = 0.36;   // do ombro ao cotovelo, e do cotovelo à mão
  const arms = [-1, 1].map(x => makeLimb("braco", new B.Vector3(x * 0.46, CHEST + 0.34, 0), () => [
    paint(place(cyl(s, 0.32, 0.27, 0.3, 6), x * 0.03, -0.12, 0), d.sleeve),
    paint(place(cyl(s, 0.24, 0.18, 0.19, 6), x * 0.045, -0.36, 0), d.undersleeve ?? d.skin),
  ]));
  // o antebraço roda no cotovelo, que só se dobra em pose()
  const forearms = [-1, 1].map((x, i) => {
    const node = new B.TransformNode("antebraco", s);
    node.parent = arms[i]; node.position.set(x * 0.05, -ELBOW, 0);
    make("antebraco", node, () => [
      paint(place(ico(s, 0.092), 0, 0, 0), d.undersleeve ?? d.skin),
      paint(place(cyl(s, 0.3, 0.18, 0.17, 6), 0, -0.15, 0), d.undersleeve ?? d.skin),
      paint(place(ico(s, 0.12), x * 0.01, -HAND, 0.02), d.skin),
    ]);
    return node;
  });
  let posed = false;
  const unpose = () => {
    posed = false;
    for (const n of [...arms, ...forearms]) n.rotationQuaternion = null;
    body.rotation.setAll(0);
  };
  const legParts = (x: number): Piece[] => {
    const parts = [
      paint(place(cyl(s, 0.36, 0.34, 0.37, 6), 0, -0.14, 0), d.shorts),
      ...(d.trousers ? [paint(place(cyl(s, 0.62, 0.32, 0.28, 6), 0, -0.55, 0), d.trousers)] : [
        paint(place(cyl(s, 0.62, 0.2, 0.22, 6), 0, -0.55, 0), d.skin),
        paint(place(cyl(s, d.sockHigh ? 0.42 : 0.2, 0.225, 0.225, 6), 0, d.sockHigh ? -0.66 : -0.76, 0), d.socks),
      ]),
      paint(place(box(s, 0.32, 0.2, 0.5), 0, -0.93, 0.07), d.shoe),
      paint(place(box(s, 0.34, 0.06, 0.52), 0, -1.02, 0.07), d.shoeSole),
      paint(place(box(s, 0.04, 0.1, 0.3), x * 0.165, -0.92, 0.06), d.shoeAccent),
      paint(place(box(s, 0.3, 0.08, 0.14), 0, -0.86, 0.26), d.shoeAccent),
    ];
    if (d.sockBand) parts.push(paint(place(cyl(s, 0.05, 0.23, 0.23, 6), 0, -0.7, 0), d.sockBand));
    return parts;
  };
  const legs = [-1, 1].map(x => makeLimb("perna", new B.Vector3(x * 0.19, HIP + 0.02, 0), () => legParts(x)));

  // sombra redonda
  const shadow = M.CreateDisc("sombra", { radius: 0.9, tessellation: 12 }, s);
  shadow.rotation.x = Math.PI / 2;
  const sm = new B.StandardMaterial("sombraMat_" + d.id, s);
  sm.disableLighting = true; sm.emissiveColor = B.Color3.FromHexString("#22301f"); sm.alpha = 0.35;
  shadow.material = sm; shadow.isPickable = false;

  root.scaling.setAll(d.size);
  let kicked = -1;
  return {
    root, shadow,
    kick(time) { kicked = time; },
    setLook(base, f) {
      wear(base, f);
      // muda a forma que já lá está, para as cópias de silhouette.ts mudarem também
      for (const { mesh, parts } of made) {
        const next = merge("p", parts(), mat);
        B.VertexData.ExtractFromMesh(next).applyToGeometry(mesh.geometry!);
        mesh.refreshBoundingInfo();
        next.dispose();
      }
    },
    pose(p) {
      posed = true;
      body.position.y = p.bob;
      body.rotation.set(0, p.turn, p.lean);
      const down = B.Vector3.Down();
      p.hands.forEach((at, i) => {
        const side = i ? 1 : -1, to = B.Vector3.FromArray(at).subtractInPlace(arms[i].position);
        // a mão não chega mais longe do que o braço dá
        const far = Math.min(to.length(), (ELBOW + HAND) * 0.999), dir = to.normalize();
        const along = (ELBOW * ELBOW - HAND * HAND + far * far) / (2 * far), off = Math.sqrt(Math.max(0, ELBOW * ELBOW - along * along));
        // o cotovelo fica para baixo e para fora
        const out = new B.Vector3(side * 0.7, -0.7, -0.15);
        out.subtractInPlace(dir.scale(B.Vector3.Dot(out, dir))).normalize();
        const elbow = dir.scale(along).addInPlace(out.scale(off));
        const upper = B.Quaternion.FromUnitVectorsToRef(down, elbow.scale(1 / ELBOW), new B.Quaternion());
        const lower = B.Quaternion.FromUnitVectorsToRef(down, dir.scale(far).subtractInPlace(elbow).normalize(), new B.Quaternion());
        arms[i].rotationQuaternion = upper;
        forearms[i].rotationQuaternion = B.Quaternion.Inverse(upper).multiplyInPlace(lower);
      });
    },
    animate(walkT, moving, time, seat = null) {
      if (posed) unpose();
      const sit = seat && SIT[seat];
      legs[0].rotation.z = -(sit ? sit.out : 0); legs[1].rotation.z = sit ? sit.out : 0;
      if (sit) {
        // sentado, com as rédeas na mão
        legs[0].rotation.x = legs[1].rotation.x = sit.fwd;
        arms[0].rotation.x = arms[1].rotation.x = sit.arms + Math.sin(time * 5) * 0.06 * moving;
        arms[0].rotation.z = 0.12; arms[1].rotation.z = -0.12;
        body.position.y = Math.abs(Math.sin(time * 9)) * 0.05 * moving;
        return;
      }
      const swing = Math.sin(walkT) * 0.75 * moving;
      legs[0].rotation.x = swing; legs[1].rotation.x = -swing;
      const k = (time - kicked) / 0.4;
      if (k >= 0 && k < 1) legs[1].rotation.x = k < 0.15 ? 0.6 : -1.5 * Math.sin((k - 0.15) / 0.85 * Math.PI);
      arms[0].rotation.x = -swing * 0.8; arms[1].rotation.x = swing * 0.8;
      // parado: respira e balança os braços devagar
      const idle = (1 - moving) * Math.sin(time * 2) * 0.04;
      body.position.y = idle * 0.5 + Math.abs(Math.sin(walkT)) * 0.08 * moving;
      arms[0].rotation.z = -0.08 - idle; arms[1].rotation.z = 0.08 + idle;
    },
    dispose() { root.dispose(); shadow.dispose(); mat.dispose(); sm.dispose(); },
  };
}
