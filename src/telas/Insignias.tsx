import { useState } from 'react'
import { LIGAS, ligaDaRegiao, type Liga } from '../data/ligas'
import { eliteLiberada } from '../game/liga'
import { formatarData } from '../game/util'
import { useEstado } from '../store/jogo'
import { Insignia, PainelAbas } from '../ui/componentes'

export default function Insignias() {
  const s = useEstado()
  // Abre na região da expedição em andamento; senão, na região natal (ou Kanto, se ela não tiver liga).
  const inicial = ligaDaRegiao(s.expedicao?.regiao ?? '') ?? ligaDaRegiao(s.jogador.regiao) ?? LIGAS[0]
  const [regiao, setRegiao] = useState(inicial.regiao)
  const liga = ligaDaRegiao(regiao) ?? inicial

  return (
    <PainelAbas
      abas={LIGAS.map((l) => ({ id: l.regiao, rotulo: `${l.regiao}${s.hallDaFama.some((h) => h.regiao === l.regiao) ? ' 🏆' : ''}` }))}
      atual={liga.regiao}
      aoMudar={setRegiao}
    >
      <EstojoRegiao liga={liga} />
    </PainelAbas>
  )
}

function EstojoRegiao({ liga }: { liga: Liga }) {
  const s = useEstado()
  const campeao = [...s.hallDaFama].reverse().find((h) => h.regiao === liga.regiao)

  return (
    <>
      <div className="grid grid-cols-4 gap-2">
        {liga.ginasios.map((g) => {
          const c = s.insignias.find((i) => i.id === g.insignia.id)
          return (
            <div
              key={g.insignia.id}
              title={c ? `${g.insignia.nome} — vencendo ${g.lider} em ${formatarData(c.data)}` : `${g.insignia.nome}: vença ${g.lider} em ${g.cidade}`}
              className={`flex flex-col items-center text-center gap-1 p-2 rounded-xl border ${c ? 'bg-amber-500/10 border-amber-500/30' : 'bg-slate-950/60 border-slate-800'}`}
            >
              <span className={c ? 'drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]' : 'opacity-20 grayscale'}>
                <Insignia id={g.insignia.id} tamanho={48} titulo={g.insignia.nome} />
              </span>
              <span className={`text-[10px] font-extrabold leading-tight ${c ? 'text-forte' : 'text-slate-500'}`}>{g.insignia.nome}</span>
              <span className="text-[9px] text-slate-500 leading-tight">
                {g.lider} • {g.cidade}
              </span>
            </div>
          )
        })}
      </div>
      <div
        className={`mt-3 p-2.5 rounded-xl border flex items-center gap-3 text-xs ${
          campeao ? 'bg-amber-500/15 border-amber-400/50' : 'bg-slate-950/60 border-slate-800'
        }`}
      >
        <span className={`text-2xl ${campeao ? '' : 'grayscale opacity-40'}`}>🏆</span>
        <div className="flex-1">
          <div className="font-extrabold text-forte">
            {liga.nomeElite}: {liga.elite.join(', ')}
          </div>
          <div className="text-[11px] text-slate-400">
            {campeao
              ? `Troféu conquistado em ${formatarData(campeao.data)}. A equipe está no Hall da Fama.`
              : eliteLiberada(s, liga)
                ? `Liberada! Numa expedição em ${liga.regiao}, viaje até ${liga.sede}.`
                : `Conquiste as 8 insígnias de ${liga.regiao} para desafiar.`}
          </div>
        </div>
      </div>
    </>
  )
}
