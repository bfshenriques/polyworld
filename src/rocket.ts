// O foguetão: o modelo, o sítio onde fica pousado e a viagem (descolar, ir ao espaço em space.ts e voltar ao mesmo sítio).
// Só dá para uma viagem: quando volta a pousar, desfaz-se em fumo.
import * as B from "@babylonjs/core";
import { box, cyl, ico, merge, paint, place } from "./characters";
import type { BuildOption } from "./crafting";
import type { SpaceTrip } from "./space";

export const ROCKET_OPTION: BuildOption = {
  id: "foguetao", theme: "viagem", name: "Foguetão",
  what: "Vai ao espaço, dá a volta à Lua e volta a este sítio. Só dá para uma viagem.",
  cost: { madeira: 500, pedra: 500, agua: 500, comida: 500, metal: 500 },
};

const SOLID = 1.9;                     // raio da base, onde não se passa
const PAD = 0.35;                      // altura da base acima do ponto mais alto do chão
const COUNT = 3, UP = 8.5, DOWN = 7;   // segundos: contagem, subida e descida
const TOP = 330;                       // altura a que se passa para o espaço
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// Com a base em y = 0, o nariz para cima e a janela para +z. Tem uns 9 de altura.
export function buildRocket(s: B.Scene) {
  const root = new B.TransformNode("foguetao", s);
  const mat = new B.StandardMaterial("foguetao", s);
  mat.specularColor = B.Color3.Black();
  const white = "#f4efe2", red = "#d9573b", dark = "#3b4650", grey = "#8f979e", lying = Math.PI / 2;
  const parts = [
    paint(place(cyl(s, 0.7, 0.8, 1.3, 10), 0, 0.6, 0), dark),
    paint(place(cyl(s, 1.4, 2.1, 1.6, 10), 0, 1.6, 0), red),
    paint(place(cyl(s, 3.2, 1.9, 2.1, 10), 0, 3.9, 0), white),
    paint(place(cyl(s, 0.35, 1.94, 1.96, 10), 0, 5.6, 0), red),
    paint(place(cyl(s, 0.9, 1.5, 1.9, 10), 0, 6.2, 0), white),
    paint(place(cyl(s, 1.7, 0, 1.5, 10), 0, 7.5, 0), red),
    paint(place(cyl(s, 0.8, 0.07, 0.07), 0, 8.6, 0), grey),
    paint(place(cyl(s, 0.2, 1.1, 1.1, 12), 0, 4.4, 0.93, 1, 1, 1, lying), grey),
    paint(place(cyl(s, 0.2, 0.8, 0.8, 12), 0, 4.4, 0.99, 1, 1, 1, lying), "#8fd0ea"),
  ];
  for (let i = 0; i < 4; i++) {
    const a = i * lying + lying / 2, sx = Math.sin(a), cz = Math.cos(a);
    parts.push(paint(place(box(s, 0.16, 1.9, 1.2), sx * 1.3, 1.55, cz * 1.3, 1, 1, 1, 0.35, a), red));
    parts.push(paint(place(box(s, 0.22, 1.1, 0.3), sx * 1.75, 0.55, cz * 1.75, 1, 1, 1, 0, a), dark));
  }
  merge("foguetaoCorpo", parts, mat).parent = root;
  const flame = new B.TransformNode("chamaFoguetao", s);
  flame.parent = root; flame.position.y = 0.35;
  ["#ff6a1a", "#ff9a1f", "#ffe27a"].forEach((hex, i) => {
    const f = B.MeshBuilder.CreateCylinder("chama", { height: 3.4 - i, diameterTop: 1.05 - i * 0.25, diameterBottom: 0, tessellation: 7 }, s);
    const m = new B.StandardMaterial("chamaFoguetao" + i, s);
    m.emissiveColor = B.Color3.FromHexString(hex); m.disableLighting = true; m.fogEnabled = false;
    f.material = m; f.parent = flame; f.position.y = -(3.4 - i) / 2; f.isPickable = false;
    if (i < 2) m.alpha = 0.75;
  });
  flame.setEnabled(false);
  // quanto = 0 apaga os motores
  const burn = (power: number, time: number) => {
    flame.setEnabled(power > 0.02);
    flame.scaling.set(0.85 + power * 0.15, power * (0.9 + Math.sin(time * 43) * 0.12 + Math.sin(time * 71) * 0.08), 0.85 + power * 0.15);
  };
  return { root, burn };
}

