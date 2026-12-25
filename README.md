# Terra (protótipo)

Relevo real do mundo inteiro em 3D low poly, no browser. Um boneco é largado num ponto aleatório de Portugal e pode ir daí a qualquer continente, a pé, de barco ou de avião.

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
| `src/terrain.ts` | O mundo: Portugal, as ilhas, a Europa e o resto do planeta são grelhas de relevo separadas, cada uma no seu sítio |
| `src/europe.ts` | A Europa: relevo, zonas de natureza, linha da neve, cidades e nomes dos mares |
| `src/planet.ts` | O resto do planeta: ladrilhos de relevo pedidos à medida que se anda, lagos, climas e a volta ao mundo |
| `src/places.ts` | Cidades e lugares do mundo, e os nomes dos mares e lagos |
| `src/plane.ts` | O avião e o barco rápido: modelos e voo |
| `src/rocket.ts` | O foguetão: modelo, sítio onde pousa, descolagem e aterragem |
| `src/space.ts` | A cena do espaço: Terra, Lua, estrelas e o caminho do foguetão |
| `src/map.ts` | O mapa-mundo, para escolher para onde voar |
| `src/explored.ts` | A parte do mapa por onde já se passou |
| `src/ground.ts` | A malha e as cores do chão, feitas aos blocos à volta do boneco |
| `src/noise.ts` | Números pseudo-aleatórios repetíveis |
| `src/azores.ts` | A ilha do Pico: onde fica, o vulcão, o dragão e os esconderijos |
| `src/islands.ts` | As ilhas com relevo próprio (as outras oito dos Açores, Madeira, Tenerife, Santorini, Páscoa, Galápagos, Tortuga e mais doze): nomes, natureza e animais |
| `src/challenges.ts` | Painel de desafios: a lista do que há para ver e do que já foi visto |
| `src/radar.ts` | O radar: quente ou frio para o desafio mais próximo ou para um escolhido |
| `src/heat.ts` | A escala de quente e frio: as distâncias, as cores e os nomes |
| `src/legends.ts` | Desafios lendários: a que horas se pode encontrar cada um |
| `src/atlantis.ts` | A Atlântida: a cidade em anéis, e como sobe do mar e volta para o fundo |
| `src/aura.ts` | Aura: quanto dá cada desafio e a escala de níveis |
| `src/deeds.ts` | O que dá Aura sem ser desafio, e quantas vezes já se fez |
| `src/aura-moves.ts` | O que o boneco faz no "Ver Aura" |
| `src/aura-ui.ts` | O medidor de Aura e o botão com os pontos |
| `src/help.ts` | Painel de ajuda: o que falta para desbloquear cada coisa |
| `src/landmarks.ts` | Marcos da Europa: gigante viking, Pai Natal, Torre Eiffel e Coliseu |
| `src/island-landmarks.ts`, `src/more-island-landmarks.ts`, `src/landmark-parts.ts` | Marcos das ilhas novas, e as peças comuns a todos os marcos |
| `src/world-landmarks.ts` | Marcos do resto do mundo: Muralha da China, Godzilla, pirâmides e Esfinge, pirâmides do México, argentinossauros e Castelo de Guimarães |
| `src/magic-school.ts` | A Escola de Magia de Brumalva, na Escócia, e os feiticeiros a voar em vassouras |
| `src/trojan-horse.ts`, `src/colossus.ts`, `src/acropolis.ts` | A Grécia antiga: o Cavalo de Troia, o Colosso de Rodes e o Parténon na Acrópole |
| `src/pirate-ship.ts` | O Malagueta Brava, o barco pirata das Caraíbas |
| `src/launch-center.ts` | O centro de lançamento do Cabo Canaveral: o foguetão, a contagem, os propulsores que voltam, o hangar e o elevador da torre |
| `src/beanstalk.ts` | O pé de feijão da Dinamarca: o velhote, o canteiro e o pé de feijão |
| `src/giants.ts` | O castelo dos gigantes, no cimo do pé de feijão: a sala, os gigantes e as regras |
| `src/hen.ts` | A galinha dos ovos de ouro e os ovos |
| `src/trex.ts` | O bando de T-Rex do Montana |
| `src/mammoths.ts` | Os mamutes gigantes da Antártida |
| `src/silhouette.ts` | O boneco visto através das coisas, quando está atrás de árvores, casas ou montes |
| `src/characters.ts` | Os bonecos: as fichas (cores, penteado, chapéu…) e como se constroem e mexem |
| `src/choose.ts` | O ecrã de novo jogo: o menu rotativo dos bonecos |
| `src/photo.ts` | Lê uma foto no aparelho e encontra nela a cara e o cabelo |
| `src/head.ts` | Faz a cara, o cabelo e a barba do boneco em triângulos, a partir do que se encontrou na foto |
| `src/face-ui.ts` | Os botões para escolher a foto, pôr ou tirar a barba e voltar à cara de origem |
| `public/cara/` | Os dois modelos que encontram a cara e o cabelo (MediaPipe, da Google, licença Apache 2.0) |
| `src/building.ts` | Construção em madeira e em pedra: grelha de paredes, portas e telhados, modelos de casas e colisão com as paredes |
| `src/animals.ts` | Animais: espécies, modelos e manadas |
| `src/cart.ts` | O animal que puxa a carroça, e a carroça |
| `src/flock.ts` | Os outros animais domados, que seguem o jogador em fila |
| `src/riding.ts` | Montar o cavalo ou o T-Rex |
| `src/ball.ts` | Futebol: a bola, os toques, os chutos e como ela salta e rola |
| `src/pens.ts` | Cercas: detetar o espaço fechado, os animais lá dentro e a comida que dão |
| `src/animals-ui.ts` | O inventário de animais |
| `src/skills.ts` | Habilidades: o que se aprende e quanto custa |
| `src/features.ts` | Funcionalidades que se ligam e desligam com `true` ou `false` |
| `src/flags.ts` | Bandeiras: o modelo no mapa e a lista para viajar até elas |
| `src/save.ts` | Gravação do progresso no browser (IndexedDB): jogador e blocos do mundo alterados |
| `src/vegetation.ts` | Árvores e rochas: pinhais e carvalhais no Norte, montado de sobreiros no Alentejo, rochas nas serras |
| `src/screen.ts` | O que se vê no ecrã: esconder tudo, inventário, cartão do sítio e nomes dos botões |
| `src/icons.ts` | Os símbolos dos botões |
| `src/style.css`, `src/shell.html` | Aspeto e elementos do ecrã |
| `index.html` | Página usada pelo Vite |
| `public/terrain.json` | Relevo já processado (gerado pelo script abaixo) |
| `tools/build_terrain.py` | Gera o `terrain.json` a partir dos dados reais |
| `public/europa.json`, `tools/build_europe.py` | Relevo da Europa e o script que o gera |
| `public/mundo/`, `tools/build_world.py` | Relevo do resto do planeta, em ladrilhos, a imagem do mapa e o script que os gera |
| `public/acores.json`, `tools/build_island.py` | Relevo da ilha do Pico e o script que o gera |
| `public/ilhas.json`, `tools/build_islands.py` | Relevo das outras ilhas e o script que o gera (e que as pinta no mapa) |
| `tools/build_page.mjs` | Gera uma versão numa só página, com o Babylon.js de um CDN |

