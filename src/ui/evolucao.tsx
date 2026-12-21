import { especie } from '../data/especies'
import { PEDRAS_EVOLUCAO } from '../data/evolucao'
import { EVOLUCOES_DADOS } from '../data/evolucoes-dados'
import { Sprite } from './componentes'

/** Como uma espécie evolui: por nível, com uma pedra do jogo ou outra condição (só informativa). */
export type CondicaoEvolucao = { tipo: 'nivel'; nivel: number } | { tipo: 'pedra'; nome: string } | { tipo: 'outra'; texto: string }

function condicao(c: number | string): CondicaoEvolucao {
  if (typeof c === 'number') return { tipo: 'nivel', nivel: c }
  if (c.startsWith('i:')) return { tipo: 'pedra', nome: PEDRAS_EVOLUCAO.find((p) => p.id === c.slice(2))?.nome ?? 'Pedra' }
  return { tipo: 'outra', texto: c }
}

/** Evoluções diretas de uma espécie, com a condição de cada uma. */
export function evolucoesDe(dex: number): { para: number; condicao: CondicaoEvolucao }[] {
  return EVOLUCOES_DADOS.filter(([de]) => de === dex).map(([, para, c]) => ({ para, condicao: condicao(c) }))
}

/** Espécie da qual esta evolui (ou null se for o primeiro estágio). */
export function preEvolucao(dex: number): number | null {
  return EVOLUCOES_DADOS.find(([, para]) => para === dex)?.[0] ?? null
}

export function textoCondicao(c: CondicaoEvolucao): string {
  return c.tipo === 'nivel' ? `Nv. ${c.nivel}` : c.tipo === 'pedra' ? c.nome : c.texto
}

/** Nó da cadeia: a espécie e, à direita, as evoluções dela (uma por linha quando há ramificação, como no Eevee). */
function No({ dex, atual }: { dex: number; atual: number }) {
  const filhos = evolucoesDe(dex)
  return (
    <div className="flex items-center gap-1">
      <div className={`shrink-0 w-[68px] flex flex-col items-center rounded-xl p-1 ${dex === atual ? 'bg-rose-500/15 border border-rose-500/50' : ''}`}>
        <Sprite dex={dex} tamanho={38} />
        <span className="text-[11px] font-extrabold text-forte text-center leading-tight">{especie(dex).nome}</span>
      </div>
      {filhos.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {filhos.map((f) => (
            <div key={f.para} className="flex items-center gap-1">
              <div className="w-14 shrink-0 flex flex-col items-center text-center">
                <span className={`text-[10px] font-bold leading-tight ${f.condicao.tipo === 'nivel' ? 'text-amber-300' : f.condicao.tipo === 'pedra' ? 'text-sky-300' : 'text-slate-400'}`}>
                  {textoCondicao(f.condicao)}
                </span>
                <span className="text-slate-500 leading-none">→</span>
              </div>
              <No dex={f.para} atual={atual} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Cadeia evolutiva completa da espécie, do primeiro estágio às formas finais, com a espécie atual destacada. */
export function CadeiaEvolutiva({ dex }: { dex: number }) {
  let raiz = dex
  for (let p = preEvolucao(raiz); p !== null; p = preEvolucao(raiz)) raiz = p
  if (raiz === dex && evolucoesDe(dex).length === 0) return <p className="text-xs text-slate-500">Esta espécie não evolui.</p>
  return (
    <div className="overflow-x-auto pb-1">
      <No dex={raiz} atual={dex} />
    </div>
  )
}
