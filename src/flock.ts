// Os animais domados que seguem o jogador em fila, além do que puxa a carroça (cart.ts).
// Andam pelo caminho que o jogador fez: assim passam os portões e contornam as paredes sem ficarem presos.
import { stand, turn, type Animal, type AnimalModels, type Footing, type SpeciesId } from "./animals";

export const MAX_FOLLOWERS = 5;   // a contar com o que puxa a carroça
const GAP = 2.2;                  // distância entre dois animais da fila
const LOST = 30;                  // mais longe do que isto, voltam para junto do jogador

export interface Follower { a: Animal; x: number; z: number; heading: number; walkT: number; pace: number; away: boolean }

export class Flock {
  readonly list: Follower[] = [];
  private trail: { x: number; z: number }[] = [];   // o caminho do jogador, do mais recente para o mais antigo
  constructor(private readonly models: AnimalModels, private readonly foot: Footing) {}

  save(): SpeciesId[] { return this.list.map(f => f.a.id); }
  restore(ids: SpeciesId[]) { for (const id of ids) this.add(this.models.create(id), 0, 0, 0, true); }
  // "away": ainda não está em lado nenhum, aparece ao pé do jogador logo que haja terra
  add(a: Animal, x: number, z: number, heading: number, away = false) {
    a.setHarness(true);
    a.root.setEnabled(!away);
    this.list.push({ a, x, z, heading, walkT: 0, pace: 0, away });
  }
  remove(f: Follower) { this.list.splice(this.list.indexOf(f), 1); }
  leaveBehind() { for (const f of this.list) f.away = true; }
  shift(dx: number) {
    for (const f of this.list) f.x += dx;
    for (const p of this.trail) p.x += dx;
  }

  // "first": distância do jogador ao primeiro da fila
  update(px: number, pz: number, first: number, onLand: boolean, dt: number, time: number) {
    if (!onLand) this.trail = [];
    else {
      const last = this.trail[0], d = last ? Math.hypot(px - last.x, pz - last.z) : 0;
      if (d > 6) this.trail = [];             // mudou de sítio de repente
      if (!this.trail.length || d > 0.3) this.trail.unshift({ x: px, z: pz });
      const max = Math.ceil((first + GAP * MAX_FOLLOWERS) / 0.3) + 5;
      if (this.trail.length > max) this.trail.length = max;
    }
    this.list.forEach((f, i) => {
      if (onLand && (f.away || Math.hypot(px - f.x, pz - f.z) > LOST + first + i * GAP)) this.comeTo(f, i, px, pz);
      f.a.root.setEnabled(!f.away);
      if (f.away) return;
      const to = this.along(px, pz, first + i * GAP);
      let pace = 0;
      const d = to ? Math.hypot(to.x - f.x, to.z - f.z) : 0;
      if (to && d > 0.2) {
        const want = Math.atan2(to.x - f.x, to.z - f.z), step = Math.min(d, Math.min(45, d * 4 + 1) * dt);
        f.x += Math.sin(want) * step; f.z += Math.cos(want) * step;
        f.heading = turn(f.heading, want, dt * 8);
        pace = step / dt > 5 ? 2 : 1;
      }
      f.pace += (pace - f.pace) * Math.min(1, dt * 8);
      f.walkT += dt * (f.pace > 1.2 ? 13 : 8) * Math.min(1, f.pace);
      stand(f.a.root, this.foot, f.x, f.z, f.heading, 0.6);
      f.a.animate(f.walkT, f.pace, 0, time + i * 1.7);
    });
  }
  // o ponto do caminho a uma certa distância do jogador, se ele já andou isso tudo
  private along(px: number, pz: number, dist: number) {
    let x = px, z = pz;
    for (const p of this.trail) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d >= dist && d > 0) return { x: x + (p.x - x) * dist / d, z: z + (p.z - z) * dist / d };
      dist -= d; x = p.x; z = p.z;
    }
    return null;
  }
  private comeTo(f: Follower, i: number, px: number, pz: number) {
    for (let k = 0; k < 8; k++) {
      const a = (i * 3 + k) * 0.785 + 0.4, x = px + Math.sin(a) * 3, z = pz + Math.cos(a) * 3;
      if (!this.foot.free(px, pz, x, z)) continue;
      f.x = x; f.z = z; f.heading = a; f.away = false;
      return;
    }
    f.away = true;
  }
}