## O que se vê no ecrã

- **No telemóvel** o ecrã começa limpo: botões só com símbolo, e o inventário e o cartão do sítio fechados. A mochila e o alfinete abrem-nos e fecham-nos. **No computador** começa tudo à vista, com símbolo e nome.
- O **olho** (ou H) esconde tudo menos ele próprio, o joystick e o botão de ação. Outro toque volta a mostrar o que lá estava. A tecla I abre e fecha o inventário.
- Nas **Opções** escolhe-se o que se vê: onde estou, posição e altitude, seta para os Açores, radar, inventário e nomes nos botões.
- As escolhas ficam guardadas neste dispositivo (`terra.ecra`, no localStorage) e não se perdem ao recomeçar o jogo.
- **Para outro botão:** um símbolo em `ICONS` (`src/icons.ts`) e `data-icon` no HTML, em `src/shell.html` e `index.html`.

## Menu Fabricar

O menu tem separadores por tema (*Ferramentas*, *Viagem*, *Casas* e *Habilidades*), definidos em `THEMES`, em `src/crafting.ts`. Cada receita (`RECIPES`) e cada obra (`BLUEPRINTS`, em `src/building.ts`) diz em que separador aparece com o campo `theme`.

## Escolher o boneco

- Num jogo novo os bonecos estão numa roda: roda-se com as setas do ecrã ou do teclado, a arrastar, ou tocando num dos lados. Há uma só caixa para o nome, que vale para qualquer boneco.
- A foto posta num boneco vai atrás para os outros enquanto se roda, menos para os que já têm uma sua. Só fica gravada no boneco em que se pôs e naquele com que se joga.
- O nome e o último boneco ficam guardados neste browser (`terra.nome` e `terra.boneco`, no localStorage) e já aparecem ao recomeçar.
- **Para outro boneco:** uma ficha no fim de `CHARACTERS` (`src/characters.ts`). O `id` fica nos jogos gravados, por isso não se muda. São todos inventados: não pôr aqui parecenças com personagens conhecidas.

## Mudar o boneco a meio do jogo

- Nas Opções, em "O teu boneco": o nome, o boneco (qualquer um dos quatro) e a cara de uma foto. Muda logo, sem recomeçar, e não se perde nada.
- Ao trocar de boneco, a cara da foto vai atrás, a não ser que o outro já tenha uma sua.

## A cara de uma foto

- No ecrã de escolha e nas Opções, "Usar uma foto" põe no boneco uma cara em triângulos com as cores da foto, o tom de pele, o cabelo e, se houver, a barba. O × volta à cara de origem.
- **A foto não sai do aparelho** e não fica guardada. Gravam-se só os triângulos e as cores, no armazém `jogador` (registo `caras`), e ficam ao recomeçar o jogo.
- O leitor de fotos (uns 14 MB) só se descarrega quando alguém escolhe a primeira foto.
- **Não atualizar o `@mediapipe/tasks-vision` sem ver isto:** está fixo na 0.10.21 porque a 1.5.0 envia estatísticas de uso para a Google.
- **Barba:** conta como barba quando o bigode, o queixo e o maxilar são mais escuros do que as bochechas (`hasBeard`, em `src/head.ts`). Uma sombra forte ou uma barba muito curta podem enganar, por isso há o botão "Barba".
- **Limites:** não faz óculos nem chapéus, e recusa fotos com a cara muito de lado.
- **Ligar e desligar:** `foto` em `src/features.ts`.

