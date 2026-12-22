// O que já se conhece do mundo: a parte do mapa por onde o jogador passou. O resto fica por desenhar.
import type { World } from "./terrain";

const CELL = 8;        // células do planeta por quadradinho (o mesmo que um píxel de mapa.png, uns 20 km)
const SIGHT = 100;     // km que ficam desenhados à volta de quem passa

export class Explored {
  readonly w: number; readonly h: number;
  private readonly bits: Uint8Array;   // um bit por quadradinho, linha a linha, de norte para sul
  private last = -1;
  private changed = false;
  constructor(private readonly world: World, saved?: Uint8Array | null) {
    const { planet } = world;
    this.w = (planet.w - 1) / CELL; this.h = planet.h / CELL;
    const size = Math.ceil((this.w * this.h) / 8);
    this.bits = saved?.length === size ? saved : new Uint8Array(size);
  }
  private cell(x: number, z: number) {
    const { planet } = this.world, { c, r } = planet.toGrid(x, z);
    return { i: Math.floor(planet.wrap(c) / CELL), j: Math.floor((planet.h - r) / CELL) };
  }
  private get(i: number, j: number) { const k = j * this.w + i; return (this.bits[k >> 3] >> (k & 7)) & 1; }

  // passou-se por aqui: desenha-se o que está à volta
  visit(x: number, z: number) {
    const { i, j } = this.cell(x, z), at = j * this.w + i;
    if (at === this.last) return;
    this.last = at;
    const { planet } = this.world, kx = planet.dx * CELL, kz = planet.dz * CELL;
    const ni = Math.ceil(SIGHT / kx), nj = Math.ceil(SIGHT / kz);
    for (let b = Math.max(0, j - nj); b <= Math.min(this.h - 1, j + nj); b++) for (let a = i - ni; a <= i + ni; a++) {
      if (Math.hypot((a - i) * kx, (b - j) * kz) > SIGHT) continue;
      const k = b * this.w + ((a + this.w) % this.w), bit = 1 << (k & 7);   // o mapa dá a volta
      if (this.bits[k >> 3] & bit) continue;
      this.bits[k >> 3] |= bit;
      this.changed = true;
    }
  }
  knows(x: number, z: number) {
    const { i, j } = this.cell(x, z);
    return j >= 0 && j < this.h && this.get(i, j) === 1;
  }
  // o que há para gravar, ou null se nada mudou desde a última vez
  pending() {
    if (!this.changed) return null;
    this.changed = false;
    return this.bits;
  }
  // Desenha o mapa só onde já se passou (o resto fica transparente) e diz que parte dele está desenhada
  paint(ctx: CanvasRenderingContext2D, map: CanvasImageSource) {
    const { w, h } = this, mask = ctx.createImageData(w, h);
    let left = w, right = -1, top = h, bottom = -1;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k++) {
      if (!this.get(i, j)) continue;
      mask.data[k * 4 + 3] = 255;
      left = Math.min(left, i); right = Math.max(right, i);
      top = Math.min(top, j); bottom = j;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.putImageData(mask, 0, 0);
    ctx.globalCompositeOperation = "source-in";
    ctx.drawImage(map, 0, 0, w, h);
    // meio, largura e altura do que está desenhado, de 0 a 1
    return { x: (left + right + 1) / 2 / w, y: (top + bottom + 1) / 2 / h, w: (right - left + 1) / w, h: (bottom - top + 1) / h };
  }
}
