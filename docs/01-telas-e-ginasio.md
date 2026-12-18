# Jornada dos Campeões — Estrutura de Telas e Sistema de Ginásio

> Jogo de gerenciamento no estilo Brasfoot: o jogador é um treinador que sobe no
> Ranking Mundial (inspirado em *Pokémon Jornadas*), administra o elenco e constrói o
> próprio ginásio. As batalhas são **simuladas**: o jogador define equipe, ordem e
> tática, e acompanha a partida narrada lance a lance.

Stack alvo: **TypeScript + React + Vite** (depois, empacotar como .exe com Tauri/Electron).

---

## 1. Mapa de navegação

```
Tela Inicial
 ├─ Novo Jogo ──► Criação do Treinador ──► Escolha do Inicial ──► CENTRAL
 ├─ Continuar ─────────────────────────────────────────────────► CENTRAL
 ├─ Carregar Save (JSON)
 ├─ Editor de Dados (treinadores / Pokémon)
 └─ Opções

CENTRAL DO TREINADOR (hub, como a tela principal do Brasfoot)
 ├─ [avatar no topo] .. Ficha do jogador (também pela linha "(você)" do Ranking); os atalhos abrem em modal:
 │    ├─ Insígnias ..... estojo de insígnias por região e situação da Elite 4
 │    ├─ Hall da Fama .. troféus de liga e a foto de cada equipe campeã
 │    ├─ Carreira ...... histórico, títulos, estatísticas
 │    └─ Conquistas .... metas da carreira (troféu fica só para a Elite 4)
 ├─ Elenco ............ equipe titular (6) + banco
 │    └─ Ficha do Pokémon
 ├─ Treinamento ....... plano semanal
 ├─ Calendário ........ partidas oficiais, torneios, defesas do ginásio
 ├─ Ranking Mundial ... tabela completa por divisão
 │    └─ Perfil do Treinador rival
 ├─ Ginásio ........... (ver seção 3)
 ├─ Expedições ........ captura de Pokémon, cidades, ginásios oficiais e Elite 4 por região
 ├─ Loja / Mercado
 ├─ Finanças
 ├─ Rotom Phone ....... caixa de mensagens (equivalente aos e-mails do Brasfoot)
 └─ [ CONTINUAR ► ] ... avança o tempo até o próximo evento

PARTIDA (aberta pelo Calendário ou pelo CONTINUAR)
 Pré-Partida ──► Partida Simulada (narração) ──► Pós-Partida
```

---

## 2. Telas

### 2.1 Tela Inicial
- Novo Jogo, Continuar (se houver save local), Carregar Save (JSON), Editor de Dados, Opções.

### 2.2 Criação do Treinador
- Nome, avatar, data de nascimento/idade, região e cidade natal.
- Escolha do Pokémon inicial (iniciais de todas as gerações).
- Dificuldade: define dinheiro inicial e a força dos rivais.

### 2.3 Central do Treinador (hub)
Layout fixo em todas as telas internas:

```
┌──────────────────────────────────────────────────────────────────────┐
│ [avatar] Nome • Classe Normal • Rank #1024 • ₽ 3.800 • 01/03 Sem.1   │
├──────────────┬───────────────────────────────────────────────────────┤
│ Elenco       │                                                       │
│ Treinamento  │            ÁREA DA TELA SELECIONADA                   │
│ Calendário   │                                                       │
│ Ranking      │                                                       │
│ Ginásio  (!) │                                                       │
│ Expedições   │                                                       │
│ Loja         │                                                       │
│ Finanças     │                                                       │
│ Rotom Phone 3│                                                       │
│ Carreira     │                                                       │
├──────────────┴───────────────────────────────────────────────────────┤
│ Próximo evento: WCS vs Korrina (Rank #140) — 08/03   [ CONTINUAR ► ] │
└──────────────────────────────────────────────────────────────────────┘
```

A tela inicial do hub é um **painel resumo**: próximo evento, últimas mensagens,
situação do ranking (posição e variação), status do ginásio e alertas (Pokémon
cansado, desafiante esperando, obra concluída).

### 2.4 Elenco
- Tabela: Pokémon, tipo, nível, XP, HP, ATQ, DEF, ATQ.E, DEF.E, VEL, energia, moral, item.
- Marcar os **6 titulares**; o restante fica no **banco**. O limite do banco depende do ginásio (alojamento).
- Ações: ver ficha, equipar item, liberar Pokémon, mandar para o ginásio.

