import { formatarData } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Painel, Vazio } from '../../ui/componentes'

export default function Historico() {
  const g = useEstado().ginasio
  return (
    <Painel titulo="Histórico de defesas">
      {g.historico.length === 0 ? (
        <Vazio>Nenhuma defesa ainda.</Vazio>
      ) : (
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <th className="py-2 text-center">Data</th>
              <th className="py-2 text-center">Desafiante</th>
              <th className="py-2 text-center">Insígnias</th>
              <th className="py-2 text-center">Resultado</th>
              <th className="py-2 text-center">Prestígio</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {g.historico.map((h, i) => (
              <tr key={i}>
                <td className="py-2 text-center text-slate-400">{formatarData(h.data)}</td>
                <td className="py-2 text-forte font-bold">{h.desafiante}</td>
                <td className="py-2 text-center text-slate-300">{h.insignias}</td>
                <td className={`py-2 text-center font-bold ${h.venceu ? 'text-emerald-400' : 'text-rose-400'}`}>{h.venceu ? 'Defendido' : 'Insígnia entregue'}</td>
                <td className={`py-2 text-center font-black ${h.prestigioDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {h.prestigioDelta >= 0 ? '+' : ''}
                  {h.prestigioDelta}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Painel>
  )
}
