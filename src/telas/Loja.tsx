import { useState } from 'react'
import { aprendizado } from '../data/golpes'
import { CATEGORIAS_ITEM, golpeDoTm, ITENS, type CategoriaItem, type ItemInfo } from '../data/itens'
import { TIPOS, type Tipo } from '../data/tipos'
import { golpesAprendidos } from '../game/pokemon'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import BotaoComNome from '../ui/BotaoComNome'
import { Abas, TituloTela, Vazio } from '../ui/componentes'
import ModalCompra from '../ui/ModalCompra'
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
  const [categoria, setCategoria] = useState<CategoriaItem | 'adornos' | 'todos'>('todos')
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState<Tipo | ''>('')
  const [soCompativeis, setSoCompativeis] = useState(false)
  const [grupo, setGrupo] = useState<GrupoEvolucao>('evolucao')
  /** Item aberto no modal de compra. */
  const [aberto, setAberto] = useState<ItemInfo | null>(null)

  /** Pokémon do elenco que podem aprender o TM (e ainda não aprenderam). */
  const aceitam = (i: ItemInfo) => {
    const g = golpeDoTm(i.id)
    return s.equipe.filter((p) => aprendizado(p.dex).tms.includes(g.id) && !golpesAprendidos(p).includes(g.id))
  }
  const itens = ITENS.filter((i) => {
    if (i.premio) return false
    if (categoria === 'todos') return true
    if (i.categoria !== categoria) return false
    if (categoria === 'evolucao') return i.efeito.tipo === grupo
    if (categoria !== 'tm') return true
    const g = golpeDoTm(i.id)
    if (busca && !g.nome.toLowerCase().includes(busca.toLowerCase())) return false
    if (tipo && g.tipo !== tipo) return false
    return !soCompativeis || aceitam(i).length > 0
  })

  /** Abas principais: Todos (como na Mochila), as categorias de itens e, por último, os adornos. */
  const abasPrincipais = (
    <Abas
      abas={[
        { id: 'todos' as const, rotulo: <>Todos</> },
        ...[...CATEGORIAS_ITEM.map((c) => ({ id: c.id as CategoriaItem | 'adornos', nome: c.nome, icone: c.icone })), { id: 'adornos' as const, nome: 'Adornos', icone: '🎀' }].map((a) => ({
          id: a.id,
          rotulo: (
            <>
              <IconePintado pasta="abas" id={a.id} emoji={a.icone} tamanho={22} classeImagem="-my-1" /> {a.nome}
            </>
          ),
        })),
      ]}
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
            placeholder="Buscar"
            title={`Buscar golpe (${itens.length} TMs com os filtros atuais)`}
            className="campo-busca h-[42px] px-3 rounded-2xl bg-slate-900/80 border border-slate-700 text-xs text-forte w-28"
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
          <BotaoComNome key={i.id} nome={i.nome} aria-label={`${i.nome}, ${formatarDinheiro(i.preco)}`} onClick={() => setAberto(i)} className="cursor-pointer group flex flex-col items-center gap-1">
            <span className="circulo-item w-16 h-16 rounded-full grid place-items-center bg-slate-900 border border-slate-700 group-hover:border-amber-200 group-hover:shadow-[0_0_12px_-2px_rgba(253,230,138,0.6)] transition">
              <ItemIcone item={i} tamanho={46} />
            </span>
            <span className="min-w-16 px-2 rounded-md bg-slate-950/70 text-[11px] font-black text-emerald-300 tabular-nums text-center">{formatarDinheiro(i.preco)}</span>
          </BotaoComNome>
        ))}
      </div>

      {aberto && <ModalCompra item={aberto} aoFechar={() => setAberto(null)} />}
      </>}
    </>
  )
}