### 2.5 Ficha do Pokémon
- Sprite, tipos, stats, golpes conhecidos (4 ativos), natureza/personalidade.
- Histórico: batalhas, vitórias, nocautes.
- Evolução: requisito e progresso.

### 2.6 Treinamento (implementado)
- Centro de Treinamento do ginásio: cada Pokémon em treino ganha XP por dia (15 / 25 / 40 conforme o nível do Centro; +50% para o tipo do ginásio).
- Como cada nível pede mais XP (10 + 6n + n²/8), Pokémon de nível alto levam mais tempo. Não há nível máximo.
- Pokémon em treino não lutam; retirar não perde XP.

### 2.7 Estratégia (sem menu próprio: vai para a Pré-Partida)
- O menu Estratégia saiu; as opções entram na Pré-Partida (seção 2.11) quando a batalha for refeita:
  - tática geral: Ofensiva / Equilibrada / Defensiva;
  - regras de troca, por exemplo "trocar se HP < 25%" ou "trocar se tiver desvantagem de tipo".
- A ordem de entrada dos titulares continua no Elenco (botão "Mudar ordem" na Pré-Partida).

### 2.8 Calendário
- Visão mensal com partidas oficiais WCS, torneios, defesas agendadas do ginásio e fim de obras.
- Clicar num evento abre os detalhes ou a Pré-Partida.

### 2.9 Ranking Mundial
- Tabela com posição, variação (▲▼), treinador, região, divisão, pontos e últimos 5 resultados.
- Filtros: divisão (Normal / Grande / Ultra / Mestre), região, "perto de mim".
- Divisões:
  | Divisão | Ranks (891 treinadores) | Perfil dos adversários |
  |---|---|---|
  | Classe Normal | 611–891 | treinadores iniciantes, Pokémon Nv. 3–16 |
  | Classe Grande | 100–610 | treinadores experientes, Nv. 18–48 |
  | Classe Ultra | 9–99 | líderes de ginásio, Elite 4, Nv. 50–75 |
  | Classe Mestre | 1–8 | campeões, Nv. 75–95 |
- **Ranking contínuo:** cada posição, de #1 até o último, tem exatamente um treinador, sem números faltando. O fundo do ranking
  é o número de personagens + o jogador (`RANK_PISO` em `game/divisao.ts`); a Classe Grande fica com ~64% de quem está abaixo
  da Ultra, e o seu fim é o rank da licença. O jogador começa no último lugar.
- **Ranking pelos pontos:** o rank é sempre a ordem dos pontos (no empate fica na frente quem já estava). Cada partida passa
  pontos do perdedor para o vencedor como no Elo: vencer quem tem bem mais pontos rende muito, vencer quem tem bem menos
  rende pouco (o mesmo peso, 32, nas partidas do jogador e nas dos rivais entre si). Os pontos iniciais seguem a posição
  (`pontosParaRank`), e o ranking é reordenado no fim de cada rodada (`ordenarPorPontos` em `game/rodada.ts`). Saves antigos
  (v9) têm os pontos refeitos pela posição ao abrir, sem ninguém mudar de lugar.
- Os Mestres Oito são personagens nomeados. Todos os personagens do anime de `src/data/personagens-anime.ts`
  (tirados da Bulbapedia) também estão no ranking, espalhados por força do elenco abaixo dos curados. Eles também chegam como
  desafiantes do ginásio. Nenhum nome é inventado.
- **Um personagem por nome:** pessoas diferentes do anime com o mesmo nome viram uma só, com todos os Pokémon delas. Quem tem o
  nome de um personagem de `personagens.ts` entra nele: a equipe escolhida vem primeiro e o resto do que ele mostrou no anime
  completa o elenco (o Ash fica com 59 Pokémon). Nomes genéricos ("Female Trainer", "Old man", "Benji's father", versões
  "Mirror"/"Alternate World") ficam fora.
- **Retratos:** cada personagem usa o rosto recortado da imagem principal da sua página na Bulbapedia
  (`public/treinadores/<id>.webp`, lista em `src/data/rostos.ts`). Sem retrato, vale o sprite do Showdown ou um genérico.
- Cada personagem tem o elenco de todos os Pokémon que mostrou na série, na versão final (estágio de evolução mais alto visto,
  sem flashbacks); o mais visto é o parceiro. Em campo vão o parceiro e outros sorteados do próprio elenco, até o tamanho da
  classe, e a equipe muda a cada semana. Nunca entra uma espécie de fora do elenco.
