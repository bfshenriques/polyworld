// O espaço: a Terra (pintada com o mapa do jogo), a Lua, as estrelas e a viagem do foguetão de uma à outra e de volta.
// É uma cena à parte, que só existe durante a viagem.
import * as B from "@babylonjs/core";
import { ico, merge, paint } from "./characters";
import type { Planet } from "./planet";
import { buildRocket } from "./rocket";

const EARTH = 10, MOON = 5;                     // raios; a distância é muito mais curta do que na realidade
const MOON_X = 80, ORBIT = 9;                   // a Lua fica na direção de onde o foguetão sai
const TRIP = 46;                                // segundos
const LAPS = 1.5;                               // voltas à Lua (a meia volta é para virar para casa)
const SIZE = 0.16;                              // escala do foguetão

const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const v3 = (x: number, y: number, z: number) => new B.Vector3(x, y, z);
const hex = (h: string) => B.Color3.FromHexString(h);

export interface SpaceTrip {
  readonly scene: B.Scene;
  start(say: (msg: string) => void, closing: () => void, done: () => void): void;
  dispose(): void;
}

// Esfera de faces planas, com a altura de cada ponto e a cor de cada face
function globe(name: string, s: B.Scene, radius: number, detail: number, height: (n: B.Vector3) => number, color: (n: B.Vector3) => B.Color3) {
  const m = B.MeshBuilder.CreateIcoSphere(name, { radius: 1, subdivisions: detail, flat: true }, s);
  const pos = m.getVerticesData(B.VertexBuffer.PositionKind)!, idx = m.getIndices()!;
  const out = new Float32Array(pos.length), col = new Float32Array((pos.length / 3) * 4), normals: number[] = [];
  const n = v3(0, 0, 0), mid = v3(0, 0, 0);
  for (let f = 0; f < idx.length; f += 3) {
    mid.setAll(0);
    for (let k = 0; k < 3; k++) {
      const i = idx[f + k] * 3;
      n.set(pos[i], pos[i + 1], pos[i + 2]).normalize();
      mid.addInPlace(n);
      const r = radius * height(n);
      out[i] = n.x * r; out[i + 1] = n.y * r; out[i + 2] = n.z * r;
    }
    const c = color(mid.normalize());
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b, 1], idx[f + k] * 4);
  }
  B.VertexData.ComputeNormals(out, idx, normals);
  m.setVerticesData(B.VertexBuffer.PositionKind, out);
  m.setVerticesData(B.VertexBuffer.NormalKind, normals);
  m.setVerticesData(B.VertexBuffer.ColorKind, col);
  const mat = new B.StandardMaterial(name, s);
  mat.specularColor = B.Color3.Black();
  m.material = mat;
  return m;
}

// Latitude e longitude (graus) para um ponto da esfera, com o norte para cima
const onGlobe = (lat: number, lon: number) => {
  const a = lat * Math.PI / 180, o = lon * Math.PI / 180;
  return v3(Math.cos(a) * Math.cos(o), Math.sin(a), Math.cos(a) * Math.sin(o));
};

async function mapPixels(url: string) {
  const img = new Image();
  await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d")!;
  g.drawImage(img, 0, 0);
  return g.getImageData(0, 0, c.width, c.height);
}

