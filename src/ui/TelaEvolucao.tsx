import { useEffect, useRef, useState } from 'react'
import { artworkUrl, especie } from '../data/especies'
import { cancelarEvolucao, confirmarEvolucao } from '../game/acoes'
import { useEstado } from '../store/jogo'
import { Botao } from './componentes'
import { useAcao } from './useAcao'

type Fase = 'inicio' | 'brilho' | 'fim' | 'cancelada'

/** Duração de cada fase, em ms (o brilho é o mesmo tempo da animação em index.css). */
const DURACAO_INICIO = 1400
const DURACAO_BRILHO = 4000

export interface EvolucaoNaTela {
  /** Nome antes de evoluir. */
  de: string
  dexDe: number
  para: number
  shiny?: boolean
}

/**
 * Evolução como nos jogos: "O quê? X está evoluindo!", as silhuetas do antes e do depois se alternando cada vez mais
 * rápido e a revelação da nova forma. Com `aoCancelar`, dá para cancelar até a revelação (no meio da batalha, não).
 * `aoEvoluir` roda na revelação; `aoFechar`, no Continuar.
 */
export function AnimacaoEvolucao({ evolucao, aoEvoluir, aoCancelar, aoFechar }: { evolucao: EvolucaoNaTela; aoEvoluir?: () => void; aoCancelar?: () => void; aoFechar: () => void }) {
  const [fase, setFase] = useState<Fase>('inicio')
  const timers = useRef<number[]>([])

  useEffect(() => {
    timers.current = [
      window.setTimeout(() => setFase('brilho'), DURACAO_INICIO),
      window.setTimeout(() => {
        setFase('fim')
        aoEvoluir?.()
      }, DURACAO_INICIO + DURACAO_BRILHO),
    ]
    return () => timers.current.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cancelar = () => {
    timers.current.forEach(clearTimeout)
    aoCancelar?.()
    setFase('cancelada')
  }

  const silhueta = 'brightness(0) invert(1) drop-shadow(0 0 18px #fff)'
  const terminou = fase === 'fim' || fase === 'cancelada'
  return (
    <div className="fixed inset-0 z-[65] grid place-items-center bg-slate-950/85 backdrop-blur-sm">
      <div className="w-[min(92vw,460px)] rounded-3xl painel p-6 flex flex-col items-center gap-4 overflow-hidden">
        <div className="relative w-64 h-64 grid place-items-center">
          <div className={`absolute inset-0 rounded-full ${fase === 'fim' ? 'bg-amber-300/25 evo-clarao' : 'bg-sky-400/10'}`} />
          {fase === 'brilho' ? (
            <>
              <img src={artworkUrl(evolucao.dexDe)} alt="" className="absolute w-52 h-52 object-contain evo-antes" style={{ filter: silhueta }} />
              <img src={artworkUrl(evolucao.para)} alt="" className="absolute w-52 h-52 object-contain evo-depois" style={{ filter: silhueta }} />
            </>
          ) : (
            <img src={artworkUrl(fase === 'fim' ? evolucao.para : evolucao.dexDe, evolucao.shiny)} alt="" className={`relative w-52 h-52 object-contain ${fase === 'fim' ? 'evo-revela' : ''}`} />
          )}
        </div>

        <p className="text-base font-black text-forte text-center min-h-12">
          {fase === 'fim' ? (
            <>
              Parabéns! {evolucao.de} evoluiu para <span className="text-amber-300">{especie(evolucao.para).nome}</span>!
            </>
          ) : fase === 'cancelada' ? (
            `${evolucao.de} parou de evoluir.`
          ) : (
            `O quê? ${evolucao.de} está evoluindo!`
          )}
        </p>

        {terminou ? (
          <Botao variante="sucesso" className="px-8" onClick={aoFechar}>
            Continuar
          </Botao>
        ) : (
          aoCancelar && (
            <Botao variante="perigo" className="px-6" onClick={cancelar}>
              ✋ Cancelar evolução
            </Botao>
          )
        )}
      </div>
    </div>
  )
}

/** Fila de evoluções do jogo (fora da batalha): mostra uma por vez e passa para a próxima no Continuar. */
export default function TelaEvolucao() {
  const s = useEstado()
  const acao = useAcao()
  const [atual, setAtual] = useState<(EvolucaoNaTela & { uid: string }) | null>(null)

  // Pega a próxima evolução da fila quando não há nenhuma na tela.
  const proxima = s.evolucoes?.[0]
  const pokemon = proxima ? s.equipe.find((x) => x.uid === proxima.uid) : undefined
  useEffect(() => {
    if (atual || !proxima || !pokemon) return
    setAtual({ uid: proxima.uid, de: pokemon.nome, dexDe: pokemon.dex, para: proxima.para, shiny: pokemon.shiny })
  }, [atual, proxima, pokemon])

  if (!atual) return null
  return (
    <AnimacaoEvolucao
      key={atual.uid}
      evolucao={atual}
      aoEvoluir={() => acao((e) => confirmarEvolucao(e, atual.uid))}
      aoCancelar={() => acao((e) => cancelarEvolucao(e, atual.uid))}
      aoFechar={() => setAtual(null)}
    />
  )
}
