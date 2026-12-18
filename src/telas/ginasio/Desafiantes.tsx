import { especie } from '../../data/especies'
import { aceitarDesafiante, recusarDesafiante, titulares } from '../../game/acoes'
import { faixaPrestigio, insigniasDaRegiao, prestigioPorDerrota, prestigioPorVitoria } from '../../game/ginasio'
import { formatarDinheiro } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Avatar, Botao, Insignia, Painel, Sprite, Vazio } from '../../ui/componentes'
import { useAcao } from '../../ui/useAcao'
import { useIdTreinador } from '../../ui/idTreinador'

export default function Desafiantes() {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const g = s.ginasio
  const semCondicao = !titulares(s).some((p) => p.hpAtual > 0)

  return (
    <Painel titulo={`Fila de desafiantes (${g.desafiantes.length}/${faixaPrestigio(g.prestigio).maxDesafiantes})`}>
      {semCondicao && <p className="text-xs text-rose-400 font-bold mb-3">Nenhum titular com HP para lutar. Cure a equipe antes de aceitar desafios.</p>}
      {g.desafiantes.length === 0 ? (
        <Vazio>Nenhum desafiante esperando. Novos desafiantes chegam a cada semana, conforme o prestígio do ginásio.</Vazio>
      ) : (
        <div className="space-y-3">
          {g.desafiantes.map((d) => (
            <div key={d.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-wrap items-center gap-4">
              <Avatar src={d.avatar} tamanho={52} treinador={idTreinador(d.nome)} />
              <div className="flex-1 min-w-48">
                <div className="font-extrabold text-forte">{d.nome}</div>
                <div className="flex items-center gap-0.5 mt-1" title={`${d.insignias} insígnias`}>
                  {insigniasDaRegiao(g.regiao).map((ins, i) => (
                    <span key={ins.id} className={i < d.insignias ? '' : 'opacity-20 grayscale'}>
                      <Insignia id={ins.id} tamanho={16} titulo={ins.nome} />
                    </span>
                  ))}
                  <span className="text-[11px] text-slate-400 ml-1">{d.insignias} insígnias</span>
                </div>
                <div className="flex gap-1 mt-1.5">
                  {d.equipe.map((p, i) => (
                    <div key={i} className="flex flex-col items-center" title={`${especie(p.dex).nome} Nv. ${p.nivel}`}>
                      <Sprite dex={p.dex} tamanho={32} />
                      <span className="text-[9px] text-amber-300 font-bold">Nv.{p.nivel}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-xs text-right space-y-0.5">
                <div className="text-emerald-400 font-black text-sm">{formatarDinheiro(d.taxa)}</div>
                <div className="text-slate-400">
                  Prestígio: <span className="text-emerald-400">+{prestigioPorVitoria(d.insignias)}</span> / <span className="text-rose-400">{prestigioPorDerrota(d.insignias)}</span>
                </div>
                <div className="text-slate-500">Espera mais {d.semanasRestantes} semana(s)</div>
              </div>
              <div className="flex flex-col gap-1.5">
                <Botao variante="sucesso" disabled={semCondicao} onClick={() => acao((e) => aceitarDesafiante(e, d.id))}>
                  ⚔️ Aceitar
                </Botao>
                <Botao variante="perigo" onClick={() => acao((e) => recusarDesafiante(e, d.id))}>
                  Recusar
                </Botao>
              </div>
            </div>
          ))}
        </div>
      )}
    </Painel>
  )
}
