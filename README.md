# Terra (protótipo)

Relevo real da Europa em 3D low poly, no browser. Um boneco é largado num ponto aleatório de Portugal e pode andar daí até Moscovo, à Islândia ou ao Cabo Norte.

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

Quando há uma versão nova, o jogo atualiza-se sozinho ao abrir ou ao voltar ao separador, depois de gravar (`src/update.ts`).

## Onde está cada coisa

| Ficheiro | O que faz |
| --- | --- |
| `src/main.ts` | Boneco, câmara, controlos e painel |
| `src/terrain.ts` | O mundo: Portugal, as ilhas e a Europa são grelhas de relevo separadas, cada uma no seu sítio |
| `src/europe.ts` | A Europa: relevo, zonas de natureza, linha da neve, cidades e nomes dos mares |
| `src/ground.ts` | A malha e as cores do chão, feitas aos blocos à volta do boneco |
| `src/noise.ts` | Números pseudo-aleatórios repetíveis |
| `src/azores.ts` | A ilha do Pico: onde fica, o vulcão, o dragão e os esconderijos |
| `src/challenges.ts` | Painel de desafios: a lista do que há para ver e do que já foi visto |
| `src/landmarks.ts` | Marcos da Europa: gigante viking, Pai Natal, Torre Eiffel e Coliseu |
| `src/silhouette.ts` | O boneco visto através das coisas, quando está atrás de árvores, casas ou montes |
| `src/characters.ts` | As duas personagens (fichas com cores e formas) e o ecrã de escolha |
| `src/building.ts` | Construção em madeira: grelha de paredes, portas e telhados, modelos de casas e colisão com as paredes |
| `src/animals.ts` | Animais: espécies, modelos e manadas |
| `src/cart.ts` | O animal domado e a carroça |
| `src/features.ts` | Funcionalidades que se ligam e desligam com `true` ou `false` |
| `src/flags.ts` | Bandeiras: o modelo no mapa e a lista para viajar até elas |
| `src/save.ts` | Gravação do progresso no browser (IndexedDB): jogador e blocos do mundo alterados |
| `src/vegetation.ts` | Árvores e rochas: pinhais e carvalhais no Norte, montado de sobreiros no Alentejo, rochas nas serras |
| `src/style.css`, `src/shell.html` | Aspeto e elementos do ecrã |
| `index.html` | Página usada pelo Vite |
| `public/terrain.json` | Relevo já processado (gerado pelo script abaixo) |
| `tools/build_terrain.py` | Gera o `terrain.json` a partir dos dados reais |
| `public/europa.json`, `tools/build_europe.py` | Relevo da Europa e o script que o gera |
| `public/acores.json`, `tools/build_island.py` | Relevo da ilha do Pico e o script que o gera |
| `tools/build_page.mjs` | Gera uma versão numa só página, com o Babylon.js de um CDN |

## Menu Fabricar

O menu tem separadores por tema (*Ferramentas*, *Viagem* e *Casas*), definidos em `THEMES`, em `src/crafting.ts`. Cada receita (`RECIPES`) e cada obra (`BLUEPRINTS`, em `src/building.ts`) diz em que separador aparece com o campo `theme`.

## Desafios

- O botão "Desafios" abre a lista do que há para descobrir, com "Já visto" ou "Por ver". De propósito, não diz onde fica cada coisa.
- Além do dragão, há quatro marcos: um gigante viking na Noruega, o Pai Natal na Finlândia, a Torre Eiffel de madeira em Paris e o Coliseu de madeira e pedra em Roma. Contam como vistos ao chegar perto, e a câmara mostra-os durante uns segundos.
- Passa-se por baixo da torre e entra-se na arena do Coliseu pelas duas pontas mais compridas. Não se constrói em cima dos marcos.
- A seta do cartão do canto só diz o nome do lugar e a distância: Açores ou, depois de encontrado o dragão, Lisboa para quem anda fora de Portugal.
- O que já foi visto grava-se no registo do jogador (campo `vistos`; o dragão continua em `dragao`).
- **Para outro marco:** o nome em `CHALLENGES` (`src/challenges.ts`), o modelo e uma linha em `SPOTS` (`src/landmarks.ts`).

## Bandeiras

- No separador *Viagem*, a **Bandeira** (4 madeira e 1 pedra) fica plantada à frente do boneco. Só em terra.
- O botão "Bandeiras", que aparece com a primeira, abre a lista: mudar o nome, "Viajar" até lá, ou "Retirar" (pede um segundo toque e devolve 2 madeira).
- **Ligar e desligar:** `bandeiras` em `src/features.ts`. Com `false` desaparecem do menu, do mapa e do ecrã, mas as que já estavam plantadas continuam no jogo gravado e voltam com `true`.

## Animais

- Oito espécies, em manadas: cavalo, boi, burro, ovelha, porco preto, veado, rena e camelo. Cada uma é uma ficha em `SPECIES`, em `src/animals.ts` (tamanhos, cores, orelhas, chifres).
- **Onde vivem:** `mixAt` diz o que há em cada região. Burros em Trás-os-Montes, porcos pretos no Alentejo, bois nos Açores, renas no Ártico, camelos no deserto.
- **O que fazem:** pastam e andam à volta do seu sítio. Os mansos param a olhar para o jogador; os veados e as renas fogem. Não entram no mar nem nos marcos, e não atravessam paredes.
- As manadas são geradas à medida que se anda (até 65 km), sempre nos mesmos sítios, e não se gravam.
- **Ligar e desligar:** `animais` em `src/features.ts`.

## Carroças