function buildEarth(s: B.Scene, map: ImageData | null, planet: Planet, lat: number, lon: number) {
  const { lat0, lat1, lon0, lon1 } = planet.f, sea = hex("#3a8fb8"), ice = hex("#f4f6f9");
  const at = (n: B.Vector3) => {
    const la = Math.asin(n.y) * 180 / Math.PI, lo = Math.atan2(n.z, n.x) * 180 / Math.PI;
    if (la < lat0) return ice;
    if (!map || la > lat1) return sea;
    const x = Math.floor((((lo - lon0) / (lon1 - lon0)) % 1 + 1) % 1 * map.width), y = Math.min(map.height - 1, Math.floor((lat1 - la) / (lat1 - lat0) * map.height));
    const i = (y * map.width + x) * 4, d = map.data;
    return new B.Color3(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
  };
  const isSea = (c: B.Color3) => c === sea || (c.b > c.r * 1.7 && c.b > c.g * 1.05);
  const earth = globe("terra", s, EARTH, 48, n => (isSea(at(n)) ? 1 : 1.012), n => { const c = at(n); return isSea(c) ? sea : c; });
  // o sítio de onde se partiu fica virado para a Lua (+x), com o norte para cima
  earth.rotationQuaternion = B.Quaternion.RotationAxis(v3(0, 0, 1), -lat * Math.PI / 180)
    .multiply(B.Quaternion.RotationAxis(v3(0, 1, 0), lon * Math.PI / 180));

  const white = new B.StandardMaterial("nuvens", s);
  white.specularColor = B.Color3.Black(); white.emissiveColor = new B.Color3(0.15, 0.15, 0.18);
  const puffs: B.Mesh[] = [];
  for (let i = 0; i < 34; i++) {
    const la = Math.random() * 130 - 65, lo = Math.random() * 360;
    if (onGlobe(la, lo).x > 0.9) continue;       // sem nuvens por cima do sítio de partida
    for (let k = 0; k < 4; k++) {
      const n = onGlobe(la + Math.random() * 5 - 2.5, lo + k * 5), p = ico(s, 0.35 + Math.random() * 0.4, 1);
      p.scaling.y = 0.3;
      p.rotationQuaternion = new B.Quaternion();
      B.Quaternion.FromUnitVectorsToRef(B.Vector3.Up(), n, p.rotationQuaternion);
      p.position = n.scale(EARTH * 1.05);
      puffs.push(paint(p, "#ffffff"));
    }
  }
  const clouds = merge("nuvens", puffs, white);

  // o ar: um halo azul à volta
  const air = B.MeshBuilder.CreateSphere("ar", { diameter: EARTH * 2.2, segments: 32, sideOrientation: B.Mesh.BACKSIDE }, s);
  const am = new B.StandardMaterial("ar", s);
  am.disableLighting = true; am.emissiveColor = hex("#7cc8f2"); am.alpha = 0.01;   // a opacidade vem toda do que está abaixo
  am.opacityFresnelParameters = new B.FresnelParameters({ leftColor: B.Color3.Black(), rightColor: B.Color3.White(), power: 0.9, bias: 0 });
  air.material = am;
  return clouds;
}

function buildMoon(s: B.Scene) {
  const craters = Array.from({ length: 46 }, () => ({
    n: v3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize(), r: 0.07 + Math.random() ** 3 * 0.32,
  }));
  const tones = [hex("#c9c7c4"), hex("#bdbab6"), hex("#d3d1cd")], floor = hex("#98958f"), rim = hex("#e3e1dc");
  const height = (n: B.Vector3) => {
    let h = 1;
    for (const c of craters) {
      const d = Math.acos(Math.min(1, B.Vector3.Dot(n, c.n))) / c.r;
      if (d < 0.8) h -= c.r * 0.16; else if (d < 1.15) h += c.r * 0.07;
    }
    return Math.max(0.93, h);
  };
  const color = (n: B.Vector3) => {
    const h = height(n);
    return h < 0.995 ? floor : h > 1.004 ? rim : tones[Math.floor(Math.random() * tones.length)];
  };
  const moon = globe("lua", s, MOON, 32, height, color);
  moon.position.x = MOON_X;
  return moon;
}

function buildStars(s: B.Scene) {
  const pos: number[] = [], idx: number[] = [], col: number[] = [];
  for (let i = 0; i < 900; i++) {
    const n = v3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (n.length() > 1) continue;
    n.normalize();
    const a = B.Vector3.Cross(n, Math.abs(n.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0)).normalize(), b = B.Vector3.Cross(n, a);
    const r = 0.6 + Math.random() ** 4 * 1.8, k = pos.length / 3, light = 0.6 + Math.random() * 0.4;
    for (const [x, y] of [[r, 0], [0, r], [-r, 0], [0, -r]]) {
      const p = n.scale(700).add(a.scale(x)).add(b.scale(y));
      pos.push(p.x, p.y, p.z); col.push(light, light, Math.min(1, light + 0.1), 1);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const vd = new B.VertexData();
  vd.positions = pos; vd.indices = idx; vd.colors = col;
  const m = new B.Mesh("estrelas", s);
  vd.applyToMesh(m);
  const mat = new B.StandardMaterial("estrelas", s);
  mat.disableLighting = true; mat.emissiveColor = B.Color3.White(); mat.backFaceCulling = false;
  m.material = mat;
  return m;
}

// O caminho, em pontos à mesma distância uns dos outros: sai da Terra, dá a volta à Lua e entra por onde saiu
function buildPath() {
  const raw: B.Vector3[] = [], home = v3(EARTH * 1.03, 0, 0);
  const curve = (a: B.Vector3, b: B.Vector3, c: B.Vector3, d: B.Vector3) => { raw.push(...B.Curve3.CreateCubicBezier(a, b, c, d, 160).getPoints()); };
  curve(home, v3(38, 0, 0), v3(56, 0, ORBIT), v3(MOON_X, 0, ORBIT));
  const out = raw.length;
  for (let i = 1; i < 400; i++) { const a = Math.PI / 2 - (i / 400) * LAPS * Math.PI * 2; raw.push(v3(MOON_X + Math.cos(a) * ORBIT, 0, Math.sin(a) * ORBIT)); }
  const back = raw.length;
  curve(v3(MOON_X, 0, -ORBIT), v3(56, 0, -ORBIT), v3(38, 0, 0), home);
  const len = [0];
  for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + B.Vector3.Distance(raw[i - 1], raw[i]));
  const total = len[len.length - 1];
  const at = (u: number) => {
    const d = Math.max(0, Math.min(1, u)) * total;
    let i = 1;
    while (i < len.length - 1 && len[i] < d) i++;
    return B.Vector3.Lerp(raw[i - 1], raw[i], (d - len[i - 1]) / (len[i] - len[i - 1] || 1));
  };
  return { at, out: len[out] / total, back: len[back] / total };
}

export async function buildSpace(engine: B.AbstractEngine, planet: Planet, mapUrl: string, x: number, z: number): Promise<SpaceTrip> {
  const map = await mapPixels(mapUrl).catch(err => { console.warn("Sem a imagem do mapa:", err); return null; });
  const s = new B.Scene(engine);
  s.clearColor = B.Color4.FromHexString("#070b1dff");
  s.ambientColor = B.Color3.Black();
  const fill = new B.HemisphericLight("luz", v3(0, 1, 0), s);
  fill.intensity = 0.55; fill.groundColor = hex("#5a6b90"); fill.specular = B.Color3.Black();
  const sun = new B.DirectionalLight("sol", v3(-0.45, -0.5, -0.74), s);
  sun.intensity = 0.95; sun.diffuse = hex("#fff1d6");

  const { lat, lon } = planet.latLon(x, z);
  const clouds = buildEarth(s, map, planet, lat, lon), moon = buildMoon(s), stars = buildStars(s);
  const { root, burn } = buildRocket(s);
  root.scaling.setAll(SIZE);
  root.rotationQuaternion = new B.Quaternion();
  const path = buildPath();

  const camera = new B.TargetCamera("camaraEspaco", v3(20, 0, 0), s);
  camera.minZ = 0.1; camera.maxZ = 1500;

  // A câmara, à volta do foguetão: [parte da viagem, para fora, para cima, para a frente, para onde olha: à frente e para dentro]
  const keys: [number, number, number, number, number, number][] = [
    [0, 0.5, 1, 4.4, 0, 0],                                  // à frente, a olhar para trás: a Terra a ficar pequena
    [path.out * 0.5, -0.2, 1.4, 4.8, 0, 0],
    [path.out * 0.72, 5.4, 1.6, 0, 0.3, 0],                      // passa de lado para trás: a Lua a crescer
    [path.out * 0.92, 2.2, 1.6, -5, 4, 0.5],
    [path.out + 0.06, 6, 2.4, -4, 1, 2],                   // à volta da Lua, por fora
    [path.back - 0.06, 6, 2.4, -4, 1, 2],
    [path.back + 0.05, 2, 1.7, -5, 5, 0],                      // de volta, com a Terra à frente
    [1, 1.6, 1.8, -4.6, 3, 0],
  ];
  const shot = (u: number) => {
    let i = 0;
    while (i < keys.length - 2 && keys[i + 1][0] < u) i++;
    const a = keys[i], b = keys[i + 1], k = smooth(a[0], b[0], u);
    return a.map((v, j) => v + (b[j] - v) * k);
  };

  let t = 0, running = false, closed = false, said = 0;
  let say: (msg: string) => void = () => {}, closing = () => {}, done = () => {};
  const lines: [number, string][] = [[0.03, "Adeus, Terra!"], [path.out * 0.75, "A Lua está mesmo à frente."], [path.out + 0.02, "A dar a volta à Lua!"], [path.back + 0.02, "De volta a casa."]];
  const up = v3(0, 1, 0);
  const pose = (u: number) => {
    const p = path.at(u), dir = path.at(u + 0.002).subtract(path.at(u - 0.002)).normalize();
    const side = B.Vector3.Cross(dir, up).normalize();      // para fora da curva à volta da Lua
    // antes de chegar vira-se ao contrário, para pousar com os motores para baixo
    const flip = smooth(0.86, 0.94, u) * Math.PI;
    const nose = dir.scale(Math.cos(flip)).add(up.scale(Math.sin(flip)));
    B.Quaternion.RotationQuaternionFromAxisToRef(B.Vector3.Cross(nose, side), nose, side, root.rotationQuaternion!);
    root.position.copyFrom(p).subtractInPlace(nose.scale(4.4 * SIZE));
    burn(u < 0.12 ? 1 : u > 0.94 ? 0.9 : 0.45 * (1 - smooth(0.84, 0.87, u)), t);
    const [, outward, high, ahead, look, inward] = shot(u);
    camera.position = p.add(side.scale(outward)).add(up.scale(high)).add(dir.scale(ahead));
    camera.setTarget(p.add(dir.scale(look)).subtract(side.scale(inward)));
    // ao alto, no telemóvel, é a largura que tem de caber
    const tall = engine.getRenderHeight() > engine.getRenderWidth();
    camera.fovMode = tall ? B.Camera.FOVMODE_HORIZONTAL_FIXED : B.Camera.FOVMODE_VERTICAL_FIXED;
    camera.fov = tall ? 0.8 : 0.85;
    stars.position.copyFrom(camera.position);
  };
  s.onBeforeRenderObservable.add(() => {
    if (!running) return;
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    t += dt;
    const u = Math.min(1, t / TRIP);
    clouds.rotation.y += dt * 0.012;
    moon.rotation.y += dt * 0.01;
    pose(u);
    if (said < lines.length && u >= lines[said][0]) say(lines[said++][1]);
    if (!closed && t > TRIP - 0.7) { closed = true; closing(); }
    if (u >= 1) { running = false; setTimeout(done); }      // só depois de acabar de desenhar esta imagem
  });
  pose(0);
  return {
    scene: s,
    start(onSay, onClosing, onDone) { say = onSay; closing = onClosing; done = onDone; running = true; },
    dispose() { s.dispose(); },
  };
}
