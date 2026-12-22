// Os botões para pôr no boneco a cara de uma foto. Estão no ecrã de escolha e nas Opções.
import type { Face } from "./head";
import { setButton } from "./icons";

export type Faces = Record<string, Face>;      // a cara de cada personagem, pelo id

// "change" recebe a cara nova, ou null para voltar à de origem. "busy" avisa enquanto a foto é lida.
export function mountFaceUI(box: HTMLElement, face: Face | null, signal: AbortSignal, change: (f: Face | null) => void, busy: (on: boolean) => void = () => {}) {
  const button = () => Object.assign(document.createElement("button"), { type: "button" });
  const pick = button(), beard = button(), remove = button();
  const file = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", hidden: true });
  const note = document.createElement("p");
  note.setAttribute("role", "status");
  let reading = false;

  const draw = () => {
    setButton(pick, "foto", face ? "Outra foto" : "Usar uma foto");
    setButton(beard, "barba", "Barba");
    beard.setAttribute("aria-pressed", String(!!face?.showBeard));
    setButton(remove, "tirar", "Tirar a cara da foto");
    beard.hidden = remove.hidden = !face;
    for (const b of [pick, beard, remove]) b.disabled = reading;
    note.hidden = !note.textContent;
  };
  const say = (text: string) => { note.textContent = text; draw(); };

  pick.addEventListener("click", () => file.click(), { signal });
  file.addEventListener("change", async () => {
    const photo = file.files?.[0];
    file.value = "";          // para se poder escolher outra vez a mesma
    if (!photo || reading) return;
    reading = true; busy(true);
    say("A ler a foto…");
    let problem = "";
    try {
      const { faceFromPhoto } = await import("./photo");
      const next = await faceFromPhoto(photo);
      if (signal.aborted) return;
      face = next;
      change(face);
    } catch (err) {
      console.warn("Foto:", err);
      problem = err instanceof Error && err.name === "PhotoError" ? err.message : "Não consegui usar essa foto. Tenta outra vez.";
    }
    reading = false; busy(false);
    say(problem);
  }, { signal });
  beard.addEventListener("click", () => {
    if (!face) return;
    face = { ...face, showBeard: !face.showBeard };
    change(face); say("");
  }, { signal });
  remove.addEventListener("click", () => { face = null; change(null); say(""); }, { signal });

  box.replaceChildren(pick, beard, remove, file, note);
  draw();
}
