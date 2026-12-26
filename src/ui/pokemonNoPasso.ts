import { especie } from '../data/especies'
import { generoDe } from '../data/generos'
import type { EstadoLado, Pokemon } from '../game/modelo'

/**
 * Espécie que aparece num passo da narração: antes da linha em que evoluiu no meio da batalha, a espécie anterior (com o
 * adorno de antes); a partir da linha da megaevolução, a forma Mega (sem adorno).
 */
export function formaNoPasso(p: Pokemon, passo: number): { dex: number; nome: string; tipos: Pokemon['tipos']; adorno?: string } {
  const evo = p.evoluiuNaBatalha
  if (evo && passo < evo.linha) return { dex: evo.dexAntes, nome: evo.nomeAntes, tipos: evo.tiposAntes, adorno: evo.adornoAntes }
  if (p.mega) {
    if (passo >= p.mega.linha) return { dex: p.mega.id, nome: p.mega.nome, tipos: p.tipos, adorno: undefined }
    const base = especie(p.dex)
    return { dex: p.dex, nome: base.nome, tipos: [...base.tipos], adorno: p.adorno }
  }
  return { dex: p.dex, nome: p.nome, tipos: p.tipos, adorno: p.adorno }
}

/** O Pokémon `i` de um lado como estava num passo da narração: forma, HP e, do lado do jogador, nível e EXP daquela linha. */
export function pokemonNoPasso(p: Pokemon, lado: EstadoLado, i: number, passo: number): Pokemon {
  return {
    ...p,
    ...formaNoPasso(p, passo),
    // Os de saves antigos não têm o gênero guardado: ele sai da espécie, e a forma Mega não é uma.
    genero: generoDe(p),
    nivel: lado.nivel?.[i] ?? p.nivel,
    xp: lado.xp?.[i] ?? p.xp,
    hpAtual: lado.hp[i] ?? 0,
    cond: lado.cond?.[i],
    stats: { ...p.stats, hp: lado.hpMax?.[i] ?? p.stats.hp },
  }
}