- O salto de uma vitória é medido em treinadores ultrapassados (~36 na Normal e na Grande, poucos na Ultra e na Mestre).

### 2.10 Perfil do Treinador Rival
- Avatar, região, rank, equipe conhecida, tática preferida, histórico de confrontos com você.

### 2.11 Partida (3 etapas)
1. **Pré-Partida**: lado a lado, as duas equipes com vantagens e desvantagens de tipo. Dá para ajustar a ordem (e, no futuro,
   a estratégia). A partida começa pelo botão do topo, que nessa tela vira "⚔️ Iniciar partida" (nas outras telas é
   "⚔️ Jogar partida" e leva até a Pré-Partida).
2. **Partida Simulada**: narração lance a lance ("Pikachu usou Choque do Trovão! É super efetivo!"), barras de HP. Ocupa a janela toda (sem menu lateral nem barra do topo) até o fim; a velocidade fica nas Configurações (Lenta/Normal/Rápida) e não há pausar nem pular. No fim, CONTINUAR volta ao jogo.
3. **Pós-Partida**: resultado, pontos de ranking, prêmio em dinheiro, XP, evoluções, novo rank.

### 2.12 Expedições (implementado)
- Grade com o mapa oficial de cada região (Kanto a Paldea, imagens em `public/mapas`). Clicar abre o mapa grande e o botão Partir.
- Só depois da partida oficial da semana. O treinador fica fora até a semana virar (CONTINUAR = voltar para casa).
- Aparecem 6 Pokémon selvagens nativos da região (faixa da Pokédex Nacional, sem lendários), em nível próximo ao da equipe;
  quanto mais alta a classe, mais chance de Pokémon evoluídos.
- Cada um pode receber Pokébola, Great Ball ou Ultra Ball da mochila (45/65/85%). Se escapar, tem 50% de chance de fugir.
  As Pokébolas só servem nas expedições.
- Enquanto o treinador está fora não chegam desafiantes ao ginásio e a fila fica parada (não dá para aceitar desafios).
- Viagem: 7 dias, uma cidade por dia (as cidades da região e, com as 8 insígnias, a sede da liga). Não dá para ficar
  na mesma cidade dois dias seguidos; dá para voltar depois. Os dias que sobram se perdem ao voltar para casa.
- Toda cidade tem Centro Pokémon de graça (HP cheio). Na sede da liga, só antes do primeiro duelo.
- Ginásios oficiais (`src/data/ligas.ts`): os 8 de cada região, com insígnia, cidade e líder (personagens do ranking).
  Alola não tem ginásios. Uma batalha por dia (ganhando ou perdendo).
  - O líder monta a equipe pelo total de insígnias do jogador (todas as regiões), como no anime:
    nível = 10 + 85·(1 − e^(−insígnias/14)) (10 na primeira, ~46 na nona, ~95 no fim); tamanho = 2 + insígnias/2 (até 6).
    Usa o elenco do personagem e completa com Pokémon do tipo do ginásio, nativos da região quando possível.
  - Recusa: se a média de nível dos titulares mais fortes (vagas vazias contam zero) estiver mais de 5 níveis abaixo.
  - Vitória: insígnia no estojo, prêmio de ₽ 300 + 20 × nível e XP. Derrota: só XP; tenta de novo em outro dia.
- Elite 4 (Galar: Copa dos Campeões): liberada com as 8 insígnias da região, na sede da liga. Quatro batalhas seguidas
  com 6 Pokémon cada (nível do líder + 3, +2 a cada membro), sem Centro Pokémon entre elas (dá para usar a Mochila).
  Perder encerra o desafio do dia. Vencer os quatro: troféu da região, bônus de ₽ 5.000 e registro no Hall da Fama.

### 2.12 Ficha do jogador (implementado, modal)
- Destaque no topo, em degradê: sprite grande do treinador à esquerda; no meio, os atalhos (Insígnias, Hall da Fama,
  Carreira, Conquistas) e os 6 titulares nas pontas de um hexágono (★ no parceiro), com o rank apagado ao fundo e, como
  easter egg, a média dos atributos base da equipe bem fraca no miolo; à direita, "Treinador" e fechar, nome e classe
  centralizados, cartões de Vitórias, Derrotas e Aproveitamento e, menores, idade, cidade natal, região, pontos, rank,
  dinheiro, insígnias, ligas e sequência.
