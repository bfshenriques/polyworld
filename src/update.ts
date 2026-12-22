// Atualização automática: o browser pode guardar a página antiga durante uns minutos depois de se publicar.
// Cada compilação leva um número (a hora a que foi feita), que também fica em version.json. Se o publicado
// for mais recente do que este, a página volta a abrir com outro endereço, que ainda não está guardado.
declare const __BUILD__: number;
export const BUILD = typeof __BUILD__ === "undefined" ? 0 : __BUILD__; // 0 = em desenvolvimento, não verifica
const TRIED = "terra.atualizacao";
const RETRY = 120_000;                          // se continuar antiga, só volta a tentar passados 2 minutos

// Verifica ao abrir e sempre que se volta ao separador. "save" grava o jogo antes de recarregar.
export function keepUpdated(save: () => Promise<unknown>) {
  if (!BUILD) return;
  let busy = false;
  const check = async () => {
    if (busy || document.hidden) return;
    busy = true;
    try {
      const r = await fetch(`version.json?t=${Date.now()}`, { cache: "no-store" });
      const latest: unknown = r.ok ? (await r.json()).build : 0;
      if (typeof latest !== "number" || latest <= BUILD) return;
      if (Date.now() - Number(sessionStorage.getItem(TRIED) ?? 0) < RETRY) return;
      sessionStorage.setItem(TRIED, String(Date.now()));
      await save();
      location.replace(`${location.pathname}?v=${latest}`);
    } catch { /* sem rede ou sem armazenamento: joga-se com a versão que há */ } finally { busy = false; }
  };
  document.addEventListener("visibilitychange", () => void check());
  void check();
}
