import { useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import FichaJogador from './FichaJogador'
import FichaTreinador from './FichaTreinador'

/** A ficha de treinador aberta (clique em qualquer imagem de treinador); uma só por vez. */
export default function FichaAberta() {
  const ficha = useUi((u) => u.ficha)
  const fecharFicha = useUi((u) => u.fecharFicha)
  const jogo = useJogo((s) => s.jogo)
  if (!ficha || !jogo) return null
  if (ficha === 'jogador') return <FichaJogador key="jogador" aoFechar={fecharFicha} />
  const rival = jogo.rivais.find((r) => r.id === ficha)
  return rival ? <FichaTreinador key={rival.id} rival={rival} aoFechar={fecharFicha} /> : null
}