- Embaixo: últimas 6 partidas oficiais (data, adversário, resultado, rank) e as próximas partidas (a oficial da semana
  e os desafiantes na fila do ginásio). O jogo não guarda placar nem marca oficiais futuras, por isso não aparecem.
- No celular o sprite grande some e os blocos se empilham.

- Imagens dos treinadores: quem tem ícone e corpo inteiro no Pokémon Masters EX (177 personagens e 19 avatares do
  jogador, lista em src/data/masters.ts, imagens do Serebii em public/masters) usa o ícone como avatar e o corpo
  inteiro no destaque da ficha; os demais seguem com o rosto recortado da Bulbapedia ou o sprite do Showdown.
  Saves antigos são atualizados ao abrir.

- Ficha dos rivais (clique no Ranking ou no confronto): o mesmo formato da sua ficha (src/ui/FichaComum.tsx): equipe no
  hexágono; nome, título e classe; Vitórias, Derrotas e Aproveitamento; e os mesmos dados da sua ficha: idade, cidade natal,
  região, pontos, rank, dinheiro, insígnias, ligas e sequência. Cada rival tem um perfil fixo (`perfilRival` em
  data/treinadores.ts): idade, insígnias e ligas pela classe (campeões e Elite 4 com ao menos uma liga), cidade natal do
  ginásio para os líderes oficiais (ou uma cidade da região) e dinheiro inicial pelo rank; o dinheiro cresce com os
  prêmios das partidas, os mesmos do jogador (`premioPartida`). Embaixo, as últimas partidas oficiais dele (cada rival guarda as 6 mais recentes,
  contra outros rivais ou contra você) e as próximas: contra você, se for o seu adversário da semana, ou a rodada da
  classe com o adversário a sortear. Sem imagem do Masters, o retrato aparece num quadro.
- Os atalhos de cima (Insígnias, Hall da Fama, Carreira, Conquistas) também estão na ficha dos rivais
  (`useAtalhosFicha` em src/ui/AtalhosFicha.tsx). As quatro telas leem o estado da ficha aberta (`useEstadoFicha`); para
  um rival, `estadoDoRival` (game/estadoRival.ts) monta o jogo visto por ele: as insígnias saem das ligas oficiais, estojo
  por estojo a partir da região dele, até o número que ele tem; cada liga vencida vira um registro no Hall da Fama com a
  equipe atual (datas estimadas, antes do início do jogo); a Carreira usa as partidas que ele guarda; líderes dos ginásios
  oficiais contam como donos de ginásio nas conquistas.
- Clique em qualquer imagem de treinador abre a ficha dele: topo, Painel (próxima partida), Ranking, tabelas e cartões de
  partidas das fichas, Carreira, Hall da Fama, desafiantes e convites do ginásio, líderes e Elite 4 nas expedições e os
  painéis da partida. A ficha aberta fica no store da interface (`ficha` em store/ui.ts) e é desenhada num lugar só
  (`FichaAberta`); quem só tem o nome (desafiantes, líderes) é achado no ranking por `useIdTreinador`.
- Abas: todas as barras de abas usam o componente `Abas` (fundo escuro arredondado, aba ativa preenchida em rosa).

### 2.12a Insígnias (implementado, modal da ficha do jogador)
- O ícone 🎖️ da ficha abre, embaixo dele, uma fileira de quadradinhos com a Pokédex de cada região com liga, nos ícones de
  traço branco dos filtros do Pokémon GO (public/pokedex, do repositório PokeMiners/pogo_assets; Kanto usa a Pokédex
  genérica do GO e Paldea, que no GO só tem um ícone provisório, é desenhada no mesmo estilo). Borda dourada quando o estojo está completo e 🏆
  quando a Elite 4 foi vencida. Clicar numa região abre só o estojo dela.
- O modal é só o estojo, sem barra de título, com o fechar flutuando no canto direito e uma seta de cada lado (ou as
  setas do teclado) para passar ao estojo da região anterior ou seguinte, em ciclo. Cada região tem um formato
  inspirado no anime: Kanto, estojo de abrir laranja e azul (o do Gary); Johto, o forro azul da jaqueta com costura;
  Hoenn, maleta prateada com veludo azul; Sinnoh, octogonal com a Pokébola no centro; Unova, dois painéis pretos com
  encaixes verticais; Kalos, estojo preto de tampa aberta. Galar (listras de estádio e encaixes hexagonais) e Paldea
  (laranja e roxo, encaixes redondos) têm formato próprio.
