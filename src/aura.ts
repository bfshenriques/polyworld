// Aura: os pontos que se ganham com os desafios e a escala de níveis.
// Tudo o que é para afinar está nas três listas aqui em cima. A Aura não se grava: conta-se sempre a partir dos desafios
// já feitos. Por isso, mudar um valor muda logo a Aura de toda a gente, também nos jogos já começados.
import type { MoveId } from "./aura-moves";
import type { ChallengeId } from "./challenges";

/** Quanto dá cada desafio, se não disser outra coisa em SPECIAL. */
const PER_CHALLENGE = 10;

/** Desafios que dão mais ou menos do que os outros. Por exemplo: { lua: 50, galinha: 30 } */
const SPECIAL: Partial<Record<ChallengeId, number>> = {};

export interface AuraLevel {
  from: number;    // a partir de quantos pontos
  name: string;
  color: string;   // a cor do medidor
  move: MoveId;    // o que o boneco faz no "Ver Aura" (aura-moves.ts)
}
/** A escala, do nível mais baixo para o mais alto. O primeiro começa em 0. */
const LEVELS: AuraLevel[] = [
  { from: 0, name: "Sem Aura", color: "#8d8a99", move: "maos" },
  { from: 10, name: "Aura a nascer", color: "#2b8fb3", move: "maos" },
  { from: 30, name: "Boa Aura", color: "#3f8f3a", move: "maos" },
  { from: 60, name: "Muita Aura", color: "#7a4bb0", move: "maos" },
  { from: 100, name: "Aura épica", color: "#d9573b", move: "maos" },
  { from: 140, name: "Aura lendária", color: "#d99a1c", move: "maos" },
];

export const auraOf = (id: ChallengeId) => SPECIAL[id] ?? PER_CHALLENGE;

/** O nível em que se está, o seguinte (se houver) e quanto dos pontos dele já se tem, de 0 a 1. */
export function auraLevel(points: number) {
  const i = LEVELS.reduce((best, l, n) => (points >= l.from ? n : best), 0);
  const level = LEVELS[i], next: AuraLevel | null = LEVELS[i + 1] ?? null;
  return { level, next, progress: next ? points / next.from : 1 };
}
