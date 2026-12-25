import { especie } from '../../data/especies'
import type { GinasioOficial, Liga } from '../../data/ligas'
import { desafiarElite, desafiarLider, equipeDoTreinador, forcaDaEquipe, infoElite, infoLider, TOLERANCIA_GINASIO } from '../../game/liga'
import { emCasa } from '../../game/npc'
import { formatarData } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Avatar, Botao, Insignia, Sprite, TipoTag } from '../../ui/componentes'
import { useAcao } from '../../ui/useAcao'
import { useIdTreinador } from '../../ui/idTreinador'

export function DesafioGinasio({ g }: { g: GinasioOficial }) {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const info = infoLider(s, g)
  const conquista = s.insignias.find((i) => i.id === g.insignia.id)
  // O líder é um treinador do ranking: em expedição nesta semana, o ginásio fica fechado.
  const lider = s.rivais.find((r) => r.nome === g.lider)
  const viajando = !!lider && !emCasa(s, lider)
  // A sua força fica na dica do Desafiar: a média dos seus titulares mais fortes, na quantidade que o líder usa.
  const forca = forcaDaEquipe(s, info.tamanho)

  return (
    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 flex flex-wrap items-center gap-3">
      <Avatar src={info.avatar} tamanho={88} treinador={idTreinador(g.lider)} />
      <div className="flex-1 min-w-44">
        <div className="font-extrabold text-forte">{g.lider}</div>
        <div className="text-[11px] text-slate-400">
          Líder do ginásio • {g.insignia.nome}
          {viajando && <span className="text-amber-300 font-bold"> • fora do ginásio</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-300">
          {g.insignia.tipo && <TipoTag tipo={g.insignia.tipo} />}
        </div>
        {!conquista && (
          <div className="flex flex-wrap gap-0.5 mt-1">
            {equipeDoTreinador(s, g.lider, g.insignia.tipo).map((p, i) => (
              <span key={i} title={`${especie(p.dex).nome} • Lv. ${p.nivel}`}>
                <Sprite dex={p.dex} tamanho={32} />
              </span>
            ))}
          </div>
        )}
      </div>
      {/* A insígnia em cima do Desafiar (ou de quando foi conquistada). */}
      <div className="flex flex-col items-center gap-2">
        <Insignia id={g.insignia.id} tamanho={56} titulo={g.insignia.nome} />
        {conquista ? (
          <span className="text-xs font-bold text-emerald-400">✓ Conquistada em {formatarData(conquista.data)}</span>
        ) : (
          <Botao
            variante="primario"
            disabled={exp.batalhou || exp.diaEncerrado || viajando}
            title={viajando ? `${g.lider} está fora do ginásio nesta semana` : exp.diaEncerrado ? 'O dia acabou: siga viagem' : exp.batalhou ? 'Você já batalhou hoje: viaje e volte em outro dia' : `Sua força: ${forca} (média de nível dos seus ${info.tamanho} titulares mais fortes; vaga vazia conta 0). ${g.lider} só recusa se ela ficar ${TOLERANCIA_GINASIO} níveis ou mais abaixo do nível dele (${info.nivel}).`}
            onClick={() => acao(desafiarLider)}
          >
            ⚔️ Desafiar
          </Botao>
        )}
      </div>
    </div>
  )
}

export function DesafioElite({ liga }: { liga: Liga }) {
  const idTreinador = useIdTreinador()
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const vencidos = exp.elite ?? 0
  const encerrado = exp.elite === null

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-300">
        {liga.nomeElite} de {liga.regiao}: quatro batalhas seguidas, sem Centro Pokémon entre elas (use itens da Mochila). Perder encerra o desafio do dia.
      </p>
      {liga.elite.map((nome, i) => {
        const info = infoElite(s, liga, i)
        const venceu = !encerrado && i < vencidos
        const proximo = !encerrado && i === vencidos
        return (
          <div
            key={nome}
            className={`p-2.5 rounded-xl border flex items-center gap-3 ${
              venceu ? 'bg-emerald-950/30 border-emerald-700/50' : proximo ? 'bg-amber-500/10 border-amber-500/40' : 'bg-slate-950/60 border-slate-800 opacity-70'
            }`}
          >
            <span className="w-5 text-center font-black text-slate-400">{i + 1}</span>
            <Avatar src={info.avatar} tamanho={40} treinador={idTreinador(nome)} />
            <div className="flex-1 min-w-0">
              <div className="font-extrabold text-forte text-sm">{nome}</div>
              <div className="text-[11px] text-slate-400">
                {info.titulo} • 6 Pokémon perto do nível {info.nivel}
              </div>
            </div>
            {venceu && <span className="text-xs font-bold text-emerald-400">✓ Vencido</span>}
            {proximo && (
              <Botao variante="primario" disabled={exp.diaEncerrado} title={exp.diaEncerrado ? 'O dia acabou: siga viagem' : undefined} onClick={() => acao(desafiarElite)}>
                ⚔️ Enfrentar
              </Botao>
            )}
          </div>
        )
      })}
      {encerrado && (
        <p className="text-xs text-amber-300 font-bold">O desafio de hoje terminou. Para tentar de novo, volte à {liga.sede} em outro dia (pode ser amanhã).</p>
      )}
    </div>
  )
}
