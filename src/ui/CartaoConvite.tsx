import { especie } from '../data/especies'
import { aceitarDesafiante, dataAtual, recusarDesafiante } from '../game/acoes'
import { insigniasDaRegiao, prestigioPorDerrota, prestigioPorVitoria } from '../game/ginasio'
import type { Convite, Desafiante } from '../game/modelo'
import { formatarData, formatarDinheiro, somarDias } from '../game/util'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { Avatar, Botao, DivisaoTag, Insignia, Sprite } from './componentes'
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

  return <CartaoDesafiante d={d} className="bg-slate-950/60" />
}

/**
 * Desafiante na fila, em duas colunas alinhadas linha a linha: à esquerda nome e insígnias, título (treinador, líder
 * de ginásio…), classe e rank, cidade e região; à direita os pokémons, o prestígio, a taxa, o prazo e os botões.
 * Desafiante genérico (sem ficha no ranking) mostra só "Treinador".
 */
/**
 * Com `agendado` (o desafio já aceito), mostra o dia da batalha e, a partir da semana dela, o botão de defender; sem ele,
 * o prazo para responder e os botões de aceitar (agenda a batalha) e recusar.
 */
export function CartaoDesafiante({ d, agendado, className = '' }: { d: Desafiante; agendado?: string; className?: string }) {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const prepararDefesa = useUi((u) => u.prepararDefesa)
  const r = s.rivais.find((x) => x.nome === d.nome)
  return (
    <div className={`p-3 rounded-xl border border-slate-800 ${className}`}>
      <div className="flex items-center gap-3">
        <Avatar src={d.avatar} tamanho={52} treinador={idTreinador(d.nome)} />
        <div className="flex-1 min-w-0 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
          {/* Primeira linha só com o nome e as insígnias; os dados da direita começam na linha do título. */}
          <div className="col-span-2 flex items-center gap-2 flex-wrap min-w-0">
            <span className="text-sm font-extrabold text-forte">{d.nome}</span>
            <span className="flex items-center gap-0.5" title={`${d.insignias} insígnias`}>
              {insigniasDaRegiao(s.ginasio.regiao).map((ins, i) => (
                <span key={ins.id} className={i < d.insignias ? '' : 'opacity-35'}>
                  <Insignia id={ins.id} tamanho={16} titulo={ins.nome} />
                </span>
              ))}
            </span>
          </div>

          <div className="font-bold text-slate-300 truncate">{r?.titulo ?? 'Treinador'}</div>
          <div className="text-right">
            Prestígio <span className="font-bold text-emerald-400">+{prestigioPorVitoria(d.insignias)}</span> / <span className="font-bold text-rose-400">{prestigioPorDerrota(d.insignias)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {r && (
              <>
                <DivisaoTag rank={r.rank} />
                <span className="text-sky-400 font-bold">Rank #{r.rank}</span>
              </>
            )}
          </div>
          <div className="text-right">
            Taxa <span className="text-emerald-400 font-bold">{formatarDinheiro(d.taxa)}</span>
          </div>

          <div className="truncate">{r && `${r.cidadeNatal} • ${r.regiao}`}</div>
          {agendado ? (
            <div className="text-right">
              Batalha em <b className="text-purple-300">{formatarData(agendado)}</b>
            </div>
          ) : (
            <div className="text-right" title={`Espera mais ${d.semanasRestantes} semana(s)`}>
              Responder até <b className="text-slate-300">{formatarData(somarDias(s.data, d.semanasRestantes * 7))}</b>
            </div>
          )}
        </div>
      </div>

      {/* Embaixo: a equipe a partir da imagem do treinador e, à direita, os botões. */}
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <div className="flex gap-0.5">
          {d.equipe.map((p, i) => (
            <span key={i} title={`${especie(p.dex).nome} Nv. ${p.nivel}`}>
              <Sprite dex={p.dex} tamanho={32} />
            </span>
          ))}
        </div>
        <div className="flex-1" />
        {agendado ? (
          agendado <= dataAtual(s) ? (
            <Botao variante="sucesso" onClick={() => prepararDefesa(d.id)}>
              ⚔️ Defender agora
            </Botao>
          ) : (
            <span className="px-3 py-2 rounded-xl bg-purple-500/15 border border-purple-500/40 text-xs font-extrabold text-purple-300">📅 Batalha em {formatarData(agendado)}</span>
          )
        ) : (
          <div className="flex gap-1.5">
            <Botao
              variante="sucesso"
              disabled={!!s.ginasio.obra}
              onClick={() => acao((e) => aceitarDesafiante(e, d.id))}
              title={s.ginasio.obra ? 'O ginásio está em obra: os desafios voltam quando a obra terminar' : 'Marca a batalha para um dia da semana que vem'}
            >
              📅 Aceitar
            </Botao>
            <Botao variante="perigo" onClick={() => acao((e) => recusarDesafiante(e, d.id))}>
              Recusar
            </Botao>
          </div>
        )}
      </div>
    </div>
  )
}