## Desafios

- O botão "Desafios" abre a lista do que há para descobrir, com "Já visto" ou "Por ver", arrumada por continente. Cada continente abre e fecha, e mostra quantos já foram vistos. Cada um por descobrir tem a cor de quente ou frio, mas a lista não diz a distância nem para que lado fica.
- **Radar** (grátis, sem custo em Aura): o cartão à esquerda segue o desafio mais próximo por descobrir, sem dizer qual é, ou um que se escolha no próprio cartão ou em "Ativar radar", na lista. Mostra só a cor e o nome dela, e pulsa mais depressa ao perto. De propósito, não diz se se está a aquecer ou a arrefecer.
  A menos de 100 km (`SILENT`, em `src/heat.ts`) fica sem sinal, tal como a cor na lista: o resto procura-se a olho. No vermelho o telemóvel vibra, se o browser deixar. O botão "Radar" minimiza-o.
  - Só troca de desafio sozinho quando o que segue ficou bem mais longe do que outro (`FARTHER` e `MARGIN`, em `src/radar.ts`). Os lendários só contam dentro do horário, e têm um aro dourado. A Volta à Lua não entra, porque não fica em sítio nenhum.
  - **Escala:** `STEPS` (nomes e cores) e `LIMITS` (até quantos km vai cada um), em `src/heat.ts`: 250, 600, 1200, 2500 e 5000 km, contados até ao ponto em que o desafio é encontrado. As pistas do dragão, na ilha do Pico, têm as suas distâncias em `DRAGON` e vão até ao fim.
  - O desafio escolhido grava-se no campo `radar`.
- **Bússola** (50 de cada material): faz-se uma vez, nesse painel. Depois, "Apontar" escolhe o desafio, já visto ou não, e a seta do cartão do canto passa a apontar para lá, com a distância. Troca-se ou desliga-se quando se quiser. Na Volta à Lua aponta para o foguetão, se houver um. O custo está em `RECIPES` (`src/crafting.ts`) e o desafio escolhido grava-se no campo `bussola`.
- **A bússola tira metade da Aura** do desafio a que se aponta, se ainda estiver por descobrir (`WITH_COMPASS`, em `src/aura.ts`). O jogo avisa antes, e desligá-la não devolve os pontos. Os que já estavam descobertos ficam com a Aura toda. Gravam-se no campo `comBussola`; o que já estava apontado num jogo de antes desta regra não perde nada.
- Além do dragão, há cinco marcos: um gigante viking na Noruega, o Pai Natal na Finlândia, a Torre Eiffel de madeira em Paris, o Coliseu de madeira e pedra em Roma e um bando de quatro T-Rex em Hell Creek, no Montana (EUA), onde se encontraram fósseis deles. E ainda, nos sítios reais (menos o Godzilla, a escola de magia e o barco pirata, claro):
  - o Castelo de Guimarães, com a porta aberta para o pátio;
  - a Escola de Magia de Brumalva, nas Terras Altas da Escócia, com telhados em forma de chapéu de feiticeiro e sete feiticeiros a voar em vassouras à volta. Entra-se no pátio pela porta do sul. O nome, o castelo e os feiticeiros são inventados para este jogo: não pôr aqui nada de livros ou filmes;
  - o Parténon, em Atenas, no alto da Acrópole: sobe-se pela rampa do sul, passa-se a porta de colunas e entra-se no templo pelo lado nascente, onde está a estátua de Atena. O telhado sai da frente quando se está lá dentro;
  - o Colosso de Rodes, com um pé de cada lado da entrada do porto. Passa-se de barco por baixo, e ele acende-se e segue os barcos com o olhar;
  - o Cavalo de Troia, na Turquia, um pouco a sudeste do sítio verdadeiro, onde o chão dá para a rampa. Sobe-se à barriga, onde estão os soldados, e daí até à cabeça. Com o jogador lá dentro, as tábuas de fora desaparecem;
  - as três pirâmides de Gizé e a Esfinge, no Egito;
  - a Muralha da China, em Badaling: segue as cristas da serra e atravessa-se pela porta do meio. Conta ao chegar a qualquer ponto dela (`path`, em `SPOTS`);
  - o Godzilla, na baía de Tóquio, que lança um raio azul para o céu;
  - as pirâmides do México: a asteca na Cidade do México e a maia em Chichén Itzá. São um só desafio (`quest`, em `SPOTS`): basta encontrar uma, e a bússola aponta para a mais próxima;
  - uma manada de argentinossauros na Patagónia, onde se descobriu o primeiro.
