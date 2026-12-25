// A escala de quente e frio: que cor e que nome tem cada distância a um desafio.
// As cores são as mesmas no radar, na lista de desafios e nas pistas do dragão. Tudo o que é para afinar está aqui em cima.

/** Os degraus, do mais quente para o mais frio. "pulse" são os segundos de cada pulsação no radar (0 = não pulsa). */
const STEPS = [
  { label: "A ferver!", color: "#d8232f", pulse: 0.7 },
  { label: "Muito quente", color: "#ee7a1f", pulse: 1.1 },
  { label: "Quente", color: "#f3c623", pulse: 1.6 },
  { label: "Morno", color: "#4faa48", pulse: 2.3 },
  { label: "Frio", color: "#62bfe6", pulse: 3.2 },
  { label: "Gelado", color: "#23479c", pulse: 4.5 },
];
/** A menos km do que isto, o radar e a lista ficam sem sinal: o último bocado procura-se a olho. */
export const SILENT = 100;
/** Até quantos km vai cada degrau (o último não tem fim). Conta-se até ao ponto em que o desafio é encontrado. */
const LIMITS = [250, 600, 1200, 2500, 5000];
/** As das pistas do dragão, no cartão do sítio, para quem já está na ilha do Pico. Essas vão até ao fim. */
const DRAGON = [8, 20, 40, 80, 150];

export interface Heat {
  step: number;     // 0 é o mais quente
  label: string;
  color: string;    // muda aos poucos de um degrau para o outro
  ink: string;      // a cor das letras que se leem por cima dela
  pulse: number;
}

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** No radar e na lista; null quando se está perto de mais e não há sinal. */
export const radarHeat = (km: number) => (km < SILENT ? null : heatAt(km, LIMITS));
export const dragonHeat = (km: number) => heatAt(km, DRAGON);

function heatAt(km: number, limits: number[]): Heat {
  const found = limits.findIndex(l => km < l), step = found < 0 ? limits.length : found;
  // A cor certa de cada degrau está a meio dele; daí para os lados vai-se misturando com a do vizinho.
  // Conta-se em proporção (logaritmo), porque cada degrau é várias vezes maior do que o anterior.
  const last = limits.length - 1;
  const middle = [limits[0], ...limits.slice(1).map((l, i) => Math.sqrt(l * limits[i])), limits[last] * 1.5].map(Math.log);
  const at = Math.min(middle[last + 1], Math.max(middle[0], Math.log(Math.max(km, 1e-3))));
  const i = Math.min(last, Math.max(0, middle.findIndex(m => at <= m) - 1));
  const k = (at - middle[i]) / (middle[i + 1] - middle[i]);
  const a = rgb(STEPS[i].color), b = rgb(STEPS[i + 1].color), mix = a.map((v, n) => Math.round(v + (b[n] - v) * k));
  const light = mix[0] * 0.299 + mix[1] * 0.587 + mix[2] * 0.114;
  return { step, label: STEPS[step].label, pulse: STEPS[step].pulse, color: `rgb(${mix.join(",")})`, ink: light > 125 ? "#1e1b2a" : "#fff" };
}
