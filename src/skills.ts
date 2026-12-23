// Habilidades: aprendem-se uma vez, em troca de material, no separador "Habilidades" do menu Fabricar.
// Para outra habilidade basta uma linha em SKILLS e perguntar por ela com skills.has("id") onde fizer falta.
import type { BuildOption, Inventory } from "./crafting";
import { FEATURES } from "./features";

// Os jogos gravam o id: não mudar os que já existem
export type SkillId = "pecuaria" | "mineiro" | "pedreiro" | "montar" | "pilotar" | "futebol";
// O que já se fez e que algumas habilidades pedem. Grava-se no registo do jogador.
export interface Progress { carroca: boolean; voos: number }
interface Need { text: string; done: boolean }
export const PILOT_TRIPS = 5;    // viagens de avião sozinho antes de se poder pilotar
interface Skill { id: SkillId; name: string; what: string; cost: BuildOption["cost"]; learned: string; on: boolean; needs?: (knows: (id: SkillId) => boolean, p: Progress) => Need[] }
export const SKILLS: Skill[] = [
  {
    id: "pecuaria", name: "Pecuária", cost: { madeira: 20, comida: 10 },
    what: "Transformas paredes de madeira numa cerca. Os animais que lá deixares dão-te comida.",
    learned: "Aprendeste pecuária! Fecha um quadrado com paredes de madeira para fazeres uma cerca.",
    on: FEATURES.animais && FEATURES.carrocas && FEATURES.cercas,
  },
  {
    // o preço é o que se tira das rochas: só chega a mineiro quem já partiu umas quantas
    id: "mineiro", name: "Mineiro", cost: { pedra: 30, metal: 10 },
    what: "Tiras o dobro da pedra e do metal das rochas da serra. As outras também passam a dar metal.",
    learned: "Já és mineiro! Cada rocha dá-te mais pedra e mais metal.",
    on: true,
  },
  {
    id: "pedreiro", name: "Pedreiro", cost: { pedra: 40, madeira: 10 },
    what: "Constróis em pedra: muros, uma casa, uma torre e um castelo.",
    learned: "Já és pedreiro! As construções em pedra estão em Fabricar, Casas.",
    on: true,
  },
  {
    id: "montar", name: "Montar", cost: { comida: 20, madeira: 5 },
    what: "Montas os cavalos que domares. E, se encontrares o bando, um T-Rex.",
    learned: "Já sabes montar! Doma um cavalo e carrega em Montar.",
    on: FEATURES.animais && FEATURES.carrocas && FEATURES.montar,
  },
  {
    id: "pilotar", name: "Pilotar o avião", cost: { metal: 50, madeira: 30, comida: 20 },
    what: "Guias tu o avião: viras, sobes, desces e aceleras.",
    learned: "Já és piloto! Carrega em Voar e guia tu o avião.",
    on: FEATURES.aviao && FEATURES.animais && FEATURES.carrocas && FEATURES.montar,
    needs: (knows, p) => [
      { text: "Saber montar", done: knows("montar") },
      { text: "Andar de carroça", done: p.carroca },
      { text: `Viagens de avião: ${Math.min(p.voos, PILOT_TRIPS)}/${PILOT_TRIPS}`, done: p.voos >= PILOT_TRIPS },
    ],
  },
  {
    id: "futebol", name: "Futebol", cost: { madeira: 10, comida: 10 },
    what: "Tens uma bola para dares chutos onde quiseres.",
    learned: "Já sabes jogar à bola! Carrega em Futebol e a bola aparece.",
    on: FEATURES.futebol,
  },
];

// O que dá uma rocha. O metal só sai com picareta: sem ela, "metal" é o que lá fica.
export function rockYield(mountain: boolean, miner: boolean) {
  if (mountain) return miner ? { pedra: 10, metal: 6 } : { pedra: 5, metal: 3 };
  return miner ? { pedra: 4, metal: 1 } : { pedra: 2, metal: 0 };
}

export class Skills {
  private readonly known: Set<string>;
  constructor(saved: string[] = [], readonly progress: Progress = { carroca: false, voos: 0 }) { this.known = new Set(saved); }
  has(id: SkillId) { return this.known.has(id); }
  private needs(s: Skill) { return s.needs?.(id => this.has(id), this.progress) ?? []; }
  // Pilota quem aprendeu (ou qualquer um, se a habilidade estiver desligada em features.ts)
  get canPilot() { return this.has("pilotar") || !SKILLS.find(s => s.id === "pilotar")!.on; }
  // Paga e aprende. Devolve o que dizer ao jogador, ou null se não deu.
  learn(id: string, inv: Inventory) {
    const s = SKILLS.find(k => k.id === id);
    if (!s || this.known.has(id) || !inv.canPay(s.cost) || this.needs(s).some(n => !n.done)) return null;
    this.known.add(id);
    inv.pay(s.cost);
    return s.learned;
  }
  options(): BuildOption[] {
    return SKILLS.filter(s => s.on).map(s => ({
      id: s.id, theme: "habilidades", name: s.name, what: s.what, cost: s.cost, verb: "Aprender",
      owned: () => (this.known.has(s.id) ? "Já sabes" : ""),
      requires: () => (this.known.has(s.id) ? [] : this.needs(s)),
    }));
  }
  toJSON() { return [...this.known]; }
}
