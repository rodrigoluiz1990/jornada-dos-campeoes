import { titulares } from '../../game/acoes'
import { faixaPrestigio } from '../../game/ginasio'
import { useEstado } from '../../store/jogo'
import { CartaoDesafiante } from '../../ui/CartaoConvite'
import { Painel, Vazio } from '../../ui/componentes'

export default function Desafiantes() {
  const s = useEstado()
  const g = s.ginasio
  const semCondicao = !titulares(s).some((p) => p.hpAtual > 0)
  const bloqueio = s.expedicao ? `Você está em expedição em ${s.expedicao.regiao}.` : semCondicao ? 'Nenhum titular com HP para lutar.' : null

  return (
    <Painel titulo={`Fila de desafiantes (${g.desafiantes.length}/${faixaPrestigio(g.prestigio).maxDesafiantes})`}>
      {semCondicao && <p className="text-xs text-rose-400 font-bold mb-3">Nenhum titular com HP para lutar. Cure a equipe antes de aceitar desafios.</p>}
      {g.desafiantes.length === 0 ? (
        <Vazio>Nenhum desafiante esperando. Novos desafiantes chegam a cada semana, conforme o prestígio do ginásio.</Vazio>
      ) : (
        <div className="space-y-3">
          {g.desafiantes.map((d) => (
            <CartaoDesafiante key={d.id} d={d} bloqueio={bloqueio} className="bg-slate-900" />
          ))}
        </div>
      )}
    </Painel>
  )
}
