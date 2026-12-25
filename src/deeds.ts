// O que dá Aura sem ser desafio e se pode repetir: domar animais, fazer cercas, montar o T-Rex e pilotar.
// Guarda-se quantas vezes se fez cada coisa, e não os pontos. Os valores estão em ALL_DEEDS, em aura.ts.
import { DEEDS, type DeedId } from "./aura";
import type { PlayerSave } from "./save";

export interface DeedsSave {
  vezes: Partial<Record<DeedId, number>>;
  km: Partial<Record<DeedId, number>>;    // os que já se fizeram desde a última vez que contou
  cercas: string[];                       // quadrados que já fizeram parte de uma cerca que contou
}

export class Deeds {
  private readonly times: DeedsSave["vezes"];
  private readonly km: DeedsSave["km"];
  private readonly fenced: Set<string>;
  constructor(saved: DeedsSave | undefined) {
    this.times = { ...saved?.vezes }; this.km = { ...saved?.km }; this.fenced = new Set(saved?.cercas);
  }
  save(): DeedsSave { return { vezes: this.times, km: this.km, cercas: [...this.fenced] }; }

  count(id: DeedId) { return this.times[id] ?? 0; }
  points() { return DEEDS.reduce((sum, d) => sum + this.count(d.id) * d.points, 0); }
  add(id: DeedId) { this.times[id] = this.count(id) + 1; this.km[id] = 0; }
  travel(id: DeedId, km: number) { this.km[id] = (this.km[id] ?? 0) + km; }
  // Montar e desmontar sem sair do sítio não conta: é preciso ter andado os km pedidos desde a última vez
  due(id: DeedId) { return !this.count(id) || (this.km[id] ?? 0) >= (DEEDS.find(d => d.id === id)!.every ?? 0); }
  // Desfazer uma cerca e fazê-la outra vez no mesmo sítio também não
  fence(cells: [number, number][]) {
    const keys = cells.map(String), fresh = keys.every(k => !this.fenced.has(k));
    for (const k of keys) this.fenced.add(k);
    return fresh;
  }
}

// Os jogos de antes de isto existir começam com o que o jogador já tem
export function deedsFrom(saved: PlayerSave | null) {
  const deeds = new Deeds(saved?.feitos);
  if (!saved || saved.feitos) return deeds;
  const pens = saved.cercas ?? [], ride = saved.montada;
  const tamed = (saved.animal ? 1 : 0) + (saved.seguem?.length ?? 0) + (ride?.montado === "cavalo" ? 1 : 0) + pens.reduce((n, p) => n + p.animais.length, 0);
  for (let i = 0; i < tamed; i++) deeds.add("domar");
  for (const p of pens) if (deeds.fence(p.celulas)) deeds.add("cerca");
  if (ride && ride.trex !== null) deeds.add("trex");
  return deeds;
}
