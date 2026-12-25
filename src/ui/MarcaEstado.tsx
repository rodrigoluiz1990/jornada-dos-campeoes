import type { Condicao } from '../data/efeitos'
import type { Pokemon } from '../game/modelo'
import { nivelDeCansaco } from '../game/tatica'

const CONDICOES: Record<Condicao, { sigla: string; nome: string; classe: string }> = {
  queimado: { sigla: 'QMD', nome: 'Queimado', classe: 'bg-orange-600' },
  paralisado: { sigla: 'PAR', nome: 'Paralisado', classe: 'bg-yellow-600' },
  dormindo: { sigla: 'SNO', nome: 'Dormindo', classe: 'bg-slate-500' },
  congelado: { sigla: 'CGL', nome: 'Congelado', classe: 'bg-cyan-600' },
  envenenado: { sigla: 'VEN', nome: 'Envenenado', classe: 'bg-purple-600' },
  intoxicado: { sigla: 'VEN', nome: 'Veneno grave', classe: 'bg-fuchsia-700' },
}

/** Condição do Pokémon na batalha (as siglas dos jogos); nada se ele não tem nenhuma. */
export function MarcaCondicao({ p, className = '' }: { p: Pokemon; className?: string }) {
  if (!p.cond || p.hpAtual === 0) return null
  const c = CONDICOES[p.cond]
  return (
    <span title={c.nome} className={`px-1 rounded text-[9px] font-black text-white leading-[15px] ${c.classe} ${className}`}>
      {c.sigla}
    </span>
  )
}

/** Cansado ou exausto; nada enquanto o cansaço não atrapalha. */
export function MarcaCansaco({ p, className = '' }: { p: Pokemon; className?: string }) {
  const nivel = nivelDeCansaco(p)
  if (!nivel) return null
  return (
    <span title={`Cansaço ${p.cansaco}%: rende menos na batalha até descansar`} className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${nivel === 'exausto' ? 'bg-rose-500/20 text-rose-300' : 'bg-orange-500/20 text-orange-300'} ${className}`}>
      {nivel === 'exausto' ? 'Exausto' : 'Cansado'}
    </span>
  )
}
