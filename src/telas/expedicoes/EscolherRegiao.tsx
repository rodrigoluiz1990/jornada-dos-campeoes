import { useState } from 'react'
import { especiesDaRegiao } from '../../data/especies'
import { ginasioDaCidade, ligaDaRegiao } from '../../data/ligas'
import { REGIOES } from '../../data/regioes'
import { cancelarExpedicao } from '../../game/acoes'
import { ginasioAtivo } from '../../game/ginasio'
import { DIAS_EXPEDICAO, NOMES_DIAS, agendarExpedicao, destinosDaRegiao, insigniasNaRegiao, motivoDestino } from '../../game/liga'
import { formatarData, somarDias } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Insignia, Modal, TituloTela } from '../../ui/componentes'
import { useAcao } from '../../ui/useAcao'
import { mapaDa } from './mapa'
import { POKEBOLAS } from './bolas'

export function EscolherRegiao() {
  const s = useEstado()
  const acao = useAcao()
  const [regiao, setRegiao] = useState<string | null>(null)
  const bolas = POKEBOLAS.reduce((t, b) => t + (s.mochila[b.id] ?? 0), 0)
  const agendada = s.expedicaoAgendada

  return (
    <>
      <TituloTela titulo="Expedições" />
      {agendada && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-center gap-3">
          <span className="text-2xl">🧭</span>
          <div className="flex-1 min-w-40 text-sm">
            <b className="text-forte">Expedição em {agendada}</b>
            <span className="text-slate-300"> marcada para a semana {s.semana + 1} ({formatarData(somarDias(s.data, 7))}).</span>
            {(s.trajetoAgendado ?? []).length > 0 && (
              <div className="text-[11px] text-slate-400 mt-0.5">
                {(s.trajetoAgendado ?? []).map((c, i) => `${NOMES_DIAS[i + 1]}: ${c}`).join(' • ')}
              </div>
            )}
          </div>
          <Botao onClick={() => setRegiao(agendada)}>Editar roteiro</Botao>
          <Botao variante="perigo" onClick={() => acao(cancelarExpedicao)}>
            Cancelar
          </Botao>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {REGIOES.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegiao(r)}
            className={`group relative overflow-hidden rounded-2xl border transition text-left ${agendada === r ? 'border-emerald-500' : 'border-slate-800 hover:border-emerald-500/60'}`}
          >
            <img src={mapaDa(r)} alt={`Mapa de ${r}`} className="w-full aspect-[16/10] object-cover group-hover:scale-105 transition duration-300" />
            <div className="absolute inset-x-0 bottom-0 px-3 py-2 bg-gradient-to-t from-black/85 to-transparent flex items-end justify-between gap-2">
              <div>
                <div className="font-black text-white text-lg leading-tight drop-shadow">{r}</div>
                <div className="text-[11px] text-slate-200">{especiesDaRegiao(r).length} espécies nativas</div>
              </div>
              {ligaDaRegiao(r) && (
                <div className="text-[11px] font-extrabold text-amber-200 drop-shadow">
                  🎖️ {insigniasNaRegiao(s, r)}/8{s.hallDaFama.some((h) => h.regiao === r) && ' • 🏆'}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>

      {regiao && (
        <Modal titulo={`Expedição em ${regiao}`} aoFechar={() => setRegiao(null)} largura="max-w-5xl">
          <div className="space-y-3">
            <img src={mapaDa(regiao)} alt={`Mapa de ${regiao}`} className="w-full max-h-[34vh] object-contain rounded-xl bg-slate-950" />
            <ul className="text-xs text-slate-300 space-y-1 list-disc pl-5">
              <li>A expedição é marcada para a semana {s.semana + 1} e começa quando a semana virar (o domingo fica para a partida oficial); você volta na virada seguinte.</li>
              <li>
                São até {DIAS_EXPEDICAO} dias de viagem, de segunda a sábado, uma cidade por dia (a mesma cidade pode voltar em outro dia). Cada uma tem Centro Pokémon
                (uma vez por dia: depois dele, o dia acaba) e os seus próprios Pokémon selvagens.
                {ligaDaRegiao(regiao)
                  ? ` Nas cidades com ginásio, peça batalha ao líder pela insígnia; com as 8, a ${ligaDaRegiao(regiao)!.nomeElite} de ${regiao} aceita o seu desafio.`
                  : regiao === 'Hisui'
                    ? ' Hisui é a Sinnoh de muito tempo atrás: não tem ginásios, é viagem para explorar e capturar. Cada área tem os Pokémon dela no Legends: Arceus.'
                    : ` ${regiao} não tem ginásios oficiais.`}
              </li>
              <li>Os selvagens podem ser enfrentados (um pouco de EXP) ou capturados com as Pokébolas da mochila (você tem {bolas}).</li>
              {(s.ovos ?? []).length > 0 && <li>Cada cidade visitada também ajuda os seus ovos a chocar.</li>}
              {ginasioAtivo(s.ginasio) && <li>Com você fora, não chegam desafiantes ao ginásio e as defesas daquela semana passam para a seguinte.</li>}
            </ul>
            {bolas === 0 && <p className="text-xs text-amber-300 font-bold">Você não tem Pokébolas: compre na Loja antes de partir para conseguir capturar.</p>}
            <MontarRoteiro
              key={regiao}
              regiao={regiao}
              inicial={agendada === regiao ? (s.trajetoAgendado ?? []) : []}
              aoMarcar={(roteiro) => {
                acao((e) => agendarExpedicao(e, regiao, roteiro))
                setRegiao(null)
              }}
              aoVoltar={() => setRegiao(null)}
            />
          </div>
        </Modal>
      )}
    </>
  )
}

/**
 * Roteiro da expedição marcada: tocar numa cidade põe ela no próximo dia livre (segunda a sábado, a mesma cidade pode
 * repetir); o ✕ tira o dia e os seguintes sobem.
 */
function MontarRoteiro({ regiao, inicial, aoMarcar, aoVoltar }: { regiao: string; inicial: string[]; aoMarcar: (roteiro: string[]) => void; aoVoltar: () => void }) {
  const s = useEstado()
  const [roteiro, setRoteiro] = useState<string[]>(inicial)
  const liga = ligaDaRegiao(regiao)
  const cheio = roteiro.length >= DIAS_EXPEDICAO
  const inicioSemana = somarDias(s.data, 7)
  const mesmoRoteiro = s.expedicaoAgendada === regiao && roteiro.join('|') === inicial.join('|')

  return (
    <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-3 pt-2 border-t border-slate-800">
      <div>
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Cidades (toque para pôr no próximo dia)</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {destinosDaRegiao(regiao).map((destino) => {
            const g = ginasioDaCidade(regiao, destino)
            const sede = liga?.sede === destino
            const motivo = motivoDestino(s, regiao, destino)
            const vezes = roteiro.filter((c) => c === destino).length
            return (
              <button
                key={destino}
                type="button"
                disabled={cheio || motivo !== null}
                title={motivo ?? (cheio ? 'Todos os dias já têm cidade' : `Pôr ${destino} na ${NOMES_DIAS[roteiro.length + 1]}`)}
                onClick={() => setRoteiro([...roteiro, destino])}
                className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border text-left text-xs font-bold transition disabled:opacity-40 disabled:cursor-not-allowed ${
                  vezes ? 'bg-sky-500/15 border-sky-500/40 text-sky-200' : sede ? 'bg-amber-500/10 border-amber-500/40 text-amber-200' : 'bg-slate-900 border-slate-800 text-slate-200'
                } enabled:cursor-pointer enabled:hover:border-emerald-500/60`}
              >
                <span className="flex-1 truncate">{sede ? `🏆 ${destino}` : destino}</span>
                {g && (
                  <span className={s.insignias.some((i) => i.id === g.insignia.id) ? '' : 'opacity-30 grayscale'}>
                    <Insignia id={g.insignia.id} tamanho={16} titulo={`${g.insignia.nome} (${g.lider})`} />
                  </span>
                )}
                {vezes > 0 && <span className="px-1 rounded bg-sky-500 text-[10px] text-white">×{vezes}</span>}
              </button>
            )
          })}
        </div>
      </div>
      <div>
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Roteiro da semana {s.semana + 1}</div>
        <ol className="space-y-1">
          {Array.from({ length: DIAS_EXPEDICAO }, (_, i) => {
            const cidade = roteiro[i]
            return (
              <li key={i} className={`flex items-center gap-2 px-2 py-1.5 rounded-xl border text-xs ${cidade ? 'bg-slate-900 border-slate-700' : 'border-dashed border-slate-800'}`}>
                <span className="w-16 shrink-0 font-black text-slate-400">
                  {NOMES_DIAS[i + 1]} {formatarData(somarDias(inicioSemana, i + 1)).slice(0, 5)}
                </span>
                <span className={`flex-1 truncate font-bold ${cidade ? 'text-forte' : 'text-slate-600'}`}>{cidade ?? (i === roteiro.length ? 'toque numa cidade' : '—')}</span>
                {cidade && (
                  <button type="button" onClick={() => setRoteiro(roteiro.filter((_, k) => k !== i))} className="cursor-pointer text-slate-400 hover:text-rose-400" title="Tirar este dia">
                    ✕
                  </button>
                )}
              </li>
            )
          })}
        </ol>
        <div className="flex justify-end gap-2 mt-3">
          <Botao onClick={aoVoltar}>Voltar</Botao>
          <Botao variante="sucesso" disabled={roteiro.length === 0 || mesmoRoteiro} onClick={() => aoMarcar(roteiro)}>
            📅 {s.expedicaoAgendada === regiao ? 'Salvar roteiro' : `Marcar para a semana ${s.semana + 1}`}
          </Botao>
        </div>
      </div>
    </div>
  )
}