- Ao pé de um cavalo, boi ou burro aparece "Domar" (2 comida). O animal fica com arreios vermelhos e segue o jogador. Só se tem um de cada vez: ao trocar, o outro volta a ser livre.
- A **Carroça** (10 madeira e 2 pedra, em *Viagem*) faz-se uma vez e prende-se ao animal. "Subir à carroça" (ou F) para conduzir, "Descer" para voltar a andar a pé.
- Cada um tem o seu jeito, no campo `pull` de `SPECIES`: o cavalo é o mais rápido, o burro não abranda nas subidas e o boi traz mais madeira e pedra.
- A carroça não anda na água. Quando o jogador vai de jangada ou viaja para uma bandeira ou para a fogueira, o animal aparece ao pé dele em terra.
- Grava-se no registo do jogador (campo `animal`); a carroça está nas ferramentas.
- **Ligar e desligar:** `carrocas` em `src/features.ts`. Precisa dos animais ligados.

## Construir em madeira

No menu **Fabricar**, no separador *Casas*:

- **Parede de madeira** (2 madeira): aparece uma sombra transparente à frente do boneco, que o acompanha. "Rodar" (ou R) roda-a, "Pôr aqui" (ou Enter) confirma. Fica vermelha se não der para pôr (falta material, mar, ou já há lá uma parede).
- **Tocar numa parede** mostra setas amarelas: para cima (outro andar), para cada lado (continua a parede) e para a frente (faz um canto na ponta onde se tocou). Cada seta custa 2 madeira e a parede nova fica escolhida, para se continuar. "Retirar" desfaz e devolve 1 madeira.
- **Casa pequena** (24 madeira) e **Casa grande** (60 madeira e 8 pedra, dois andares) já vêm montadas, com porta e telhado.
- As paredes estão numa grelha de 2,2 por 2 unidades, não se atravessam (as portas sim) e o que estiver no sítio da obra (árvores, rochas) desaparece.



O jogo grava sozinho no browser (IndexedDB, base de dados `polyworld`), por isso ao recarregar a página continua-se onde se estava, sem passar pela escolha da personagem.

- Armazém `jogador`: nome, personagem escolhida, posição, direção, km percorridos, inventário, ferramentas, onde está a fogueira e as bandeiras.
- Armazém `mundo`: um registo por bloco (chunk) do mapa onde se apanhou ou construiu alguma coisa, com a lista do que já foi cortado ou apanhado e as peças construídas. Os blocos intactos não se guardam, porque a floresta é gerada sempre igual.
- A posição grava a cada 3 segundos quando o boneco se mexe, e logo ao mudar de separador ou fechar a página. O inventário e o mundo gravam assim que mudam.
- "Recomeçar o jogo" está nas Opções (roda dentada no cartão do canto superior esquerdo). Pede confirmação, apaga tudo e volta à escolha da personagem.
- O progresso fica só neste browser e neste dispositivo.

## Alturas

- **Relevo:** `EXAG`, em `src/terrain.ts`, diz quanto as montanhas são exageradas (12 vezes). Nas ilhas as encostas do meio sobem mais do que o cume, para o Pico ser um cone.
- **Árvores:** em média têm o dobro da altura do boneco. Cada tipo afina-se em `TREE_SIZE`, em `src/vegetation.ts` (largura e altura).
- **Ver o boneco:** a câmara sobe sozinha quando há um monte à frente, e o boneco vê-se, meio transparente, através do que o tapa (`src/silhouette.ts`).
- **Casas:** assentam à altura do chão à porta e o alicerce desce até ao terreno. Cada bloco gravado diz com que `EXAG` as obras foram assentes (campo `relevo`). Se o `EXAG` mudar, voltam a assentar sozinhas ao abrir o jogo.

## A Europa

- Vai da Islândia à Geórgia e do Norte de África ao Cabo Norte, na mesma escala de Portugal (1 unidade = 1 km). De Lisboa a Paris são menos de 3 minutos a direito, até Moscovo uns 8.
- **Encaixe:** a grelha da Europa é a de Portugal prolongada, com as mesmas células. No retângulo de Portugal vale sempre o `terrain.json`, por isso o relevo, as árvores e os jogos gravados daí não mudam. Os blocos da Europa gravam-se com o prefixo `eu_`.
- **Aos bocados:** o chão (até 330 km do boneco) e as árvores (até 110 km) são feitos à medida que se anda, um bloco por imagem, e deitados fora quando ficam longe.
- **Natureza:** `zoneOf` divide o mapa em seis zonas (temperada, mediterrânica, boreal, ártica, estepe e deserto), cada uma com as suas cores e árvores. A altitude da neve desce para norte (`SNOW`).
- **Forma:** para Portugal ficar como estava, a longitude tem a mesma largura em todo o lado. Os países do norte ficam por isso mais largos do que na realidade, cerca do dobro no norte da Noruega.
- **Lagos:** só os maiores e mais baixos têm água, ao nível do mar.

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

- Europa: relevo dos mesmos [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) e linha de costa do global-land-mask. Regenera-se com `python3 tools/build_europe.py` (precisa de numpy, scipy, pillow e global-land-mask), sempre depois do continente.

Para regenerar o continente (Portugal):

```bash
pip install numpy scipy global-land-mask
git clone https://github.com/g2e/etopo10
python3 tools/build_terrain.py etopo10/etopo10_bed_g_i2.bin
```

O próximo salto de qualidade é usar dados com mais detalhe (SRTM ou Copernicus DEM, com 30 a 90 m por célula).

## Ideias para os próximos passos

- Mais desafios e marcos espalhados pela Europa.
- O resto do planeta.
- Ciclo de dia e noite.
- Personagens mais detalhadas: modelos 3D (por exemplo gerados a partir de uma imagem e acabados no Blender), exportados em glTF.
