// Desafios lendários: valem mais Aura (PER_LEGEND, em aura.ts) e só existem a certas horas do dia.
// As horas são as do relógio do aparelho de quem joga.
// Para outro: uma linha em LEGENDS, com o id que tem em challenges.ts, e o modelo do marco a perguntar por legendOpen.
import type { ChallengeId } from "./challenges";

type Clock = [hour: number, minute: number];
/** De que horas a que horas se pode encontrar cada um. Tem de começar e acabar no mesmo dia. */
const LEGENDS: Partial<Record<ChallengeId, { from: Clock; to: Clock }>> = {
  atlantida: { from: [18, 30], to: [22, 30] },
};

const minutes = ([h, m]: Clock) => h * 60 + m;
const text = ([h, m]: Clock) => `${h}h${String(m).padStart(2, "0")}`;

export const isLegend = (id: ChallengeId) => !!LEGENDS[id];
export function legendOpen(id: ChallengeId, now = new Date()) {
  const l = LEGENDS[id], t = minutes([now.getHours(), now.getMinutes()]);
  return !l || (t >= minutes(l.from) && t < minutes(l.to));
}
/** "das 18h30 às 22h30"; vazio se não for lendário */
export function legendHours(id: ChallengeId) {
  const l = LEGENDS[id];
  return l ? `das ${text(l.from)} às ${text(l.to)}` : "";
}
