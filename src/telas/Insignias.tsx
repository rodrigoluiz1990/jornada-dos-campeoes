import { useState } from 'react'
import { LIGAS, ligaDaRegiao } from '../data/ligas'
import type { EstadoJogo } from '../game/modelo'
import { formatarData } from '../game/util'
import { useEstadoFicha } from '../ui/estadoFicha'
import { SetaRegiao, useSetasTeclado } from '../ui/componentes'
import { Estojo, type VagaInsignia } from '../ui/Estojos'

/** Região que abre por padrão: a da expedição em andamento; senão, a natal (ou Kanto, se ela não tiver liga). */
export function regiaoInicialInsignias(s: EstadoJogo): string {
  return (ligaDaRegiao(s.expedicao?.regiao ?? '') ?? ligaDaRegiao(s.jogador.regiao) ?? LIGAS[0]).regiao
}

/** Estojo de insígnias de uma região, no formato dela; a legenda embaixo mostra a insígnia sob o mouse. */
export default function Insignias({ regiao, aoFechar }: { regiao?: string; aoFechar?: () => void }) {
  const s = useEstadoFicha()
  const [indice, setIndice] = useState(() =>
    Math.max(
      0,
      LIGAS.findIndex((l) => l.regiao === (regiao ?? regiaoInicialInsignias(s))),
    ),
  )
  const liga = LIGAS[indice]
  const [foco, setFoco] = useState<number | null>(null)

  function mudar(delta: number) {
    setIndice((i) => (i + delta + LIGAS.length) % LIGAS.length)
    setFoco(null)
  }
  useSetasTeclado(mudar)
  const completo = liga.ginasios.every((g) => s.insignias.some((i) => i.id === g.insignia.id))
  const vagas: VagaInsignia[] = liga.ginasios.map((g, i) => ({
    id: g.insignia.id,
    nome: g.insignia.nome,
    conquistada: s.insignias.some((x) => x.id === g.insignia.id),
    focar: () => setFoco(i),
  }))

  const g = foco != null ? liga.ginasios[foco] : null
  const c = g && s.insignias.find((x) => x.id === g.insignia.id)

  return (
    <div className="relative px-4 sm:px-14 pt-5 pb-2" onMouseLeave={() => setFoco(null)}>
      {(['esquerda', 'direita'] as const).map((lado) => {
        const delta = lado === 'esquerda' ? -1 : 1
        return (
          <SetaRegiao
            key={lado}
            lado={lado}
            rotulo={`Estojo de ${LIGAS[(indice + delta + LIGAS.length) % LIGAS.length].regiao}`}
            aoClicar={() => mudar(delta)}
            className={`absolute top-[calc(50%-24px)] -translate-y-1/2 z-20 ${lado === 'esquerda' ? 'left-0' : 'right-0'}`}
          />
        )
      })}
      <Estojo
        regiao={liga.regiao}
        vagas={vagas}
        extra={
          aoFechar && (
            <button
              type="button"
              onClick={aoFechar}
              className="absolute -top-3 -right-3 z-10 w-9 h-9 rounded-full bg-slate-950/90 border border-white/30 text-slate-100 font-bold shadow-lg hover:bg-rose-600 hover:border-rose-400 transition"
              aria-label="Fechar"
            >
              ✕
            </button>
          )
        }
      />

      <div className="mt-4 mx-auto w-fit max-w-full min-h-[44px] px-4 py-2 rounded-2xl bg-slate-950/90 border border-white/10 text-center text-white">
        {g ? (
          <>
            <div className="text-sm font-black">{g.insignia.nome}</div>
            <div className="text-[11px] text-slate-300">
              {c ? `Vencendo ${g.lider} em ${g.cidade} • ${formatarData(c.data)}` : `Falta: vença ${g.lider} em ${g.cidade}`}
            </div>
          </>
        ) : (
          <>
            <div className="text-sm font-black">
              Estojo de {liga.regiao}
              {completo && <span className="ml-2 text-[10px] font-black uppercase tracking-widest text-amber-300">completo!</span>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
