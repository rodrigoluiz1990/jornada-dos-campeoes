import { useState, type ReactNode } from 'react'
import { itemInfo } from '../data/itens'
import { alternarTitular, titulares } from '../game/acoes'
import { MAX_TITULARES, type Pokemon, type Stats } from '../game/modelo'
import { xpParaProximoNivel } from '../game/pokemon'
import { useEstado } from '../store/jogo'
import { BarraHp, Painel, Sprite, TipoIcone, TipoTag, TituloTela } from '../ui/componentes'
import FichaPokemon from '../ui/FichaPokemon'
import { ItemIcone } from '../ui/itens'
import { MarcaCansaco } from '../ui/MarcaEstado'
import { useAcao } from '../ui/useAcao'

// HP já aparece na barra; aqui ficam os outros cinco stats.
const COLUNAS_STATS: { id: Exclude<keyof Stats, 'hp'>; rotulo: string; titulo: string; cor: string }[] = [
  { id: 'atk', rotulo: 'ATQ', titulo: 'Ataque', cor: 'text-rose-300' },
  { id: 'def', rotulo: 'DEF', titulo: 'Defesa', cor: 'text-sky-300' },
  { id: 'atkEsp', rotulo: 'ATQ.E', titulo: 'Ataque Especial', cor: 'text-orange-300' },
  { id: 'defEsp', rotulo: 'DEF.E', titulo: 'Defesa Especial', cor: 'text-indigo-300' },
  { id: 'vel', rotulo: 'VEL', titulo: 'Velocidade', cor: 'text-emerald-300' },
]

type Coluna = 'selecao' | 'nome' | 'tipo' | 'nivel' | 'xp' | 'hp' | 'item' | Exclude<keyof Stats, 'hp'>

/** Valor de cada coluna para ordenar a lista (texto ou número). */
const VALOR: Record<Coluna, (p: Pokemon, lutam: string[]) => string | number> = {
  // Selecionados primeiro, na ordem em que lutam; depois o banco e quem está treinando.
  selecao: (p, lutam) => (lutam.includes(p.uid) ? lutam.indexOf(p.uid) : p.treino ? 1000 : 100),
  nome: (p) => p.nome,
  tipo: (p) => p.tipos.join('/'),
  nivel: (p) => p.nivel * 1e6 + p.xp,
  xp: (p) => p.xp / xpParaProximoNivel(p.nivel),
  hp: (p) => p.hpAtual / p.stats.hp,
  item: (p) => (p.item ? itemInfo(p.item).nome : '~'),
  atk: (p) => p.stats.atk,
  def: (p) => p.stats.def,
  atkEsp: (p) => p.stats.atkEsp,
  defEsp: (p) => p.stats.defEsp,
  vel: (p) => p.stats.vel,
}

interface Ordem {
  coluna: Coluna
  desc: boolean
}

/** Título de coluna: o clique ordena a lista por ela. */
function Titulo({ coluna, children, className = 'px-2', title, ordem, ordenarPor }: { coluna: Coluna; children: ReactNode; className?: string; title?: string; ordem: Ordem | null; ordenarPor: (c: Coluna) => void }) {
  return (
    <th className={`py-2.5 ${className} ${coluna === 'nome' ? 'text-left' : 'text-center'}`} title={title}>
      <button
        type="button"
        onClick={() => ordenarPor(coluna)}
        title={`Ordenar por ${title ?? children}`}
        className={`relative cursor-pointer inline-flex items-center uppercase tracking-wider hover:text-forte transition ${ordem?.coluna === coluna ? 'text-forte' : ''}`}
      >
        {children}
        <span className="absolute left-full ml-1 text-[8px]">{ordem?.coluna === coluna ? (ordem.desc ? '▼' : '▲') : ''}</span>
      </button>
    </th>
  )
}

