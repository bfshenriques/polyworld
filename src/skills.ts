// Habilidades: aprendem-se uma vez, em troca de material, no separador "Habilidades" do menu Fabricar.
// Para outra habilidade basta uma linha em SKILLS e perguntar por ela com skills.has("id") onde fizer falta.
import type { BuildOption, Inventory } from "./crafting";
import { FEATURES } from "./features";

// Os jogos gravam o id: não mudar os que já existem
export type SkillId = "pecuaria" | "mineiro" | "pedreiro" | "montar";
interface Skill { id: SkillId; name: string; what: string; cost: BuildOption["cost"]; learned: string; on: boolean }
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
];

// O que dá uma rocha. O metal só sai com picareta: sem ela, "metal" é o que lá fica.
export function rockYield(mountain: boolean, miner: boolean) {
  if (mountain) return miner ? { pedra: 10, metal: 6 } : { pedra: 5, metal: 3 };
  return miner ? { pedra: 4, metal: 1 } : { pedra: 2, metal: 0 };
}

export class Skills {
  private readonly known: Set<string>;
  constructor(saved: string[] = []) { this.known = new Set(saved); }
  has(id: SkillId) { return this.known.has(id); }
  // Paga e aprende. Devolve o que dizer ao jogador, ou null se não deu.
  learn(id: string, inv: Inventory) {
    const s = SKILLS.find(k => k.id === id);
    if (!s || this.known.has(id) || !inv.canPay(s.cost)) return null;
    this.known.add(id);
    inv.pay(s.cost);
    return s.learned;
  }
  options(): BuildOption[] {
    return SKILLS.filter(s => s.on).map(s => ({
      id: s.id, theme: "habilidades", name: s.name, what: s.what, cost: s.cost, verb: "Aprender",
      owned: () => (this.known.has(s.id) ? "Já sabes" : ""),
    }));
  }
  toJSON() { return [...this.known]; }
}