- As insígnias que faltam aparecem só como silhueta apagada. Embaixo do estojo, uma legenda mostra a insígnia sob o
  mouse (nome, líder, cidade e data) ou, sem nenhuma, o nome do estojo. A situação da Elite 4 fica só no Hall da Fama
  (troféu apagado, "Liberada" em verde com onde ir na dica, ou aceso quando vencida).
- Os modais abertos pela ficha ficam por cima dela, com fundo leve, e a ficha continua visível atrás.

### 2.12b Hall da Fama (implementado, modal da ficha do jogador)
- Como nas Insígnias, o ícone 🖼️ da ficha abre a fileira de Pokédex (dourada na liga vencida, verde na liberada);
  cada região abre o Hall dela: o troféu com a Elite 4, a situação (bloqueada, liberada com onde ir, ou vencida e
  quando) e as fotos das equipes campeãs ali. Setas ‹ › ao lado do troféu (ou do teclado) passam entre as regiões.
- Prateleira com o troféu de cada região (aceso quando conquistado).
- Mural de cada vitória sobre a Elite 4: moldura dourada com o treinador e a equipe campeã (espécie e nível no dia),
  data e semana. Vencer de novo a mesma liga gera outro registro.

### 2.13 Loja / Mercado
- Itens por categoria: Cura, Pokébolas, Itens de Batalha, TMs e Evolução.
- Evolução tem duas sub-abas (`src/data/evolucao.ts`):
  - Pedras de evolução (₽ 3.000): as 10 pedras dos jogos com as evoluções oficiais. Usadas na Mochila, evoluem o
    Pokémon na hora (nova espécie, tipos e stats; nível, golpes e a fração de HP continuam).
  - Pedras de megaevolução (₽ 25.000): as 47 megapedras da 6ª e 7ª geração. Ficam guardadas na Mochila até a
    Mega Evolução entrar na batalha nova.
- O card mostra quem do elenco usa o item (TMs, pedras e megapedras).
- Futuro: centro de trocas com outros treinadores.

### 2.14 Finanças
- Extrato semanal: prêmios, renda do ginásio, patrocínios, compras, salários e manutenção.
- Gráfico do saldo ao longo da temporada.

### 2.15 Rotom Phone
- Caixa de mensagens: partida da semana, resultados, avisos de obra e convites.
- Os únicos convites são os **desafios de ginásio** (Aceitar / Recusar no próprio cartão). A partida oficial é obrigatória e
  marcada pela Liga, sem convite.

### 2.16 Carreira (implementado, modal da ficha do jogador)
- Abas:
  - **Resumo**: início, semanas, rank atual e melhor rank; partidas oficiais (jogos, V/D, aproveitamento, W.O.,
    maior sequência de vitórias, sequência atual, freguês e carrasco); insígnias, estojos completos, títulos de liga,
    defesas do ginásio; elenco, Pokémon mais forte, total ganho e gasto.
  - **Partidas oficiais**: tabela da mais recente à mais antiga (semana, data, adversário, resultado, rank e variação).
  - **Evolução do rank**: gráfico de linha do rank depois de cada partida (rank 1 no topo), com dica ao passar o mouse.
  - **Jornada**: linha do tempo de insígnias e títulos de liga (com a equipe campeã).
- Cada partida oficial guarda a semana e o rank antes/depois (campos opcionais; saves antigos ficam sem eles e o
  gráfico começa na próxima partida).

---

## 3. Sistema de Ginásio (decidido — implementado)

Princípio: **um ginásio só, com tudo dentro dele**. Poucas instalações, melhoradas aos poucos.
Valores de balanceamento ficam em `src/game/ginasio.ts` e `src/data/regioes.ts`.

### 3.1 Licença
- Requisito: **rank #999 ou melhor (Classe Grande)** + taxa de **₽ 5.000**.
- A licença é permanente (cair de rank depois não a cancela).
- Antes disso, a tela Ginásio mostra os requisitos e o progresso até a Classe Grande.

### 3.2 Fundação (assistente em 5 etapas)

