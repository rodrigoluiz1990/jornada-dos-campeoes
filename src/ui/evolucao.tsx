import { especie } from '../data/especies'
import { MEGAPEDRAS, PEDRAS_EVOLUCAO } from '../data/evolucao'
import { MEGAS_DADOS } from '../data/megas-dados'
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

/**
 * Nome da pedra que faz a espécie megaevoluir: o da lista de megapedras do jogo ou, nas formas Mega mais novas, o nome
 * no padrão dos jogos (espécie + "ite", ex.: Raichunite X). A Mega Rayquaza não usa pedra: megaevolui com Dragon Ascent.
 */
function nomeDaMegapedra(dex: number, forma: string): string {
  const pedra = MEGAPEDRAS.find((m) => m.dex === dex && m.forma === forma)
  if (pedra) return pedra.nome
  if (dex === 384) return 'o golpe Dragon Ascent'
  const base = MEGAPEDRAS_NOVAS[dex] ?? `${especie(dex).nome.replace(/[^A-Za-z]/g, '')}ite`
  return `${base}${forma ? ` ${forma}` : ''}`
}

/** Megapedras das formas Mega mais novas (Pokémon Legends: Z-A), pelo dex da espécie. */
const MEGAPEDRAS_NOVAS: Record<number, string> = {
  26: 'Raichunite', 36: 'Clefablite', 71: 'Victreebelite', 121: 'Starminite', 149: 'Dragoninite', 154: 'Meganiumite',
  160: 'Feraligite', 227: 'Skarmorite', 358: 'Chimechite', 359: 'Absolite', 398: 'Staraptite', 445: 'Garchompite',
  448: 'Lucarionite', 478: 'Froslassite', 485: 'Heatranite', 491: 'Darkranite', 500: 'Emboarite', 530: 'Excadrite',
  545: 'Scolipite', 560: 'Scraftinite', 604: 'Eelektrossite', 609: 'Chandelurite', 623: 'Golurkite', 652: 'Chesnaughtite',
  655: 'Delphoxite', 658: 'Greninjite', 668: 'Pyroarite', 670: 'Floettite', 678: 'Meowsticite', 687: 'Malamarite',
  689: 'Barbaracite', 691: 'Dragalgite', 701: 'Hawluchanite', 718: 'Zygardite', 740: 'Crabominite', 768: 'Golisopite',
  780: 'Drampanite', 801: 'Magearnite', 807: 'Zeraorite', 870: 'Falinksite', 952: 'Scovillainite', 970: 'Glimmoranite',
  978: 'Tatsugirinite', 998: 'Baxcalibrite',
}

/** Cadeia evolutiva completa da espécie, do primeiro estágio às formas finais, com a espécie atual destacada. */
export function CadeiaEvolutiva({ dex }: { dex: number }) {
  let raiz = dex
  for (let p = preEvolucao(raiz); p !== null; p = preEvolucao(raiz)) raiz = p
  if (raiz === dex && evolucoesDe(dex).length === 0 && !MEGAS_DADOS.some(([d]) => d === dex)) return <p className="text-xs text-slate-500">Esta espécie não evolui.</p>
  // Megaevoluções da cadeia (uma ou duas por espécie, como X e Y), numa linha própria embaixo, com a megapedra.
  const cadeia: number[] = []
  const visitar = (d: number) => {
    cadeia.push(d)
    evolucoesDe(d).forEach((f) => visitar(f.para))
  }
  visitar(raiz)
  const megas = MEGAS_DADOS.filter(([d]) => cadeia.includes(d))
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto pb-1">
        <No dex={raiz} atual={dex} />
      </div>
      {megas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {megas.map(([d, forma, id]) => (
            <div key={id} className="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30">
              <Sprite dex={id} tamanho={36} />
              <span className="leading-tight">
                <span className="block text-[11px] font-extrabold text-fuchsia-200">
                  Mega {especie(d).nome}
                  {forma && ` ${forma}`}
                </span>
                <span className="block text-[10px] text-slate-400">com {nomeDaMegapedra(d, forma)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
