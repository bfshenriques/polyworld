// A cabeça do boneco feita a partir de uma foto: cara, cabelo e barba em triângulos coloridos.
// Recebe os pontos da cara e a mancha do cabelo, já encontrados na foto (ver photo.ts), e devolve só triângulos e cores.
// A foto em si nunca é guardada.

export interface Part { p: Float32Array; c: Uint8Array }     // 9 números e 1 cor (rgb) por triângulo
export interface Face {
  skin: string;            // para os braços, as pernas e o pescoço
  earX: number;            // onde ficam as orelhas
  face: Part;
  hair: Part;
  beard: Part;
  hasBeard: boolean;       // a foto parece ter barba
  showBeard: boolean;      // a escolha de quem joga
}

export interface Photo {
  w: number; h: number;
  rgba: Uint8ClampedArray;
  hair: Uint8Array;                                // w*h: 1 onde há cabelo
  points: { x: number; y: number; z: number }[];   // 478 pontos da cara, em píxeis
}

type V3 = [number, number, number];
type RGB = [number, number, number];

export const HEAD = 2.55;              // altura do centro da cabeça do boneco
const CHIN = HEAD - 0.64, FACE_H = 1.08; // do queixo ao cimo da testa
const WIDE = 1.2;                      // a cabeça do boneco é mais larga do que uma cabeça a sério
const SKULL_TOP = HEAD + 0.64;

// ---------- pontos da cara que se usam (numeração do MediaPipe) ----------
const OVAL = [10, 297, 284, 389, 454, 361, 397, 379, 400, 152, 176, 150, 172, 132, 234, 162, 54, 67];
const EYES = [[33, 160, 158, 133, 153, 144], [362, 385, 387, 263, 373, 380]];
const IRIS = [468, 473];
const BROWS = [70, 63, 105, 66, 107, 46, 53, 52, 65, 55, 300, 293, 334, 296, 336, 276, 283, 282, 295, 285];
const NOSE = [168, 6, 197, 5, 4, 2, 98, 327, 64, 294, 236, 456];
const LIPS_OUT = [61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91];
const LIPS_IN = [78, 81, 13, 311, 308, 402, 14, 178];
const CHEEKS = [50, 280, 101, 330, 205, 425, 187, 411, 116, 345, 147, 376, 36, 266, 212, 432];
const FOREHEAD = [151, 9, 108, 337, 104, 333];
const LOW = [164, 165, 391, 199, 200, 18, 204, 424, 211, 431, 214, 434, 202, 422];
const USED = [...new Set([...OVAL, ...EYES.flat(), ...BROWS, ...NOSE, ...LIPS_OUT, ...LIPS_IN, ...CHEEKS, ...FOREHEAD, ...LOW])];

// ---------- contas pequenas ----------
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lum = (c: RGB) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const hex = (c: RGB) => "#" + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
function median(list: RGB[], q = 0.5): RGB {
  const l = [...list].sort((a, b) => lum(a) - lum(b));
  const from = Math.floor(clamp(q - 0.08, 0, 1) * (l.length - 1)), to = Math.ceil(clamp(q + 0.08, 0, 1) * (l.length - 1));
  let s: RGB = [0, 0, 0];
  for (let i = from; i <= to; i++) s = [s[0] + l[i][0], s[1] + l[i][1], s[2] + l[i][2]];
  return s.map(v => v / (to - from + 1)) as RGB;
}