| Etapa | Escolha | Efeito |
|---|---|---|
| 1. Cidade | Cidades por região, com porte | Pequena: ₽ 4.000, 3 sem., taxas ×0,8, menos desafiantes. Média: ₽ 7.000, 4 sem. Grande: ₽ 11.000, 5 sem., taxas ×1,25, mais desafiantes |
| 2. Tipo | Um dos 18 tipos | Pokémon do tipo treinam 50% mais rápido no Centro de Treinamento. Desafiantes trazem Pokémon com vantagem contra o tipo |
| 3. Campo | 10 campos (Vulcânico, Piscina, Floresta, Pedreira, Glacial, Usina, Plataforma Aérea, Templo Místico, Arena das Sombras, Padrão) | Pokémon dos tipos do campo causam mais dano nas defesas. Campos recomendados para o tipo aparecem com ⭐ |
| 4. Identidade | Nome do ginásio, nome e cor da insígnia | Cosmético |
| 5. Confirmação | Resumo e custo | Inicia a **obra**; a Construtora avisa pelo Rotom Phone na inauguração |

### 3.3 Instalações (uma obra por vez; o ginásio funciona durante as obras)

| Instalação | Níveis | Efeito |
|---|---|---|
| Arena de Batalha | 1 → 3 | Bônus de dano do campo: +5% / +10% / +15% |
| Arquibancada | 1 → 3 | Taxa recebida por desafio: ×1,0 / ×1,4 / ×1,8 |
| Centro de Treinamento | 0 → 3 | Vagas para treinar Pokémon (1 / 2 / 3) e XP por dia (15 / 25 / 40). Em treino o Pokémon não luta |
| Centro Pokémon | 0 → 2 | Recuperação semanal de HP: 50% (sem) / 75% / 100% |

Ficaram **de fora**: alojamento, loja do ginásio e staff. A **Sala de Troféus** virou um menu próprio (Troféus).

### 3.4 Equipe de defesa
- São os **mesmos titulares** do elenco (os 6 primeiros, na ordem do Elenco).
- O HP gasto na defesa é o mesmo usado nas partidas oficiais.

### 3.5 Desafiantes
- Chegam toda semana como convite no Rotom Phone (e também ficam na fila do menu Ginásio). A quantidade e a força dependem do **prestígio** (e do porte da cidade).
- Cada um tem nome, avatar, nº de insígnias, equipe, níveis e a **taxa** oferecida.
- Ações: **Aceitar** (recebe a taxa na hora e a batalha acontece) ou **Recusar** (sem penalidade).
- Sem resposta em 2 semanas, o desafiante vai embora.
- Equipe do desafiante: 2 a 6 Pokémon, nível ≈ 8 + 7 × insígnias.

### 3.6 Prestígio (começa em 0)
- Vitória: **+5 + 2 × insígnias** do desafiante.
- Derrota: **−(12 − insígnias)**, mínimo −4. Perder para iniciantes pesa mais. Nunca fica abaixo de 0.

| Fama | Prestígio | Desafiantes por vez | Insígnias dos desafiantes |
|---|---|---|---|
| Desconhecido | 0+ | 1 | 0–2 |
| Regional | 50+ | 2 | 1–4 |
| Renomado | 150+ | 3 | 3–6 |
| Lendário | 300+ | 3 | 5–8 |

### 3.7 Telas do Ginásio

```
Ginásio
 ├─ (sem licença) .... requisitos + compra da licença
 ├─ (licenciado) ..... assistente de fundação
 ├─ (em obra) ........ andamento da construção
 └─ (ativo)
     ├─ Visão Geral .. prestígio, fama, defesas, taxa, equipe de defesa com bônus de campo
     ├─ Planta ....... mapa do ginásio visto de cima e editor (ver 3.8)
     ├─ Instalações .. cards com nível, efeito atual/próximo, botão de obra
     ├─ Desafiantes .. fila com Aceitar / Recusar
     └─ Histórico .... defesas e variação de prestígio
```

### 3.8 Planta do ginásio

- O ginásio é um mapa em grade visto de cima (células de 32 px), do tamanho do porte da cidade: pequena 14×10, média 18×12,
  grande 22×14. A entrada fica no meio da parede de baixo.
- Cada instalação é um bloco: Arena 6×4, Arquibancada 6×2, Centro de Treinamento 3×3, Centro Pokémon 3×2. O desenho muda
  com o nível (luzes e faixas na arena, mais fileiras e público na arquibancada); em obra aparece com andaime. Uma instalação
  nova entra no mapa sozinha quando a obra começa.
- Na fundação o jogo gera uma planta pronta: arena no meio, arquibancada atrás, passarela da cor da insígnia até a porta,
  bandeiras e vasos. O piso padrão vem do campo (lava, gelo, grama, metal…).
- **Decorações são compradas no próprio ginásio** (editor da planta), não na Loja; ficam no depósito até irem para o mapa e
  voltam para ele quando saem. São só visuais. A cor da insígnia tinge bandeiras, tapetes e assentos; a estátua mostra o tipo.
