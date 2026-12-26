import { useMemo } from 'react'
import { motivoSemAmistoso } from '../game/acoes'
import { divisaoDoRank } from '../game/divisao'
import { ginasioAtivo } from '../game/ginasio'
import { estadoDoRival } from '../game/estadoRival'
import type { PartidaRival, Rival } from '../game/modelo'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { useAtalhosFicha } from './AtalhosFicha'
import { useHistoricoRival } from './useHistoricoRival'
import { Botao, DivisaoTag, Modal } from './componentes'
import { EstadoFichaProvider } from './estadoFicha'
import {
  Cabecalho,
  CartoesProximas,
  Destaque,
  EquipeHexagono,
  FUNDO_DESTAQUE, FUNDO_PARTE_BAIXA,
  Mini,
  SpriteDestaque,
  TabelaPartidas,
  type LinhaPartida,
  type ProximoJogo,
} from './FichaComum'

/** Modal com as informações de um treinador do ranking, no mesmo formato da sua ficha. */
export default function FichaTreinador({ rival, aoFechar }: { rival: Rival; aoFechar: () => void }) {
  const s = useEstado()
  // Insígnias, Hall da Fama, Carreira e Conquistas mostram o jogo visto por ele.
  const historico = useHistoricoRival(rival)
  const estado = useMemo(() => estadoDoRival(s, rival, historico), [s, rival, historico])
  const atalhos = useAtalhosFicha()
  const vitorias = rival.vitorias ?? 0
  const derrotas = rival.derrotas ?? 0
  const jogos = vitorias + derrotas
  // Vitórias, derrotas e sequência contam só as partidas oficiais.
  const partidas = historico.filter((p) => !p.contexto || p.contexto === 'oficial')
  let sequencia = 0
  for (let i = partidas.length - 1; i >= 0 && partidas[i].venceu === partidas.at(-1)!.venceu; i--) sequencia++

  return (
    <EstadoFichaProvider value={estado}>
      <Modal titulo={rival.nome} aoFechar={aoFechar} largura="max-w-5xl" semCabecalho>
        <div className="ficha-escura relative overflow-hidden grid grid-cols-1 md:grid-cols-[240px_1fr_340px] text-white" style={{ background: FUNDO_DESTAQUE }}>
          <SpriteDestaque avatar={rival.avatar} id={rival.id} />

          <div className="order-2 md:order-none flex flex-col items-center px-4 pt-4 pb-2">
            {atalhos.botoes}
            <EquipeHexagono equipe={rival.equipe} rank={rival.rank} />
          </div>

          <div className="order-1 md:order-none p-4 md:pl-0 md:pr-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-300">Treinador</span>
              <button
                type="button"
                onClick={aoFechar}
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 font-bold transition"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>
            <div className="text-center mt-1">
              <div className="text-4xl font-black leading-tight">{rival.nome}</div>
              <div className="text-sm text-slate-300">{rival.titulo}</div>
              <div className="mt-1.5">
                <DivisaoTag rank={rival.rank} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4">
              <Destaque icone="🏆" rotulo="Vitórias" valor={vitorias} estilo="bg-rose-600 border-rose-400 text-rose-100" />
              <Destaque icone="⚔️" rotulo="Derrotas" valor={derrotas} estilo="bg-white/10 border-white/15 text-slate-300" />
              <Destaque
                icone="⭐"
                rotulo="Aproveit."
                valor={jogos ? `${Math.round((vitorias / jogos) * 100)}%` : '—'}
                estilo="bg-slate-50 border-white text-slate-500 [&_b]:text-slate-900"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Mini rotulo="Idade" valor={`${rival.idade} anos`} />
              <Mini rotulo="Cidade natal" valor={rival.cidadeNatal} />
              <Mini rotulo="Região" valor={rival.regiao} />
              <Mini rotulo="Pontos" valor={rival.pontos} />
              <Mini rotulo="Rank" valor={`#${rival.rank}`} />
              <Mini rotulo="Dinheiro" valor={formatarDinheiro(rival.dinheiro)} />
              <Mini rotulo="Insígnias" valor={rival.insignias} />
              <Mini rotulo="Ligas" valor={rival.ligas} />
              <Mini rotulo="Sequência" valor={partidas.length ? `${sequencia}${partidas.at(-1)!.venceu ? 'V' : 'D'}` : '—'} />
            </div>
          </div>
        </div>

        <div className="ficha-escura grid grid-cols-1 md:grid-cols-[1fr_340px] gap-4 p-5" style={{ background: FUNDO_PARTE_BAIXA }}>
          <section className="min-w-0">
            <Cabecalho titulo="Últimas batalhas" />
            {/* O histórico vai longe (meses de batalhas): rola dentro do bloco. */}
            <div className="max-h-[360px] overflow-y-auto pr-1">
              <UltimasPartidas historico={historico} />
            </div>
          </section>
          <section className="min-w-0">
            <Cabecalho titulo="Próximas partidas" />
            <ProximasPartidas rival={rival} />
            <BotaoAmistoso rival={rival} />
          </section>
        </div>
      </Modal>
      {atalhos.modal}
    </EstadoFichaProvider>
  )
}

