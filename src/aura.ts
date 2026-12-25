// Aura: os pontos que se ganham com os desafios e a jogar, e a escala de níveis.
// Tudo o que é para afinar está nas listas aqui em cima. A Aura não se grava: conta-se sempre a partir dos desafios
// e das outras coisas que já se fizeram. Por isso, mudar um valor muda logo a Aura de toda a gente, também nos jogos já começados.
import type { MoveId } from "./aura-moves";
import type { ChallengeId } from "./challenges";
import { FEATURES } from "./features";
import { isLegend } from "./legends";

/** Quanto dá cada desafio, se não disser outra coisa em SPECIAL. */
const PER_CHALLENGE = 200;

/** Quanto dá um desafio lendário (legends.ts). */
const PER_LEGEND = 500;

/** A parte que se recebe de um desafio a que se apontou a bússola. O radar não tira nada. */
const WITH_COMPASS = 0.5;

/** Desafios que dão mais ou menos do que os outros. Por exemplo: { lua: 400, galinha: 300 } */
const SPECIAL: Partial<Record<ChallengeId, number>> = {};

/** O que também dá Aura, sempre que se faz (deeds.ts). Os jogos gravam o id: não mudar os que já existem. */
export type DeedId = "domar" | "cerca" | "trex" | "pilotar";
interface Deed { id: DeedId; name: string; points: number; every?: number /* km a fazer até voltar a contar */; on: boolean }
const HERDS = FEATURES.animais && FEATURES.carrocas;
const ALL_DEEDS: Deed[] = [
  { id: "domar", name: "Domar um animal", points: 10, on: HERDS },
  { id: "cerca", name: "Criar uma cerca", points: 10, on: HERDS && FEATURES.cercas },
  { id: "trex", name: "Montar o T-Rex", points: 15, every: 1000, on: HERDS && FEATURES.montar },
  { id: "pilotar", name: "Pilotar o avião", points: 15, every: 5000, on: FEATURES.aviao },
];
export const DEEDS = ALL_DEEDS.filter(d => d.on);

export interface AuraLevel {
  from: number;    // a partir de quantos pontos
  name: string;
  color: string;   // a cor do medidor
  move: MoveId;    // o que o boneco faz no "Ver Aura" (aura-moves.ts)
}
/** A escala, do nível mais baixo para o mais alto. O primeiro começa em 0. */
const LEVELS: AuraLevel[] = [
  { from: 0, name: "Sem Aura", color: "#8d8a99", move: "maos" },
  { from: 100, name: "Aura a nascer", color: "#2b8fb3", move: "maos" },
  { from: 500, name: "Boa Aura", color: "#3f8f3a", move: "maos" },
  { from: 1500, name: "Muita Aura", color: "#7a4bb0", move: "maos" },
  { from: 4000, name: "Aura épica", color: "#d9573b", move: "maos" },
  { from: 10000, name: "Aura lendária", color: "#d99a1c", move: "maos" },
];

/** 10000 escreve-se "10 000". */
export const auraText = (points: number) => points.toLocaleString("pt-PT");

export function auraOf(id: ChallengeId, compass = false) {
  const full = SPECIAL[id] ?? (isLegend(id) ? PER_LEGEND : PER_CHALLENGE);
  return compass ? Math.round(full * WITH_COMPASS) : full;
}

/** O nível em que se está, o seguinte (se houver) e quanto dos pontos dele já se tem, de 0 a 1. */
export function auraLevel(points: number) {
  const i = LEVELS.reduce((best, l, n) => (points >= l.from ? n : best), 0);
  const level = LEVELS[i], next: AuraLevel | null = LEVELS[i + 1] ?? null;
  return { level, next, progress: next ? points / next.from : 1 };
}
