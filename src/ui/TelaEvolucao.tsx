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

/**
 * Evolução como nos jogos: "O quê? X está evoluindo!", as silhuetas do antes e do depois se alternando cada vez mais
 * rápido e a revelação da nova forma. Até a revelação dá para cancelar (o Pokémon fica como está). Mostra uma evolução
 * por vez, da fila do jogo, e passa para a próxima no Continuar.
 */
export default function TelaEvolucao() {
  const s = useEstado()
  const acao = useAcao()
  const [atual, setAtual] = useState<{ uid: string; de: string; dexDe: number; para: number; shiny?: boolean } | null>(null)
  const [fase, setFase] = useState<Fase>('inicio')
  const timers = useRef<number[]>([])

  // Pega a próxima evolução da fila quando não há nenhuma na tela.
  const proxima = s.evolucoes?.[0]
  const pokemon = proxima ? s.equipe.find((x) => x.uid === proxima.uid) : undefined
  useEffect(() => {
    if (atual || !proxima || !pokemon) return
    setAtual({ uid: proxima.uid, de: pokemon.nome, dexDe: pokemon.dex, para: proxima.para, shiny: pokemon.shiny })
    setFase('inicio')
  }, [atual, proxima, pokemon])

  useEffect(() => {
    if (!atual) return
    timers.current = [
      window.setTimeout(() => setFase('brilho'), DURACAO_INICIO),
      window.setTimeout(() => {
        setFase('fim')
        acao((e) => confirmarEvolucao(e, atual.uid))
      }, DURACAO_INICIO + DURACAO_BRILHO),
    ]
    return () => timers.current.forEach(clearTimeout)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual?.uid])

  if (!atual) return null

  const cancelar = () => {
    timers.current.forEach(clearTimeout)
    acao((e) => cancelarEvolucao(e, atual.uid))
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
              <img src={artworkUrl(atual.dexDe)} alt="" className="absolute w-52 h-52 object-contain evo-antes" style={{ filter: silhueta }} />
              <img src={artworkUrl(atual.para)} alt="" className="absolute w-52 h-52 object-contain evo-depois" style={{ filter: silhueta }} />
            </>
          ) : (
            <img src={artworkUrl(fase === 'fim' ? atual.para : atual.dexDe, atual.shiny)} alt="" className={`relative w-52 h-52 object-contain ${fase === 'fim' ? 'evo-revela' : ''}`} />
          )}
        </div>

        <p className="text-base font-black text-forte text-center min-h-12">
          {fase === 'fim' ? (
            <>
              Parabéns! {atual.de} evoluiu para <span className="text-amber-300">{especie(atual.para).nome}</span>!
            </>
          ) : fase === 'cancelada' ? (
            `${atual.de} parou de evoluir.`
          ) : (
            `O quê? ${atual.de} está evoluindo!`
          )}
        </p>

        {terminou ? (
          <Botao variante="sucesso" className="px-8" onClick={() => setAtual(null)}>
            Continuar
          </Botao>
        ) : (
          <Botao variante="perigo" className="px-6" onClick={cancelar}>
            ✋ Cancelar evolução
          </Botao>
        )}
      </div>
    </div>
  )
}
