import { APRENDIZADO_DADOS } from './aprendizado-dados'
import { FORMAS_APRENDIZADO } from './formas-dados'
import { GOLPES_DADOS, TMS_DADOS } from './golpes-dados'
import type { Tipo } from './tipos'

export type Categoria = 'fisico' | 'especial' | 'status'

export interface Golpe {
  id: string
  /** Nome oficial (em inglês) dos jogos. */
  nome: string
  tipo: Tipo
  categoria: Categoria
  /** 0 em golpes de status; golpes de dano com poder variável usam PODER_VARIAVEL na batalha. */
  poder: number
  /** Em %, ou 0 para golpes que não erram. */
  precisao: number
  pp: number
  prioridade: number
}

/** Poder usado na batalha por golpes de dano sem poder fixo (Low Kick, Seismic Toss...). */
export const PODER_VARIAVEL = 60

const CATEGORIA = { F: 'fisico', E: 'especial', S: 'status' } as const

export const GOLPES: Golpe[] = GOLPES_DADOS.map(([id, nome, tipo, cat, poder, precisao, pp, prioridade]) => ({
  id,
  nome,
  tipo,
  categoria: CATEGORIA[cat],
  poder,
  precisao,
  pp,
  prioridade,
}))

const POR_ID = new Map(GOLPES.map((g) => [g.id, g]))

export function golpe(id: string): Golpe {
  const g = POR_ID.get(id)
  if (!g) throw new Error(`Golpe desconhecido: ${id}`)
  return g
}

export function golpeExiste(id: string): boolean {
  return POR_ID.has(id)
}

/** Golpe usado quando o Pokémon não tem nenhum golpe de dano (como nos jogos, quando acaba o PP). */
export const GOLPE_DESESPERO: Golpe = { id: 'struggle', nome: 'Struggle', tipo: 'Normal', categoria: 'fisico', poder: 50, precisao: 0, pp: 1, prioridade: 0 }

/** Golpes que existem como TM (9ª geração). */
export const TMS: string[] = TMS_DADOS

export const NOME_CATEGORIA: Record<Categoria, string> = { fisico: 'Físico', especial: 'Especial', status: 'Status' }

// ---------- Aprendizado ----------

export interface Aprendizado {
  /** Golpes por nível, em ordem de nível. */
  nivel: { nivel: number; golpe: string }[]
  /** Golpes de TM que a espécie aceita. */
  tms: string[]
}

const cacheAprendizado = new Map<number, Aprendizado>()

/** Golpes que a espécie aprende por nível e por TM (dados dos jogos mais recentes em que ela aparece). */
export function aprendizado(dex: number): Aprendizado {
  let a = cacheAprendizado.get(dex)
  if (a) return a
  // As formas regionais (dex = id da forma no PokéAPI, acima de 10000) têm a lista delas.
  const [porNivel, porTm] = ((dex > 10000 ? FORMAS_APRENDIZADO[dex] : APRENDIZADO_DADOS[dex - 1]) ?? '|').split('|')
  const idDe = (b36: string) => GOLPES_DADOS[parseInt(b36, 36)][0]
  a = {
    nivel: porNivel
      ? porNivel.split(',').map((par) => {
          const [nivel, g] = par.split('.')
          return { nivel: Number(nivel), golpe: idDe(g) }
        })
      : [],
    tms: porTm ? porTm.split(',').map(idDe) : [],
  }
  cacheAprendizado.set(dex, a)
  return a
}

/** Golpes que a espécie já aprendeu por nível até esse nível. */
export function golpesAteNivel(dex: number, nivel: number): string[] {
  return aprendizado(dex).nivel.filter((x) => x.nivel <= nivel).map((x) => x.golpe)
}

// ---------- Espaços de golpe ----------

/** Nível em que cada espaço de golpe é liberado (1º espaço no Lv. 1, 10º no Lv. 150). */
export const NIVEIS_ESPACO = [1, 10, 20, 30, 50, 70, 90, 110, 130, 150]

export function espacosDeGolpe(nivel: number): number {
  return NIVEIS_ESPACO.filter((n) => n <= nivel).length
}

/** Nível em que o próximo espaço é liberado (null se já tem todos). */
export function proximoEspaco(nivel: number): number | null {
  return NIVEIS_ESPACO.find((n) => n > nivel) ?? null
}
