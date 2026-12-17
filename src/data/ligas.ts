// Ligas oficiais: os 8 ginásios de cada região (insígnia, cidade e líder) e a Elite 4 na sede da liga.
// Líderes e Elite 4 são personagens do ranking (personagens.ts): o nome liga os dois.
// Alola não tem ginásios (no lugar deles há os desafios das ilhas), então não tem liga aqui.
import { INSIGNIAS, type InsigniaOficial } from './insignias'

export interface GinasioOficial {
  insignia: InsigniaOficial
  cidade: string
  /** Nome do personagem que lidera o ginásio. */
  lider: string
}

export interface Liga {
  regiao: string
  /** Onde a Elite 4 recebe os desafiantes (destino de viagem na expedição). */
  sede: string
  /** Nome do desafio final (Galar tem a Copa dos Campeões no lugar da Elite 4). */
  nomeElite: string
  ginasios: GinasioOficial[]
  /** Os quatro adversários do desafio final, na ordem. */
  elite: string[]
}

const g = (insignia: string, lider: string, cidade?: string): GinasioOficial => {
  const i = INSIGNIAS.find((x) => x.id === insignia)
  if (!i) throw new Error(`Insígnia desconhecida: ${insignia}`)
  return { insignia: i, cidade: cidade ?? i.cidade, lider }
}

export const LIGAS: Liga[] = [
  {
    regiao: 'Kanto',
    sede: 'Planalto Índigo',
    nomeElite: 'Elite 4',
    ginasios: [
      g('boulder_badge', 'Brock'), g('cascade_badge', 'Misty'), g('thunder_badge', 'Lt. Surge'), g('rainbow_badge', 'Erika'),
      g('soul_badge', 'Janine'), g('marsh_badge', 'Sabrina'), g('volcano_badge', 'Blaine', 'Cinnabar Island'), g('earth_badge', 'Giovanni'),
    ],
    elite: ['Lorelei', 'Bruno', 'Agatha', 'Lance'],
  },
  {
    regiao: 'Johto',
    sede: 'Planalto Índigo',
    nomeElite: 'Elite 4',
    ginasios: [
      g('zephyr_badge', 'Falkner'), g('hive_badge', 'Bugsy'), g('plain_badge', 'Whitney'), g('fog_badge', 'Morty'),
      g('storm_badge', 'Chuck'), g('mineral_badge', 'Jasmine'), g('glacier_badge', 'Pryce'), g('rising_badge', 'Clair'),
    ],
    elite: ['Will', 'Koga', 'Bruno', 'Karen'],
  },
  {
    regiao: 'Hoenn',
    sede: 'Liga Pokémon de Hoenn',
    nomeElite: 'Elite 4',
    ginasios: [
      g('stone_badge', 'Roxanne'), g('knuckle_badge', 'Brawly'), g('dynamo_badge', 'Wattson'), g('heat_badge', 'Flannery'),
      g('balance_badge', 'Norman'), g('feather_badge', 'Winona'), g('mind_badge', 'Tate'), g('rain_badge', 'Juan'),
    ],
    elite: ['Sidney', 'Phoebe', 'Glacia', 'Drake'],
  },
  {
    regiao: 'Sinnoh',
    sede: 'Liga Pokémon de Sinnoh',
    nomeElite: 'Elite 4',
    ginasios: [
      g('coal_badge', 'Roark'), g('forest_badge', 'Gardenia'), g('cobble_badge', 'Maylene'), g('fen_badge', 'Crasher Wake'),
      g('relic_badge', 'Fantina'), g('mine_badge', 'Byron'), g('icicle_badge', 'Candice'), g('beacon_badge', 'Volkner'),
    ],
    elite: ['Aaron', 'Bertha', 'Flint', 'Lucian'],
  },
  {
    regiao: 'Unova',
    sede: 'Liga Pokémon de Unova',
    nomeElite: 'Elite 4',
    ginasios: [
      g('trio_badge', 'Cilan'), g('basic_badge', 'Lenora'), g('insect_badge', 'Burgh'), g('bolt_badge', 'Elesa'),
      g('quake_badge', 'Clay'), g('jet_badge', 'Skyla'), g('freeze_badge', 'Brycen'), g('legend_badge', 'Drayden'),
    ],
    elite: ['Shauntal', 'Grimsley', 'Caitlin', 'Marshal'],
  },
  {
    regiao: 'Kalos',
    sede: 'Liga Pokémon de Kalos',
    nomeElite: 'Elite 4',
    ginasios: [
      g('bug_badge', 'Viola'), g('cliff_badge', 'Grant'), g('rumble_badge', 'Korrina'), g('plant_badge', 'Ramos'),
      g('voltage_badge', 'Clemont'), g('fairy_badge', 'Valerie'), g('psychic_badge', 'Olympia'), g('iceberg_badge', 'Wulfric'),
    ],
    elite: ['Malva', 'Siebold', 'Wikstrom', 'Drasna'],
  },
  {
    regiao: 'Galar',
    sede: 'Estádio de Wyndon',
    nomeElite: 'Copa dos Campeões',
    ginasios: [
      g('grass_badge', 'Milo'), g('water_badge', 'Nessa'), g('fire_badge', 'Kabu'), g('fighting_badge', 'Bea'),
      g('fairy_badge_galar', 'Opal'), g('rock_badge', 'Gordie'), g('dark_badge', 'Piers'), g('dragon_badge', 'Raihan'),
    ],
    elite: ['Marnie', 'Hop', 'Bede', 'Leon'],
  },
  {
    regiao: 'Paldea',
    sede: 'Liga Pokémon de Paldea',
    nomeElite: 'Elite 4',
    ginasios: [
      g('bug_badge_cortondo', 'Katy'), g('grass_badge_artazon', 'Brassius'), g('electric_badge_levincia', 'Iono'), g('water_badge_cascarrafa', 'Kofu'),
      g('normal_badge_medali', 'Larry'), g('ghost_badge_montenevera', 'Ryme'), g('psychic_badge_alfornada', 'Tulip'), g('ice_badge_glaseado', 'Grusha'),
    ],
    elite: ['Rika', 'Poppy', 'Larry', 'Hassel'],
  },
]

export function ligaDaRegiao(regiao: string): Liga | null {
  return LIGAS.find((l) => l.regiao === regiao) ?? null
}

/** Ginásio oficial da cidade, se ela tiver um. */
export function ginasioDaCidade(regiao: string, cidade: string): GinasioOficial | null {
  return ligaDaRegiao(regiao)?.ginasios.find((x) => x.cidade === cidade) ?? null
}
