import { EFEITOS_DADOS } from './efeitos-dados'

/** Condição que fica no Pokémon até o fim da batalha (ou até acordar/descongelar). */
export type Condicao = 'queimado' | 'paralisado' | 'dormindo' | 'congelado' | 'envenenado' | 'intoxicado'

/** Stats que mudam em estágios (−6 a +6) enquanto o Pokémon está em campo. */
export type StatEstagio = 'atk' | 'def' | 'atkEsp' | 'defEsp' | 'vel' | 'precisao' | 'evasao'

export interface EfeitoGolpe {
  condicao?: { qual: Condicao; chance: number }
  /** Mudança de stats em quem usa (`proprio`) ou no alvo. */
  stats: { proprio: boolean; stat: StatEstagio; estagios: number; chance: number }[]
  /** Fração do HP máximo que recupera. */
  cura: number
  /** Dorme depois de se curar (Rest). */
  dormeAoCurar?: boolean
  /** Fração do dano causado que vira HP (negativa: recuo em quem usou). */
  dreno: number
  /** Chance (0 a 1) de o alvo recuar e perder a vez. */
  recuar: number
}

const CONDICAO: Record<string, Condicao> = { P: 'paralisado', S: 'dormindo', C: 'congelado', Q: 'queimado', V: 'envenenado', G: 'intoxicado' }
const STAT: Record<string, StatEstagio> = { a: 'atk', d: 'def', e: 'atkEsp', s: 'defEsp', v: 'vel', p: 'precisao', x: 'evasao' }

function ler(texto: string): EfeitoGolpe {
  const e: EfeitoGolpe = { stats: [], cura: 0, dreno: 0, recuar: 0 }
  for (const parte of texto.split(' ')) {
    const [tipo, resto] = [parte[0], parte.slice(1)]
    if (tipo === '+' || tipo === '-') {
      const [mudanca, chance] = resto.slice(1).split(':').map(Number)
      e.stats.push({ proprio: tipo === '+', stat: STAT[resto[0]], estagios: mudanca, chance: chance / 100 })
    } else if (tipo === 'H') e.cura = Number(resto) / 100
    else if (tipo === 'D') e.dreno = Number(resto) / 100
    else if (tipo === 'F') e.recuar = Number(resto) / 100
    else e.condicao = { qual: CONDICAO[tipo], chance: Number(resto) / 100 }
  }
  return e
}

const EFEITOS = new Map(Object.entries(EFEITOS_DADOS).map(([id, texto]) => [id, ler(texto)]))
EFEITOS.set('rest', { stats: [], cura: 1, dormeAoCurar: true, dreno: 0, recuar: 0 })

/** O que o golpe faz além do dano; undefined = nada (ou um efeito que a batalha ainda não tem, como clima e telas). */
export const efeitoDoGolpe = (id: string): EfeitoGolpe | undefined => EFEITOS.get(id)

export const NOME_STAT: Record<StatEstagio, string> = { atk: 'Ataque', def: 'Defesa', atkEsp: 'Ataque Esp.', defEsp: 'Defesa Esp.', vel: 'Velocidade', precisao: 'Precisão', evasao: 'Evasão' }

const CAUSA: Record<Condicao, string> = {
  queimado: 'queima o alvo', paralisado: 'paralisa o alvo', dormindo: 'faz o alvo dormir', congelado: 'congela o alvo', envenenado: 'envenena o alvo', intoxicado: 'envenena gravemente o alvo',
}

/** Efeito do golpe em poucas palavras ("queima o alvo (10%)"); null se ele não tem efeito na batalha. */
export function descreverEfeito(id: string): string | null {
  const e = efeitoDoGolpe(id)
  if (!e) return null
  const pct = (c: number) => (c < 1 ? ` (${Math.round(c * 100)}%)` : '')
  const partes: string[] = []
  if (e.condicao) partes.push(CAUSA[e.condicao.qual] + pct(e.condicao.chance))
  for (const x of e.stats) partes.push(`${NOME_STAT[x.stat]} ${x.estagios > 0 ? '+' : '−'}${Math.abs(x.estagios)}${x.proprio ? '' : ' no alvo'}${pct(x.chance)}`)
  if (e.cura) partes.push(`recupera ${Math.round(e.cura * 100)}% do HP${e.dormeAoCurar ? ' e dorme' : ''}`)
  if (e.dreno > 0) partes.push(`recupera ${Math.round(e.dreno * 100)}% do dano`)
  if (e.dreno < 0) partes.push(`perde ${Math.round(-e.dreno * 100)}% do dano causado`)
  if (e.recuar) partes.push(`pode fazer recuar${pct(e.recuar)}`)
  return partes.join(', ')
}
