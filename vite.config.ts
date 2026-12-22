import { defineConfig } from "vite";
// número desta compilação, para o jogo saber quando há uma versão mais recente (ver src/update.ts)
const build = Date.now();
// base "./" para funcionar em https://<utilizador>.github.io/<repositorio>/
export default defineConfig(({ command }) => ({
  base: "./",
  define: { __BUILD__: command === "build" ? build : 0 },
  plugins: [{
    name: "versao",
    apply: "build",
    generateBundle() { this.emitFile({ type: "asset", fileName: "version.json", source: JSON.stringify({ build }) }); },
  }],
}));
