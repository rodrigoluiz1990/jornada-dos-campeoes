import { useState } from 'react'
import { LIGAS } from '../data/ligas'
import { formatarData } from '../game/util'
import { useEstadoFicha } from '../ui/estadoFicha'
import { Insignia, SetaRegiao } from '../ui/componentes'
import { JanelaModelo } from '../ui/Modelo3D'
import { useGiro360 } from '../ui/useGiro360'
import { useSetasTeclado } from '../ui/useSetasTeclado'
import { Estojo, type VagaInsignia } from '../ui/Estojos'
import { regiaoInicialInsignias } from '../ui/regiaoInsignias'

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
  const [aberta, setAberta] = useState<number | null>(null)
  const giro = useGiro360()

  function mudar(delta: number) {
    setIndice((i) => (i + delta + LIGAS.length) % LIGAS.length)
    setFoco(null)
    setAberta(null)
  }
  useSetasTeclado(mudar)
  const completo = liga.ginasios.every((g) => s.insignias.some((i) => i.id === g.insignia.id))
  const vagas: VagaInsignia[] = liga.ginasios.map((g, i) => ({
    id: g.insignia.id,
    nome: g.insignia.nome,
    conquistada: s.insignias.some((x) => x.id === g.insignia.id),
    focar: () => setFoco(i),
    abrir: giro ? () => setAberta(i) : undefined,
  }))

  const emDestaque = aberta != null ? liga.ginasios[aberta].insignia : null
  const g = foco != null ? liga.ginasios[foco] : null
  const c = g && s.insignias.find((x) => x.id === g.insignia.id)

  return (
    <div className="relative px-4 sm:px-14 pt-5 pb-2" onMouseLeave={() => setFoco(null)}>
      {emDestaque && (
        <JanelaModelo titulo={emDestaque.nome} tipo="insignia" id={emDestaque.id} aoFechar={() => setAberta(null)}>
          <Insignia id={emDestaque.id} tamanho={300} />
        </JanelaModelo>
      )}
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

      <div className="mt-4 mx-auto w-fit max-w-full min-h-[44px] px-4 py-2 rounded-2xl bg-slate-950/90 border border-white/10 text-center text-forte">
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
