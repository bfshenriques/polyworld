// O medidor de Aura, que aparece no painel de desafios e no "Ver Aura", e o botão com os pontos.
import { auraLevel, auraText } from "./aura";
import { setButton } from "./icons";

export function mountAuraUI(signal: AbortSignal, on: { toggle: () => void; close: () => void }) {
  const button = document.getElementById("aura-abrir")!, card = document.getElementById("aura")!;
  const close = document.getElementById("aura-fechar")!;
  setButton(button, "aura", "Ver Aura");
  const count = button.querySelector(".conta") ?? button.appendChild(Object.assign(document.createElement("b"), { className: "conta" }));
  const refresh = (points: number) => {
    const { level, next, progress } = auraLevel(points);
    count.textContent = auraText(points);
    document.querySelectorAll<HTMLElement>(".aura-medidor").forEach(m => {
      m.style.setProperty("--cor", level.color);
      m.innerHTML = `<p><b>${level.name}</b><span>${auraText(points)} Aura</span></p><div><i style="width:${progress * 100}%"></i></div><small>${
        next ? `Faltam ${auraText(next.from - points)} para: ${next.name}` : "Estás no nível mais alto!"}</small>`;
    });
  };
  button.addEventListener("click", on.toggle, { signal });
  document.getElementById("desafios-ver-aura")!.addEventListener("click", on.toggle, { signal });
  close.addEventListener("click", on.close, { signal });
  const show = (v: boolean) => {
    card.hidden = !v;
    document.body.classList.toggle("a-ver-aura", v);
    if (v) close.focus({ preventScroll: true });
  };
  show(false);
  return { refresh, show };
}
