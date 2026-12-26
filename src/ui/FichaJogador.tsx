import { adversarioDaSemana, titulares } from '../game/acoes'
import { ginasioAtivo } from '../game/ginasio'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { sequencias } from '../telas/sequencias'
import { useAtalhosFicha } from './AtalhosFicha'
import { useIdTreinador } from './idTreinador'
import { DivisaoTag, Modal } from './componentes'
import { Cabecalho, CartoesProximas, Destaque, EquipeHexagono, FUNDO_DESTAQUE, FUNDO_PARTE_BAIXA, Mini, SpriteDestaque, TabelaPartidas, type ProximoJogo } from './FichaComum'

/** Modal com as informações do próprio treinador: destaque com sprite, equipe e números; embaixo, partidas. */
export default function FichaJogador({ aoFechar }: { aoFechar: () => void }) {
  const s = useEstado()
  const ir = useUi((u) => u.ir)
  const atalhos = useAtalhosFicha()
  const j = s.jogador
  const hist = s.historicoOficial
  const vitorias = hist.filter((h) => h.venceu).length
  const derrotas = hist.length - vitorias
  const ligas = new Set(s.hallDaFama.map((h) => h.regiao)).size
  const seq = sequencias(hist)

  function irPara(tela: 'calendario') {
    aoFechar()
    ir(tela)
  }

  return (
    <>
      <Modal titulo="Treinador" aoFechar={aoFechar} largura="max-w-5xl" semCabecalho>
        <div
          className="ficha-escura relative overflow-hidden grid grid-cols-1 md:grid-cols-[240px_1fr_340px] text-white"
          style={{ background: FUNDO_DESTAQUE }}
        >
          <SpriteDestaque avatar={j.avatar} />

          <div className="order-2 md:order-none flex flex-col items-center px-4 pt-4 pb-2">
            {atalhos.botoes}
            <EquipeHexagono equipe={titulares(s)} rank={j.rank} />
          </div>

          <div className="order-1 md:order-none p-4 md:pl-0 md:pr-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-widest text-slate-300">Treinador</span>
              <button type="button" onClick={aoFechar} className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 font-bold transition" aria-label="Fechar">
                ✕
              </button>
            </div>
            <div className="text-center mt-1">
              <div className="text-4xl font-black leading-tight">{j.nome}</div>
              <div className="mt-1.5">
                <DivisaoTag rank={j.rank} />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4">
              <Destaque icone="🏆" rotulo="Vitórias" valor={vitorias} estilo="bg-rose-600 border-rose-400 text-rose-100" />
              <Destaque icone="⚔️" rotulo="Derrotas" valor={derrotas} estilo="bg-white/10 border-white/15 text-slate-300" />
              <Destaque
                icone="⭐"
                rotulo="Aproveit."
                valor={hist.length ? `${Math.round((vitorias / hist.length) * 100)}%` : '—'}
                estilo="bg-slate-50 border-white text-slate-500 [&_b]:text-slate-900"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              <Mini rotulo="Idade" valor={`${j.idade} anos`} />
              <Mini rotulo="Cidade natal" valor={j.cidadeNatal} />
              <Mini rotulo="Região" valor={j.regiao} />
              <Mini rotulo="Pontos" valor={j.pontos} />
              <Mini rotulo="Rank" valor={`#${j.rank}`} />
              <Mini rotulo="Dinheiro" valor={formatarDinheiro(j.dinheiro)} />
              <Mini rotulo="Insígnias" valor={s.insignias.length} />
              <Mini rotulo="Ligas" valor={ligas} />
              <Mini rotulo="Sequência" valor={hist.length ? `${seq.atual}${seq.venceuUltima ? 'V' : 'D'}` : '—'} />
            </div>
          </div>
        </div>

        <div className="ficha-escura grid grid-cols-1 md:grid-cols-[1fr_340px] gap-4 p-5" style={{ background: FUNDO_PARTE_BAIXA }}>
          <section className="min-w-0">
            <Cabecalho titulo="Últimas partidas oficiais" acao={{ rotulo: 'Ver carreira ›', aoClicar: atalhos.abrirCarreira }} />
            <UltimasPartidas />
          </section>
          <section className="min-w-0">
            <Cabecalho titulo="Próximas partidas" acao={{ rotulo: 'Calendário ›', aoClicar: () => irPara('calendario') }} />
            <ProximasPartidas />
          </section>
        </div>
      </Modal>

      {atalhos.modal}
    </>
  )
}

function UltimasPartidas() {
  const s = useEstado()
  const partidas = s.historicoOficial
    .slice(-6)
    .reverse()
    .map((h) => ({ ...h, adversario: s.rivais.find((x) => x.id === h.rivalId) ?? null }))
  return <TabelaPartidas partidas={partidas} vazio="Nenhuma partida oficial ainda. Toda semana a Liga marca uma." />
}

/** Partidas que ainda vão acontecer: a oficial da semana e os desafiantes na fila do ginásio. */
function ProximasPartidas() {
  const s = useEstado()
  const idTreinador = useIdTreinador()
  const rival = adversarioDaSemana(s)
  const jogos: ProximoJogo[] = []
  if (rival) jogos.push({ id: rival.id, adversario: rival, quando: formatarData(s.data), tipo: 'Oficial • esta semana', destaque: true })
  if (ginasioAtivo(s.ginasio)) {
    for (const d of s.ginasio.desafiantes) {
      jogos.push({ id: d.id, adversario: { ...d, id: idTreinador(d.nome) }, quando: `${d.insignias} insígnias`, tipo: `Ginásio • ${d.semanasRestantes === 1 ? 'última semana' : `${d.semanasRestantes} semanas`}` })
    }
  }
  return <CartoesProximas lado={{ ...s.jogador, id: 'jogador' }} jogos={jogos} vazio="Nenhuma partida marcada. A Liga marca a próxima oficial ao avançar a semana." />
}
