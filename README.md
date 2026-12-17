# Jornada dos Campeões

Jogo de gerenciamento Pokémon no estilo Brasfoot: suba no Ranking Mundial, administre seu elenco e construa o seu próprio ginásio.

## Rodando

Precisa de Node.js 20+.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm run build    # gera a versão final em dist/
npm run lint
```

O jogo salva sozinho no navegador. Em **Configurações** dá para exportar o save em JSON. No modo `dev`, Configurações também mostra ferramentas de teste (dinheiro, rank, prestígio).

## Estrutura

```
src/
  data/     dados fixos: espécies, tipos, cidades, treinadores, itens, golpes
  game/     regras do jogo (sem React): modelo, ações, batalha, ginásio, divisões
  store/    estado (zustand): jogo salvo e estado da interface
  ui/       componentes visuais reutilizáveis
  telas/    uma tela por arquivo; telas/ginasio/ tem as abas do ginásio
docs/       design do jogo (telas e sistema de ginásio)
legado/     esboço original em HTML único
```

As regras ficam em `src/game/` como funções que recebem o estado e o alteram. As telas chamam essas funções pelo `useAcao()`, que aplica a ação sobre uma cópia do estado e salva.

## Créditos

- Ícones de tipo (`public/tipos/`): [partywhale/pokemon-type-icons](https://github.com/partywhale/pokemon-type-icons), licença MIT.
- Dados de golpes e aprendizado: Pokémon Showdown. Sprites: PokeAPI.