- **Desafios lendários:** dão mais Aura (500) e só existem a certas horas do relógio do aparelho. No painel têm um grupo próprio, que diz as horas. Para outro: uma linha em `LEGENDS` (`src/legends.ts`), o desafio em `CHALLENGES` com `place: "lendarios"`, e o modelo a perguntar por `legendOpen`.
  - A **Atlântida**, no meio do Atlântico, das 18h30 às 22h30: sobe do mar quando alguém se aproxima. Entra-se de barco pelo canal, do lado de Portugal, ou aterra-se lá de avião, e anda-se nela a pé (`deck`, em `landmark-parts.ts`). Acabadas as horas, só volta para o fundo depois de o jogador sair. Não se constrói lá nem se plantam bandeiras. O desenho vem da lenda antiga: não pôr aqui nada de filmes, livros ou outros jogos.
  - o Malagueta Brava, um barco pirata a navegar às voltas a sul da Jamaica. O casco é uma malagueta e a bandeira é uma malagueta de pala com duas maracas. Para quando alguém se aproxima e dispara cocos dos canhões, sem fazer mal a ninguém. O nome, o barco e a tripulação são inventados para este jogo: não pôr aqui nada de livros ou filmes. A volta, a velocidade e o tempo entre salvas estão no início de `src/pirate-ship.ts`;
  - uma manada de argentinossauros na Patagónia, onde se descobriu o primeiro;
  - os mamutes gigantes da Antártida, no planalto ao pé da estação Vostok: a matriarca, dois adultos e duas crias. São mansos, e passa-se por baixo dos grandes, entre as patas. Por serem tão altos, a câmara afasta-se quando se descobrem (`far`, no modelo).
  - o centro de lançamento de foguetões, no Cabo Canaveral (Florida). Ao ser descoberto lança logo um foguetão; depois, lança outro quem pisar o botão vermelho, em frente ao controlo da missão. Os dois propulsores aterram sozinhos e a plataforma vai buscar outro foguetão ao hangar. A contagem para enquanto houver alguém na base. O elevador da torre sobe e desce com quem lá entra, e lá em cima vai-se até à porta da cápsula. Os tempos estão no início de `src/launch-center.ts`. O foguetão, os edifícios e o emblema (uma andorinha num hexágono) são inventados para este jogo: não pôr aqui o logótipo da NASA nem de outra agência;
- **Câmara a seguir uma coisa:** um marco pode pedir à câmara que olhe para um sítio enquanto algo acontece (`gaze`, em `src/landmark-parts.ts`). No centro de lançamento, quem se puser a andar fica com a câmara de volta.
- Os marcos contam como vistos ao chegar perto, e a câmara mostra-os durante uns segundos.
- Nas ilhas só o dragão do Pico é desafio. O resto é cenário, sem mensagem e sem contar no painel: as casinhas de Santana, o cimo do Teide, as cúpulas azuis de Santorini, os moais, as tartarugas gigantes, o tesouro dos piratas, o forte das Berlengas, a porta dos cavaleiros em Malta, o monstro do lago em Skye, a erupção do Stromboli, a Estátua da Liberdade, a onda gigante do Havai, os golfinhos de Fernando de Noronha, a Cidade Velha de Santiago, o mercado das especiarias de Zanzibar, os dragões de Komodo, o portal vermelho de Miyajima e as cabanas de Bora Bora.
- Os T-Rex andam em roda à volta de um esqueleto de tricerátops. Param a olhar para quem chega perto e rugem, mas não fazem mal. Quem sabe montar pode levar um (ver "Montar").
- A **Galinha dos ovos de ouro** cumpre-se ao trazê-la cá para baixo, e não ao chegar perto (`earned`, em `SPOTS`; ver "Pé de feijão").
- A **Volta à Lua** cumpre-se quando o foguetão volta a pousar (ver "Foguetão").
- Passa-se por baixo da torre e entra-se na arena do Coliseu pelas duas pontas mais compridas. Não se constrói em cima dos marcos.
- **Marcos com rampas e andares:** o modelo diz em `floors` as alturas do chão em cada ponto (`src/landmark-parts.ts`), e o jogo trata do resto: degraus até 0,9 sobem-se, das beiras não se cai. Com `hill` (a Acrópole) o chão vale para toda a gente. Sem isso (o cavalo), os animais que seguem o jogador esperam cá em baixo.
- Sem a bússola ligada, a seta do cartão do canto só diz o nome do lugar e a distância: Açores ou, depois de encontrado o dragão, Lisboa para quem anda fora de Portugal.
- O que já foi visto grava-se no registo do jogador (campo `vistos`; o dragão continua em `dragao`).
- **Para outro marco:** o modelo e uma linha em `SPOTS` (`src/landmarks.ts`). Para ser também um desafio, o nome e o continente (`place`) em `CHALLENGES` (`src/challenges.ts`), com o mesmo id. Um continente só aparece no painel quando tem desafios; a ordem está em `PLACES`. Numa ilha com relevo próprio, a linha diz qual em `island`, e um terreiro plano pede-se em `pads`, em `tools/build_islands.py`.

## Aura

- Cada desafio dá Aura (200, para já; os lendários, 500). O painel de desafios diz quanto dá cada um, e o medidor mostra os pontos, o nível e o que falta para o seguinte.
- Também dá Aura, sempre que se faz: domar um animal e criar uma cerca (10), montar o T-Rex e pilotar o avião (15). Está no painel, em "Aura a jogar".
- Para não se ganhar sem fim no mesmo sítio: o T-Rex volta a contar depois de 1000 km montado nele, e o avião depois de 5000 km a pilotar (contam ao montar ou ao levantar voo seguinte). Uma cerca refeita no mesmo sítio e um animal solto e domado outra vez não contam.
- O botão "Ver Aura" (ou a tecla U) põe o boneco em primeiro plano a fazer o movimento do nível em que está. Sai-se em "Fechar" ou começando a andar.
- **Mudar valores:** tudo em `src/aura.ts`: `PER_CHALLENGE` e `PER_LEGEND` (quanto dá cada desafio, e cada lendário), `SPECIAL` (os que dão mais ou menos), `ALL_DEEDS` (o resto que dá Aura) e `LEVELS` (os níveis: pontos, nome, cor e movimento). A escala atual é provisória.
- A Aura não se grava, conta-se a partir dos desafios feitos e das vezes que se fez o resto (campo `feitos`). Os jogos de antes disso começam com os animais, as cercas e o T-Rex que já têm. Mudar um valor vale logo para os jogos já começados.
- **Para outro truque:** uma função em `MOVES`, em `src/aura-moves.ts`, e o nome dela em `move`, no nível.