export default function Elenco() {
  const s = useEstado()
  const acao = useAcao()
  const [aberto, setAberto] = useState<string | null>(null)
  // Sem coluna escolhida, a lista fica na ordem do elenco.
  const [ordem, setOrdem] = useState<Ordem | null>(null)
  const lutam = titulares(s).map((p) => p.uid)
  const selecionados = s.equipe.filter((p) => p.titular && !p.treino).length

  const lista = ordem
    ? [...s.equipe].sort((a, b) => {
        const [va, vb] = [VALOR[ordem.coluna](a, lutam), VALOR[ordem.coluna](b, lutam)]
        const r = typeof va === 'string' ? va.localeCompare(vb as string, 'pt-BR') : va - (vb as number)
        return ordem.desc ? -r : r
      })
    : s.equipe

  /** Clique no título: ordena pela coluna; de novo, inverte; na terceira, volta à ordem do elenco. Números começam do maior. */
  const ordenarPor = (coluna: Coluna) => {
    const numerica = !['nome', 'tipo', 'item', 'selecao'].includes(coluna)
    if (ordem?.coluna !== coluna) setOrdem({ coluna, desc: numerica })
    else if (ordem.desc === numerica) setOrdem({ coluna, desc: !numerica })
    else setOrdem(null)
  }

  return (
    <>
      <TituloTela titulo="Pokémons" />
      <Painel>
        <div className="overflow-x-auto -m-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/95 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="selecao" className="px-2 md:px-3" title="Selecionados">
                  ✓
                </Titulo>
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="nome" className="px-1 md:px-3" title="Pokémon">
                  Pokémon
                </Titulo>
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="tipo" className="px-3 hidden md:table-cell" title="Tipo">
                  Tipo
                </Titulo>
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="nivel" title="Nível">
                  Nível
                </Titulo>
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="xp" className="px-2 hidden md:table-cell" title="XP">
                  XP
                </Titulo>
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="hp" className="px-2 md:px-3 w-24 md:w-36" title="HP">
                  HP
                </Titulo>
                {COLUNAS_STATS.map((c) => (
                  <Titulo ordem={ordem} ordenarPor={ordenarPor} key={c.id} coluna={c.id} className="px-2 hidden md:table-cell" title={c.titulo}>
                    {c.rotulo}
                  </Titulo>
                ))}
                <Titulo ordem={ordem} ordenarPor={ordenarPor} coluna="item" className="px-2 hidden md:table-cell" title="Item">
                  Item
                </Titulo>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {lista.map((p) => {
                const luta = lutam.includes(p.uid)
                const cheio = !p.titular && selecionados >= MAX_TITULARES
                return (
                  <tr key={p.uid} onClick={() => setAberto(p.uid)} className={`cursor-pointer hover:bg-slate-800/50 ${p.treino ? 'opacity-70' : ''} ${luta ? 'bg-emerald-500/[0.06]' : ''}`}>
                    <td className="py-2 px-2 md:px-3 text-center" onClick={(ev) => ev.stopPropagation()}>
                      {p.treino ? (
                        <span title="No Centro de Treinamento: não luta">🏋️</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => acao((e) => alternarTitular(e, p.uid))}
                          disabled={cheio}
                          title={p.titular ? `Selecionado (${lutam.indexOf(p.uid) + 1}º a lutar) • clique para tirar` : cheio ? `Já há ${MAX_TITULARES} selecionados` : 'Selecionar para lutar'}
                          className={`caixa-selecao mx-auto cursor-pointer w-7 h-7 rounded-lg border-2 grid place-items-center text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-30 ${
                            p.titular ? 'caixa-marcada bg-emerald-500 border-emerald-400 text-white' : 'border-slate-600 text-transparent hover:border-emerald-400'
                          }`}
                        >
                          {p.titular ? lutam.indexOf(p.uid) + 1 : ''}
                        </button>
                      )}
                    </td>
                    <td className="py-2 px-1 md:px-3">
                      <div className="flex items-center gap-2">
                        <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={36} className={p.hpAtual === 0 ? 'grayscale opacity-50' : ''} />
                        <span className="min-w-0">
                          <span className="font-extrabold text-forte">{p.nome}</span>
                          {/* No celular os tipos ficam embaixo do nome (a coluna deles some). */}
                          <span className="flex gap-1 mt-0.5 md:hidden">{p.tipos.map((x) => <TipoIcone key={x} tipo={x} tamanho={16} />)}</span>
                        </span>
                        {lutam[0] === p.uid && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase max-sm:hidden">Parceiro</span>}
                        <MarcaCansaco p={p} />
                        {p.treino && <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9px] font-black uppercase">Treinando</span>}
                      </div>
                    </td>
                    <td className="py-2 px-3 hidden md:table-cell">
                      <div className="flex justify-center gap-1">{p.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
                    </td>
                    <td className="py-2 px-2 text-center font-black text-amber-300">{p.nivel}</td>
                    <td className="hidden md:table-cell py-2 px-2 text-center text-slate-400">
                      {p.xp}/{xpParaProximoNivel(p.nivel)}
                    </td>
                    <td className="py-2 px-2 md:px-3">
                      <BarraHp atual={p.hpAtual} max={p.stats.hp} />
                    </td>
                    {COLUNAS_STATS.map((c) => (
                      <td key={c.id} className={`hidden md:table-cell py-2 px-2 text-center font-bold ${c.cor}`}>
                        {p.stats[c.id]}
                      </td>
                    ))}
                    <td className="hidden md:table-cell py-2 px-2 text-center" title={p.item ? itemInfo(p.item).nome : 'Sem item'}>
                      <div className="flex justify-center">{p.item ? <ItemIcone item={itemInfo(p.item)} tamanho={28} /> : <span className="text-slate-600">—</span>}</div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Painel>
      {aberto && <FichaPokemon uid={aberto} aoFechar={() => setAberto(null)} />}
    </>
  )
}
