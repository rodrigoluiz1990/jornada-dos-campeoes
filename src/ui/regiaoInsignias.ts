import { LIGAS, ligaDaRegiao } from '../data/ligas'
import type { EstadoJogo } from '../game/modelo'

/** Região que abre por padrão: a da expedição em andamento; senão, a natal (ou Kanto, se ela não tiver liga). */
export function regiaoInicialInsignias(s: EstadoJogo): string {
  return (ligaDaRegiao(s.expedicao?.regiao ?? '') ?? ligaDaRegiao(s.jogador.regiao) ?? LIGAS[0]).regiao
}
