import { useState } from 'react'
import { especie } from '../data/especies'
import { aprendizado } from '../data/golpes'
import { golpeDoTm, LIMITE_MOCHILA, totalNaMochila, type ItemInfo } from '../data/itens'
import { comprarItem } from '../game/acoes'
import { golpesAprendidos } from '../game/pokemon'
import { formatarDinheiro } from '../game/util'
import { useEstado, useJogo } from '../store/jogo'
import { Botao } from './componentes'
import ModalItem from './ModalItem'

/**
 * Compra de um item (o mesmo modal na Loja e na pré-partida): o item grande, quem do elenco usa, a quantidade e o
 * Comprar; o resultado da compra aparece no próprio modal.
 */
export default function ModalCompra({ item, aoFechar }: { item: ItemInfo; aoFechar: () => void }) {
  const s = useEstado()
  const executar = useJogo((j) => j.executar)
  const [quantidade, setQuantidade] = useState(1)
  const [compra, setCompra] = useState<{ msg: string; ok: boolean } | null>(null)
  // Quantidade máxima: o que o dinheiro paga e o espaço que sobra na mochila.
  const espaco = LIMITE_MOCHILA - totalNaMochila(s.mochila)
  const maximo = Math.max(1, Math.min(Math.floor(s.jogador.dinheiro / item.preco), espaco))
  // Depois de uma compra o saldo cai, então a quantidade também respeita o novo máximo.
  const qtd = Math.min(quantidade, maximo)
  const mudarQtd = (n: number) => setQuantidade(Math.min(maximo, Math.max(1, Math.floor(n) || 1)))

  /** Pokémon do elenco que podem aprender o TM (e ainda não aprenderam). */
  const aceitam = () => {
    const g = golpeDoTm(item.id)
    return s.equipe.filter((p) => aprendizado(p.dex).tms.includes(g.id) && !golpesAprendidos(p).includes(g.id))
  }
  /** Quem do elenco usa a pedra: "Pikachu → Raichu" nas de evolução, o próprio Pokémon nas megapedras. */
  const usamNoElenco = (): string[] => {
    const e = item.efeito
    if (e.tipo === 'evolucao') return s.equipe.flatMap((p) => e.evolucoes.filter(([de]) => de === p.dex).map(([, para]) => `${p.nome} → ${especie(para).nome}`))
    if (e.tipo === 'mega') return s.equipe.filter((p) => p.dex === e.dex).map((p) => p.nome)
    return []
  }

  return (
    <ModalItem item={item} aoFechar={aoFechar}>
      {item.categoria === 'evolucao' && (
        <div className="text-xs">
          {usamNoElenco().length > 0 ? <span className="text-emerald-300">No elenco: {usamNoElenco().join(', ')}</span> : <span className="text-slate-400">Ninguém do elenco usa.</span>}
        </div>
      )}
      {item.categoria === 'tm' && (
        <div className="text-xs">
          {aceitam().length > 0 ? <span className="text-emerald-300">Aprendem: {aceitam().map((p) => p.nome).join(', ')}</span> : <span className="text-slate-400">Ninguém do elenco aprende.</span>}
        </div>
      )}
      {/* O resultado da compra aparece aqui; sem ele, por que não dá para comprar (mochila cheia ou falta dinheiro). */}
      {compra ? (
        <div className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border ${compra.ok ? 'text-emerald-200 bg-emerald-500/15 border-emerald-400/40' : 'text-rose-200 bg-rose-500/15 border-rose-400/40'}`}>
          {compra.ok ? '✓ ' : ''}
          {compra.msg} {compra.ok && <span className="font-semibold opacity-80">(agora na mochila: {s.mochila[item.id] ?? 0})</span>}
        </div>
      ) : espaco <= 0 ? (
        <div className="text-xs font-bold text-rose-300">A mochila está cheia ({totalNaMochila(s.mochila)}/{LIMITE_MOCHILA}).</div>
      ) : s.jogador.dinheiro < item.preco ? (
        <div className="text-xs font-bold text-rose-300">Dinheiro insuficiente.</div>
      ) : null}
      <div className="mt-auto pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="text-2xl font-black text-emerald-300">{formatarDinheiro(item.preco * qtd)}</div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center">
            <Botao className="px-2.5! rounded-r-none!" disabled={qtd <= 1} onClick={() => mudarQtd(qtd - 1)}>
              −
            </Botao>
            <input
              type="number"
              min={1}
              max={maximo}
              value={qtd}
              onChange={(e) => mudarQtd(Number(e.target.value))}
              onFocus={(e) => e.target.select()}
              className="w-12 py-2 bg-slate-900 border-y border-slate-700 text-xs font-extrabold text-center text-forte [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
            <Botao className="px-2.5! rounded-l-none!" disabled={qtd >= maximo} onClick={() => mudarQtd(qtd + 1)}>
              +
            </Botao>
          </div>
          <Botao variante="primario" disabled={s.jogador.dinheiro < item.preco * qtd || espaco < qtd} onClick={() => setCompra(executar((e) => comprarItem(e, item.id, qtd)))}>
            Comprar
          </Botao>
        </div>
      </div>
    </ModalItem>
  )
}
