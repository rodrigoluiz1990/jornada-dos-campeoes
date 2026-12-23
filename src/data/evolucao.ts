import { dexPorNome } from './especies'

/** Pedra de evolução: quem evolui com ela e em quê (nomes oficiais; as formas regionais com o nome delas no jogo). */
interface DefPedra {
  id: string
  nome: string
  sprite: string
  evolucoes: [string, string][]
}

const PEDRAS_DEF: DefPedra[] = [
  { id: 'pedraFogo', nome: 'Pedra do Fogo', sprite: 'fire-stone', evolucoes: [['Vulpix', 'Ninetales'], ['Growlithe', 'Arcanine'], ['Growlithe de Hisui', 'Arcanine de Hisui'], ['Eevee', 'Flareon'], ['Pansear', 'Simisear'], ['Capsakid', 'Scovillain']] },
  { id: 'pedraAgua', nome: 'Pedra da Água', sprite: 'water-stone', evolucoes: [['Poliwhirl', 'Poliwrath'], ['Shellder', 'Cloyster'], ['Staryu', 'Starmie'], ['Eevee', 'Vaporeon'], ['Lombre', 'Ludicolo'], ['Panpour', 'Simipour']] },
  { id: 'pedraTrovao', nome: 'Pedra do Trovão', sprite: 'thunder-stone', evolucoes: [['Pikachu', 'Raichu'], ['Eevee', 'Jolteon'], ['Eelektrik', 'Eelektross'], ['Charjabug', 'Vikavolt'], ['Tadbulb', 'Bellibolt']] },
  { id: 'pedraFolha', nome: 'Pedra da Folha', sprite: 'leaf-stone', evolucoes: [['Gloom', 'Vileplume'], ['Weepinbell', 'Victreebel'], ['Exeggcute', 'Exeggutor'], ['Voltorb de Hisui', 'Electrode de Hisui'], ['Nuzleaf', 'Shiftry'], ['Pansage', 'Simisage'], ['Eevee', 'Leafeon']] },
  { id: 'pedraLua', nome: 'Pedra da Lua', sprite: 'moon-stone', evolucoes: [['Nidorina', 'Nidoqueen'], ['Nidorino', 'Nidoking'], ['Clefairy', 'Clefable'], ['Jigglypuff', 'Wigglytuff'], ['Skitty', 'Delcatty'], ['Munna', 'Musharna']] },
  { id: 'pedraSol', nome: 'Pedra do Sol', sprite: 'sun-stone', evolucoes: [['Gloom', 'Bellossom'], ['Sunkern', 'Sunflora'], ['Cottonee', 'Whimsicott'], ['Petilil', 'Lilligant'], ['Helioptile', 'Heliolisk']] },
  { id: 'pedraBrilho', nome: 'Pedra do Brilho', sprite: 'shiny-stone', evolucoes: [['Togetic', 'Togekiss'], ['Roselia', 'Roserade'], ['Minccino', 'Cinccino'], ['Floette', 'Florges']] },
  { id: 'pedraCrepusculo', nome: 'Pedra do Crepúsculo', sprite: 'dusk-stone', evolucoes: [['Murkrow', 'Honchkrow'], ['Misdreavus', 'Mismagius'], ['Lampent', 'Chandelure'], ['Doublade', 'Aegislash']] },
  { id: 'pedraAlvorada', nome: 'Pedra da Alvorada', sprite: 'dawn-stone', evolucoes: [['Kirlia', 'Gallade'], ['Snorunt', 'Froslass']] },
  { id: 'pedraGelo', nome: 'Pedra do Gelo', sprite: 'ice-stone', evolucoes: [['Eevee', 'Glaceon'], ['Crabrawler', 'Crabominable'], ['Cetoddle', 'Cetitan'], ['Vulpix de Alola', 'Ninetales de Alola'], ['Sandshrew de Alola', 'Sandslash de Alola'], ['Darumaka de Galar', 'Darmanitan de Galar']] },
]

