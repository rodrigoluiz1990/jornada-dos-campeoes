import { useState } from 'react'
import { especie } from '../data/especies'
import { aprendizado } from '../data/golpes'
import { CATEGORIAS_ITEM, golpeDoTm, ITENS, LIMITE_MOCHILA, totalNaMochila, type CategoriaItem, type ItemInfo } from '../data/itens'
import { TIPOS, type Tipo } from '../data/tipos'
import { comprarItem } from '../game/acoes'
import { golpesAprendidos } from '../game/pokemon'
import { formatarDinheiro } from '../game/util'
import { useEstado, useJogo } from '../store/jogo'
import { Abas, Botao, TituloTela, Vazio } from '../ui/componentes'
import ModalItem from '../ui/ModalItem'
import { ContadorMochila, ItemIcone } from '../ui/itens'
import IconePintado from '../ui/IconePintado'
import LojaAdornos from './LojaAdornos'

type GrupoEvolucao = 'evolucao' | 'mega'

const GRUPOS_EVOLUCAO: { id: GrupoEvolucao; nome: string }[] = [
  { id: 'evolucao', nome: 'Pedras' },
  { id: 'mega', nome: 'Megapedras' },
]

export default function Loja() {
  const s = useEstado()
  const [categoria, setCategoria] = useState<CategoriaItem | 'adornos'>('cura')
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState<Tipo | ''>('')
  const [soCompativeis, setSoCompativeis] = useState(false)
  const [grupo, setGrupo] = useState<GrupoEvolucao>('evolucao')
  /** Quantidade escolhida em cada item (1 quando não mexida). */
  const [quantidades, setQuantidades] = useState<Record<string, number>>({})
  /** Item aberto no modal de compra e o resultado da última compra nele (aparece no próprio modal). */
  const [aberto, setAbertoItem] = useState<ItemInfo | null>(null)
  const [compra, setCompra] = useState<{ msg: string; ok: boolean } | null>(null)
  const setAberto = (i: ItemInfo | null) => {
    setAbertoItem(i)
    setCompra(null)
  }
  const executar = useJogo((j) => j.executar)
  // Quantidade máxima: o que o dinheiro paga e, nos consumíveis, o espaço que sobra na mochila.
  const espaco = LIMITE_MOCHILA - totalNaMochila(s.mochila)
  const maximo = (i: ItemInfo) => Math.max(1, Math.min(Math.floor(s.jogador.dinheiro / i.preco), espaco))
  // Depois de uma compra o saldo cai, então a quantidade também respeita o novo máximo.
  const qtd = (i: ItemInfo) => Math.min(quantidades[i.id] ?? 1, maximo(i))
  const mudarQtd = (i: ItemInfo, n: number) =>
    setQuantidades((q) => ({ ...q, [i.id]: Math.min(maximo(i), Math.max(1, Math.floor(n) || 1)) }))

  /** Pokémon do elenco que podem aprender o TM (e ainda não aprenderam). */
  const aceitam = (i: ItemInfo) => {
    const g = golpeDoTm(i.id)
    return s.equipe.filter((p) => aprendizado(p.dex).tms.includes(g.id) && !golpesAprendidos(p).includes(g.id))
  }
  /** Quem do elenco usa a pedra: "Pikachu → Raichu" nas de evolução, o próprio Pokémon nas megapedras. */
  const usamNoElenco = (i: ItemInfo): string[] => {
    const e = i.efeito
    if (e.tipo === 'evolucao') return s.equipe.flatMap((p) => e.evolucoes.filter(([de]) => de === p.dex).map(([, para]) => `${p.nome} → ${especie(para).nome}`))
    if (e.tipo === 'mega') return s.equipe.filter((p) => p.dex === e.dex).map((p) => p.nome)
    return []
  }
  const itens = ITENS.filter((i) => {
    if (i.categoria !== categoria) return false
    if (categoria === 'evolucao') return i.efeito.tipo === grupo
    if (categoria !== 'tm') return true
    const g = golpeDoTm(i.id)
    if (busca && !g.nome.toLowerCase().includes(busca.toLowerCase())) return false
    if (tipo && g.tipo !== tipo) return false
    return !soCompativeis || aceitam(i).length > 0
  })

  /** Abas principais: as categorias de itens e, por último, os adornos. */
  const abasPrincipais = (
    <Abas
      abas={[...CATEGORIAS_ITEM.map((c) => ({ id: c.id as CategoriaItem | 'adornos', nome: c.nome, icone: c.icone })), { id: 'adornos' as const, nome: 'Adornos', icone: '🎀' }].map((a) => ({
        id: a.id,
        rotulo: (
          <>
            <IconePintado pasta="abas" id={a.id} emoji={a.icone} tamanho={22} classeImagem="-my-1" /> {a.nome}
          </>
        ),
      }))}
      atual={categoria}
      aoMudar={setCategoria}
    />
  )

  return (
    <>
      <TituloTela titulo="Loja Pokémon" />
      {/* Abas principais à esquerda; as subabas e os filtros da aba atual à direita, com o contador da mochila. */}
      {categoria === 'adornos' ? <LojaAdornos abasPrincipais={abasPrincipais} /> : <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-4">
      {abasPrincipais}
      <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
      {categoria === 'evolucao' && (
        <Abas abas={GRUPOS_EVOLUCAO.map((g) => ({ id: g.id, rotulo: g.nome }))} atual={grupo} aoMudar={setGrupo} />
      )}
      {categoria === 'tm' && (
        <>
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="🔍 Buscar"
            title={`Buscar golpe (${itens.length} TMs com os filtros atuais)`}
            className="h-[42px] px-3 rounded-2xl bg-slate-900/80 border border-slate-700 text-xs text-forte w-28"
          />
          <select value={tipo} onChange={(e) => setTipo(e.target.value as Tipo | '')} className="h-[42px] px-2 rounded-2xl bg-slate-900/80 border border-slate-700 text-xs text-forte">
            <option value="">Todos</option>
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <label className="cursor-pointer flex items-center gap-1.5 h-[42px] px-3 rounded-2xl bg-slate-900/80 border border-slate-700 text-xs text-slate-300" title="Só os TMs que algum Pokémon do seu elenco aprende">
            <input type="checkbox" checked={soCompativeis} onChange={(e) => setSoCompativeis(e.target.checked)} />
            Meu elenco
          </label>
        </>
      )}
      <ContadorMochila mochila={s.mochila} />
      </div>
      </div>
      {itens.length === 0 && <Vazio>Nenhum TM encontrado.</Vazio>}
      {/* Como nos jogos: só o ícone num círculo e o preço embaixo; o clique abre o item para comprar. */}
      <div className="painel rounded-2xl p-4 flex flex-wrap gap-x-6 gap-y-4">
        {itens.map((i) => (
          <button key={i.id} type="button" onClick={() => setAberto(i)} title={i.nome} className="cursor-pointer group flex flex-col items-center gap-1">
            <span className="w-16 h-16 rounded-full grid place-items-center bg-slate-900 border border-slate-700 group-hover:border-amber-200 group-hover:shadow-[0_0_12px_-2px_rgba(253,230,138,0.6)] transition">
              <ItemIcone item={i} tamanho={46} />
            </span>
            <span className="min-w-16 px-2 rounded-md bg-slate-950/70 text-[11px] font-black text-emerald-300 tabular-nums text-center">{formatarDinheiro(i.preco)}</span>
          </button>
        ))}
      </div>

      {aberto && (
        <ModalItem item={aberto} aoFechar={() => setAberto(null)}>
          {aberto.categoria === 'evolucao' && (
            <div className="text-xs">
              {usamNoElenco(aberto).length > 0 ? <span className="text-emerald-300">No elenco: {usamNoElenco(aberto).join(', ')}</span> : <span className="text-slate-400">Ninguém do elenco usa.</span>}
            </div>
          )}
          {aberto.categoria === 'tm' && (
            <div className="text-xs">
              {aceitam(aberto).length > 0 ? (
                <span className="text-emerald-300">Aprendem: {aceitam(aberto).map((p) => p.nome).join(', ')}</span>
              ) : (
                <span className="text-slate-400">Ninguém do elenco aprende.</span>
              )}
            </div>
          )}
          {/* O resultado da compra aparece aqui; sem ele, por que não dá para comprar (mochila cheia ou falta dinheiro). */}
          {compra ? (
            <div className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border ${compra.ok ? 'text-emerald-200 bg-emerald-500/15 border-emerald-400/40' : 'text-rose-200 bg-rose-500/15 border-rose-400/40'}`}>
              {compra.ok ? '✓ ' : ''}
              {compra.msg} {compra.ok && <span className="font-semibold opacity-80">(agora na mochila: {s.mochila[aberto.id] ?? 0})</span>}
            </div>
          ) : espaco <= 0 ? (
            <div className="text-xs font-bold text-rose-300">A mochila está cheia ({totalNaMochila(s.mochila)}/{LIMITE_MOCHILA}).</div>
          ) : s.jogador.dinheiro < aberto.preco ? (
            <div className="text-xs font-bold text-rose-300">Dinheiro insuficiente.</div>
          ) : null}
          <div className="mt-auto pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="text-2xl font-black text-emerald-300">{formatarDinheiro(aberto.preco * qtd(aberto))}</div>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center">
                <Botao className="px-2.5! rounded-r-none!" disabled={qtd(aberto) <= 1} onClick={() => mudarQtd(aberto, qtd(aberto) - 1)}>
                  −
                </Botao>
                <input
                  type="number"
                  min={1}
                  max={maximo(aberto)}
                  value={qtd(aberto)}
                  onChange={(e) => mudarQtd(aberto, Number(e.target.value))}
                  onFocus={(e) => e.target.select()}
                  className="w-12 py-2 bg-slate-900 border-y border-slate-700 text-xs font-extrabold text-center text-forte [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <Botao className="px-2.5! rounded-l-none!" disabled={qtd(aberto) >= maximo(aberto)} onClick={() => mudarQtd(aberto, qtd(aberto) + 1)}>
                  +
                </Botao>
              </div>
              <Botao
                variante="primario"
                disabled={s.jogador.dinheiro < aberto.preco * qtd(aberto) || espaco < qtd(aberto)}
                onClick={() => setCompra(executar((e) => comprarItem(e, aberto.id, qtd(aberto))))}
              >
                Comprar
              </Botao>
            </div>
          </div>
        </ModalItem>
      )}
      </>}
    </>
  )
}
