import { especie } from '../data/especies'
import { LIGAS, ligaDaRegiao, type Liga } from '../data/ligas'
import { eliteLiberada } from '../game/liga'
import type { RegistroHallDaFama } from '../game/modelo'
import { formatarData } from '../game/util'
import { useEstadoFicha } from '../ui/estadoFicha'
import { Avatar, Painel, SetaRegiao, Sprite, TipoTag, Vazio } from '../ui/componentes'
import { useSetasTeclado } from '../ui/useSetasTeclado'
import { useIdTreinador } from '../ui/idTreinador'

/** `aoMudarRegiao`: com a região escolhida, as setas passam para a região anterior ou seguinte. */
export default function HallDaFama({ regiao, aoMudarRegiao }: { regiao?: string; aoMudarRegiao?: (regiao: string) => void }) {
  const s = useEstadoFicha()
  const campeoes = new Set(s.hallDaFama.map((h) => h.regiao))
  const liga = regiao ? ligaDaRegiao(regiao) : undefined
  if (liga) return <HallDaRegiao key={liga.regiao} liga={liga} aoMudarRegiao={aoMudarRegiao} />

  return (
    <>
      <Painel className="mb-4">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
          {LIGAS.map((l) => {
            const ok = campeoes.has(l.regiao)
            const liberada = !ok && eliteLiberada(s, l)
            return (
              <div
                key={l.regiao}
                title={
                  ok
                    ? `${l.nomeElite} de ${l.regiao}: ${l.elite.join(', ')}`
                    : liberada
                      ? `${l.nomeElite} de ${l.regiao} liberada! Numa expedição em ${l.regiao}, viaje até ${l.sede}.`
                      : `${l.nomeElite} de ${l.regiao}: conquiste as 8 insígnias da região para desafiar.`
                }
                className={`flex flex-col items-center gap-1 p-2 rounded-xl border ${
                  ok ? 'bg-amber-500/15 border-amber-400/50' : liberada ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-slate-950/60 border-slate-800'
                }`}
              >
                <span className={`text-3xl ${ok ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]' : liberada ? 'opacity-70' : 'grayscale opacity-25'}`}>🏆</span>
                <span className={`text-[10px] font-extrabold ${ok ? 'text-amber-200' : liberada ? 'text-emerald-300' : 'text-slate-500'}`}>{l.regiao}</span>
                {liberada && <span className="text-[9px] font-black uppercase text-emerald-300">Liberada</span>}
              </div>
            )
          })}
        </div>
      </Painel>

      {s.hallDaFama.length === 0 ? (
        <Painel>
          <Vazio>Ninguém por aqui ainda. Conquiste as 8 insígnias de uma região e vença a Elite 4 para a sua equipe entrar no Hall da Fama.</Vazio>
        </Painel>
      ) : (
        <div className="space-y-5">
          {s.hallDaFama.map((h) => (
            <Mural key={h.id} registro={h} />
          ))}
        </div>
      )}
    </>
  )
}

