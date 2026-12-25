import { infoPostura, POSTURAS, type Postura } from '../game/tatica'

const COR_POSTURA: Record<Postura, string> = {
  ofensiva: 'border-rose-400/70 bg-rose-500/20 text-rose-300',
  equilibrada: 'border-amber-400/70 bg-amber-500/20 text-amber-300',
  defensiva: 'border-sky-400/70 bg-sky-500/20 text-sky-300',
}

/** Escolha da postura da equipe; o que cada uma faz aparece ao passar o mouse. */
export function SeletorPostura({ atual, aoMudar }: { atual: Postura; aoMudar: (p: Postura) => void }) {
  return (
    <div role="radiogroup" aria-label="Postura" className="flex shrink-0 gap-1">
      {POSTURAS.map((p) => (
        <button
          key={p.id}
          type="button"
          role="radio"
          aria-checked={atual === p.id}
          title={p.resumo}
          onClick={() => aoMudar(p.id)}
          className={`cursor-pointer px-2 py-1 rounded-lg border text-[11px] font-extrabold transition ${atual === p.id ? COR_POSTURA[p.id] : 'border-slate-700 text-slate-400 hover:text-forte hover:border-slate-500'}`}
        >
          {p.nome}
        </button>
      ))}
    </div>
  )
}

export function MarcaPostura({ postura }: { postura: Postura }) {
  const p = infoPostura(postura)
  return (
    <span title={p.resumo} className={`shrink-0 px-2 py-1 rounded-lg border text-[11px] font-extrabold ${COR_POSTURA[p.id]}`}>
      {p.nome}
    </span>
  )
}
