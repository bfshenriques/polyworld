// O animal do jogador e a carroça que ele puxa.
// A pé, o animal segue o jogador (com a carroça atrás, se já houver uma). Na carroça, é o jogador que conduz.
import * as B from "@babylonjs/core";
import { SPECIES, stand, turn, type Animal, type AnimalModels, type Footing, type SpeciesId } from "./animals";
import type { Res } from "./crafting";
import { box, cyl, merge, paint, place } from "./characters";

export const TAME_COST: Partial<Record<Res, number>> = { comida: 2 };
export interface AnimalSave { especie: SpeciesId; naCarroca: boolean }

const HITCH = 2.35;       // do eixo das rodas ao meio do animal
const WHEEL = 0.62;              // raio das rodas
const BENCH = WHEEL + 0.67;       // altura do banco
const FOLLOW = 2.6;              // distância a que o animal segue o jogador
const LOST = 30;                 // mais longe do que isto, volta para junto dele

function buildCart(s: B.Scene) {
  const root = new B.TransformNode("carroca", s);
  const mat = new B.StandardMaterial("carroca", s);
  mat.specularColor = B.Color3.Black();
  const parts = [paint(place(box(s, 1.3, 0.12, 1.9), 0, WHEEL + 0.14, -0.1), "#a8743f")];
  for (const x of [-1, 1]) {
    for (let k = 0; k < 2; k++) parts.push(paint(place(box(s, 0.08, 0.2, 1.9), x * 0.65, WHEEL + 0.34 + k * 0.24, -0.1), k ? "#b8814a" : "#946535"));
    for (const z of [-1, 0.8]) parts.push(paint(place(box(s, 0.12, 0.66, 0.12), x * 0.65, WHEEL + 0.45, z), "#6e4a28"));
    // varais, de cada lado do animal
    parts.push(paint(place(box(s, 0.1, 0.1, 2.7), x * 0.56, WHEEL + 0.2, 1.75), "#6e4a28"));
  }
  parts.push(paint(place(box(s, 1.3, 0.44, 0.08), 0, WHEEL + 0.46, -1.02), "#946535"));
  parts.push(paint(place(box(s, 1.36, 0.1, 0.5), 0, WHEEL + 0.62, 0.2), "#d9573b"));      // banco
  parts.push(paint(place(cyl(s, 1.6, 0.12, 0.12), 0, WHEEL, 0, 1, 1, 1, 0, 0, Math.PI / 2), "#6e4a28"));
  merge("carrocaCaixa", parts, mat).parent = root;
  const wheels = [-1, 1].map(x => {
    const rim = B.MeshBuilder.CreateTorus("p", { diameter: WHEEL * 2 - 0.1, thickness: 0.13, tessellation: 12 }, s);
    const w = [paint(place(rim, 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2), "#5a3b20"),
      paint(place(cyl(s, 0.22, 0.26, 0.26), 0, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2), "#8f877e")];
    for (let k = 0; k < 4; k++) w.push(paint(place(box(s, 0.07, WHEEL * 2 - 0.15, 0.08), 0, 0, 0, 1, 1, 1, (k * Math.PI) / 4), "#b8814a"));
    const m = merge("carrocaRoda", w, mat);
    m.parent = root; m.position.set(x * 0.82, WHEEL, 0);
    return m;
  });
  return { root, wheels };
}

export class Team {
  animal: Animal | null = null;
  riding = false;
  x = 0; z = 0; heading = 0;                    // onde está o animal
  private cart: ReturnType<typeof buildCart> | null = null;
  private cx = 0; private cz = 0;               // eixo da carroça
  private walkT = 0; private pace = 0;
  private readonly seat: B.Vector3;
  private away = true;                          // ficou para trás e não há onde o pôr (jogador no mar)
  constructor(private readonly scene: B.Scene, private readonly models: AnimalModels, private readonly foot: Footing, hip: number) {
    this.seat = new B.Vector3(0, BENCH - hip, 0.2);   // hip: altura da anca do jogador, para ficar sentado no banco
  }
  setHip(hip: number) { this.seat.y = BENCH - hip; }

  get pull() { return this.animal ? SPECIES[this.animal.id].pull! : null; }
  get hasCart() { return !!this.cart; }
  get ready() { return !!this.animal && !!this.cart; }
  save(): AnimalSave | undefined { return this.animal ? { especie: this.animal.id, naCarroca: this.riding } : undefined; }

  setAnimal(a: Animal, x: number, z: number, heading: number) {
    this.animal = a; a.setHarness(true);
    this.x = x; this.z = z; this.heading = heading; this.away = false;
    this.straighten();
    this.cart?.root.setEnabled(true);
  }
  // Fica sem animal (foi para uma cerca, foi solto ou vai outro puxar). Devolve-o, com o sítio onde está.
  // Se ainda não apareceu em lado nenhum, conta como estando ao pé do jogador.
  letGo(px: number, pz: number) {
    const a = this.animal;
    if (!a) return null;
    a.root.setEnabled(true);
    this.animal = null; this.riding = false;
    this.cart?.root.setEnabled(false);
    return this.away ? { a, x: px, z: pz, heading: this.heading } : { a, x: this.x, z: this.z, heading: this.heading };
  }
  // comprimento da fila atrás do jogador: os outros animais vêm a seguir
  get tail() { return !this.animal || this.riding ? FOLLOW + (this.riding ? 0.6 : 0) : this.cart ? FOLLOW + HITCH + 2.4 : FOLLOW + 2.4; }
  restore(id: SpeciesId, px: number, pz: number, heading: number, riding: boolean) {
    this.setAnimal(this.models.create(id), px, pz, heading);
    this.riding = riding && !!this.cart;
    if (!this.riding) this.away = true;         // aparece ao pé do jogador logo que haja terra
  }
  addCart() {
    if (this.cart) return;
    this.cart = buildCart(this.scene);
    this.cart.root.setEnabled(!!this.animal);
    this.straighten();
  }
  // carroça direita, atrás do animal
  private straighten() {
    this.cx = this.x - Math.sin(this.heading) * HITCH; this.cz = this.z - Math.cos(this.heading) * HITCH;
  }