## Ajuda

- O botão "Ajuda" (ou a tecla ?) mostra o que há para desbloquear, com os passos de cada coisa: os que já estão feitos e os materiais que faltam. Também diz onde se arranja cada material.
- Os custos e os requisitos vêm das receitas e das habilidades. **Para outra linha:** uma entrada em `ENTRIES`, em `src/help.ts`.
- Conta que o foguetão existe e quanto custa, mas não diz onde ficam os desafios.

## Bandeiras

- No separador *Viagem*, a **Bandeira** (4 madeira e 1 pedra) fica plantada à frente do boneco. Só em terra.
- O botão "Bandeiras", que aparece com a primeira, abre a lista: mudar o nome, "Viajar" até lá, ou "Retirar" (pede um segundo toque e devolve 2 madeira).
- **Ligar e desligar:** `bandeiras` em `src/features.ts`. Com `false` desaparecem do menu, do mapa e do ecrã, mas as que já estavam plantadas continuam no jogo gravado e voltam com `true`.

## Animais

- Nove espécies, em manadas: cavalo, boi, vaca, burro, ovelha, porco preto, veado, rena e camelo. Cada uma é uma ficha em `SPECIES`, em `src/animals.ts` (tamanhos, cores, orelhas, chifres).
- **Onde vivem:** `mixAt` diz o que há em cada região. Burros em Trás-os-Montes, porcos pretos no Alentejo, vacas nos Açores, renas no Ártico, camelos no deserto.
- **O que fazem:** pastam e andam à volta do seu sítio. Os mansos param a olhar para o jogador; os veados e as renas fogem. Não entram no mar nem nos marcos, e não atravessam paredes.
- As manadas são geradas à medida que se anda (até 65 km), sempre nos mesmos sítios, e não se gravam.
- **Ligar e desligar:** `animais` em `src/features.ts`.

## Carroças

- Ao pé de um animal manso (todos menos o veado e a rena) aparece "Domar" (2 comida). Fica com arreios vermelhos e segue o jogador. Podem ser até 5 (`MAX_FOLLOWERS`, em `src/flock.ts`).
- O primeiro cavalo, boi ou burro é o que puxa a carroça. No botão "Animais" escolhe-se outro ("Pôr a puxar") ou solta-se um.
- A **Carroça** (10 madeira e 2 pedra, em *Viagem*) faz-se uma vez e prende-se ao animal. "Subir à carroça" (ou F) para conduzir, "Descer" para voltar a andar a pé.
- Cada um tem o seu jeito, no campo `pull` de `SPECIES`: o cavalo é o mais rápido, o burro não abranda nas subidas e o boi traz mais madeira e pedra.
- A carroça não anda na água. Quando o jogador vai de jangada ou viaja para uma bandeira ou para a fogueira, o animal aparece ao pé dele em terra.
- Grava-se no registo do jogador (campo `animal`, e `seguem` para os outros); a carroça está nas ferramentas.
- **Ligar e desligar:** `carrocas` em `src/features.ts`. Precisa dos animais ligados.

## Habilidades

- Aprendem-se uma vez, em troca de material, no separador *Habilidades*:
  - **Pecuária** (20 madeira e 10 comida): ver "Cercas".
  - **Mineiro** (30 pedra e 10 metal): as rochas da serra passam a dar 10 pedra e 6 metal, e as outras 4 pedra e 1 metal. O metal pede sempre uma picareta. Os números estão em `rockYield`, em `src/skills.ts`.
  - **Pedreiro** (40 pedra e 10 madeira): ver "Construir em pedra".
  - **Montar** (20 comida e 5 madeira): ver "Montar".
  - **Pilotar o avião** (50 metal, 30 madeira e 20 comida): ver "Pilotar o avião". Além de pagar, é preciso saber montar, já ter andado de carroça e ter feito 5 viagens de avião sozinho até ao destino. O menu mostra o que falta.
  - **Futebol** (10 madeira e 10 comida): ver "Futebol".
- **Para outra habilidade ou para mudar o custo:** uma linha em `SKILLS`, em `src/skills.ts`, e `skills.has("id")` onde ela fizer falta. Grava-se no registo do jogador (campo `habilidades`). O que é preciso ter feito antes vai em `needs`; as viagens e a carroça contam-se nos campos `voos` e `andouCarroca`.

## Montar

- Com um cavalo domado aparece o botão "Montar" (ou G). É mais rápido do que a carroça. Se era ele que a puxava, a carroça volta quando se desce.
- **T-Rex:** ao pé do bando do Montana, o botão de ação monta um dos três grandes. O lugar dele na roda fica vazio e o desafio do bando continua igual. A partir daí segue o jogador para todo o lado, sem contar para os 5 animais. Só há um de cada vez, e "Soltar", no botão "Animais", devolve-o ao bando.
- O T-Rex não abranda nas subidas, mas não cabe nas portas nem nos portões. Nenhum dos dois anda na água.
- Com um cavalo e um T-Rex, o botão propõe o último em que se montou; o outro escolhe-se no botão "Animais".
- Grava-se no registo do jogador (campo `montada`).
- **Ligar e desligar:** `montar` em `src/features.ts`. Precisa das carroças ligadas.