export interface PedraEvolucao {
  id: string
  nome: string
  sprite: string
  /** Pares [dex de origem, dex da evolução]. */
  evolucoes: [number, number][]
}

export const PEDRAS_EVOLUCAO: PedraEvolucao[] = PEDRAS_DEF.map((p) => ({
  ...p,
  evolucoes: p.evolucoes.map(([de, para]) => [dexPorNome(de), dexPorNome(para)]),
}))

/** Megapedras dos jogos (6ª e 7ª geração): [nome do Pokémon, forma (X/Y) ou vazio, sprite]. */
const MEGAS_DEF: [string, string, string][] = [
  ['Venusaur', '', 'venusaurite'],
  ['Charizard', 'X', 'charizardite-x'],
  ['Charizard', 'Y', 'charizardite-y'],
  ['Blastoise', '', 'blastoisinite'],
  ['Beedrill', '', 'beedrillite'],
  ['Pidgeot', '', 'pidgeotite'],
  ['Alakazam', '', 'alakazite'],
  ['Slowbro', '', 'slowbronite'],
  ['Gengar', '', 'gengarite'],
  ['Kangaskhan', '', 'kangaskhanite'],
  ['Pinsir', '', 'pinsirite'],
  ['Gyarados', '', 'gyaradosite'],
  ['Aerodactyl', '', 'aerodactylite'],
  ['Mewtwo', 'X', 'mewtwonite-x'],
  ['Mewtwo', 'Y', 'mewtwonite-y'],
  ['Ampharos', '', 'ampharosite'],
  ['Steelix', '', 'steelixite'],
  ['Scizor', '', 'scizorite'],
  ['Heracross', '', 'heracronite'],
  ['Houndoom', '', 'houndoominite'],
  ['Tyranitar', '', 'tyranitarite'],
  ['Sceptile', '', 'sceptilite'],
  ['Blaziken', '', 'blazikenite'],
  ['Swampert', '', 'swampertite'],
  ['Gardevoir', '', 'gardevoirite'],
  ['Sableye', '', 'sablenite'],
  ['Mawile', '', 'mawilite'],
  ['Aggron', '', 'aggronite'],
  ['Medicham', '', 'medichamite'],
  ['Manectric', '', 'manectite'],
  ['Sharpedo', '', 'sharpedonite'],
  ['Camerupt', '', 'cameruptite'],
  ['Altaria', '', 'altarianite'],
  ['Banette', '', 'banettite'],
  ['Absol', '', 'absolite'],
  ['Glalie', '', 'glalitite'],
  ['Salamence', '', 'salamencite'],
  ['Metagross', '', 'metagrossite'],
  ['Latias', '', 'latiasite'],
  ['Latios', '', 'latiosite'],
  ['Lopunny', '', 'lopunnite'],
  ['Garchomp', '', 'garchompite'],
  ['Lucario', '', 'lucarionite'],
  ['Abomasnow', '', 'abomasite'],
  ['Gallade', '', 'galladite'],
  ['Audino', '', 'audinite'],
  ['Diancie', '', 'diancite'],
]

export interface Megapedra {
  id: string
  nome: string
  sprite: string
  /** Pokémon que Mega Evolui segurando a pedra. */
  dex: number
  especie: string
  forma: string
}

/** Nome da pedra a partir do sprite (ex.: charizardite-x → Charizardite X). */
function nomeMegapedra(sprite: string): string {
  return sprite
    .split('-')
    .map((p) => (p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1)))
    .join(' ')
}

export const MEGAPEDRAS: Megapedra[] = MEGAS_DEF.map(([especie, forma, sprite]) => ({
  id: `mega_${sprite.replace('-', '')}`,
  nome: nomeMegapedra(sprite),
  sprite,
  dex: dexPorNome(especie),
  especie,
  forma,
}))
