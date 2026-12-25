import { semanasRestantesTreino, vagasTreino, xpDiarioTreino } from '../ginasio'
import type { EstadoJogo, Pokemon } from '../modelo'
import { DITTO, generoDe } from '../../data/generos'
import { ganharXp, raizEvolutiva } from '../pokemon'
import { novoId, somarDias, sorteio } from '../util'
import { type Resultado, ok, falha, enviarMensagem } from './base'
import { agendarEvolucao } from './evolucao'

/** Chance por dia de o casal no treino deixar um ovo. */
export const CHANCE_OVO_DIA = 0.01

/** Cidades a visitar (nas expedições) para o ovo chocar. */
export const CIDADES_PARA_CHOCAR = 5

/**
 * Espécie do ovo que dois Pokémon geram juntos no treino, ou null: mesma espécie com gêneros diferentes, ou um Ditto
 * com qualquer outro (que não seja Ditto). Nasce o primeiro estágio da cadeia evolutiva.
 */
export function especieDoOvo(a: Pokemon, b: Pokemon): number | null {
  if (a.dex === DITTO && b.dex === DITTO) return null
  if (a.dex === DITTO || b.dex === DITTO) return raizEvolutiva(a.dex === DITTO ? b.dex : a.dex)
  const ga = generoDe(a)
  const gb = generoDe(b)
  if (a.dex !== b.dex || ga === null || gb === null || ga === gb) return null
  return raizEvolutiva(a.dex)
}

export function processarTreino(s: EstadoJogo): void {
  const g = s.ginasio
  // Um casal no treino: 1% de chance por dia de deixar um ovo.
  const casal = s.equipe.filter((p) => p.treino)
  const ovo = casal.length === 2 ? especieDoOvo(casal[0], casal[1]) : null
  if (ovo !== null) {
    for (let dia = 0; dia < 7; dia++) {
      if (sorteio() >= CHANCE_OVO_DIA) continue
      s.ovos = [...(s.ovos ?? []), { id: novoId('ovo'), dex: ovo, cidades: CIDADES_PARA_CHOCAR, data: somarDias(s.data, dia) }]
      enviarMensagem(
        s,
        'Centro de Treinamento',
        'Apareceu um ovo!',
        `${casal[0].nome} e ${casal[1].nome} deixaram um ovo no treino. Ele choca depois de visitar ${CIDADES_PARA_CHOCAR} cidades nas expedições.`,
      )
    }
  }
  for (const p of s.equipe) {
    if (!p.treino) continue
    const xp = xpDiarioTreino(g, p) * 7
    p.treino.xp += xp
    const subiu = ganharXp(p, xp)
    if (subiu > 0) {
      agendarEvolucao(s, p)
      enviarMensagem(
        s,
        'Centro de Treinamento',
        `${p.nome} subiu para o nível ${p.nivel}`,
        `O treino rendeu ${xp} XP nesta semana. Próximo nível em cerca de ${semanasRestantesTreino(g, p)} semana(s). Ele continua treinando até você retirá-lo.`,
      )
    }
  }
}

export function colocarEmTreino(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  if (p.treino) return falha(`${p.nome} já está treinando.`)
  const vagas = vagasTreino(s.ginasio)
  if (s.equipe.filter((x) => x.treino).length >= vagas) return falha(`O treino tem ${vagas} vagas, e as duas estão ocupadas.`)
  if (s.equipe.filter((x) => !x.treino).length <= 1) return falha('Deixe pelo menos um Pokémon fora do treino para lutar.')
  p.treino = { xp: 0 }
  p.titular = false
  return ok(`${p.nome} começou a treinar. Ele não luta enquanto estiver no treino.`)
}

export function retirarDoTreino(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p?.treino) return falha('Esse Pokémon não está treinando.')
  const xp = p.treino.xp
  delete p.treino
  return ok(`${p.nome} saiu do treino com +${xp} XP e voltou a lutar.`)
}
