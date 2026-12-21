import { useState } from 'react'
import { itemInfo } from '../data/itens'
import { moverNaEquipe, titulares } from '../game/acoes'
import { MAX_TITULARES, type Stats } from '../game/modelo'
import { xpParaProximoNivel } from '../game/pokemon'
import { useEstado } from '../store/jogo'
import { BarraHp, Botao, Painel, Sprite, TipoTag, TituloTela } from '../ui/componentes'
import FichaPokemon from '../ui/FichaPokemon'
import { ItemIcone } from '../ui/itens'
import { useAcao } from '../ui/useAcao'

// HP já aparece na barra; aqui ficam os outros cinco stats.
const COLUNAS_STATS: { id: Exclude<keyof Stats, 'hp'>; rotulo: string; titulo: string; cor: string }[] = [
  { id: 'atk', rotulo: 'ATQ', titulo: 'Ataque', cor: 'text-rose-300' },
  { id: 'def', rotulo: 'DEF', titulo: 'Defesa', cor: 'text-sky-300' },
  { id: 'atkEsp', rotulo: 'ATQ.E', titulo: 'Ataque Especial', cor: 'text-orange-300' },
  { id: 'defEsp', rotulo: 'DEF.E', titulo: 'Defesa Especial', cor: 'text-indigo-300' },
  { id: 'vel', rotulo: 'VEL', titulo: 'Velocidade', cor: 'text-emerald-300' },
]

export default function Elenco() {
  const s = useEstado()
  const acao = useAcao()
  const [aberto, setAberto] = useState<string | null>(null)
  const lutam = titulares(s).map((p) => p.uid)

  return (
    <>
      <TituloTela titulo="Pokémons" subtitulo={`Os ${MAX_TITULARES} primeiros que não estão treinando são os titulares: lutam nas partidas oficiais e nas defesas do ginásio, nessa ordem. Clique num Pokémon para ver a ficha.`} />
      <Painel>
        <div className="overflow-x-auto -m-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-900/95 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <th className="py-2.5 px-3 text-center">#</th>
                <th className="py-2.5 px-3 text-center">Pokémon</th>
                <th className="py-2.5 px-3 text-center">Tipo</th>
                <th className="py-2.5 px-2 text-center">Nível</th>
                <th className="py-2.5 px-2 text-center">XP</th>
                <th className="py-2.5 px-3 w-36 text-center">HP</th>
                {COLUNAS_STATS.map((c) => (
                  <th key={c.id} className="py-2.5 px-2 text-center" title={c.titulo}>
                    {c.rotulo}
                  </th>
                ))}
                <th className="py-2.5 px-2 text-center">Item</th>
                <th className="py-2.5 px-3 text-center">Ordem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {s.equipe.map((p, i) => (
                <tr key={p.uid} onClick={() => setAberto(p.uid)} className={`cursor-pointer hover:bg-slate-800/50 ${p.treino ? 'opacity-70' : ''}`}>
                  <td className="py-2 px-3 text-center font-black text-slate-400" title={p.treino ? 'No Centro de Treinamento' : lutam.includes(p.uid) ? 'Titular' : 'Banco'}>
                    {p.treino ? '🏋️' : lutam.includes(p.uid) ? lutam.indexOf(p.uid) + 1 : 'B'}
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={36} className={p.hpAtual === 0 ? 'grayscale opacity-50' : ''} />
                      <span className="font-extrabold text-forte">{p.nome}</span>
                      {lutam[0] === p.uid && <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase">Parceiro</span>}
                      {p.treino && <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[9px] font-black uppercase">Treinando</span>}
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex justify-center gap-1">{p.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
                  </td>
                  <td className="py-2 px-2 text-center font-black text-amber-300">{p.nivel}</td>
                  <td className="py-2 px-2 text-center text-slate-400">
                    {p.xp}/{xpParaProximoNivel(p.nivel)}
                  </td>
                  <td className="py-2 px-3">
                    <BarraHp atual={p.hpAtual} max={p.stats.hp} />
                  </td>
                  {COLUNAS_STATS.map((c) => (
                    <td key={c.id} className={`py-2 px-2 text-center font-bold ${c.cor}`}>
                      {p.stats[c.id]}
                    </td>
                  ))}
                  <td className="py-2 px-2 text-center" title={p.item ? itemInfo(p.item).nome : 'Sem item'}>
                    {p.item ? <ItemIcone item={itemInfo(p.item)} tamanho={28} /> : <span className="text-slate-600">—</span>}
                  </td>
                  <td className="py-2 px-3 text-center whitespace-nowrap space-x-1" onClick={(ev) => ev.stopPropagation()}>
                    <Botao variante="fantasma" className="px-2" disabled={i === 0} onClick={() => acao((e) => moverNaEquipe(e, p.uid, -1))} title="Subir">
                      ▲
                    </Botao>
                    <Botao variante="fantasma" className="px-2" disabled={i === s.equipe.length - 1} onClick={() => acao((e) => moverNaEquipe(e, p.uid, 1))} title="Descer">
                      ▼
                    </Botao>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Painel>
      {aberto && <FichaPokemon uid={aberto} aoFechar={() => setAberto(null)} />}
    </>
  )
}
