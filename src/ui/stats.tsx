import { TOTAL_BASE_MAXIMO, totalBase, type StatsBase } from '../data/especies'

const STATS: { id: keyof StatsBase; rotulo: string; cor: string }[] = [
  { id: 'hp', rotulo: 'HP', cor: 'bg-emerald-500' },
  { id: 'atk', rotulo: 'Ataque', cor: 'bg-rose-500' },
  { id: 'def', rotulo: 'Defesa', cor: 'bg-sky-500' },
  { id: 'atkEsp', rotulo: 'Ataque Especial', cor: 'bg-orange-500' },
  { id: 'defEsp', rotulo: 'Defesa Especial', cor: 'bg-indigo-500' },
  { id: 'vel', rotulo: 'Velocidade', cor: 'bg-amber-500' },
]

/**
 * Stats da espécie: todas as barras usam a mesma escala (a maior soma de stats base, 720),
 * e a coluna "Lv." mostra o valor real no nível do Pokémon.
 */
export function TabelaStats({ base, noNivel, nivel, semCabecalho = false }: { base: StatsBase; noNivel: StatsBase; nivel: number; semCabecalho?: boolean }) {
  return (
    <table className="w-full text-xs">
      <thead className={semCabecalho ? 'hidden' : ''}>
        <tr className="text-[10px] text-slate-500 uppercase">
          <th className="font-bold pb-1 text-center">Stat</th>
          <th className="font-bold pb-1 pr-2 whitespace-nowrap text-center">Lv. {nivel}</th>
          <th className="pb-1 text-center" />
          <th className="font-bold pb-1 whitespace-nowrap text-center" title="Stat base da espécie">Base</th>
        </tr>
      </thead>
      <tbody>
        {STATS.map((st) => (
          <tr key={st.id}>
            <td className="py-1 text-slate-300 whitespace-nowrap pr-2">{st.rotulo}</td>
            <td className="py-1 text-center font-black text-forte px-2" title={`Valor no nível ${nivel}`}>
              {noNivel[st.id]}
            </td>
            <td className="py-1 w-full">
              <div className="h-2 rounded bg-slate-800 overflow-hidden">
                <div className={`h-full ${st.cor}`} style={{ width: `${(base[st.id] / TOTAL_BASE_MAXIMO) * 100}%` }} />
              </div>
            </td>
            <td className="py-1 text-center text-slate-400 pl-2 whitespace-nowrap" title="Stat base da espécie">
              <b className="text-forte">{base[st.id]}</b>
            </td>
          </tr>
        ))}
        <tr className="border-t border-slate-800">
          <td className="pt-1.5 text-slate-400 font-bold">Total</td>
          <td />
          <td className="pt-1.5">
            <div className="h-2 rounded bg-slate-800 overflow-hidden">
              <div className="h-full bg-slate-400" style={{ width: `${(totalBase(base) / TOTAL_BASE_MAXIMO) * 100}%` }} />
            </div>
          </td>
          <td className="pt-1.5 text-center text-slate-400 pl-2 whitespace-nowrap">
            <b className="text-forte">{totalBase(base)}</b>
            <span className="text-slate-500">/{TOTAL_BASE_MAXIMO}</span>
          </td>
        </tr>
      </tbody>
    </table>
  )
}
