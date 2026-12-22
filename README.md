# Terra (protótipo)

Relevo real de Portugal em 3D low poly, no browser. Um boneco é largado num ponto aleatório e anda pelo terreno.

## Correr no teu computador

Precisas do [Node.js](https://nodejs.org) 20 ou mais recente.

```bash
npm install
npm run dev
```

Abre o endereço que aparece (por exemplo `http://localhost:5173`). Como o `dev` usa `--host`, também dá para abrir no telemóvel ligado à mesma rede, com o IP do computador.

## Publicar no GitHub Pages

1. Cria um repositório no GitHub e faz push deste projeto para o ramo `main`.
2. No repositório: Settings → Pages → Source: **GitHub Actions**.
3. O workflow em `.github/workflows/pages.yml` compila e publica a cada push. O link fica em `https://<utilizador>.github.io/<repositorio>/`.

## Onde está cada coisa

| Ficheiro | O que faz |
| --- | --- |
| `src/main.ts` | Terreno, boneco, câmara, controlos e painel |
| `src/terrain.ts` | O mundo: o continente e as ilhas são grelhas de relevo separadas, cada uma no seu sítio |
| `src/azores.ts` | A ilha do Pico: onde fica, o vulcão, o dragão e os esconderijos |
| `src/characters.ts` | As duas personagens (fichas com cores e formas) e o ecrã de escolha |
| `src/building.ts` | Construção em madeira: grelha de paredes, portas e telhados, modelos de casas e colisão com as paredes |
| `src/save.ts` | Gravação do progresso no browser (IndexedDB): jogador e blocos do mundo alterados |
| `src/vegetation.ts` | Árvores e rochas: pinhais e carvalhais no Norte, montado de sobreiros no Alentejo, rochas nas serras |
| `src/style.css`, `src/shell.html` | Aspeto e elementos do ecrã |
| `index.html` | Página usada pelo Vite |
| `public/terrain.json` | Relevo já processado (gerado pelo script abaixo) |
| `tools/build_terrain.py` | Gera o `terrain.json` a partir dos dados reais |
| `public/acores.json`, `tools/build_island.py` | Relevo da ilha do Pico e o script que o gera |
| `tools/build_page.mjs` | Gera uma versão numa só página, com o Babylon.js de um CDN |

## Menu Fabricar

O menu tem separadores por tema (*Ferramentas*, *Viagem* e *Casas*), definidos em `THEMES`, em `src/crafting.ts`. Cada receita (`RECIPES`) e cada obra (`BLUEPRINTS`, em `src/building.ts`) diz em que separador aparece com o campo `theme`.

## Construir em madeira

No menu **Fabricar**, no separador *Casas*:

- **Parede de madeira** (2 madeira): aparece uma sombra transparente à frente do boneco, que o acompanha. "Rodar" (ou R) roda-a, "Pôr aqui" (ou Enter) confirma. Fica vermelha se não der para pôr (falta material, mar, ou já há lá uma parede).
- **Tocar numa parede** mostra setas amarelas: para cima (outro andar), para cada lado (continua a parede) e para a frente (faz um canto na ponta onde se tocou). Cada seta custa 2 madeira e a parede nova fica escolhida, para se continuar. "Retirar" desfaz e devolve 1 madeira.
- **Casa pequena** (24 madeira) e **Casa grande** (60 madeira e 8 pedra, dois andares) já vêm montadas, com porta e telhado.
- As paredes estão numa grelha de 2,2 por 2 unidades, não se atravessam (as portas sim) e o que estiver no sítio da obra (árvores, rochas) desaparece.



O jogo grava sozinho no browser (IndexedDB, base de dados `polyworld`), por isso ao recarregar a página continua-se onde se estava, sem passar pela escolha da personagem.

- Armazém `jogador`: nome, personagem escolhida, posição, direção, km percorridos, inventário, ferramentas e onde está a fogueira.
- Armazém `mundo`: um registo por bloco (chunk) do mapa onde se apanhou ou construiu alguma coisa, com a lista do que já foi cortado ou apanhado e as peças construídas. Os blocos intactos não se guardam, porque a floresta é gerada sempre igual.
- A posição grava a cada 3 segundos quando o boneco se mexe, e logo ao mudar de separador ou fechar a página. O inventário e o mundo gravam assim que mudam.
- "Recomeçar o jogo" está nas Opções (roda dentada no cartão do canto superior esquerdo). Pede confirmação, apaga tudo e volta à escolha da personagem.
- O progresso fica só neste browser e neste dispositivo.

## Os Açores e o dragão

- A ilha do Pico fica no mar a oeste de Lisboa. Chega-se lá de jangada (12 madeira), a seguir a seta do cartão do canto. A viagem demora perto de 20 segundos: a distância real foi encurtada e a ilha está 2,5 vezes maior.
- O dragão está a dormir num de 6 esconderijos, sorteado em cada jogo novo. Na ilha, o cartão diz se se está frio, morno, quente ou a ferver. Ao chegar perto ele acorda e o desafio fica cumprido.
- O esconderijo e o desafio cumprido gravam-se no registo do jogador (campo `dragao`). Os jogos gravados antes disto continuam a abrir.
- Para outra ilha: gerar uma grelha como a do Pico e juntá-la à lista de ilhas do `World`, com um `id` próprio (é o prefixo dos blocos gravados).

## Dados do relevo

- Relevo: [ETOPO10](https://github.com/g2e/etopo10), derivado do ETOPO1 da NOAA. Cada célula tem cerca de 18 km, por isso as serras ficam suaves e mais baixas do que na realidade (a Torre aparece com uns 1600 m).
- Cristas nas serras: o script acrescenta ruído "ridged" só acima de 250 m, para dar cumes afiados. É textura inventada por cima do relevo real, não detalhe real.
- Linha de costa: [global-land-mask](https://pypi.org/project/global-land-mask/), com cerca de 1 km de resolução.

- Ilha do Pico: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, AWS Open Data). O relevo é o real, menos a cratera do cimo, que foi alargada para caber a lava e o dragão. Regenera-se com `python3 tools/build_island.py` (precisa de numpy, scipy e pillow).

Para regenerar o continente:

```bash
pip install numpy scipy global-land-mask
git clone https://github.com/g2e/etopo10
python3 tools/build_terrain.py etopo10/etopo10_bed_g_i2.bin
```

O próximo salto de qualidade é usar dados com mais detalhe (SRTM ou Copernicus DEM, com 30 a 90 m por célula).

## Ideias para os próximos passos

- Relevo com mais detalhe e o planeta dividido em blocos que carregam à medida que se anda.
- Apanhar madeira e pedra das árvores e rochas que já existem.
- Ciclo de dia e noite.
- Personagens mais detalhadas: modelos 3D (por exemplo gerados a partir de uma imagem e acabados no Blender), exportados em glTF.
