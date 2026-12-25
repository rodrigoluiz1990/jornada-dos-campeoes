import { adornoInfo } from '../../data/adornos'
import { espacosDeGolpe, golpe } from '../../data/golpes'
import type { EstadoJogo, Pokemon } from '../modelo'
import { evolucaoPorNivel, evoluir, golpesAprendidos } from '../pokemon'
import { type Resultado, ok, falha } from './base'

/** Ao subir de nível: se chegou ao nível de evoluir, a evolução entra na fila para o jogador assistir. */
export function agendarEvolucao(s: EstadoJogo, p: Pokemon): void {
  const para = evolucaoPorNivel(p)
  if (para === null || (s.evolucoes ?? []).some((e) => e.uid === p.uid)) return
  s.evolucoes = [...(s.evolucoes ?? []), { uid: p.uid, para }]
}

export function confirmarEvolucao(s: EstadoJogo, uid: string): Resultado {
  const pendente = s.evolucoes?.find((e) => e.uid === uid)
  s.evolucoes = (s.evolucoes ?? []).filter((e) => e.uid !== uid)
  const p = s.equipe.find((x) => x.uid === uid)
  if (!pendente || !p) return falha('Nenhuma evolução pendente.')
  const antes = p.nome
  evoluir(p, pendente.para)
  if (p.adorno && adornoInfo(p.adorno)?.dex !== p.dex) p.adorno = undefined
  return ok(`${antes} evoluiu para ${p.nome}!`)
}

/** Cancela a evolução: por nível, ele tenta de novo no próximo nível; com pedra, a pedra volta para a mochila. */
export function cancelarEvolucao(s: EstadoJogo, uid: string): Resultado {
  const pendente = s.evolucoes?.find((e) => e.uid === uid)
  s.evolucoes = (s.evolucoes ?? []).filter((e) => e.uid !== uid)
  const p = s.equipe.find((x) => x.uid === uid)
  if (pendente?.pedra) s.mochila[pendente.pedra] = (s.mochila[pendente.pedra] ?? 0) + 1
  return ok(`${p?.nome ?? 'O Pokémon'} não evoluiu.`)
}

/** Coloca um golpe aprendido num espaço livre. */
export function equiparGolpe(s: EstadoJogo, uid: string, id: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  if (!golpesAprendidos(p).includes(id)) return falha(`${p.nome} não aprendeu esse golpe.`)
  if (p.golpes.includes(id)) return falha('Esse golpe já está equipado.')
  if (p.golpes.length >= espacosDeGolpe(p.nivel)) return falha('Todos os espaços estão ocupados: remova um golpe antes.')
  p.golpes.push(id)
  return ok(`${p.nome} vai usar ${golpe(id).nome}.`)
}

/** Tira um golpe do espaço; ele continua aprendido e pode voltar depois. */
export function removerGolpe(s: EstadoJogo, uid: string, id: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p || !p.golpes.includes(id)) return falha('Golpe não encontrado.')
  if (p.golpes.length <= 1) return falha('O Pokémon precisa de pelo menos um golpe.')
  p.golpes = p.golpes.filter((g) => g !== id)
  return ok(`${golpe(id).nome} saiu dos golpes de ${p.nome}.`)
}
