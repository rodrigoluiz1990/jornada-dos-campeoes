import { useState } from 'react'
import { especie } from '../data/especies'
import { aprendizado } from '../data/golpes'
import { ehConsumivel, golpeDoTm, ITENS, LIMITE_CONSUMIVEIS, totalConsumiveis, type CategoriaItem, type ItemInfo } from '../data/itens'
import { TIPOS, type Tipo } from '../data/tipos'
import { comprarItem } from '../game/acoes'
import { golpesAprendidos } from '../game/pokemon'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Abas, Botao, Painel, TituloTela, Vazio } from '../ui/componentes'
import { AbasCategoria, ItemIcone } from '../ui/itens'
import { useAcao } from '../ui/useAcao'
import LojaAdornos from './LojaAdornos'

type GrupoEvolucao = 'evolucao' | 'mega'

const GRUPOS_EVOLUCAO: { id: GrupoEvolucao; nome: string }[] = [
  { id: 'evolucao', nome: 'Pedras de evolução' },
  { id: 'mega', nome: 'Pedras de megaevolução' },
]

export default function Loja() {
  const s = useEstado()
  const acao = useAcao()
  const [secao, setSecao] = useState<'itens' | 'adornos'>('itens')
  const [categoria, setCategoria] = useState<CategoriaItem>('cura')
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState<Tipo | ''>('')
  const [soCompativeis, setSoCompativeis] = useState(false)
  const [grupo, setGrupo] = useState<GrupoEvolucao>('evolucao')
  /** Quantidade escolhida em cada item (1 quando não mexida). */
  const [quantidades, setQuantidades] = useState<Record<string, number>>({})
  // Quantidade máxima: o que o dinheiro paga e, nos consumíveis, o espaço que sobra na mochila.
  const espaco = LIMITE_CONSUMIVEIS - totalConsumiveis(s.mochila)
  const maximo = (i: ItemInfo) => Math.max(1, Math.min(Math.floor(s.jogador.dinheiro / i.preco), ehConsumivel(i) ? espaco : Infinity))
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

  return (
    <>
      <TituloTela
        titulo="Loja Pokémon"
        subtitulo={`Saldo: ${formatarDinheiro(s.jogador.dinheiro)} • Mochila: ${totalConsumiveis(s.mochila)}/${LIMITE_CONSUMIVEIS} itens de cura e Pokébolas`}
      />
      <Abas
        className="mb-3"
        abas={[
          { id: 'itens', rotulo: '🏪 Itens' },
          { id: 'adornos', rotulo: '🎀 Adornos' },
        ]}
        atual={secao}
        aoMudar={setSecao}
      />
      {secao === 'adornos' ? <LojaAdornos /> : <>
      <AbasCategoria atual={categoria} aoMudar={setCategoria} />
      {categoria === 'evolucao' && (
        <Abas className="mb-4 -mt-1" abas={GRUPOS_EVOLUCAO.map((g) => ({ id: g.id, rotulo: g.nome }))} atual={grupo} aoMudar={setGrupo} />
      )}
      {categoria === 'evolucao' && grupo === 'mega' && (
        <p className="text-xs text-slate-400 mb-3 -mt-2">Equipe a megapedra no Pokémon (Mochila ou ficha): ele megaevolui quando entra em campo, uma vez por batalha.</p>
      )}
      {categoria === 'tm' && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar golpe..."
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte w-56"
          />
          <select value={tipo} onChange={(e) => setTipo(e.target.value as Tipo | '')} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte">
            <option value="">Todos os tipos</option>
            {TIPOS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            <input type="checkbox" checked={soCompativeis} onChange={(e) => setSoCompativeis(e.target.checked)} />
            Só os que meu elenco aprende
          </label>
          <span className="text-xs text-slate-500">{itens.length} TMs</span>
        </div>
      )}
      {itens.length === 0 && <Vazio>Nenhum TM encontrado.</Vazio>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {itens.map((i) => (
          <Painel key={i.id}>
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 shrink-0 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                <ItemIcone item={i} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-extrabold text-forte">{i.nome}</div>
                <div className="text-xs text-slate-400 mt-0.5">{i.descricao}</div>
                <div className="text-[11px] text-slate-500 mt-1">Na mochila: {s.mochila[i.id] ?? 0}</div>
                {i.categoria === 'evolucao' && (
                  <div className="text-[11px] mt-0.5">
                    {usamNoElenco(i).length > 0 ? (
                      <span className="text-emerald-400">No elenco: {usamNoElenco(i).join(', ')}</span>
                    ) : (
                      <span className="text-slate-500">Ninguém do elenco usa.</span>
                    )}
                  </div>
                )}
                {i.categoria === 'tm' && (
                  <div className="text-[11px] mt-0.5">
                    {aceitam(i).length > 0 ? (
                      <span className="text-emerald-400">Aprendem: {aceitam(i).map((p) => p.nome).join(', ')}</span>
                    ) : (
                      <span className="text-slate-500">Ninguém do elenco aprende.</span>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-800">
              <div className="leading-tight">
                <div className="font-black text-emerald-400">{formatarDinheiro(i.preco * qtd(i))}</div>
                {qtd(i) > 1 && <div className="text-[10px] text-slate-500">{formatarDinheiro(i.preco)} cada</div>}
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center">
                  <Botao className="px-2.5! rounded-r-none!" disabled={qtd(i) <= 1} onClick={() => mudarQtd(i, qtd(i) - 1)}>
                    −
                  </Botao>
                  <input
                    type="number"
                    min={1}
                    max={maximo(i)}
                    value={qtd(i)}
                    onChange={(e) => mudarQtd(i, Number(e.target.value))}
                    onFocus={(e) => e.target.select()}
                    className="w-12 py-2 bg-slate-900 border-y border-slate-700 text-xs font-extrabold text-center text-forte [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <Botao className="px-2.5! rounded-l-none!" disabled={qtd(i) >= maximo(i)} onClick={() => mudarQtd(i, qtd(i) + 1)}>
                    +
                  </Botao>
                </div>
                <Botao
                  variante="primario"
                  disabled={s.jogador.dinheiro < i.preco * qtd(i) || (ehConsumivel(i) && espaco < qtd(i))}
                  onClick={() => acao((e) => comprarItem(e, i.id, qtd(i)))}
                >
                  Comprar
                </Botao>
              </div>
            </div>
          </Painel>
        ))}
      </div>
      </>}
    </>
  )
}