- Editor: selecionar e arrastar, girar (R), guardar (Delete ou botão direito), desfazer (Ctrl+Z), pintar piso com pincel ou
  balde (grátis). Não pode haver sobreposição nem peça fora do mapa ou tapando a entrada, e precisa existir caminho livre da
  entrada até a arena. Salvar grava a planta; Cancelar descarta.
- Visão: Pokémon titulares na arena e desafiantes esperando na porta; passar o mouse mostra o nível e o efeito da instalação.
- Regras em `game/planta.ts`, catálogo em `data/decoracoes.ts`, desenho (SVG próprio) em `ui/planta/`.

---

## 4. Situação do desenvolvimento

Feito na primeira etapa:
- Projeto Vite + React + TypeScript, save automático (localStorage) e exportar/carregar JSON.
- Central com menu lateral, barra superior e CONTINUAR (joga a partida da semana ou avança a semana).
- Telas funcionando: Painel, Elenco, Calendário, Ranking, Ginásio (completo), Loja, Mochila, Finanças, Rotom Phone, Troféus, Configurações (tema claro/escuro e save), Partida (pré-partida, narração, resultado).
- Telas planejadas, com descrição: Treinamento, Estratégia, Expedições, Carreira.
- Batalha simulada **provisória** (1x1 em sequência, golpe do tipo mais efetivo), em `src/game/batalha.ts`.

