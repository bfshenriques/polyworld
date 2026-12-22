// O mapa-mundo: mostra onde se está e as bandeiras, e escolhe-se nele para onde voar.
import type { FlagSave } from "./flags";
import { Island } from "./islands";
import { nearestPlace, waterName, WORLD_PLACES } from "./places";
import type { Destination } from "./plane";
import type { World } from "./terrain";

const SNAP = 16;       // píxeis: mais perto do que isto, escolhe-se a cidade ou a bandeira

export function mountMapUI(world: World, flags: () => FlagSave[], signal: AbortSignal, on: {
  open: () => void; me: () => { x: number; z: number }; hasPlane: () => boolean; fly: (d: Destination) => void;
}) {
  const $ = (id: string) => document.getElementById(id)!;
  const panel = $("mapa"), scroll = $("mapa-rolo"), map = $("mapa-mundo"), txt = $("mapa-txt");
  const go = $("mapa-voar") as HTMLButtonElement;
  const { planet, europe } = world;
  let dest: Destination | null = null;

  const at = (x: number, z: number) => {
    const { c, r } = planet.toGrid(x, z);
    return { left: planet.wrap(c) / (planet.w - 1), top: 1 - r / planet.h };
  };
  const dot = (cls: string, x: number, z: number, color = "") => {
    const i = document.createElement("i"), p = at(x, z);
    i.className = cls;
    i.style.left = `${p.left * 100}%`; i.style.top = `${p.top * 100}%`;
    if (color) i.style.background = color;
    return i;
  };
  // as cidades da Europa têm de cair onde a grelha dela as põe, que é a mesma do planeta
  const isles = world.islands.filter(t => t instanceof Island);
  const cities = [
    ...WORLD_PLACES.map(([name, lat, lon]) => ({ name, ...europe.fromLatLon(lat, lon) })).filter(p => !isles.some(t => t.covers(p.x, p.z))),
    { name: "Ilha do Pico, Açores", x: world.islands[0].cx, z: world.islands[0].cz },
    ...isles.map(t => t.door),
  ];
  const draw = () => {
    map.querySelectorAll("i").forEach(i => i.remove());
    const me = on.me();
    map.append(...flags().map(f => dot("bandeira", f.x, f.z)), dot("eu", me.x, me.z));
    if (dest) map.append(dot("destino", dest.x, dest.z));
    if (!dest) txt.textContent = on.hasPlane() ? "Toca no mapa para escolheres para onde queres voar." : "Tu és o ponto vermelho. Para voares, faz um avião: está em Fabricar, Viagem.";
    else txt.textContent = `${dest.name}, a ${Math.round(Math.hypot(world.gap(me.x, dest.x), dest.z - me.z)).toLocaleString("pt-PT")} km.` + (on.hasPlane() ? "" : " Para voares até lá, faz um avião: está em Fabricar, Viagem.");
    go.hidden = !dest || !on.hasPlane();
  };
  map.addEventListener("click", e => {
    const b = map.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    let best: Destination | null = null, bd = SNAP;
    for (const p of [...flags().map(f => ({ name: f.nome, x: f.x, z: f.z })), ...cities]) {
      const q = at(p.x, p.z), d = Math.hypot(q.left * b.width - px, q.top * b.height - py);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) {
      const x = planet.x((px / b.width) * (planet.w - 1)), z = planet.z((1 - py / b.height) * planet.h);
      const { lat, lon } = planet.latLon(x, z), near = nearestPlace(lat, lon);
      best = { x, z, name: near.far < 900 ? `Perto de ${near.name}` : waterName(lat, lon, false) };
    }
    dest = best;
    draw();
  }, { signal });
  go.addEventListener("click", () => { const d = dest; show(false); if (d) on.fly(d); }, { signal });

  const show = (v: boolean) => {
    if (!v) { panel.hidden = true; return; }
    on.open();
    dest = null;
    const img = $("mapa-img") as HTMLImageElement;
    if (!img.getAttribute("src")) img.src = img.dataset.src!;   // só se descarrega quando se abre
    panel.hidden = false;
    draw();
    const p = at(on.me().x, on.me().z);
    scroll.scrollLeft = p.left * map.clientWidth - scroll.clientWidth / 2;
    scroll.scrollTop = p.top * map.clientHeight - scroll.clientHeight / 2;
  };
  $("mapa-abrir").addEventListener("click", () => show(panel.hidden), { signal });
  $("mapa-fechar").addEventListener("click", () => show(false), { signal });
  show(false);
  return { close: () => show(false), toggle: () => show(panel.hidden), isOpen: () => !panel.hidden };
}
