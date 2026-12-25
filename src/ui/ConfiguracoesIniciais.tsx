import SeletorTema, { SeletorEstiloPartida, SeletorFundoPartida, SeletorVelocidade } from './SeletorTema'

/** As configurações da tela inicial (sem jogo aberto). */
export default function ConfiguracoesIniciais() {
  return (
    <>
      <p className="text-xs text-slate-400 mb-3">Fundo do jogo:</p>
      <SeletorTema />
      <p className="text-xs text-slate-400 mt-4 mb-2">Velocidade da narração das partidas:</p>
      <SeletorVelocidade />
      <p className="text-xs text-slate-400 mt-4 mb-2">Estilo da tela de partida:</p>
      <SeletorEstiloPartida />
      <p className="text-xs text-slate-400 mt-4 mb-2">Cor de fundo do placar:</p>
      <SeletorFundoPartida />
    </>
  )
}