// Triângulos que ligam um conjunto de pontos no plano (Delaunay)
function triangulate(pts: [number, number][]): [number, number, number][] {
  const n = pts.length, P = [...pts, [-50, -50], [50, -50], [0, 80]] as [number, number][];
  let tris: [number, number, number][] = [[n, n + 1, n + 2]];
  for (let i = 0; i < n; i++) {
    const [x, y] = P[i], edges = new Map<string, [number, number]>();
    tris = tris.filter(([a, b, c]) => {
      const [ax, ay] = P[a], [bx, by] = P[b], [cx, cy] = P[c];
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      const a2 = ax * ax + ay * ay, b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
      const ux = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d, uy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
      if ((x - ux) ** 2 + (y - uy) ** 2 > (ax - ux) ** 2 + (ay - uy) ** 2) return true;
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        const key = p < q ? `${p}_${q}` : `${q}_${p}`;
        if (edges.has(key)) edges.delete(key); else edges.set(key, [p, q]);
      }
      return false;
    });
    for (const [p, q] of edges.values()) tris.push([p, q, i]);
  }
  return tris.filter(t => t.every(v => v < n));
}

// Junta triângulos, sempre virados para fora
class Builder {
  p: number[] = []; c: number[] = [];
  add(a: V3, b: V3, c: V3, col: RGB, bothSides = false) {
    const n = cross(sub(b, a), sub(c, a));
    const mid: V3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const out = dot(n, sub(mid, [0, clamp(mid[1], HEAD - 3, HEAD + 0.1), -0.1]));
    // o Babylon conta os triângulos ao contrário (eixos de mão esquerda)
    const t = out > 0 ? [a, c, b] : [a, b, c];
    this.push(t, col);
    if (bothSides) this.push([t[0], t[2], t[1]], mix(col, [0, 0, 0], 0.15));
  }
  private push(t: V3[], col: RGB) {
    for (const v of t) this.p.push(...v);
    this.c.push(...col.map(v => Math.round(clamp(v, 0, 255))));
  }
  done(): Part { return { p: new Float32Array(this.p), c: new Uint8Array(this.c) }; }
}

export function turnOf(points: Photo["points"]) {
  const at = (i: number): V3 => [points[i].x, -points[i].y, -points[i].z];
  const X = unit(sub(at(454), at(234)));
  return Math.abs(Math.asin(clamp(X[2], -1, 1))) * 180 / Math.PI;   // graus para o lado
}