## Futebol

- O botão **Futebol** (ou B) liga e desliga. Ligado, aparece uma bola à frente do boneco; desligado, a bola guarda-se.
- Correr contra a bola dá-lhe um toque e leva-a à frente. Ao pé dela, o botão de ação (ou E) é **Chutar**, que dá um chuto forte para onde o boneco está virado. Enquanto a bola estiver perto, passa à frente de cortar árvores ou domar animais.
- A bola salta, desce as encostas e bate nas paredes, nas árvores, nas rochas e nos marcos. Vê-se através do que a tapa, como o boneco. Se cair à água ou ficar a mais de 45 km, volta para junto do jogador.
- De avião, a cavalo, de carroça ou no mar a bola desaparece, e volta quando se andar a pé em terra. Grava-se se está ligada (campo `bola`).
- **Mudar:** força, saltos e travagem no início de `src/ball.ts`. **Ligar e desligar:** `futebol` em `src/features.ts`.

## Cercas

- Só para quem sabe pecuária. Sem ela, o jogo não deteta nem diz nada.
- Quando as paredes de madeira do chão fecham um espaço, ou só falta uma, o jogo pergunta se é para fazer uma cerca. Com "Sim", as paredes passam a cerca e a abertura a portão. Com "Agora não" não volta a perguntar por esse espaço, mas tocar numa das paredes mostra "Fazer cerca". As casas com telhado não contam.
- Ao pé da cerca, "Deixar os animais aqui" põe lá os que seguem o jogador, menos o que puxa a carroça. Cabem 2 por quadrado da grelha.
- Cada animal dá comida por minuto (`gives`, em `SPECIES`): vaca 6; ovelha, porco preto e camelo 4; cavalo, boi e burro 3. Conta com o jogo aberto, mesmo longe, até 10 minutos de produção. Recolhe-se ao chegar perto.
- O botão "Animais" mostra os que seguem o jogador e os que estão em cada cerca, e deixa levar um de volta.
- Uma cerca com animais não se desfaz: primeiro é preciso levá-los.
- Gravam-se no registo do jogador (campo `cercas`); as tábuas, com as outras construções.
- **Ligar e desligar:** `cercas` em `src/features.ts`. Precisa das carroças ligadas.

## Construir em madeira

No menu **Fabricar**, no separador *Casas*:

- **Parede de madeira** (2 madeira): aparece uma sombra transparente à frente do boneco, que o acompanha. "Rodar" (ou R) roda-a, "Pôr aqui" (ou Enter) confirma. Fica vermelha se não der para pôr (falta material, mar, ou já há lá uma parede).
- **Tocar numa parede** mostra setas amarelas: para cima (outro andar), para cada lado (continua a parede) e para a frente (faz um canto na ponta onde se tocou). Cada seta custa 2 madeira e a parede nova fica escolhida, para se continuar. "Retirar" desfaz e devolve 1 madeira.
- **Casa pequena** (24 madeira) e **Casa grande** (60 madeira e 8 pedra, dois andares) já vêm montadas, com porta e telhado.
- As paredes estão numa grelha de 2,2 por 2 unidades, não se atravessam (as portas sim) e o que estiver no sítio da obra (árvores, rochas) desaparece.

## Construir em pedra

- Só aparece no separador *Casas* a quem for pedreiro: **Muro de pedra** (2 pedra), **Casa de pedra** (24 pedra e 6 madeira), **Torre** (60 pedra, três andares) e **Castelo** (160 pedra).
- Põe-se e aumenta-se como a madeira. A partir de um muro, as setas acrescentam muros (2 pedra), e "Retirar" devolve pedra.
- O castelo só se põe num sítio plano (`flat`, em `BLUEPRINTS`). Com pecuária, tocar num muro do pátio deixa fazer lá dentro uma cerca, sem mudar os muros.
- As peças de pedra gravam-se com `m: "pedra"`.



O jogo grava sozinho no browser (IndexedDB, base de dados `polyworld`), por isso ao recarregar a página continua-se onde se estava, sem passar pela escolha da personagem.

- Armazém `jogador`: nome, personagem escolhida, posição, direção, km percorridos, inventário, ferramentas, onde está a fogueira e as bandeiras.
- Armazém `mundo`: um registo por bloco (chunk) do mapa onde se apanhou ou construiu alguma coisa, com a lista do que já foi cortado ou apanhado e as peças construídas. Os blocos intactos não se guardam, porque a floresta é gerada sempre igual.
- A posição grava a cada 3 segundos quando o boneco se mexe, e logo ao mudar de separador ou fechar a página. O inventário e o mundo gravam assim que mudam.
- "Recomeçar o jogo" está nas Opções (roda dentada no canto superior esquerdo). Pede confirmação, apaga tudo e volta à escolha da personagem.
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

## O resto do planeta

