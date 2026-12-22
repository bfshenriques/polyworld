// Habilidades: aprendem-se uma vez, em troca de material, no separador "Habilidades" do menu Fabricar.
// Para outra habilidade basta uma linha em SKILLS e perguntar por ela com skills.has("id") onde fizer falta.
import type { BuildOption, Inventory } from "./crafting";
import { FEATURES } from "./features";

// Os jogos gravam o id: não mudar os que já existem
export type SkillId = "pecuaria";
interface Skill { id: SkillId; name: string; what: string; cost: BuildOption["cost"]; learned: string; on: boolean }
export const SKILLS: Skill[] = [
  {
    id: "pecuaria", name: "Pecuária", cost: { madeira: 20, comida: 10 },
    what: "Transformas paredes de madeira numa cerca. Os animais que lá deixares dão-te comida.",
    learned: "Aprendeste pecuária! Fecha um quadrado com paredes de madeira para fazeres uma cerca.",
    on: FEATURES.animais && FEATURES.carrocas && FEATURES.cercas,
  },
];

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
