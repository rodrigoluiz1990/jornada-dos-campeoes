import { faixaPrestigio } from '../../game/ginasio'
import { useEstado } from '../../store/jogo'
import { CartaoDesafiante } from '../../ui/CartaoConvite'
import { Painel, Vazio } from '../../ui/componentes'

export default function Desafiantes() {
  const s = useEstado()
  const g = s.ginasio
  const agendados = g.agendados ?? []

  return (
    <div className="space-y-4">
      {agendados.length > 0 && (
        <Painel titulo={`Defesas agendadas (${agendados.length})`}>
          <div className="space-y-3">
            {agendados.map((d) => (
              <CartaoDesafiante key={d.id} d={d} agendado={d.data} className="bg-slate-900" />
            ))}
          </div>
        </Painel>
      )}
      <Painel titulo={`Fila de desafiantes (${g.desafiantes.length}/${faixaPrestigio(g.prestigio).maxDesafiantes})`}>
        {g.obra && (
          <p className="text-xs text-amber-300 font-bold mb-3">🏗️ Ginásio em obra: não chegam desafiantes novos e a fila fica parada até a obra terminar.</p>
        )}
        {g.desafiantes.length === 0 ? (
          <Vazio>Nenhum desafiante esperando. Novos desafiantes chegam a cada semana, conforme o prestígio do ginásio.</Vazio>
        ) : (
          <div className="space-y-3">
            {g.desafiantes.map((d) => (
              <CartaoDesafiante key={d.id} d={d} className="bg-slate-900" />
            ))}
          </div>
        )}
      </Painel>
    </div>
  )
}
