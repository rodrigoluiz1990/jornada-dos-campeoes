import { useMemo, type ReactNode } from 'react'
import type { Batalha } from '../game/modelo'
import { useConfig, type EstiloPartida } from '../store/config'
import type { Cena } from './ligas/cena'
import Alola from './ligas/Alola'
import Hoenn from './ligas/Hoenn'
import Indigo from './ligas/Indigo'
import Johto from './ligas/Johto'
import Kalos from './ligas/Kalos'
import Laranja from './ligas/Laranja'
import Sinnoh from './ligas/Sinnoh'
import Unova from './ligas/Unova'

function useCena(batalha: Batalha, passo: number, fim: boolean): Cena {
  const linha = batalha.linhas[passo]
  // O adversário só é revelado quando entra em campo (com as trocas, a ordem pode mudar); nas partidas assistidas, os dois.
  const revelados = useMemo(() => {
    const vistas = batalha.linhas.slice(0, passo + 1)
    return { a: batalha.assistida ? new Set(vistas.map((l) => l.a.ativo)) : null, b: new Set(vistas.map((l) => l.b.ativo)) }
  }, [batalha, passo])
  return {
    batalha,
    linha,
    fim,
    estado: (lado, i) => {
      if (i >= batalha[lado].equipe.length) return 'vazio'
      if (linha[lado].hp[i] === 0) return 'ko'
      if (revelados[lado] && !revelados[lado].has(i)) return 'oculto'
      return linha[lado].ativo === i ? 'ativo' : 'normal'
    },
    vivos: (lado) => linha[lado].hp.filter((h) => h > 0).length,
    passo,
    pontos: (lado) => {
      const outro = lado === 'a' ? 'b' : 'a'
      return batalha[outro].equipe.length - linha[outro].hp.filter((h) => h > 0).length
    },
    posicoes: Array.from({ length: Math.max(batalha.a.equipe.length, batalha.b.equipe.length) }, (_, i) => i),
  }
}

const ESTILO: Record<EstiloPartida, (p: { c: Cena }) => ReactNode> = { indigo: Indigo, laranja: Laranja, johto: Johto, hoenn: Hoenn, sinnoh: Sinnoh, unova: Unova, kalos: Kalos, alola: Alola }

/** Destaque da partida do jogador no estilo escolhido nas Configurações (ou o passado em `estilo`). */
export function Confronto({ batalha, passo, fim, estilo }: { batalha: Batalha; passo: number; fim: boolean; estilo?: EstiloPartida }) {
  const escolhido = useConfig((s) => s.estiloPartida)
  const c = useCena(batalha, passo, fim)
  const Estilo = ESTILO[estilo ?? escolhido] ?? Johto
  return <Estilo c={c} />
}
