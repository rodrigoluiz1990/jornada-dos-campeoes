import { adornoInfo } from '../../data/adornos'
import { especie } from '../../data/especies'
import { aprendizado, espacosDeGolpe, golpe } from '../../data/golpes'
import { itemInfo, LIMITE_MOCHILA, totalNaMochila, type ItemId } from '../../data/itens'
import type { EstadoJogo, Pokemon } from '../modelo'
import { golpesAprendidos, recuperarHp } from '../pokemon'
import { type Resultado, ok, falha, movimentar } from './base'

export function comprarItem(s: EstadoJogo, id: ItemId, quantidade = 1): Resultado {
  const item = itemInfo(id)
  const total = item.preco * quantidade
  if (s.jogador.dinheiro < total) return falha('Dinheiro insuficiente.')
  if (totalNaMochila(s.mochila) + quantidade > LIMITE_MOCHILA) {
    return falha(`A mochila leva até ${LIMITE_MOCHILA} itens (você tem ${totalNaMochila(s.mochila)}).`)
  }
  movimentar(s, -total, `Loja: ${quantidade}× ${item.nome}`, 'treinador')
  s.mochila[id] = (s.mochila[id] ?? 0) + quantidade
  return ok(`Você comprou ${quantidade}× ${item.nome}.`)
}

export function comprarAdorno(s: EstadoJogo, id: string): Resultado {
  const a = adornoInfo(id)
  if (!a) return falha('Adorno desconhecido.')
  if (s.adornos?.includes(id)) return falha('Você já tem esse adorno.')
  if (s.jogador.dinheiro < a.preco) return falha('Dinheiro insuficiente.')
  movimentar(s, -a.preco, `Adorno: ${especie(a.dex).nome} — ${a.nome}`, 'treinador')
  s.adornos = [...(s.adornos ?? []), id]
  return ok(`Você comprou o adorno ${a.nome} para ${especie(a.dex).nome}.`)
}

/** Põe (ou tira, com null) um adorno comprado num Pokémon da mesma espécie. */
export function equiparAdorno(s: EstadoJogo, uid: string, id: string | null): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  if (id === null) {
    p.adorno = undefined
    return ok(`${p.nome} está sem adorno.`)
  }
  const a = adornoInfo(id)
  if (!a || !s.adornos?.includes(id)) return falha('Você não tem esse adorno.')
  if (a.dex !== p.dex) return falha(`Esse adorno é de ${especie(a.dex).nome}.`)
  p.adorno = id
  return ok(`${p.nome} agora usa ${a.nome}.`)
}

/** Itens que precisam de um Pokémon como alvo (todos menos as Pokébolas). */
export function itemPrecisaDeAlvo(id: ItemId): boolean {
  return itemInfo(id).efeito.tipo !== 'captura'
}

/** Por que o item não pode ser usado nesse Pokémon agora (null = pode). */
export function motivoNaoPodeUsar(id: ItemId, p: Pokemon): string | null {
  const efeito = itemInfo(id).efeito
  switch (efeito.tipo) {
    case 'cura':
      if (p.hpAtual === 0) return 'Nocauteado: use um Reviver.'
      return p.hpAtual >= p.stats.hp ? 'HP cheio.' : null
    case 'reviver':
      return p.hpAtual > 0 ? 'Não está nocauteado.' : null
    case 'segurar':
      if (p.item === id) return 'Já está segurando.'
      return null
    case 'tm':
      if (golpesAprendidos(p).includes(efeito.golpe)) return 'Já conhece esse golpe.'
      return aprendizado(p.dex).tms.includes(efeito.golpe) ? null : 'Não aprende esse TM.'
    case 'evolucao':
      return efeito.evolucoes.some(([de]) => de === p.dex) ? null : 'Não evolui com essa pedra.'
    case 'mega':
      if (p.dex !== efeito.dex) return `Só ${especie(efeito.dex).nome} megaevolui com ela.`
      return p.item === id ? 'Já está segurando.' : null
    case 'captura':
      return null
  }
}

/** Usa um item da mochila: cura, captura, equipa item de batalha ou ensina TM. */
export function usarItem(s: EstadoJogo, id: ItemId, uid?: string): Resultado {
  if ((s.mochila[id] ?? 0) <= 0) return falha('Você não tem esse item.')
  const item = itemInfo(id)
  const efeito = item.efeito

  if (efeito.tipo === 'captura') return falha('As Pokébolas são usadas nas expedições: escolha uma região na tela Expedições.')

  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Escolha um Pokémon.')
  const motivo = motivoNaoPodeUsar(id, p)
  if (motivo) return falha(`${p.nome}: ${motivo}`)

  s.mochila[id] -= 1
  switch (efeito.tipo) {
    case 'cura':
    case 'reviver':
      recuperarHp(p, efeito.fracao)
      return ok(`${item.nome} usada em ${p.nome}.`)
    case 'segurar':
    case 'mega':
      if (efeito.tipo === 'segurar' && efeito.efeito === 'expShare' && s.equipe.some((x) => x.uid !== p.uid && x.item === id)) {
        s.mochila[id] += 1
        return falha('Só um Exp. Share por equipe: tire o que outro Pokémon está segurando antes.')
      }
      // O item que ele segurava volta para a mochila (a megapedra também é segurada).
      if (p.item) s.mochila[p.item] = (s.mochila[p.item] ?? 0) + 1
      p.item = id
      return ok(`${p.nome} agora segura ${item.nome}.`)
    case 'tm': {
      p.tms.push(efeito.golpe)
      const livre = p.golpes.length < espacosDeGolpe(p.nivel)
      if (livre) p.golpes.push(efeito.golpe)
      const nome = golpe(efeito.golpe).nome
      return ok(livre ? `${p.nome} aprendeu ${nome}!` : `${p.nome} aprendeu ${nome}. Os espaços estão cheios: troque um golpe na ficha para usá-lo.`)
    }
    case 'evolucao': {
      // A evolução acontece na tela de evolução; se o jogador cancelar, a pedra volta.
      s.evolucoes = [...(s.evolucoes ?? []).filter((e) => e.uid !== p.uid), { uid: p.uid, para: efeito.evolucoes.find(([de]) => de === p.dex)![1], pedra: id }]
      return ok(`${p.nome} está evoluindo!`)
    }
  }
}

export function removerItemSegurado(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p?.item) return falha('Esse Pokémon não está segurando nada.')
  const nome = itemInfo(p.item).nome
  s.mochila[p.item] = (s.mochila[p.item] ?? 0) + 1
  p.item = null
  return ok(`${nome} voltou para a mochila.`)
}
