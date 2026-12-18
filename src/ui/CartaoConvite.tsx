import { especie } from '../data/especies'
import { aceitarDesafiante, recusarDesafiante, titulares } from '../game/acoes'
import { insigniasDaRegiao, prestigioPorDerrota, prestigioPorVitoria } from '../game/ginasio'
import type { Convite } from '../game/modelo'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Avatar, Botao, Insignia, Sprite } from './componentes'
import { useAcao } from './useAcao'
import { useIdTreinador } from './idTreinador'

const STATUS: Record<Exclude<Convite['status'], 'pendente'>, { texto: string; classe: string }> = {
  aceito: { texto: '✓ Desafio disputado', classe: 'text-emerald-400' },
  recusado: { texto: 'Recusado', classe: 'text-slate-400' },
  expirado: { texto: 'Desistiu de esperar', classe: 'text-slate-500' },
}

/** Convite de um desafiante para disputar a insígnia do ginásio, com os botões Aceitar / Recusar. */
export default function CartaoConvite({ convite }: { convite: Convite }) {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const g = s.ginasio
  const d = convite.status === 'pendente' ? g.desafiantes.find((x) => x.id === convite.desafianteId) : undefined

  if (!d) {
    const st = STATUS[convite.status === 'pendente' ? 'expirado' : convite.status]
    return (
      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center gap-3">
        <Avatar src={convite.avatar} tamanho={36} treinador={idTreinador(convite.nome)} />
        <div className="flex-1 font-extrabold text-forte text-sm">{convite.nome}</div>
        <span className={`text-xs font-bold ${st.classe}`}>{st.texto}</span>
      </div>
    )
  }

  const semCondicao = !titulares(s).some((p) => p.hpAtual > 0)
  const bloqueio = s.expedicao ? `Você está em expedição em ${s.expedicao.regiao}.` : semCondicao ? 'Nenhum titular com HP para lutar.' : null
  return (
    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center gap-3">
      <Avatar src={d.avatar} tamanho={48} treinador={idTreinador(d.nome)} />
      <div className="flex-1 min-w-40">
        <div className="font-extrabold text-forte">{d.nome}</div>
        <div className="flex items-center gap-0.5 mt-0.5" title={`${d.insignias} insígnias`}>
          {insigniasDaRegiao(g.regiao).map((ins, i) => (
            <span key={ins.id} className={i < d.insignias ? '' : 'opacity-20 grayscale'}>
              <Insignia id={ins.id} tamanho={14} titulo={ins.nome} />
            </span>
          ))}
        </div>
        <div className="flex gap-0.5 mt-1">
          {d.equipe.map((p, i) => (
            <span key={i} title={`${especie(p.dex).nome} Nv. ${p.nivel}`}>
              <Sprite dex={p.dex} tamanho={28} />
            </span>
          ))}
        </div>
        <div className="text-[11px] text-slate-400 mt-0.5">
          Taxa <span className="text-emerald-400 font-bold">{formatarDinheiro(d.taxa)}</span> • Prestígio{' '}
          <span className="text-emerald-400">+{prestigioPorVitoria(d.insignias)}</span> / <span className="text-rose-400">{prestigioPorDerrota(d.insignias)}</span> • espera{' '}
          {d.semanasRestantes} sem.
        </div>
        {bloqueio && <div className="text-[11px] text-amber-300 font-bold mt-0.5">{bloqueio}</div>}
      </div>
      <div className="flex gap-1.5">
        <Botao variante="sucesso" disabled={bloqueio !== null} onClick={() => acao((e) => aceitarDesafiante(e, d.id))}>
          ⚔️ Aceitar
        </Botao>
        <Botao variante="perigo" onClick={() => acao((e) => recusarDesafiante(e, d.id))}>
          Recusar
        </Botao>
      </div>
    </div>
  )
}
