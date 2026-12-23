import { useEffect, useState } from 'react'
import type { PartidaRival, Rival } from '../game/modelo'
import { useEstado } from '../store/jogo'
import { lerHistorico } from '../store/historico'

/**
 * Batalhas do treinador, da mais antiga à mais recente: o histórico do banco do navegador (store/historico). Enquanto
 * ele não chega, as recentes que estão no save.
 */
export function useHistoricoRival(rival: Rival): PartidaRival[] {
  const idJogo = useEstado().idJogo
  const [lido, setLido] = useState<{ rival: Rival; partidas: PartidaRival[] } | null>(null)
  useEffect(() => {
    let vivo = true
    void lerHistorico(idJogo, rival).then((partidas) => vivo && setLido({ rival, partidas }))
    return () => {
      vivo = false
    }
  }, [idJogo, rival])
  return lido?.rival.id === rival.id ? lido.partidas : (rival.partidas ?? [])
}