// Bolas de fumo que crescem e desaparecem
class Smoke {
  private readonly list: { m: B.Mesh; v: B.Vector3; age: number; life: number; size: number }[] = [];
  private readonly mat: B.StandardMaterial;
  constructor(private readonly scene: B.Scene) {
    this.mat = new B.StandardMaterial("fumo", scene);
    this.mat.diffuseColor = B.Color3.FromHexString("#ddd8d0");
    this.mat.emissiveColor = new B.Color3(0.16, 0.16, 0.16);
    this.mat.specularColor = B.Color3.Black();
  }
  puff(at: B.Vector3, v: B.Vector3, size: number, life: number) {
    const m = ico(this.scene, 1, 1);
    m.convertToFlatShadedMesh();
    m.material = this.mat; m.isPickable = false;
    m.position.copyFrom(at); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    m.scaling.setAll(0.01);
    this.list.push({ m, v, age: 0, life, size });
  }
  // fumo a espalhar-se pelo chão
  ring(at: B.Vector3, n: number, speed: number, size: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, k = speed * (0.5 + Math.random() * 0.6);
      this.puff(at, new B.Vector3(Math.cos(a) * k, 0.4 + Math.random() * 1.4, Math.sin(a) * k), size * (0.6 + Math.random() * 0.7), 1.3 + Math.random());
    }
  }
  animate(dt: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.age += dt;
      if (p.age >= p.life) { p.m.dispose(); this.list.splice(i, 1); continue; }
      const t = p.age / p.life;
      p.m.position.addInPlace(p.v.scale(dt));
      p.v.scaleInPlace(Math.max(0, 1 - dt * 1.4));
      p.m.scaling.setAll(p.size * Math.min(1, t * 5) * (1 - smooth(0.45, 1, t)));
    }
  }
}

export interface RocketSite { x: number; z: number }
type Stage = "contagem" | "subida" | "espaco" | "descida" | "chao";

export class Rocket {
  site: RocketSite | null = null;
  // quanto o céu já escureceu, de 0 (dia) a 1 (espaço)
  dark = 0;
  space: SpaceTrip | null = null;      // enquanto existe, é esta cena que se desenha
  private stage: Stage | null = null;
  private t = 0; private count = 0; private puffT = 0;
  private coming: Promise<SpaceTrip> | null = null;
  private model: (ReturnType<typeof buildRocket> & { pad: B.Mesh }) | null = null;
  private baseY = 0;
  private readonly smoke: Smoke;
  private readonly curtain = document.getElementById("cortina")!;
  constructor(private readonly scene: B.Scene, private readonly groundY: (x: number, z: number) => number,
    private readonly on: { say: (msg: string) => void; landed: () => void }) {
    this.smoke = new Smoke(scene);
    this.curtain.classList.remove("fechada");
  }

