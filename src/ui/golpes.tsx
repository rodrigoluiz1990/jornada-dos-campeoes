import type { CSSProperties, ReactNode } from 'react'
import { descreverEfeito } from '../data/efeitos'
import { aprendizado, golpe, NOME_CATEGORIA, type Golpe } from '../data/golpes'
import { tmDoGolpe } from '../data/itens'
import { TIPO_COR_ESTILO } from '../data/tipos'
import { useConfig } from '../store/config'
import { TipoTag } from './componentes'

/** Uma linha de golpe: tipo, nome, categoria, poder e precisão, com um espaço à direita para status ou botão. */
export function LinhaGolpe({ g, antes, depois, apagado = false }: { g: Golpe; antes?: ReactNode; depois?: ReactNode; apagado?: boolean }) {
  const estilo = useConfig((c) => c.iconesItens)
  return (
    <li className={`linha-golpe flex items-center gap-2 text-xs py-1 ${apagado ? 'opacity-45' : ''}`} style={{ '--cor-tipo': TIPO_COR_ESTILO[estilo][g.tipo] } as CSSProperties}>
      {antes}
      <span className="w-[84px] shrink-0 flex justify-center">
        <TipoTag tipo={g.tipo} larguraFixa />
      </span>
      <span className="font-bold text-forte flex-1 min-w-12 truncate" title={[g.nome, descreverEfeito(g.id) ?? (g.categoria === 'status' ? 'ainda sem efeito na batalha' : null)].filter(Boolean).join(': ')}>
        {g.nome}
      </span>
      <span className="text-slate-400 w-14 shrink-0 text-center max-sm:hidden">{NOME_CATEGORIA[g.categoria]}</span>
      <span className="text-slate-400 w-10 shrink-0 text-center" title="Poder">
        {g.categoria === 'status' ? '—' : g.poder || 'var.'}
      </span>
      <span className="text-slate-500 w-10 shrink-0 text-center max-sm:hidden" title="Precisão">
        {g.precisao ? `${g.precisao}%` : '—'}
      </span>
      {depois !== undefined && <span className="w-24 shrink-0 text-center">{depois}</span>}
    </li>
  )
}

export function CabecalhoGolpes({ antes, depois = true }: { antes?: string; depois?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-slate-500 pb-1 border-b border-slate-800 mb-1">
      {antes !== undefined && <span className="w-7 shrink-0 text-center">{antes}</span>}
      <span className="w-[84px] shrink-0 text-center">Tipo</span>
      <span className="flex-1 text-center">Golpe</span>
      <span className="w-14 shrink-0 text-center max-sm:hidden">Categ.</span>
      <span className="w-10 shrink-0 text-center">Poder</span>
      <span className="w-10 shrink-0 text-center max-sm:hidden">Prec.</span>
      {depois && <span className="w-24 shrink-0" />}
    </div>
  )
}

/** Tabela dos golpes que a espécie aprende por nível. `situacao` diz o que mostrar à direita de cada golpe. */
export function GolpesPorNivel({ dex, situacao }: { dex: number; situacao?: (id: string, nivel: number) => ReactNode }) {
  const lista = aprendizado(dex).nivel
  if (lista.length === 0) return <p className="text-xs text-slate-500">Sem dados de aprendizado.</p>
  return (
    <div>
      <CabecalhoGolpes antes="Lv." depois={!!situacao} />
      <ul>
        {lista.map((x) => (
          <LinhaGolpe
            key={`${x.nivel}-${x.golpe}`}
            g={golpe(x.golpe)}
            antes={<span className="w-7 shrink-0 text-center font-black text-amber-300">{x.nivel}</span>}
            depois={situacao?.(x.golpe, x.nivel)}
          />
        ))}
      </ul>
    </div>
  )
}

/** Tabela dos TMs que a espécie aceita, em ordem alfabética (com `primeiro`, esses vêm antes). */
export function TmsCompativeis({ dex, situacao, primeiro }: { dex: number; situacao?: (id: string, item: string) => ReactNode; primeiro?: (id: string) => boolean }) {
  const lista = aprendizado(dex)
    .tms.map(golpe)
    .sort((a, b) => Number(primeiro?.(b.id) ?? 0) - Number(primeiro?.(a.id) ?? 0) || a.nome.localeCompare(b.nome))
  if (lista.length === 0) return <p className="text-xs text-slate-500">Essa espécie não aprende nenhum TM.</p>
  return (
    <div>
      <CabecalhoGolpes depois={!!situacao} />
      <ul>
        {lista.map((g) => (
          <LinhaGolpe key={g.id} g={g} depois={situacao?.(g.id, tmDoGolpe(g.id))} />
        ))}
      </ul>
    </div>
  )
}
