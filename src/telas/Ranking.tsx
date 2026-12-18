import { useEffect, useRef, useState } from 'react'
import { DIVISOES, divisaoDoRank, type DivisaoId } from '../game/divisao'
import { useEstado } from '../store/jogo'
import { Avatar, Botao, DivisaoTag, Painel, Sprite, TituloTela, Vazio } from '../ui/componentes'
import FichaJogador from '../ui/FichaJogador'
import FichaTreinador from '../ui/FichaTreinador'

interface Linha {
  id: string
  nome: string
  titulo: string
  regiao: string
  rank: number
  pontos: number
  avatar: string
  dexes: number[]
  jogador: boolean
}

type Filtro = 'todas' | DivisaoId

/** Abas na ordem da jornada: da Classe Normal até a Classe Mestre. */
const ABAS_DIVISAO = [...DIVISOES].reverse()

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Ranking() {
  const s = useEstado()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const linhaJogador = useRef<HTMLTableRowElement>(null)
  const caixa = useRef<HTMLDivElement>(null)

  const todas: Linha[] = [
    {
      id: 'jogador',
      nome: `${s.jogador.nome} (você)`,
      titulo: 'Treinador',
      regiao: s.jogador.regiao,
      rank: s.jogador.rank,
      pontos: s.jogador.pontos,
      avatar: s.jogador.avatar,
      dexes: s.equipe.slice(0, 6).map((p) => p.dex),
      jogador: true,
    },
    ...s.rivais.map((r) => ({ id: r.id, nome: r.nome, titulo: r.titulo, regiao: r.regiao, rank: r.rank, pontos: r.pontos, avatar: r.avatar, dexes: r.equipe.map((p) => p.dex), jogador: false })),
  ].sort((a, b) => a.rank - b.rank || (a.jogador ? -1 : 1))

  const termo = normalizar(busca.trim())
  const linhas = todas
    .filter((l) => filtro === 'todas' || divisaoDoRank(l.rank).id === filtro)
    .filter((l) => !termo || normalizar(l.nome).includes(termo) || normalizar(l.titulo).includes(termo))
  const rivalAberto = s.rivais.find((r) => r.id === aberto)

  // Rola só a tabela (filtros e cabeçalho continuam visíveis) até centralizar a linha do jogador.
  const focarJogador = (behavior: ScrollBehavior = 'smooth') => {
    const c = caixa.current
    const l = linhaJogador.current
    if (!c || !l) return
    const topo = l.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop
    c.scrollTo({ top: topo - c.clientHeight / 2 + l.clientHeight / 2, behavior })
  }

  // Ao abrir ou trocar o filtro, a lista vai até a posição do jogador.
  useEffect(() => focarJogador('auto'), [filtro, termo])

  return (
    <>
      <TituloTela
        titulo="Ranking Mundial"
        subtitulo={`Você está em #${s.jogador.rank} • ${divisaoDoRank(s.jogador.rank).nome}`}
        acoes={<Botao onClick={() => focarJogador()}>📍 Minha posição</Botao>}
      />
      <div className="flex flex-wrap items-center gap-1.5 mb-3">
        <Botao variante={filtro === 'todas' ? 'primario' : 'secundario'} onClick={() => setFiltro('todas')}>Todas</Botao>
        {ABAS_DIVISAO.map((d) => (
          <Botao key={d.id} variante={filtro === d.id ? 'primario' : 'secundario'} onClick={() => setFiltro(d.id)}>
            {d.nome}
          </Botao>
        ))}
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="🔍 Buscar treinador por nome..."
          className="ml-auto w-full sm:w-64 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-forte focus:outline-none focus:border-rose-500"
        />
      </div>
      <Painel>
        <div ref={caixa} className="overflow-auto -m-4 max-h-[calc(100vh-230px)] min-h-64">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="bg-slate-900 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-3 text-center">Rank</th>
                <th className="py-2.5 px-3 text-center">Treinador</th>
                <th className="py-2.5 px-3 text-center">Região</th>
                <th className="py-2.5 px-3 text-center">Divisão</th>
                <th className="py-2.5 px-3 text-center">Equipe</th>
                <th className="py-2.5 px-3 text-center">Pontos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {linhas.map((l) => (
                <tr
                  key={l.id}
                  ref={l.jogador ? linhaJogador : undefined}
                  onClick={() => setAberto(l.id)}
                  className={l.jogador ? 'cursor-pointer bg-amber-500/15 outline-2 outline-amber-500/60 -outline-offset-2' : 'cursor-pointer hover:bg-slate-800/50'}
                >
                  <td className="py-2 px-3 text-center font-black text-sky-400">#{l.rank}</td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <Avatar src={l.avatar} tamanho={32} />
                      <div>
                        <div className={`font-extrabold ${l.jogador ? 'text-amber-300' : 'text-forte'}`}>{l.nome}</div>
                        <div className="text-[10px] text-slate-400">{l.titulo}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2 px-3 text-center text-slate-300">{l.regiao}</td>
                  <td className="py-2 px-3 text-center"><DivisaoTag rank={l.rank} /></td>
                  <td className="py-2 px-3">
                    <div className="flex justify-center gap-0.5">{l.dexes.map((d, i) => <Sprite key={i} dex={d} tamanho={28} />)}</div>
                  </td>
                  <td className="py-2 px-3 text-center font-extrabold text-emerald-400">{l.pontos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {linhas.length === 0 && <Vazio>Nenhum treinador encontrado.</Vazio>}
      </Painel>
      {aberto && !rivalAberto && <FichaJogador aoFechar={() => setAberto(null)} />}
      {rivalAberto && <FichaTreinador rival={rivalAberto} aoFechar={() => setAberto(null)} />}
    </>
  )
}
