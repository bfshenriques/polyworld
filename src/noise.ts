// Números pseudo-aleatórios repetíveis: o mesmo mapa dá sempre a mesma floresta
export function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x: number, y: number, s: number) => rng(x * 73856093 ^ y * 19349663 ^ s * 83492791)();
// "manchas" suaves de 0 a 1, para haver bosques e clareiras
export function patches(c: number, r: number, size: number, seed: number) {
  const fx = c / size, fy = r / size, x0 = Math.floor(fx), y0 = Math.floor(fy);
  const tx = fx - x0, ty = fy - y0, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), d = hash(x0, y0 + 1, seed), e = hash(x0 + 1, y0 + 1, seed);
  return (a + (b - a) * sx) * (1 - sy) + (d + (e - d) * sx) * sy;
}
