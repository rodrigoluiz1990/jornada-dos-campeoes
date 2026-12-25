import type { PokemonResumo, PropostaTroca } from '../game/modelo'
import { aceitarTroca, ladosDaTroca, motivoSemTroca, recusarTroca } from '../game/troca'
import { formatarData, somarDias } from '../game/util'
import { useEstado } from '../store/jogo'
import CartaoPokemon from './CartaoPokemon'
import { Avatar, Botao } from './componentes'
import SpriteFicha from './SpriteFicha'
import { useAcao } from './useAcao'

const STATUS: Record<Exclude<PropostaTroca['status'], 'pendente'>, { texto: string; classe: string }> = {
  aceita: { texto: '✓ Troca feita', classe: 'text-emerald-400' },
  recusada: { texto: 'Recusada', classe: 'text-slate-400' },
  expirada: { texto: 'Não vale mais', classe: 'text-slate-500' },
}

/** Proposta de troca de um treinador: o Pokémon dele, o seu e os botões. */
export default function CartaoTroca({ id }: { id: string }) {
  const s = useEstado()
  const acao = useAcao()
  const t = s.trocas?.find((x) => x.id === id)
  const rival = t && s.rivais.find((r) => r.id === t.rivalId)
  if (!t || !rival) return null
  const lados = t.status === 'pendente' ? ladosDaTroca(s, t) : null
  const motivo = motivoSemTroca(s, t)
  const status = t.status !== 'pendente' ? t.status : lados ? null : 'expirada'
  const lado = (rotulo: string, p: PokemonResumo, cor: string) => (
    <div className="min-w-0">
      <div className={`text-[11px] font-extrabold mb-1 ${cor}`}>{rotulo}</div>
      <div className="flex items-center gap-1.5">
        <div className="cartao-linha flex-1 min-w-0 p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
          <CartaoPokemon p={p} />
        </div>
        <SpriteFicha p={p} />
      </div>
    </div>
  )
  return (
    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
      <div className="flex items-center gap-3">
        <Avatar src={rival.avatar} tamanho={40} treinador={rival.id} />
        <div className="flex-1 min-w-0">
          <div className="font-extrabold text-forte text-sm truncate">{rival.nome}</div>
          <div className="text-[11px] text-sky-400 font-bold">Rank #{rival.rank}</div>
        </div>
        {status ? (
          <span className={`text-xs font-bold ${STATUS[status].classe}`}>{STATUS[status].texto}</span>
        ) : (
          <span className="text-[11px] text-slate-400">
            Responder até <b className="text-slate-300">{formatarData(somarDias(s.data, (t.ateSemana - s.semana) * 7 - 1))}</b>
          </span>
        )}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {lado('Você recebe', lados?.dele ?? t.dele, 'text-emerald-400')}
        {lado('Você entrega', lados ? { dex: lados.meu.dex, nivel: lados.meu.nivel } : t.meu, 'text-rose-400')}
      </div>
      {!status && (
        <div className="flex justify-end gap-1.5">
          <Botao variante="sucesso" disabled={motivo !== null} title={motivo ?? undefined} onClick={() => acao((e) => aceitarTroca(e, t.id))}>
            Trocar
          </Botao>
          <Botao variante="perigo" onClick={() => acao((e) => recusarTroca(e, t.id))}>
            Recusar
          </Botao>
        </div>
      )}
    </div>
  )
}