- Na mesma escala da Europa, que fica como estava: a grelha do mundo é a da Europa prolongada e só se usa fora dela. Os blocos gravados daí têm o prefixo `mu_`.
- **Aos bocados:** são 837 ladrilhos de 256 por 256 células em `public/mundo/` (uns 9 MB ao todo). O jogo só pede os que estão perto do jogador ou do destino do avião.
- **A volta ao mundo:** quem passa a linha da data aparece do outro lado, com tudo à volta igual. A norte e a sul o mapa acaba perto dos polos.
- **Natureza:** as zonas vêm do mapa de climas de Köppen. Às da Europa juntam-se a tropical, a savana e o gelo.
- **Lagos:** os maiores do que 250 km² têm água à sua altitude.
- **Forma:** como na Europa, as terras perto dos polos ficam mais largas do que na realidade.
- **Açores:** as ilhas verdadeiras foram tiradas do sítio, porque o Pico do jogo fica mais perto de Portugal. As ilhas pequenas de outros arquipélagos aparecem com pouco detalhe, menos as que têm relevo próprio (ver "Ilhas com relevo próprio").

## Avião, barco rápido e mapa

- Fazem-se no separador *Viagem*: o **Barco rápido** com 25 madeira e 1 metal, o **Avião** com 30 madeira, 5 pedra e 3 metal. O metal vem das rochas da serra (acima dos 600 m), com uma picareta: cada uma dá 5 pedra e 3 metal. As outras rochas dão 2 pedra. Um mineiro tira mais (ver "Habilidades").
- **Mapa** (ou M): toca-se no sítio e em "Voar para lá", e o avião vai sozinho e aterra. Lisboa a Nova Iorque são uns 25 segundos, a Sydney cerca de um minuto.
- **O mapa desenha-se por onde se passa** (`src/explored.ts`): 100 km para cada lado do caminho (`SIGHT`), a pé, de barco ou de avião. O resto é papel quadriculado, sem nomes. Pode-se voar para um sítio por descobrir, mas o mapa não diz o que lá está.
- Os botões + e −, ou a roda do rato, aproximam e afastam. O mapa abre com tudo o que já se conhece à vista.
- O caminho grava-se à parte, no armazém `jogador`. Um jogo mais antigo começa com os sítios onde se sabe que o jogador esteve: posição, fogueira, bandeiras, desafios vistos e blocos onde apanhou ou construiu alguma coisa.
- **Voar** (ou V): quem não sabe pilotar escolhe o destino no mapa; quem sabe levanta voo e guia o avião. "Aterrar" desce na terra livre mais próxima; no mar não se aterra.
- O barco usa-se sozinho ao entrar na água e anda 3,5 vezes mais depressa do que a jangada.
- Ao recarregar a página a meio de um voo, volta-se ao sítio de onde se levantou.
- **Ligar e desligar:** `aviao` e `barco` em `src/features.ts`.

## Pilotar o avião

- Só com a habilidade (ver "Habilidades"). Sem ela, o avião vai sozinho até ao destino escolhido no mapa.
- O joystick (ou WASD e setas) para os lados vira; para cima sobe e para baixo desce. Sem mexer em nada, segue em frente à mesma altura.
- O botão de ação (ou E) acelera e abranda. No computador, Shift também acelera enquanto estiver carregado.
- Não se bate no chão: o avião levanta-se sozinho por cima das serras. Numa viagem automática, mexer no comando passa a guiar.
- Conta como viagem automática a que chega ao destino e aterra sozinha. Carregar em "Aterrar" a meio não conta.
- **Mudar:** velocidades, alturas e viragem no início de `src/plane.ts`; o número de viagens em `PILOT_TRIPS`, em `src/skills.ts`.

## Foguetão

- Custa 500 de cada material (madeira, pedra, água, comida e metal). Só aparece no separador *Viagem* quando o jogador os tem todos, e enquanto não houver outro à espera. O custo está em `ROCKET_OPTION`, em `src/rocket.ts`.
- Fica pousado à frente do boneco, num sítio plano e livre. Ao pé dele aparece "Entrar no foguetão", que pede confirmação. Ao longe, o botão "Voltar ao foguetão" leva até lá.
- A viagem dura pouco mais de um minuto: descola, vê-se a Terra a ficar pequena, dá volta e meia à Lua e pousa no mesmo sítio. A Terra é pintada com o mapa do jogo, com o sítio da partida virado para a Lua.
- **Só dá para uma viagem:** ao pousar desfaz-se. Para outra, juntam-se outra vez os materiais.
- Grava-se no registo do jogador (campo `foguetao`). Quem recarregar a página a meio da viagem encontra-o por usar.
- **Ligar e desligar:** `foguetao` em `src/features.ts`.

## Pé de feijão e castelo dos gigantes

- Fica na Dinamarca, na ilha de Odense. Um velhote troca feijões mágicos por uma vaca domada que venha atrás do jogador. Plantam-se no canteiro ao lado dele e o pé de feijão cresce até ao céu.
- Lá em cima há um castelo com cinco gigantes a dormir e, ao fundo, a galinha dos ovos de ouro. Cada gigante tem um círculo no chão: azul a dormir, amarelo a acordar, vermelho de olhos abertos. Quem se mexer dentro do círculo vermelho é apanhado.
- Quem é apanhado volta ao chão sem perder nada e pode subir outra vez. Com a galinha às costas, os gigantes dormem pior.
- A galinha passa a andar com o jogador e põe um ovo de ouro a cada 2 minutos, que vale 10 de cada material. Só há um ovo à espera de cada vez; se ficar para trás, volta a aparecer ao pé do jogador.
- **Mudar:** tempos, tamanho dos círculos e gigantes no início de `src/giants.ts`; o valor e o tempo dos ovos em `EGG` e `EGG_EVERY`, em `src/hen.ts`.
- Grava-se no registo do jogador (campo `feijao`). Quem recarregar a página no castelo volta a encontrar-se ao pé do pé de feijão.
- **Ligar e desligar:** `feijao` em `src/features.ts`. Precisa das carroças ligadas.