Feito na segunda etapa:
- Tela inicial com título "Pokémon: Jornada dos Campeões", Carregar Jogo Salvo, Como Jogar (manual) e Configurações.
- Criação de treinador com ficha do inicial em modal (6 stats, golpes, fraquezas e resistências).
- Tema claro/escuro (Configurações, também na tela inicial).
- Pokédex completa (#1–#1025) com os stats oficiais dos jogos (`src/data/pokedex.ts`, gerada dos dados do Pokémon Showdown).
- Pokémon com os 6 stats dos jogos; golpes físicos e especiais na batalha.
- 156 personagens dos jogos e do anime no ranking (`src/data/personagens.ts`), mais treinadores genéricos.
- Ranking ordenado por posição, abrindo na linha do jogador ("Perto de mim").
- Loja e Mochila separadas, ambas por categoria (Cura, Pokébolas, Treinamento).
- Saves antigos (v1) são convertidos automaticamente (`src/game/migracao.ts`).

Feito na terceira etapa:
- Partida oficial por convite: 1 convite por semana chega no Rotom Phone; só a partida aceita aparece no Calendário e no Painel.
- Jogo começa sem dinheiro; XP só vem de batalhas (sem doces, sem cura paga no Elenco).
- Barra inferior removida: CONTINUAR e Configurações (⚙️) ficam no topo.
- Ficha do Pokémon (clique no Elenco): stats, golpes, item de batalha e TMs (até 2 por Pokémon, TM consumido).
- Itens de batalha com efeito real (Restos, Faixa Escolhida, Óculos/Cachecol Escolhido, Orbe da Vida, Faixa de Foco, Fruta Sitrus, Colete de Assalto) e 18 TMs.
- Ranking: abas Todas → Normal → Grande → Ultra → Mestre, busca por nome, ficha do treinador ao clicar.
- Sprites em alta resolução (Pokémon HOME).

Feito na quarta etapa:
- Centro de Treinamento (menu Treinamento): Pokémon em treino sobem de nível com o tempo e não lutam; nível alto leva mais semanas.
- Mochila começa vazia.

Feito na quinta etapa:
- Treino por XP diário (nível do Centro), sem perda de progresso ao retirar.
- Sem nível máximo: stats pela fórmula dos jogos, que é linear no nível.
- Golpes reais (739, nomes oficiais em inglês) e aprendizado por nível e por TM de cada espécie, gerados dos dados do Pokémon Showdown
  (`learnsets.json` e `moves.json` em play.pokemonshowdown.com/data/). Para espécies fora da 9ª geração vale a geração mais recente em que aparecem.
- Espaços de golpe por nível: 1 espaço no Nv. 1 e mais um nos níveis 10, 20, 30, 50, 70, 90, 110, 130 e 150 (até 10).
- Ficha do Pokémon numa tela só: stats, os 10 espaços de golpe (bloqueados mostram o nível que libera), e item; botões abrem modais "Aprendidos" (equipar/remover), "Por nível" e "TMs" (ensinar). Barras de stats na mesma escala (720).
- 233 TMs reais na Loja, com busca, filtro por tipo e "quem do elenco aprende". O TM é gasto ao ensinar e o golpe fica aprendido.
- Batalha usa a precisão dos golpes; golpes de status ocupam espaço mas ainda não têm efeito (virão com buffs/debuffs).

Feito na sexta etapa:
- Ranking vivo (`game/rodada.ts`): toda semana os rivais de cada classe jogam aos pares de rank próximo; vencedor sobe e perdedor
  desce (zebras movem mais; numa classe cheia a zebra troca de posição). O deslocamento é escalado pelo espaçamento da classe
  (Ultra/Mestre têm ~1 posição por treinador, Normal/Grande ~10), o que mantém o tamanho das classes estável. Cada rank tem um treinador só.
- O adversário do jogador também se move. A equipe dos rivais acompanha a classe (nível e tamanho).
- Tela de partida estilo anime: painéis dos treinadores, placar redondo (Pokémon de pé de cada lado), grade 1–6 com molduras
  inclinadas (silhueta até o adversário entrar, laranja em campo, ✕ nocauteado). Embaixo, as 8 partidas da rodada mais próximas
  do rank do jogador andam junto com a narração (estilo Brasfoot), com Pokébolas e variação de rank no fim.

Feito na sétima etapa:
- Ranking contínuo (#1 até o último, sem números faltando), um personagem por nome, personagens curados com o elenco do
  anime, nomes genéricos removidos e retratos (rosto) dos personagens.
- Planta do ginásio com editor e decorações compradas no ginásio (seção 3.8).
- Retratos recortados do pescoço para cima, com margem em volta da cabeça (nas capturas do anime o rosto é achado pela pele).
- Insígnias oficiais (`src/data/insignias.ts`, imagens em `public/insignias`): as 8 de cada liga (Kanto a Paldea, Galar com
  as 10), Ilhas Laranja, Starfall Street, Path of Legends, Pokémon Masters EX e os 7 Símbolos da Battle Frontier — 94 ao todo.
  Na fundação o jogador escolhe o desenho (as do tipo do ginásio aparecem primeiro) e dá o nome; a cor do ginásio (bandeiras,
  tapetes, assentos) vem da insígnia. A fila de desafiantes mostra as 8 insígnias da região do ginásio.
- Save versão 7: saves antigos mantêm a ordem do ranking, ganham os personagens juntados e a planta do ginásio.

Feito na oitava etapa:
- Partida oficial obrigatória: toda semana a Liga marca o adversário (rank próximo, mesma classe); a semana só avança depois dela.
- Convites do Rotom Phone só para desafios de ginásio.
- Expedições com mapas das regiões e captura (seção 2.12).
- Partida em tela cheia, sem controles; velocidade da narração nas Configurações.
- Estilo da tela de partida nas Configurações (com prévia): 8 placares inspirados nas ligas do anime — Indigo, Laranja,
  Johto (o original), Hoenn, Sinnoh, Unova, Kalos e Alola (`src/ui/placares.tsx`). Desenhos próprios em CSS, sem imagens do anime.
- Save versão 8: o convite oficial pendente vira a partida marcada; desafiantes na fila viram convites.

Feito na nona etapa:
- Expedição com viagem por cidades (um dia cada), Centro Pokémon, ginásios oficiais e Elite 4 (seção 2.12).
- Telas novas: Insígnias e Hall da Fama. Conquistas novas em Troféus (primeira insígnia, estojo completo, Hall da Fama, todas as ligas).
- Save versão 9: insígnias e Hall da Fama vazios; expedição em andamento começa no dia 0, sem cidade.

Feito na décima etapa:
- Ficha do jogador (clique no avatar do topo ou na linha "(você)" do Ranking), no formato da ficha dos rivais.
- Insígnias, Hall da Fama, Carreira e Conquistas (antes "Troféus") saíram do menu lateral e abrem em modal pela ficha.
- Tela de Carreira com abas (seção 2.16).
- Menu Estratégia removido (as opções vão para a Pré-Partida); "Iniciar partida" passou para o botão do topo.
- Loja e Mochila com a categoria Evolução: pedras de evolução (já evoluem) e megapedras (seção 2.13).

Próximos passos sugeridos:
1. Batalha com tática, trocas e efeitos dos golpes de status (opções de estratégia na Pré-Partida); Mega Evolução.
2. Evolução dos Pokémon.