  // onde fica o animal, com a carroça num sítio e numa direção
  front(x: number, z: number, heading: number) { return { x: x + Math.sin(heading) * HITCH, z: z + Math.cos(heading) * HITCH }; }
  // Subir: devolve o sítio e a direção em que se começa a conduzir, ou null se não houver espaço
  mount(px: number, pz: number, heading: number) {
    // se a carroça estiver num sítio impossível (dentro de água, do outro lado de uma parede), vem ter com o jogador
    const ok = !this.away && Math.hypot(this.cx - px, this.cz - pz) < 14
      && this.foot.free(this.x, this.z, this.cx, this.cz) && this.foot.free(px, pz, this.cx, this.cz);
    if (ok) { this.riding = true; return { x: this.cx, z: this.cz, heading: Math.atan2(this.x - this.cx, this.z - this.cz) }; }
    for (let i = 0; i < 8; i++) {
      const h = heading + i * 0.785, f = this.front(px, pz, h);
      if (this.foot.free(px, pz, f.x, f.z)) { this.riding = true; return { x: px, z: pz, heading: h }; }
    }
    return null;
  }
  // Descer: para o lado da carroça onde houver lugar
  dismount(px: number, pz: number) {
    this.riding = false;
    for (const s of [1, -1]) {
      const x = px + Math.cos(this.heading) * 1.7 * s, z = pz - Math.sin(this.heading) * 1.7 * s;
      if (this.foot.free(px, pz, x, z)) return { x, z };
    }
    return { x: px, z: pz };
  }
  // o jogador deu a volta ao mapa e apareceu do outro lado
  shift(dx: number) { this.x += dx; this.cx += dx; }
  // ao viajar depressa, o animal vai ter com o jogador
  leaveBehind() { this.riding = false; this.away = true; }

  // Posição do jogador; "moving" (0 a 1) só interessa quando conduz. Devolve o assento, se for na carroça.
  update(px: number, pz: number, heading: number, moving: number, onLand: boolean, dt: number, time: number) {
    const a = this.animal;
    if (!a) return null;
    let pace = 0;
    if (this.riding) {
      const f = this.front(px, pz, heading);
      pace = moving * 2;
      this.x = f.x; this.z = f.z; this.heading = heading; this.cx = px; this.cz = pz;
      this.away = false;
    } else {
      const d = Math.hypot(px - this.x, pz - this.z);
      if (onLand && (this.away || d > LOST)) this.comeTo(px, pz);
      else if (onLand && d > FOLLOW) {
        this.heading = turn(this.heading, Math.atan2(px - this.x, pz - this.z), dt * 7);
        const step = Math.min(26, (d - FOLLOW) * 4 + 1.5) * dt;
        const nx = this.x + Math.sin(this.heading) * step, nz = this.z + Math.cos(this.heading) * step;
        if (this.foot.free(this.x, this.z, nx, nz)) { this.x = nx; this.z = nz; pace = step / dt > 5 ? 2 : 1; }
      }
      // a carroça vem a reboque: o eixo fica sempre à mesma distância do animal
      const dx = this.cx - this.x, dz = this.cz - this.z, l = Math.hypot(dx, dz) || 1;
      this.cx = this.x + (dx / l) * HITCH; this.cz = this.z + (dz / l) * HITCH;
    }
    a.root.setEnabled(!this.away);
    this.cart?.root.setEnabled(!this.away);
    if (this.away) return null;
    this.pace += (pace - this.pace) * Math.min(1, dt * 8);
    this.walkT += dt * (this.pace > 1.2 ? 13 : 8) * Math.min(1, this.pace);
    stand(a.root, this.foot, this.x, this.z, this.heading, 0.6);
    a.animate(this.walkT, this.pace, 0, time);
    if (!this.cart) return null;

    const { root, wheels } = this.cart;
    const yaw = Math.atan2(this.x - this.cx, this.z - this.cz);
    const y = this.foot.height(this.cx, this.cz);
    const moved = Math.hypot(this.cx - root.position.x, this.cz - root.position.z);
    root.position.set(this.cx, y, this.cz);
    root.rotation.set(-Math.atan2(this.foot.height(this.x, this.z) - y, HITCH), yaw, 0);
    if (moved < 3) for (const w of wheels) w.rotation.x += moved / WHEEL;
    if (!this.riding) return null;
    root.computeWorldMatrix(true);
    return { at: B.Vector3.TransformCoordinates(this.seat, root.getWorldMatrix()), pitch: root.rotation.x };
  }
  private comeTo(px: number, pz: number) {
    for (let i = 0; i < 8; i++) {
      const a = this.heading + i * 0.785, x = px - Math.sin(a) * FOLLOW, z = pz - Math.cos(a) * FOLLOW;
      if (!this.foot.free(px, pz, x, z)) continue;
      this.x = x; this.z = z; this.heading = a; this.away = false;
      this.straighten();
      return;
    }
  }
}