## Os Açores e o dragão

- A ilha do Pico fica no mar a oeste de Lisboa. Chega-se lá de jangada (12 madeira), a seguir a seta do cartão do canto. A viagem demora perto de 20 segundos: a distância real foi encurtada e a ilha está 2,5 vezes maior.
- O dragão está a dormir num de 6 esconderijos, sorteado em cada jogo novo. Na ilha, o cartão diz se se está quente ou frio, com a escala do radar (`src/heat.ts`). Ao chegar perto ele acorda e o desafio fica cumprido.
- O esconderijo e o desafio cumprido gravam-se no registo do jogador (campo `dragao`). Os jogos gravados antes disto continuam a abrir.
- As outras oito ilhas ficam à volta do Pico, também maiores do que na realidade. Faial, Pico e São Jorge estão quase nos sítios certos entre si. As outras estão do lado certo, mas mais perto, porque entre o Pico do jogo e Portugal não cabiam as distâncias verdadeiras. O Pico não mudou de sítio nem de relevo.

## Ilhas com relevo próprio

- São vinte e seis: as oito dos Açores que não são o Pico, Madeira, Tenerife, Santorini, Páscoa, Galápagos, Tortuga, Berlengas, Malta, Skye, Stromboli, Liberdade, Havai, Fernando de Noronha, Santiago, Zanzibar, Komodo, Miyajima e Bora Bora. Têm o dobro do detalhe do resto do planeta e, quase todas, são maiores do que na realidade (`scale`, em `tools/build_islands.py`).
- **Encaixe:** cada uma ocupa um retângulo de células do planeta, que fica vazio por baixo. O script avisa que terra substitui e para se duas se taparem. Perto da Madeira, as Desertas desapareceram.
- **Ilhas mudadas de sítio:** `move` afasta uma ilha para caber no mar, `erase` tira a verdadeira do planeta e `sea` tira da caixa o que é continente. Komodo e Miyajima ficam mais a sul do que na realidade, e a da Liberdade fica no mar em frente a Nova Iorque.
- **Liberdade:** a verdadeira é pequena demais para os dados do relevo, por isso é uma oval inventada (`oval`).
- **Lagoas:** as das Sete Cidades (azul e verde), do Fogo, das Furnas, das Flores e do Corvo estão à altitude delas e um pouco maiores do que a sério.
- **Natureza e animais:** nos Açores é a mesma do Pico; nas outras, `zones` e `herds` em `src/islands.ts`.
- **Gravação:** os blocos gravam-se com o id da ilha como prefixo (`flores_`, `madeira_`).
- **Para outra ilha:** uma linha em `ISLANDS` (`tools/build_islands.py`), correr o script, e uma linha em `INFO` (`src/islands.ts`).

## Dados do relevo

- Relevo: [ETOPO10](https://github.com/g2e/etopo10), derivado do ETOPO1 da NOAA. Cada célula tem cerca de 18 km, por isso as serras ficam suaves e mais baixas do que na realidade (a Torre aparece com uns 1600 m).
- Cristas nas serras: o script acrescenta ruído "ridged" só acima de 250 m, para dar cumes afiados. É textura inventada por cima do relevo real, não detalhe real.
- Linha de costa: [global-land-mask](https://pypi.org/project/global-land-mask/), com cerca de 1 km de resolução.

- Ilha do Pico: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (Mapzen, AWS Open Data). O relevo é o real, menos a cratera do cimo, que foi alargada para caber a lava e o dragão. Regenera-se com `python3 tools/build_island.py` (precisa de numpy, scipy e pillow).

- Europa: relevo dos mesmos [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) e linha de costa do global-land-mask. Regenera-se com `python3 tools/build_europe.py` (precisa de numpy, scipy, pillow e global-land-mask), sempre depois do continente.

- Resto do planeta: os mesmos Terrain Tiles e linha de costa, o gelo da Gronelândia e da Antártida do ETOPO10, e os climas de Köppen-Geiger do pacote [kgcpy](https://pypi.org/project/kgcpy/). Regenera-se com `tools/build_world.py`, sempre depois da Europa; o que precisa está no cimo do ficheiro.

- Outras ilhas: os mesmos Terrain Tiles, com a forma e o relevo reais, menos os terreiros dos marcos, o tamanho das lagoas e a Ilha da Liberdade, que é inventada. Regenera-se com `python3 tools/build_islands.py` (numpy, scipy e pillow), sempre depois do resto do planeta.

Para regenerar o continente (Portugal):

```bash
pip install numpy scipy global-land-mask
git clone https://github.com/g2e/etopo10
python3 tools/build_terrain.py etopo10/etopo10_bed_g_i2.bin
```

O próximo salto de qualidade é usar dados com mais detalhe (SRTM ou Copernicus DEM, com 30 a 90 m por célula).

## Ideias para os próximos passos

- Mais desafios e marcos espalhados pelo mundo.
- Mais ilhas com relevo próprio.
- Ciclo de dia e noite.
- Personagens mais detalhadas: modelos 3D (por exemplo gerados a partir de uma imagem e acabados no Blender), exportados em glTF.
