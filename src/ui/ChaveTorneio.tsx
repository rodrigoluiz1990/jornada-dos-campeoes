import type { EstadoJogo, TorneioMundial } from '../game/modelo'
import { FASES_MUNDIAL, nomeDe, proximoConfronto } from '../game/mundial'
import { useUi } from '../store/ui'
import { Avatar, Painel } from './componentes'

const avatarDe = (s: EstadoJogo, id: string) => (id === 'jogador' ? s.jogador.avatar : (s.rivais.find((r) => r.id === id)?.avatar ?? ''))
const rankDe = (s: EstadoJogo, id: string) => (id === 'jogador' ? s.jogador.rank : s.rivais.find((r) => r.id === id)?.rank)

/** Os dois lados de cada confronto da fase; undefined enquanto não se sabe quem chega. */
function confrontos(m: TorneioMundial, fase: number): [string | undefined, string | undefined][] {
  const vagas = fase === 0 ? m.chave : confrontos(m, fase - 1).map(([a]) => m.partidas.find((p) => p.fase === fase - 1 && p.a === a)?.vencedor)
  return vagas.filter((_, i) => i % 2 === 0).map((a, k) => [a, vagas[k * 2 + 1]])
}

/** A chave do Torneio dos Mestres Oito: as três fases lado a lado, com os nocautes de cada partida e a próxima acesa. */
export default function ChaveTorneio({ s, m }: { s: EstadoJogo; m: TorneioMundial }) {
  const abrirFicha = useUi((u) => u.abrirFicha)
  const proximo = proximoConfronto(s)

  const linha = (id: string | undefined, venceu: boolean | undefined, pontos: number | undefined) => (
    <button
      type="button"
      disabled={!id}
      onClick={() => id && abrirFicha(id)}
      className={`w-full flex items-center gap-2 px-2 py-1.5 text-left ${id ? 'cursor-pointer hover:bg-slate-800/60' : ''} ${venceu === false ? 'opacity-45 grayscale' : ''}`}
    >
      {id ? <Avatar src={avatarDe(s, id)} tamanho={34} /> : <span className="w-[34px] h-[34px] shrink-0 rounded-full border-2 border-dashed border-slate-700" />}
      <span className="flex-1 min-w-0">
        <span className={`block text-sm truncate ${id === 'jogador' ? 'text-emerald-400 font-black' : venceu ? 'text-forte font-black' : 'text-slate-300 font-bold'}`}>{id ? nomeDe(s, id) : '—'}</span>
        {id && <span className="block text-[10px] font-bold text-slate-400">#{rankDe(s, id)}</span>}
      </span>
      {pontos !== undefined && <span className={`text-lg font-black tabular-nums ${venceu ? 'text-amber-300' : 'text-slate-400'}`}>{pontos}</span>}
    </button>
  )

  return (
    <Painel titulo={`🏆 Torneio dos Mestres Oito ${m.ano}`}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-4">
        {FASES_MUNDIAL.map((nome, fase) => (
          <div key={nome} className="flex flex-col min-w-0">
            <div className="text-center text-[11px] font-black uppercase tracking-wider text-amber-300 mb-2">{nome}</div>
            <div className="flex-1 flex flex-col justify-around gap-2.5">
              {confrontos(m, fase).map(([a, b], k) => {
                const jogada = m.partidas.find((p) => p.fase === fase && p.a === a)
                const acesa = proximo !== null && proximo.fase === fase && proximo.a === a
                return (
                  <div
                    key={k}
                    className={`rounded-xl border overflow-hidden divide-y divide-slate-800 ${acesa ? 'border-amber-400 bg-amber-500/10 shadow-[0_0_14px_-3px_rgba(251,191,36,0.7)]' : 'border-slate-800 bg-slate-900/60'}`}
                  >
                    {linha(a, jogada && jogada.vencedor === a, jogada?.placar?.[0])}
                    {linha(b, jogada && jogada.vencedor === b, jogada?.placar?.[1])}
                  </div>
                )
              })}
              {fase === 2 && m.campeao && (
                <div className="flex items-center justify-center gap-3 rounded-xl border border-amber-400/60 bg-amber-500/15 p-3">
                  <Avatar src={avatarDe(s, m.campeao)} tamanho={56} />
                  <div className="min-w-0">
                    <div className="text-[11px] font-black uppercase text-amber-300">Campeão mundial</div>
                    <div className="text-base font-black text-forte truncate">{nomeDe(s, m.campeao)}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </Painel>
  )
}