/** A "foto" da equipe campeã, numa moldura dourada com a placa do registro. */
function Mural({ registro: h }: { registro: RegistroHallDaFama }) {
  const idTreinador = useIdTreinador()
  return (
    <figure className="rounded-2xl p-1.5 bg-gradient-to-br from-amber-300 via-yellow-600 to-amber-800 shadow-lg shadow-amber-900/30">
      <div className="rounded-xl overflow-hidden bg-slate-950">
        <div className="relative px-4 pt-5 pb-3 bg-[radial-gradient(ellipse_at_top,rgba(251,191,36,0.28),transparent_65%),linear-gradient(to_bottom,#1e293b,#0b1120)]">
          <div className="absolute inset-x-0 bottom-0 h-16 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.04)_0_40px,transparent_40px_80px)] border-t border-amber-400/20" />
          <div className="relative flex flex-col lg:flex-row items-center lg:items-end gap-4">
            <div className="flex flex-col items-center shrink-0">
              <Avatar src={h.treinador.avatar} tamanho={96} className="bg-slate-800/80 border-amber-400/60" treinador={idTreinador(h.treinador.nome)} />
              <span className="mt-1 text-sm font-black text-forte">{h.treinador.nome}</span>
              <span className="text-[10px] text-slate-400">Rank #{h.treinador.rank}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 flex-1 w-full">
              {h.equipe.map((p, i) => (
                <div key={i} className="flex flex-col items-center">
                  <Sprite dex={p.dex} shiny={p.shiny} tamanho={96} className="drop-shadow-[0_6px_6px_rgba(0,0,0,0.6)]" />
                  <span className="text-xs font-extrabold text-forte leading-tight">{p.nome}</span>
                  <span className="text-[10px] text-amber-300 font-bold">Lv. {p.nivel}</span>
                  <span className="flex gap-0.5 mt-0.5 scale-90">
                    {especie(p.dex).tipos.map((t) => (
                      <TipoTag key={t} tipo={t} />
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-gradient-to-r from-amber-950/80 via-amber-900/50 to-amber-950/80 border-t border-amber-500/40">
          <span className="font-black text-amber-200 tracking-wide">
            🏆 {h.titulo} de {h.regiao}
          </span>
          <span className="text-[11px] text-amber-100/80">
            {formatarData(h.data)}
            {h.semana > 0 && ` • Semana ${h.semana}`}
          </span>
        </figcaption>
      </div>
    </figure>
  )
}

/** Hall da Fama de uma liga: o troféu com a situação da Elite 4 e as fotos das equipes campeãs ali. */
function HallDaRegiao({ liga, aoMudarRegiao }: { liga: Liga; aoMudarRegiao?: (regiao: string) => void }) {
  const s = useEstadoFicha()
  const indice = LIGAS.indexOf(liga)
  const vizinha = (delta: number) => LIGAS[(indice + delta + LIGAS.length) % LIGAS.length].regiao
  const mudar = (delta: number) => aoMudarRegiao?.(vizinha(delta))
  useSetasTeclado(mudar)
  // Todas as vezes que venceu esta liga, da mais recente à mais antiga.
  const registros = s.hallDaFama.filter((h) => h.regiao === liga.regiao).sort((a, b) => b.data.localeCompare(a.data))
  const venceu = registros.length > 0
  const liberada = !venceu && eliteLiberada(s, liga)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        {aoMudarRegiao && <SetaRegiao lado="esquerda" rotulo={`Hall da Fama de ${vizinha(-1)}`} aoClicar={() => mudar(-1)} />}
        <div
          className={`flex-1 min-w-0 flex items-center gap-4 p-4 rounded-2xl border ${
            venceu ? 'bg-amber-500/15 border-amber-400/50' : liberada ? 'bg-emerald-500/10 border-emerald-400/40' : 'bg-slate-950/60 border-slate-800'
          }`}
        >
          <span className={`text-5xl ${venceu ? 'drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]' : liberada ? 'opacity-70' : 'grayscale opacity-25'}`}>🏆</span>
          <div className="min-w-0">
            <div className={`text-lg font-black ${venceu ? 'text-amber-200' : liberada ? 'text-emerald-300' : 'text-forte'}`}>
              {liga.nomeElite} de {liga.regiao}
            </div>
            <div className="text-xs text-slate-300">{liga.elite.join(' • ')}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {venceu
                ? `Vencida ${registros.length === 1 ? 'em' : `${registros.length} vezes; a última em`} ${formatarData(registros[0].data)}.`
                : liberada
                  ? `Liberada! Numa expedição em ${liga.regiao}, viaje até ${liga.sede}.`
                  : `Conquiste as 8 insígnias de ${liga.regiao} para desafiar.`}
            </div>
          </div>
        </div>
        {aoMudarRegiao && <SetaRegiao lado="direita" rotulo={`Hall da Fama de ${vizinha(1)}`} aoClicar={() => mudar(1)} />}
      </div>

      {registros.map((h) => (
        <Mural key={h.id} registro={h} />
      ))}
    </div>
  )
}