export function buildFace(ph: Photo): Face {
  // ----- da foto para o boneco: endireita a cabeça e põe-na à escala -----
  const at = (i: number): V3 => [ph.points[i].x, -ph.points[i].y, -ph.points[i].z];
  const X = unit(sub(at(454), at(234)));
  const up = sub(at(10), at(152));
  const Z = unit(cross(X, up)), Y = cross(Z, X);
  const k = FACE_H / dot(up, Y), O = at(152);
  const side = (at(234)[0] + at(454)[0]) / 2, sideV: V3 = [side, (at(234)[1] + at(454)[1]) / 2, (at(234)[2] + at(454)[2]) / 2];
  const midX = dot(sub(sideV, O), X), midZ = dot(sub(sideV, O), Z);
  // x fica ao contrário porque o boneco está virado para quem o vê
  const toHead = (v: V3): V3 => {
    const d = sub(v, O);
    return [-(dot(d, X) - midX) * k * WIDE, CHIN + dot(d, Y) * k, (dot(d, Z) - midZ) * k * 0.95];
  };
  // e de um ponto do boneco para a foto
  const toPhoto = (x: number, y: number, z: number): [number, number] => {
    const a = midX - x / (k * WIDE), b = (y - CHIN) / k, c = midZ + z / (k * 0.95);
    return [O[0] + X[0] * a + Y[0] * b + Z[0] * c, -(O[1] + X[1] * a + Y[1] * b + Z[1] * c)];
  };
  const pixel = (x: number, y: number): RGB => {
    const i = (clamp(Math.round(y), 0, ph.h - 1) * ph.w + clamp(Math.round(x), 0, ph.w - 1)) * 4;
    return [ph.rgba[i], ph.rgba[i + 1], ph.rgba[i + 2]];
  };
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < ph.w && y < ph.h;
  const isHair = (x: number, y: number) => inside(x, y) && ph.hair[Math.round(clamp(y, 0, ph.h - 1)) * ph.w + Math.round(clamp(x, 0, ph.w - 1))] === 1;
  // cor média de um triângulo da foto
  const average = (a: [number, number], b: [number, number], c: [number, number]): RGB => {
    const s: RGB = [0, 0, 0]; let n = 0;
    for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const u = (i + 0.33) / 9, v = (j + 0.33) / 9, w = 1 - u - v;
      const q = pixel(a[0] * u + b[0] * v + c[0] * w, a[1] * u + b[1] * v + c[1] * w);
      s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; n++;
    }
    return [s[0] / n, s[1] / n, s[2] / n];
  };

  // ----- cara -----
  const pos = new Map<number, V3>(USED.map(i => [i, toHead(at(i))]));
  const img = (i: number): [number, number] => [ph.points[i].x, ph.points[i].y];
  const list = triangulate(USED.map(i => { const v = pos.get(i)!; return [v[0], v[1]]; })).map(t => t.map(j => USED[j]) as [number, number, number]);
  const has = (set: number[], t: number[]) => t.every(i => set.includes(i));
  const LIPS = [...LIPS_OUT, ...LIPS_IN];
  const colours = list.map(t => average(img(t[0]), img(t[1]), img(t[2])));
  const centre = (t: number[]): V3 => { // soma de terços: o centro de um triângulo
    const s: V3 = [0, 0, 0]; for (const i of t) { const v = pos.get(i)!; s[0] += v[0] / 3; s[1] += v[1] / 3; s[2] += v[2] / 3; } return s; };

  const skinTris = colours.filter((_, i) => { const t = list[i]; return t.some(v => [50, 280, 101, 330, 36, 266, 5, 4, 151, 9].includes(v)) && !t.some(v => BROWS.includes(v) || EYES.flat().includes(v)); });
  // Uma foto às escuras dava um boneco às escuras: clareia-se até um mínimo, sem mudar o tom
  const seen = median(skinTris, 0.55), gain = clamp(150 / Math.max(lum(seen), 1), 1, 1.35);
  const lit = (c: RGB): RGB => c.map(v => v * gain) as RGB;
  const skin = lit(seen);
  colours.forEach((c, i) => { colours[i] = lit(c); });

  // ----- barba: à volta da boca e no queixo, a foto é mais escura ou de outra cor do que as bochechas -----
  const mouthY = (pos.get(61)![1] + pos.get(291)![1]) / 2, noseY = pos.get(2)![1], mouthX = Math.abs(pos.get(61)![0] - pos.get(291)![0]) / 2;
  const zone = list.map(t => {
    const m = centre(t);
    if (has(LIPS, t) || m[1] > noseY) return "";
    if (m[1] > mouthY + 0.02 && Math.abs(m[0]) < mouthX * 1.1) return "bigode";
    if (m[1] < mouthY - 0.05 && Math.abs(m[0]) < mouthX) return "queixo";
    // dos lados, só junto ao maxilar
    return t.some(v => OVAL.includes(v)) ? "maxilar" : "";
  });
  const unlike = (c: RGB) => {
    const l = lum(skin) - lum(c), sum = (v: RGB) => v[0] + v[1] + v[2] + 1;
    const tone = Math.abs(c[0] / sum(c) - skin[0] / sum(skin)) + Math.abs(c[2] / sum(c) - skin[2] / sum(skin));
    return l / Math.max(lum(skin), 40) + tone * 1.2;
  };
  const score = (z: string) => { const l = colours.filter((_, i) => zone[i] === z).map(unlike).sort((a, b) => a - b); return l.length ? l[l.length >> 1] : 0; };
  const scores = { bigode: score("bigode"), queixo: score("queixo"), maxilar: score("maxilar") };
  // uma sombra no queixo não chega: o bigode e o maxilar também têm de se notar
  const hasBeard = Math.min(scores.bigode, scores.queixo, scores.maxilar) > 0.24;

  // A cor de cada triângulo, sem as sombras mais fortes da foto. Onde há barba, a pele por baixo fica lisa,
  // para se poder tirar a barba.
  const face = new Builder();
  const lips = median(colours.filter((_, i) => has(LIPS_OUT.concat(LIPS_IN), list[i]) && !has(LIPS_IN, list[i])));
  list.forEach((t, i) => {
    const eye = EYES.some(e => has(e, t));
    let c = colours[i];
    if (eye) return;                                        // os olhos desenham-se à parte
    if (has(LIPS_IN, t)) { /* dentes ou boca fechada: a cor da foto */ }
    else if (has(LIPS, t)) c = mix(c, lips, 0.5);
    else if (t.filter(v => BROWS.includes(v)).length === 3) c = mix(c, [40, 26, 20], 0.35);
    else {
      const rest = zone[i] && hasBeard ? 0.85 : clamp(unlike(c), 0, 1) > 0.35 ? 0.7 : 0.4;
      c = mix(c, skin, rest);
    }
    face.add(pos.get(t[0])!, pos.get(t[1])!, pos.get(t[2])!, c);
  });
  // olhos um pouco maiores do que os verdadeiros, para se verem ao longe
  EYES.forEach((e, n) => {
    const mid = centre(e).map(v => v / e.length * 3) as V3;
    const wide = Math.abs(pos.get(e[0])![0] - pos.get(e[3])![0]) / 2;
    const ring = e.map((i, j): V3 => {
      const v = pos.get(i)!, end = j % 3 === 0;
      return [mid[0] + (v[0] - mid[0]) * 1.35, mid[1] + (end ? (v[1] - mid[1]) : Math.sign(v[1] - mid[1]) * Math.max(Math.abs(v[1] - mid[1]) * 1.5, wide * 0.62)), v[2] + 0.025];
    });
    const c: V3 = [mid[0], mid[1], Math.max(...ring.map(v => v[2])) + 0.015];
    for (let j = 0; j < 6; j++) face.add(ring[j], ring[(j + 1) % 6], c, [244, 240, 234]);
    const iris = toHead(at(IRIS[n])), r = wide * 0.66, x = clamp(iris[0], mid[0] - wide * 0.35, mid[0] + wide * 0.35);
    const own = pixel(ph.points[IRIS[n]].x + (at(e[3])[0] - at(e[0])[0]) * 0.1, ph.points[IRIS[n]].y);
    const disc = (cx: number, cy: number, rad: number, z: number, col: RGB, sides: number) => {
      for (let j = 0; j < sides; j++) {
        const p = (a: number): V3 => [cx + Math.sin(a) * rad, cy + Math.cos(a) * rad, c[2] + z];
        face.add([cx, cy, c[2] + z], p(j / sides * 2 * Math.PI), p((j + 1) / sides * 2 * Math.PI), col);
      }
    };
    disc(x, mid[1], r, 0.012, mix(own, [30, 18, 12], 0.35), 8);
    disc(x, mid[1], r * 0.5, 0.02, [20, 14, 12], 6);
    disc(x + r * 0.35, mid[1] + r * 0.4, r * 0.24, 0.028, [255, 255, 255], 4);
  });

  // ----- cabelo: uma casca à volta da cabeça, com o contorno da mancha do cabelo -----
  const hairPx: RGB[] = [];
  for (let i = 0; i < ph.hair.length; i += 37) if (ph.hair[i]) hairPx.push([ph.rgba[i * 4], ph.rgba[i * 4 + 1], ph.rgba[i * 4 + 2]]);
  const enough = hairPx.length > 40;
  // sem cabelo à vista (tapado por um boné), serve a cor das sobrancelhas
  const browTone = median(colours.filter((_, i) => list[i].every(v => BROWS.includes(v))), 0.2);
  const tone = enough ? median(hairPx, 0.5) : browTone;
  const dark = enough ? median(hairPx, 0.25) : tone, light = enough ? median(hairPx, 0.75) : tone;
  const hairAt = (x: number, y: number, z: number) => isHair(...toPhoto(x, y, z));
  // Chapéu ou boné: no cimo da testa não há pele nem cabelo. Aí o boneco fica com o cabelo completo.
  const brow = pos.get(10)!;
  const crown = [-0.12, 0, 0.12].map(x => ({ hair: hairAt(x, brow[1] + 0.1, 0.35), c: lit(pixel(...toPhoto(x, brow[1] + 0.06, 0.35))) }));
  const hat = crown.every(q => !q.hair) && crown.filter(q => unlike(q.c) > 0.3).length > 1;

  // largura do cabelo a cada altura, dos dois lados
  const STEP = 0.13, TOP = HEAD + 1.15, BOTTOM = HEAD - 1.35;
  const reach = (y: number, s: number) => { let r = 0; for (let x = 0.03; x < 1.35; x += 0.03) if (hairAt(s * x, y, 0)) r = x; return r; };
  const skullAt = (y: number) => { const u = clamp((y - HEAD) / 0.66, -1, 1); return 0.61 * Math.sqrt(1 - u * u); };
  let top = SKULL_TOP;
  for (let y = TOP; y > SKULL_TOP; y -= 0.03) if ([-0.3, -0.15, 0, 0.15, 0.3].filter(x => hairAt(x, y, 0)).length > 1) { top = y; break; }
  top = Math.max(top, SKULL_TOP + 0.05);
  const puff = clamp(top - SKULL_TOP, 0.05, 0.4);          // volume, também para trás
  // até onde desce: só conta se for uma mecha seguida desde a orelha
  const length = (s: number) => {
    let y = HEAD - 0.1, miss = 0, end = y;
    for (; y > BOTTOM && miss < 3; y -= 0.05) {
      let on = 0; for (let x = 0.4; x < 1.2; x += 0.05) if (hairAt(s * x, y, 0)) on++;
      if (on >= 2) { end = y; miss = 0; } else miss++;
    }
    return end;
  };
  const ends = [length(-1), length(1)], longHair = Math.min(...ends) < HEAD - 0.55;
  const nape = longHair ? Math.min(...ends) : HEAD - 0.38;
  const bald = !hat && (!enough || ![-0.45, -0.2, 0, 0.2, 0.45].some(x => hairAt(x, HEAD + 0.62, 0) || hairAt(x, HEAD + 0.52, 0.3)));

  const hair = new Builder();
  if (enough || hat) {
    const rows = Math.max(2, Math.round((top - nape) / STEP)), AROUND = 26;
    const grid: V3[][] = [];
    for (let r = 0; r <= rows; r++) {
      const v = r / rows, y = top - (top - nape) * v;
      const u = clamp((y - HEAD) / (top - HEAD), 0, 1), dome = y > HEAD ? Math.sqrt(1 - u * u) : 1;
      const least = y > HEAD ? (0.61 + Math.min(puff, 0.12)) * dome : Math.max(skullAt(y), longHair ? 0.5 : 0.35) + 0.05;
      grid.push(Array.from({ length: AROUND }, (_, a): V3 => {
        const phi = a / AROUND * Math.PI * 2, sx = Math.sin(phi), cz = Math.cos(phi), s = sx < 0 ? -1 : 1;
        const seen = reach(y, s), w = clamp(Math.max(seen, least), 0, y > HEAD ? 1.0 : 1.0 - Math.min(0.22, (HEAD - y) * 0.4));
        const front = y > HEAD ? (0.6 + Math.min(puff, 0.14)) * dome : clamp(0.55 - (HEAD - y) * 0.25, 0.3, 0.55);
        const back = y > HEAD ? (0.62 + puff * 0.8) * dome : 0.62 + puff * 0.8 - Math.min(HEAD - y, 0.4) * (longHair ? 0.4 : 0.8);
        const j = 1 + (hash(r * 31 + a) - 0.5) * 0.09 * (r ? 1 : 0);
        return [sx * w * j, y + (hash(r * 17 + a * 3) - 0.5) * 0.05, (cz > 0 ? cz * front : cz * back) * j - 0.03];
      }));
    }
    const add = (a: V3, b: V3, c: V3, seed: number) => {
      const m: V3 = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
      const facing = m[2] > 0.02;
      let col = mix(mix(dark, light, hash(seed)), tone, 0.35);
      if (facing) {
        const tests = [m, mix(m, a, 0.5), mix(m, b, 0.5), mix(m, c, 0.5)].filter(q => hairAt(...q));
        const filled = hat && m[1] > brow[1] - 0.02;
        // nem à frente dos olhos e da boca, nem do peito
        const x = Math.abs(m[0]);
        if (m[1] < brow[1] - 0.16 && x < (m[1] > CHIN ? 0.44 : 0.36)) return;
        if (tests.length < 2 && !filled) return;
        if (tests.length) { const q = toPhoto(...m); if (isHair(...q)) col = mix(average(toPhoto(...a), toPhoto(...b), toPhoto(...c)), col, 0.45); }
      } else if (bald && m[1] > HEAD + 0.3) return;
      hair.add(a, b, c, col, true);
    };
    for (let r = 0; r < rows; r++) for (let a = 0; a < AROUND; a++) {
      const b = (a + 1) % AROUND, n = r * 100 + a * 2;
      add(grid[r][a], grid[r][b], grid[r + 1][a], n);
      add(grid[r][b], grid[r + 1][b], grid[r + 1][a], n + 1);
    }
  }

  // ----- barba: os triângulos da zona, puxados para fora, e pontas a cair do queixo -----
  const beard = new Builder();
  const zoneOf = list.map((t, i) => zone[i] && !(zone[i] === "maxilar" && centre(t)[1] > HEAD - 0.12) ? zone[i] : "");
  const beardPx = colours.filter((_, i) => zoneOf[i] === "queixo" || zoneOf[i] === "bigode");
  // sem barba na foto, quem a quiser fica com ela da cor do cabelo
  const beardTone = hasBeard ? median(beardPx, 0.3) : mix(tone, dark, 0.5);
  let chinEnd = CHIN;
  if (hasBeard) for (let y = CHIN - 0.03; y > CHIN - 0.6 && [-0.2, -0.1, 0, 0.1, 0.2].some(x => hairAt(x, y, 0.4)); y -= 0.03) chinEnd = y;
  const fall = CHIN - chinEnd;
  const push = (i: number): V3 => {
    const v = pos.get(i)!, low = clamp((mouthY - v[1]) / (mouthY - CHIN), 0, 1);
    return [v[0] * (1 + 0.08 * low), v[1] - 0.09 * low - fall * low * low * (1 - Math.min(1, Math.abs(v[0]) / 0.5)), v[2] + 0.035 + 0.07 * low];
  };
  list.forEach((t, i) => {
    if (!zoneOf[i]) return;
    const own = hasBeard ? mix(colours[i], beardTone, 0.8) : mix(beardTone, light, hash(i) * 0.3);
    beard.add(push(t[0]), push(t[1]), push(t[2]), own);
  });
  // por baixo do queixo, até ao pescoço
  const jaw = [361, 397, 379, 400, 152, 176, 150, 172, 132].map(push);
  for (let i = 0; i + 1 < jaw.length; i++) beard.add(jaw[i], jaw[i + 1], [0, CHIN + 0.08, 0.05], mix(beardTone, [0, 0, 0], 0.2), true);

  return { skin: hex(skin), earX: Math.max(Math.abs(pos.get(234)![0]), Math.abs(pos.get(454)![0])), face: face.done(), hair: hair.done(), beard: beard.done(), hasBeard, showBeard: hasBeard };
}
