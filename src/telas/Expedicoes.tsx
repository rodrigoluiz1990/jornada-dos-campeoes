import { useState } from 'react'
import { adversarioDaSemana, avancarSemana, encerrarExpedicao } from '../game/acoes'
import { DIAS_EXPEDICAO, NOMES_DIAS } from '../game/liga'
import { formatarData, formatarDinheiro, somarDias } from '../game/util'
import { useUi } from '../store/ui'
import Calendario from './Calendario'
import Elenco from './Elenco'
import Mochila from './Mochila'
import { useEstado } from '../store/jogo'
import IconePintado from '../ui/IconePintado'
import { Avatar, Botao, Modal } from '../ui/componentes'
import IconePredio from '../ui/IconePredio'
import { useAcao } from '../ui/useAcao'
import { EscolherRegiao } from './expedicoes/EscolherRegiao'
import { BotaoCentro } from './expedicoes/EquipeDaExpedicao'
import { EmExpedicao } from './expedicoes/EmExpedicao'

export default function Expedicoes() {
  const s = useEstado()
  return s.expedicao ? <EmExpedicao /> : <EscolherRegiao />
}

/**
 * Tela própria da expedição (como a da batalha): ocupa a janela toda enquanto ela durar, com a barra da viagem em cima:
 * Centro Pokémon, Pokémons, Mochila, a partida oficial (se ainda não foi jogada), voltar quando os dias acabarem e
 * encerrar a expedição antes da hora.
 */
export function TelaExpedicao() {
  const s = useEstado()
  const acao = useAcao()
  const ir = useUi((u) => u.ir)
  const sairDoJogo = useUi((u) => u.sairDoJogo)
  const [modal, setModal] = useState<'pokemons' | 'mochila' | 'calendario' | 'encerrar' | null>(null)
  const exp = s.expedicao!
  const rival = adversarioDaSemana(s)
  const acabou = exp.dia >= DIAS_EXPEDICAO

  return (
    <div className="min-h-screen md:h-screen flex flex-col">
      <header className="shrink-0 painel border-x-0 border-t-0 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar src={s.jogador.avatar} treinador="jogador" />
          <div>
            <div className="font-black text-forte"><IconePintado id="expedicoes" emoji="🧭" tamanho={22} className="-my-1 align-middle" /> Expedição em {exp.regiao}</div>
            <div className="text-[11px] text-slate-400">
              <IconePintado id="calendario" emoji="📅" tamanho={16} className="-my-1 align-middle" /> {NOMES_DIAS[exp.dia]}, {formatarData(somarDias(s.data, exp.dia))} • Semana {s.semana} • {exp.dia > 0 ? `Dia ${exp.dia}/${DIAS_EXPEDICAO}` : 'partida oficial'} • 📍 {exp.cidade ?? 'na estrada'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-black tabular-nums"><IconePintado id="financas" emoji="💰" tamanho={22} className="-my-1 align-middle" /> {formatarDinheiro(s.jogador.dinheiro)}</span>
          <BotaoCentro
            rotulo={
              <>
                <IconePredio predio="centro" tamanho={24} className="-my-1 align-middle" /> Centro Pokémon
              </>
            }
          />
          <Botao onClick={() => setModal('pokemons')}><IconePintado id="elenco" emoji="📋" tamanho={20} className="-my-1 align-middle" /> Pokémons</Botao>
          <Botao onClick={() => setModal('mochila')}><IconePintado id="mochila" emoji="🎒" tamanho={20} className="-my-1 align-middle" /> Mochila</Botao>
          <Botao onClick={() => setModal('calendario')}><IconePintado id="calendario" emoji="📅" tamanho={20} className="-my-1 align-middle" /> Calendário</Botao>
          {rival ? (
            <Botao variante="sucesso" className="px-5" onClick={() => ir('partida')} title={`Ir à pré-partida contra ${rival.nome}`}>
              ⚔️ Partida oficial
            </Botao>
          ) : acabou ? (
            <Botao variante="sucesso" className="px-5" onClick={() => acao(avancarSemana)} title="Os dias acabaram: volta para casa e começa a semana seguinte">
              CONTINUAR ▶
            </Botao>
          ) : null}
          <Botao variante="perigo" onClick={() => setModal('encerrar')}>
            Encerrar expedição
          </Botao>
          <Botao onClick={sairDoJogo} title="Voltar à tela inicial (o jogo fica salvo, com a expedição)">
            Sair
          </Botao>
        </div>
      </header>

      <main className="flex-1 min-w-0 p-4 sm:p-6 md:overflow-y-auto">
        <EmExpedicao />
      </main>

      {modal === 'pokemons' && (
        <Modal titulo="📋 Pokémons" aoFechar={() => setModal(null)} largura="max-w-5xl">
          <Elenco />
        </Modal>
      )}
      {modal === 'mochila' && (
        <Modal titulo="🎒 Mochila" aoFechar={() => setModal(null)} largura="max-w-3xl">
          <Mochila />
        </Modal>
      )}
      {modal === 'calendario' && (
        <Modal titulo="📅 Calendário" aoFechar={() => setModal(null)} largura="max-w-4xl">
          <Calendario />
        </Modal>
      )}
      {modal === 'encerrar' && (
        <Modal titulo="Encerrar expedição" aoFechar={() => setModal(null)} largura="max-w-md">
          <p className="text-sm text-slate-300">Voltar para casa agora? Os dias que sobraram da viagem se perdem.</p>
          <div className="flex justify-end gap-2 mt-4">
            <Botao onClick={() => setModal(null)}>Continuar viajando</Botao>
            <Botao
              variante="perigo"
              onClick={() => {
                acao(encerrarExpedicao)
                setModal(null)
              }}
            >
              Voltar para casa
            </Botao>
          </div>
        </Modal>
      )}
    </div>
  )
}
