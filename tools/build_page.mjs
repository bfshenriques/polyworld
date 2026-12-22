// Gera uma página única (sem Vite) para pré-visualizar ou partilhar: babylon.js vem de um CDN.
// Uso: node tools/build_page.mjs [--local]   (--local usa node_modules/babylonjs, para testes offline)
import { build } from "esbuild";
import { basename, join } from "node:path";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, cpSync } from "node:fs";

const local = process.argv.includes("--local");
const out = local ? "page-test" : "page";
mkdirSync(out, { recursive: true });
const js = (await build({
  entryPoints: ["src/main.ts"], bundle: true, write: false, format: "iife", target: "es2020",
  plugins: [{
    // import … from "ficheiro?url": copia o ficheiro para o pé da página e devolve o nome
    name: "url",
    setup(b) {
      b.onResolve({ filter: /\?url$/ }, a => ({ path: join(a.resolveDir, a.path.slice(0, -4)), namespace: "url" }));
      b.onLoad({ filter: /.*/, namespace: "url" }, a => {
        copyFileSync(a.path, `${out}/${basename(a.path)}`);
        return { contents: `export default ${JSON.stringify(basename(a.path))}` };
      });
    },
  }],
  alias: { "@babylonjs/core": "./tools/babylon-global.cjs" },
})).outputFiles[0].text;
const babylon = local ? "babylon.js" : "https://cdn.jsdelivr.net/npm/babylonjs@9.28.0/babylon.js";
if (local) copyFileSync("node_modules/babylonjs/babylon.js", `${out}/babylon.js`);
for (const f of ["terrain.json", "acores.json", "ilhas.json", "europa.json"]) copyFileSync(`public/${f}`, `${out}/${f}`);
for (const d of ["mundo", "cara"]) cpSync(`public/${d}`, `${out}/${d}`, { recursive: true });
writeFileSync(`${out}/index.html`, `<meta charset="utf-8">
<title>Protótipo Terra</title>
<meta name="claude:search" content="Protótipo de jogo 3D no browser com o relevo real de Portugal em estilo low poly. Um boneco de chapéu é largado num ponto aleatório e anda pelo terreno com teclado ou joystick, vendo onde está, a altitude e a distância percorrida. Parece um pequeno jogo de exploração de mundo aberto.">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;700&family=Nunito:wght@400;700;800&display=swap" rel="stylesheet">
<style>${readFileSync("src/style.css", "utf8")}</style>
<body class="a-escolher">
${readFileSync("src/shell.html", "utf8")}
<script src="${babylon}"></script>
<script>
${js}</script>
`);
console.log("ok", out, (js.length / 1024).toFixed(0) + " KB de código do jogo");
