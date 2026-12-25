# Jornada dos Campeões

Jogo de gerenciamento Pokémon no estilo Brasfoot: suba no Ranking Mundial, administre seu elenco e construa o seu próprio ginásio.

## Rodando

Precisa de Node.js 20+.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a versão final em dist/
npm run lint
npm test         # testes das regras do jogo (testes/)
```

O jogo salva sozinho no navegador. Em **Configurações** dá para exportar o save em JSON. No modo `dev`, Configurações também mostra ferramentas de teste (dinheiro, rank, prestígio).

## Estrutura

```
src/
  data/     dados fixos: espécies, tipos, cidades, treinadores, itens, golpes
  game/     regras do jogo (sem React): modelo, batalha, ginásio, divisões; acoes/ tem as ações por assunto
  store/    estado (zustand), save (IndexedDB) e estado da interface
  ui/       componentes visuais reutilizáveis
  telas/    uma tela por arquivo; ginasio/, expedicoes/ e configuracoes/ têm as partes dessas telas
testes/     testes automáticos (vitest)
public/sw.js  cache do navegador (só na versão publicada)
docs/       design do jogo (telas e sistema de ginásio)
legado/     esboço original em HTML único
```

As regras ficam em `src/game/` como funções que recebem o estado e o alteram. As telas chamam essas funções pelo `useAcao()`, que aplica a ação sobre uma cópia do estado e salva.

## Créditos

- Ícones de tipo (`public/tipos/`): dos jogos Sword/Shield e Legends: Arceus, por [PokeAPI/sprites](https://github.com/PokeAPI/sprites) e [Bulbagarden Archives](https://archives.bulbagarden.net); os de Pixel art, 3D, Hisui e Realista foram desenhados para o projeto.
- Insígnias (`public/insignias/`): imagens oficiais, por Bulbagarden Archives, no Realista, em parte do 2D e na Kanto do Pixel art; as demais foram desenhadas para o projeto.
- Dados de golpes e aprendizado: Pokémon Showdown; efeitos dos golpes: PokeAPI. Sprites: PokeAPI.