  // O chão à volta de um ponto: o mais baixo e o mais alto
  private relief(x: number, z: number) {
    const ys = [this.groundY(x, z)];
    for (let i = 0; i < 8; i++) ys.push(this.groundY(x + Math.cos(i * 0.785) * SOLID, z + Math.sin(i * 0.785) * SOLID));
    return { low: Math.min(...ys), high: Math.max(...ys) };
  }
  // O sítio livre mais perto, a começar pela frente do boneco. "free" diz se um ponto serve.
  findSite(x: number, z: number, heading: number, free: (x: number, z: number) => boolean): RocketSite | null {
    for (const d of [4.5, 6.5]) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const a = heading + turn * 0.785, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      const { low, high } = this.relief(px, pz);
      if (high - low < 3 && [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([dx, dz]) => free(px + dx, pz + dz))) return { x: px, z: pz };
    }
    return null;
  }
  put(site: RocketSite) {
    this.remove();
    this.site = site;
    const { root, burn } = buildRocket(this.scene);
    const pad = cyl(this.scene, 1, SOLID * 2, SOLID * 2 + 0.3, 12);
    const m = new B.StandardMaterial("baseFoguetao", this.scene);
    m.specularColor = B.Color3.Black();
    m.diffuseColor = B.Color3.FromHexString("#9a9288");
    pad.convertToFlatShadedMesh();
    pad.material = m; pad.isPickable = false;
    this.model = { root, burn, pad };
    this.settle();
  }
  // assenta no chão (o relevo pode chegar depois do foguetão)
  settle() {
    if (!this.model || !this.site) return;
    const { x, z } = this.site, { low, high } = this.relief(x, z), top = high + PAD, tall = top - low + 0.4;
    this.baseY = top;
    this.model.pad.scaling.y = tall;
    this.model.pad.position.set(x, top - tall / 2, z);
    if (!this.stage) this.model.root.position.set(x, top, z);
  }
  private remove() {
    this.model?.root.dispose(false, true);
    this.model?.pad.dispose(false, true);
    this.model = null; this.site = null;
  }
  distance(x: number, z: number) { return this.site ? Math.hypot(x - this.site.x, z - this.site.z) : Infinity; }
  near(x: number, z: number, margin = 0.6) { return this.distance(x, z) < SOLID + margin; }
  // andar de um ponto para o outro entra na base? (quem já lá está pode sair)
  blocks(x0: number, z0: number, x1: number, z1: number) { return this.near(x1, z1, 0.4) && this.distance(x1, z1) < this.distance(x0, z0); }

  // ---------- Viagem ----------
  get flying() { return !!this.stage; }
  launch(space: () => Promise<SpaceTrip>) {
    if (!this.model || this.stage) return;
    this.go("contagem");
    this.count = COUNT + 1;
    this.coming = space();
    this.coming.catch(err => console.warn("Sem viagem ao espaço:", err));
  }
  private go(stage: Stage | null) { this.stage = stage; this.t = 0; }
  // para onde a câmara olha
  get center() { const p = this.model!.root.position; return new B.Vector3(p.x, p.y + 4, p.z); }

  animate(dt: number, time: number) {
    this.smoke.animate(dt);
    if (!this.stage || !this.model || !this.site) return;
    const { root, burn } = this.model, base = new B.Vector3(this.site.x, this.baseY + 0.2, this.site.z);
    const trail = (power: number) => {
      this.puffT -= dt;
      if (this.puffT > 0) return;
      this.puffT = 0.045;
      const at = root.position.add(new B.Vector3(Math.random() - 0.5, -2 * power, Math.random() - 0.5));
      if (at.y < this.baseY + 5) this.smoke.ring(base, 2, 9, 1.5);
      else this.smoke.puff(at, new B.Vector3(Math.random() * 2 - 1, -6, Math.random() * 2 - 1), 1.5, 1.8);
    };
    this.t += dt;
    let h = 0;
    if (this.stage === "contagem") {
      const left = Math.ceil(COUNT - this.t);
      if (left < this.count && left > 0) { this.count = left; this.on.say(`${left}…`); }
      if (this.t > COUNT - 1) { burn(0.35, time); trail(0.3); root.position.x = this.site.x + Math.sin(time * 60) * 0.04; }
      if (this.t >= COUNT) { root.position.x = this.site.x; this.on.say("Descolagem!"); this.go("subida"); }
    } else if (this.stage === "subida") {
      h = TOP * (this.t / UP) ** 2;
      burn(1.7, time); trail(1);
      if (this.t > UP - 0.7) this.curtain.classList.add("fechada");
      if (this.t >= UP) { this.go("espaco"); burn(0, time); this.enterSpace(); }
    } else if (this.stage === "espaco") {
      h = TOP;
    } else if (this.stage === "descida") {
      const left = Math.max(0, 1 - this.t / DOWN);
      h = TOP * left ** 2;
      burn(0.35 + 0.65 * smooth(1, 0.5, left), time);
      if (h < 22 && (this.puffT -= dt) <= 0) { this.puffT = 0.06; this.smoke.ring(base, 2, 9, 1.3); }
      if (!left) { burn(0, time); this.smoke.ring(base, 14, 10, 1.6); this.go("chao"); }
    } else if (this.t > 1.2) {
      for (let i = 0; i < 9; i++) this.smoke.ring(base.add(new B.Vector3(0, i, 0)), 3, 3, 1.7);
      this.go(null);
      this.remove();
      this.dark = 0;
      this.on.landed();
      return;
    }
    root.position.y = this.baseY + h;
    this.dark = smooth(80, 290, h);
  }
  // Se o espaço não abrir por algum motivo, o foguetão volta na mesma
  private enterSpace() {
    const back = () => {
      this.space?.dispose();
      this.space = null; this.coming = null;
      this.go("descida");
      this.curtain.classList.remove("fechada");
    };
    this.coming!.then(space => {
      this.space = space;
      this.curtain.classList.remove("fechada");
      space.start(this.on.say, () => this.curtain.classList.add("fechada"), back);
    }).catch(back);
  }
}