const TIPO_BATALHA = { ginasio: 'Ginásio', elite: 'Elite 4' } as const

function UltimasPartidas({ historico }: { historico: PartidaRival[] }) {
  const s = useEstado()
  const linhas: LinhaPartida[] = [...historico].reverse().map((p) => ({
    ...p,
    adversario: p.adversarioId === 'jogador' ? { ...s.jogador, id: 'jogador' } : (s.rivais.find((r) => r.id === p.adversarioId) ?? null),
    tipo: p.contexto && p.contexto !== 'oficial' ? TIPO_BATALHA[p.contexto] : undefined,
    // Fora das oficiais o rank não muda: não mostra.
    ...(p.contexto && p.contexto !== 'oficial' ? { rank: undefined, rankAntes: undefined } : {}),
  }))
  return <TabelaPartidas partidas={linhas} vazio="Nenhuma batalha registrada ainda. Toda semana há a rodada da classe." />
}

/** Leva à pré-partida do amistoso contra ele (um por semana). */
function BotaoAmistoso({ rival }: { rival: Rival }) {
  const s = useEstado()
  const prepararAmistoso = useUi((u) => u.prepararAmistoso)
  const motivo = motivoSemAmistoso(s, rival.id)
  return (
    <Botao className="w-full mt-3 py-2.5" disabled={motivo !== null} title={motivo ?? `Amistoso contra ${rival.nome}: não vale pontos`} onClick={() => prepararAmistoso(rival.id, Math.min(3, rival.equipe.length))}>
      ⚔️ Amistoso
    </Botao>
  )
}

/** A partida da semana: contra você, se ele for o seu adversário; senão, a rodada da classe (adversário a sortear). */
function ProximasPartidas({ rival }: { rival: Rival }) {
  const s = useEstado()
  const jogos: ProximoJogo[] = []
  if (s.adversarioSemanaId === rival.id) {
    jogos.push({ id: 'oficial', adversario: { ...s.jogador, id: 'jogador' }, quando: formatarData(s.data), tipo: 'Oficial • contra você', destaque: true })
  } else {
    jogos.push({ id: 'rodada', adversario: null, quando: formatarData(s.data), tipo: `Rodada da ${divisaoDoRank(rival.rank).nome}` })
  }
  const desafio = ginasioAtivo(s.ginasio) ? s.ginasio.desafiantes.find((d) => d.id === rival.id) : undefined
  if (desafio) jogos.push({ id: 'ginasio', adversario: { ...s.jogador, id: 'jogador' }, quando: `${desafio.insignias} insígnias`, tipo: 'Desafio no seu ginásio' })
  return <CartoesProximas lado={rival} jogos={jogos} vazio="Nenhuma partida marcada." />
}

