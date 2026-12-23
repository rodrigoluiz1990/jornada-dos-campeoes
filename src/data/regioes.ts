export type Porte = 'pequena' | 'media' | 'grande'

export interface Cidade {
  nome: string
  regiao: string
  porte: Porte
}

const GRANDES = new Set([
  'Saffron City', 'Celadon City', 'Goldenrod City', 'Slateport City', 'Lilycove City', 'Jubilife City',
  'Hearthome City', 'Veilstone City', 'Castelia City', 'Nimbasa City', 'Lumiose City', "Hau'oli City",
  'Motostoke', 'Hammerlocke', 'Wyndon', 'Mesagoza', 'Levincia', 'Cascarrafa',
])

const PEQUENAS_GALAR_PALDEA = new Set(['Postwick', 'Wedgehurst', 'Cabo Poco', 'Los Platos', 'Medali', 'Montenevera'])

const CIDADES_POR_REGIAO: Record<string, string[]> = {
  Kanto: ['Pallet Town', 'Viridian City', 'Pewter City', 'Cerulean City', 'Vermilion City', 'Lavender Town', 'Celadon City', 'Fuchsia City', 'Saffron City', 'Cinnabar Island'],
  Johto: ['New Bark Town', 'Cherrygrove City', 'Violet City', 'Azalea Town', 'Goldenrod City', 'Ecruteak City', 'Olivine City', 'Cianwood City', 'Mahogany Town', 'Blackthorn City'],
  Hoenn: ['Littleroot Town', 'Oldale Town', 'Petalburg City', 'Rustboro City', 'Dewford Town', 'Slateport City', 'Mauville City', 'Verdanturf Town', 'Fallarbor Town', 'Lavaridge Town', 'Fortree City', 'Lilycove City', 'Mossdeep City', 'Sootopolis City', 'Ever Grande City'],
  Sinnoh: ['Twinleaf Town', 'Sandgem Town', 'Jubilife City', 'Oreburgh City', 'Floaroma Town', 'Eterna City', 'Hearthome City', 'Solaceon Town', 'Veilstone City', 'Pastoria City', 'Celestic Town', 'Canalave City', 'Snowpoint City', 'Sunyshore City'],
  Unova: ['Nuvema Town', 'Accumula Town', 'Striaton City', 'Nacrene City', 'Castelia City', 'Nimbasa City', 'Driftveil City', 'Mistralton City', 'Icirrus City', 'Opelucid City', 'Aspertia City', 'Virbank City', 'Humilau City'],
  Kalos: ['Vaniville Town', 'Aquacorde Town', 'Santalune City', 'Lumiose City', 'Camphrier Town', 'Cyllage City', 'Ambrette Town', 'Geosenge Town', 'Shalour City', 'Coumarine City', 'Laverre City', 'Dendemille Town', 'Anistar City', 'Couriway Town', 'Snowbelle City'],
  Alola: ['Iki Town', "Hau'oli City", 'Heahea City', 'Paniola Town', 'Konikoni City', 'Malie City', 'Tapu Village', 'Seafolk Village'],
  Galar: ['Postwick', 'Wedgehurst', 'Motostoke', 'Turffield', 'Hulbury', 'Hammerlocke', 'Stow-on-Side', 'Ballonlea', 'Circhester', 'Spikemuth', 'Wyndon'],
  Paldea: ['Cabo Poco', 'Los Platos', 'Mesagoza', 'Cortondo', 'Artazon', 'Levincia', 'Cascarrafa', 'Porto Marinada', 'Medali', 'Montenevera', 'Alfornada', 'Glaseado'],
  // Sinnoh do passado (Legends: Arceus): a vila e as cinco áreas.
  Hisui: ['Jubilife Village', 'Obsidian Fieldlands', 'Crimson Mirelands', 'Cobalt Coastlands', 'Coronet Highlands', 'Alabaster Icelands'],
}

/** Regiões do passado: dá para visitar na expedição, mas não para nascer nem fundar ginásio. */
const DO_PASSADO = new Set(['Hisui'])

function porteDe(nome: string): Porte {
  if (GRANDES.has(nome)) return 'grande'
  if (PEQUENAS_GALAR_PALDEA.has(nome) || /Town|Village|Island/.test(nome)) return 'pequena'
  return 'media'
}

export const REGIOES = Object.keys(CIDADES_POR_REGIAO)

/** Regiões de hoje: as do início de jogo e da fundação do ginásio. */
export const REGIOES_ATUAIS = REGIOES.filter((r) => !DO_PASSADO.has(r))

export const CIDADES: Cidade[] = Object.entries(CIDADES_POR_REGIAO).flatMap(([regiao, nomes]) =>
  nomes.map((nome) => ({ nome, regiao, porte: porteDe(nome) })),
)

export const PORTE_INFO: Record<Porte, { rotulo: string; custo: number; semanas: number; multTaxa: number; bonusChance: number }> = {
  pequena: { rotulo: 'Pequena', custo: 4000, semanas: 3, multTaxa: 0.8, bonusChance: -0.1 },
  media: { rotulo: 'Média', custo: 7000, semanas: 4, multTaxa: 1, bonusChance: 0 },
  grande: { rotulo: 'Grande', custo: 11000, semanas: 5, multTaxa: 1.25, bonusChance: 0.1 },
}
