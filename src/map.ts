// O mapa-mundo: mostra a parte do mundo por onde já se passou, onde se está e as bandeiras, e escolhe-se nele para onde voar.
import type { Explored } from "./explored";
import type { FlagSave } from "./flags";
import { Island } from "./islands";
import { nearestPlace, waterName, WORLD_PLACES } from "./places";
import type { Destination } from "./plane";
import type { World } from "./terrain";

const SNAP = 16;       // píxeis: mais perto do que isto, escolhe-se a cidade ou a bandeira
const MAX_ZOOM = 16;   // 1 = o mundo inteiro
const DRAG = 5;        // píxeis: a partir daqui, com o rato, é arrastar e não escolher

export function mountMapUI(world: World, explored: Explored, flags: () => FlagSave[], signal: AbortSignal, on: {
  open: () => void; me: () => { x: number; z: number }; hasPlane: () => boolean; fly: (d: Destination) => void;
}) {
  const $ = (id: string) => document.getElementById(id)!;
  const panel = $("mapa"), scroll = $("mapa-rolo"), map = $("mapa-mundo"), txt = $("mapa-txt");
  const go = $("mapa-voar") as HTMLButtonElement;
  const { planet, europe } = world;
  const more = $("mapa-mais") as HTMLButtonElement, less = $("mapa-menos") as HTMLButtonElement;
  const canvas = $("mapa-img") as HTMLCanvasElement;
  canvas.width = explored.w; canvas.height = explored.h;
  let dest: Destination | null = null, zoom = 1;
  let picture: Promise<HTMLImageElement> | null = null;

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
    if (!dest) txt.textContent = on.hasPlane() ? "O mapa desenha-se por onde passas. Toca nele para escolheres para onde queres voar." : "O mapa desenha-se por onde passas. Para voares, faz um avião: está em Fabricar, Viagem.";
    else txt.textContent = `${dest.name}, a ${Math.round(Math.hypot(world.gap(me.x, dest.x), dest.z - me.z)).toLocaleString("pt-PT")} km.` + (on.hasPlane() ? "" : " Para voares até lá, faz um avião: está em Fabricar, Viagem.");
    go.hidden = !dest || !on.hasPlane();
    $("mapa-leg-bandeira").hidden = !flags().length;
    $("mapa-leg-destino").hidden = !dest;
  };
  // Aproximar ou afastar, com um ponto do mapa (de 0 a 1) a ficar no meio da janela
  const setZoom = (z: number, left: number, top: number) => {
    zoom = Math.max(1, Math.min(MAX_ZOOM, z));
    map.style.setProperty("--zoom", String(zoom));
    less.disabled = zoom === 1; more.disabled = zoom === MAX_ZOOM;
    scroll.scrollLeft = left * map.clientWidth - scroll.clientWidth / 2;
    scroll.scrollTop = top * map.clientHeight - scroll.clientHeight / 2;
  };
  const zoomBy = (k: number) => setZoom(zoom * k, (scroll.scrollLeft + scroll.clientWidth / 2) / map.clientWidth, (scroll.scrollTop + scroll.clientHeight / 2) / map.clientHeight);
  more.addEventListener("click", () => zoomBy(2), { signal });
  less.addEventListener("click", () => zoomBy(0.5), { signal });
  let wheel = 0;
  scroll.addEventListener("wheel", e => {
    e.preventDefault();
    wheel += e.deltaMode ? e.deltaY * 33 : e.deltaY;
    if (Math.abs(wheel) < 90) return;
    zoomBy(wheel < 0 ? 2 : 0.5);
    wheel = 0;
  }, { signal, passive: false });
  // com o rato arrasta-se o mapa (com o dedo, o browser já o faz)
  let drag: { x: number; y: number; left: number; top: number } | null = null, dragged = false;
  scroll.addEventListener("pointerdown", e => {
    dragged = false;
    if (e.pointerType === "mouse" && e.button === 0) drag = { x: e.clientX, y: e.clientY, left: scroll.scrollLeft, top: scroll.scrollTop };
  }, { signal });
  window.addEventListener("pointermove", e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > DRAG) dragged = true;
    if (dragged) { scroll.scrollLeft = drag.left - dx; scroll.scrollTop = drag.top - dy; }
  }, { signal });
  window.addEventListener("pointerup", () => { drag = null; }, { signal });
  map.addEventListener("click", e => {
    if (dragged) return;
    const b = map.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    let best: Destination | null = null, bd = SNAP;
    for (const p of [...flags().map(f => ({ name: f.nome, x: f.x, z: f.z })), ...cities.filter(c => explored.knows(c.x, c.z))]) {
      const q = at(p.x, p.z), d = Math.hypot(q.left * b.width - px, q.top * b.height - py);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best) {
      const x = planet.x((px / b.width) * (planet.w - 1)), z = planet.z((1 - py / b.height) * planet.h);
      const { lat, lon } = planet.latLon(x, z), near = nearestPlace(lat, lon);
      // do que está por descobrir não se diz nada, nem se é terra ou mar
      best = { x, z, name: !explored.knows(x, z) ? "Sítio por descobrir" : near.far < 900 ? `Perto de ${near.name}` : waterName(lat, lon, false) };
    }
    dest = best;
    draw();
  }, { signal });
  go.addEventListener("click", () => { const d = dest; show(false); if (d) on.fly(d); }, { signal });

  const show = (v: boolean) => {
    if (!v) { panel.hidden = true; return; }
    on.open();
    dest = null;
    panel.hidden = false;
    draw();
    const p = at(on.me().x, on.me().z);
    setZoom(MAX_ZOOM, p.left, p.top);
    // a imagem só se descarrega quando se abre o mapa pela primeira vez
    picture ??= new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img); img.onerror = reject;
      img.src = canvas.dataset.src!;
    });
    picture.then(img => {
      const known = explored.paint(canvas.getContext("2d")!, img);
      // abre com o que já se conhece ao meio, tão perto quanto der para caber tudo
      const w = map.clientWidth / zoom, h = map.clientHeight / zoom;
      let z = MAX_ZOOM;
      while (z > 1 && (known.w * w * z > scroll.clientWidth || known.h * h * z > scroll.clientHeight)) z /= 2;
      setZoom(z, known.x, known.y);
    }).catch(err => { picture = null; console.warn("Sem a imagem do mapa:", err); });
  };
  $("mapa-abrir").addEventListener("click", () => show(panel.hidden), { signal });
  $("mapa-fechar").addEventListener("click", () => show(false), { signal });
  show(false);
  return { close: () => show(false), toggle: () => show(panel.hidden), isOpen: () => !panel.hidden };
}
