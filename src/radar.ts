// O radar: diz se se está quente ou frio para o desafio mais próximo por descobrir, ou para um que se escolha.
// Do mais próximo não diz o nome nem a distância: descobrir é que é o desafio. As cores e as distâncias estão em heat.ts.
import { CHALLENGES, PLACES, type ChallengeId } from "./challenges";
import { heatOf } from "./heat";
import { isLegend, legendHours, legendOpen } from "./legends";

const FARTHER = 1.5;     // só larga o desafio que segue quando ele está este número de vezes mais longe do que outro...
const MARGIN = 30;       // ...e mais estes km, para não andar a saltar entre dois
const NOTICE = 0.5;      // km a andar para se dizer que se está a aquecer ou a arrefecer
const FORGET = 2500;     // ms sem mudar nada até deixar de o dizer
const BUZZ = [120, 80, 120];

export function mountRadarUI(seen: Set<string>, signal: AbortSignal, on: {
  distance: (id: ChallengeId) => number | null;   // km até se encontrar, ou null se não estiver em sítio nenhum
  chosen: () => ChallengeId | null;               // null: o mais próximo
  choose: (id: ChallengeId | null) => void;
}) {
  const $ = (id: string) => document.getElementById(id)!;
  const card = $("radar"), label = $("radar-calor"), trend = $("radar-rumo"), button = $("radar-abrir");
  const pick = $("radar-escolha") as HTMLSelectElement;
  let locked: ChallengeId | null = null;                 // o mais próximo que se está a seguir
  let was: { id: ChallengeId; km: number; step: number; at: number } | null = null;
  let way = "";

  const nearest = () => {
    const open = CHALLENGES.flatMap(c => {
      const km = seen.has(c.id) || !legendOpen(c.id) ? null : on.distance(c.id);
      return km === null ? [] : [{ id: c.id, km }];
    });
    if (!open.length) return locked = null;
    const best = open.reduce((a, b) => (b.km < a.km ? b : a)), now = open.find(o => o.id === locked);
    if (!now || now.km > best.km * FARTHER + MARGIN) locked = best.id;
    return locked;
  };

  // os que ainda se podem procurar, por continente
  let listed = "";
  const list = () => {
    const left = CHALLENGES.filter(c => !seen.has(c.id) && on.distance(c.id) !== null);
    const sig = left.map(c => c.id).join();
    if (sig !== listed || !pick.options.length) {
      listed = sig;
      pick.replaceChildren(new Option("O mais próximo", ""), ...Object.entries(PLACES).flatMap(([place, name]) => {
        const here = left.filter(c => c.place === place);
        if (!here.length) return [];
        const group = Object.assign(document.createElement("optgroup"), { label: name });
        group.append(...here.map(c => new Option(c.name, c.id)));
        return [group];
      }));
    }
    const value = on.chosen() ?? "";
    if (pick.value !== value) pick.value = value;
  };

  const update = () => {
    list();
    const chosen = on.chosen(), id = chosen ?? nearest(), km = id && on.distance(id);
    card.classList.toggle("lendario", !!id && isLegend(id));
    card.classList.toggle("parado", km === null);
    if (id === null || km === null) {
      was = null;
      label.textContent = "Sem sinal";
      trend.textContent = "Agora não há nada por encontrar.";
      for (const el of [card, button]) el.style.removeProperty("--calor");
      return;
    }
    const heat = heatOf(id, km), now = performance.now();
    if (was?.id !== id) { was = { id, km, step: heat.step, at: now }; way = ""; }
    if (Math.abs(km - was.km) >= NOTICE) { way = km < was.km ? "aquecer" : "arrefecer"; was.km = km; was.at = now; }
    else if (now - was.at > FORGET) way = "";
    if (heat.step === 0 && was.step > 0 && card.offsetParent) navigator.vibrate?.(BUZZ);
    was.step = heat.step;
    for (const el of [card, button]) el.style.setProperty("--calor", heat.color);
    card.style.setProperty("--pulso", `${heat.pulse}s`);
    if (label.textContent !== heat.label) label.textContent = heat.label;
    const closed = !legendOpen(id);
    const text = closed ? `Só aparece ${legendHours(id)}` : way === "aquecer" ? "▲ A aquecer" : way === "arrefecer" ? "▼ A arrefecer" : "Anda e vê se aquece";
    if (trend.textContent !== text) trend.textContent = text;
    trend.dataset.rumo = closed ? "" : way;
  };

  pick.addEventListener("change", () => {
    on.choose((pick.value || null) as ChallengeId | null);
    pick.blur();                                         // o teclado volta a ser do jogo
    update();
  }, { signal });
  return { update };
}
