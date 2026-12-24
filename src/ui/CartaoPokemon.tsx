import { generoDe, SIMBOLO_GENERO } from '../data/generos'
import { itemInfo } from '../data/itens'
import type { Pokemon, PokemonResumo } from '../game/modelo'
import { criarPokemon, xpParaProximoNivel } from '../game/pokemon'
import { adornoInfo, imagemAdorno } from '../data/adornos'
import { spriteHdUrl } from '../data/especies'
import { ImagemPreenchida } from './caixaVisivel'
import { TipoIcone, TipoTag } from './componentes'
import { useState, type MouseEvent, type ReactNode } from 'react'
import { ModalEscolherItem } from './EscolherItem'
import { useConfig, type EstiloCartao } from '../store/config'
import { ItemIcone } from './itens'

/**
 * Cartão de um Pokémon seu: foto redonda e a Pokébola da captura; à esquerda nome e nível, a barra de HP e o HP; à direita
 * os tipos e o gênero, a barra de EXP e a EXP que falta para o próximo nível, com o item segurado.
 * `semExp`: Pokémon do adversário já montado para a batalha (tem HP e item, mas a EXP não conta).
 * O estilo (completo ou compacto) vem das Configurações; `estilo` força um deles (prévia). `acoes`: botão pequeno no
 * canto de cima, à direita, da foto (ex.: usar item na pré-partida); as barras vão até o fim do cartão. `equipavel`: sem
 * item segurado, mostra o espaço vazio do item para clicar e equipar um.
 */
export default function CartaoPokemon({ p: original, semExp = false, estilo, acoes, equipavel = false }: { p: Pokemon | PokemonResumo; semExp?: boolean; estilo?: EstiloCartao; acoes?: ReactNode; equipavel?: boolean }) {
  const escolhido = useConfig((c) => c.cartaoPokemon)
  const [equipando, setEquipando] = useState(false)
  // Pokémon do adversário (só espécie e nível): HP cheio, sem EXP, sem item e sem gênero conhecido.
  const meu = 'uid' in original && !semExp
  const p: Pokemon = 'uid' in original ? original : { ...criarPokemon(original.dex, original.nivel), genero: null }
  const pctHp = p.stats.hp > 0 ? (p.hpAtual / p.stats.hp) * 100 : 0
  const corHp = pctHp > 50 ? 'bg-emerald-400' : pctHp > 25 ? 'bg-amber-400' : 'bg-rose-500'
  const xpProx = xpParaProximoNivel(p.nivel)
  const bola = itemInfo(p.captura?.bola ?? 'pokebola')
  const genero = generoDe(p)
  // Espaço vazio do item (o seu Pokémon sem item): o clique abre a escolha, sem abrir a ficha do cartão.
  const podeEquipar = meu && equipavel && !p.item
  const abrirEquipar = (e: MouseEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setEquipando(true)
  }
  const modalEquipar = equipando && 'uid' in original && <ModalEscolherItem p={original} aoFechar={() => setEquipando(false)} />
  const espacoVazio = (classe: string) => (
    <span role="button" tabIndex={0} onClick={abrirEquipar} title={`Equipar um item em ${p.nome}`} className={`cursor-pointer w-6 h-6 rounded-full grid place-items-center border-2 border-dashed border-slate-500 bg-slate-900/80 text-slate-400 text-xs font-black leading-none hover:border-amber-200 hover:text-amber-200 transition ${classe}`}>
      +
    </span>
  )
  if ((estilo ?? escolhido) === 'compacto') {
    // Compacto: a EXP é o anel em volta da foto (com o que falta embaixo), o item fica no canto da foto e a linha de cima
    // tem a Pokébola, o nome, o gênero e o nível; embaixo, a barra de HP.
    const raio = 26
    const volta = 2 * Math.PI * raio
    const pctXp = meu ? Math.min(1, p.xp / xpProx) : 0
    return (
      <div className="flex items-center gap-2.5">
        {modalEquipar}
        <div className="shrink-0">
          <div className="relative w-16 h-16">
            <svg viewBox="0 0 60 60" className="absolute inset-0 w-full h-full -rotate-90" aria-hidden>
              <circle cx="30" cy="30" r={raio} fill="none" className="stroke-slate-700" strokeWidth="3.5" />
              {meu && pctXp > 0 && <circle cx="30" cy="30" r={raio} fill="none" className="stroke-sky-400" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${volta * pctXp} ${volta}`} />}
            </svg>
            <span className="absolute inset-[5px] rounded-full grid place-items-center bg-gradient-to-b from-slate-700 to-slate-900 overflow-hidden" title={meu ? `EXP ${p.xp}/${xpProx}` : undefined}>
              <FotoPreenchida p={p} />
            </span>
            {/* No canto de cima, à direita, a ação do cartão (ex.: usar item), na mesma coluna do item segurado. */}
            {acoes && <span className="absolute -right-1.5 -top-1">{acoes}</span>}
            {/* Embaixo da foto, na mesma linha: a EXP que falta à esquerda e o item segurado à direita. */}
            {meu && (
              <span className="absolute -left-1.5 -bottom-1 px-1 rounded-full bg-slate-900 border border-slate-600 text-[9px] font-black text-slate-200 tabular-nums leading-[16px]" title="EXP que falta para o próximo nível">
                ↑{xpProx - p.xp}
              </span>
            )}
            {p.item && (
              <span className="absolute -right-1.5 -bottom-1 w-6 h-6 rounded-full grid place-items-center bg-slate-900 border border-slate-600" title={itemInfo(p.item).nome}>
                <ItemIcone item={itemInfo(p.item)} tamanho={18} />
              </span>
            )}
            {podeEquipar && espacoVazio('absolute -right-1.5 -bottom-1')}
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="shrink-0" title={p.captura ? `Capturado com ${bola.nome}` : bola.nome}>
              <ItemIcone item={bola} tamanho={20} />
            </span>
            <span className="text-sm font-extrabold text-forte truncate">{p.nome}</span>
            {genero && (
              <SimboloSexo genero={genero} className="shrink-0" />
            )}
            {/* Só o ícone de cada tipo, ao lado do gênero (o nome do tipo aparece ao passar o mouse). */}
            {p.tipos.map((t) => (
              <TipoIcone key={t} tipo={t} tamanho={16} className="rounded-full" />
            ))}
            {p.shiny && (
              <span className="shrink-0 text-sm leading-none" title="Shiny">
                ✨
              </span>
            )}
            <span className="ml-auto nivel-cartao pl-1 text-xs font-black text-amber-300 whitespace-nowrap">Lv. {p.nivel}</span>
          </div>
          <div className="h-1.5 mt-1.5 rounded-full bg-slate-700/80 overflow-hidden" title="HP">
            <div className={`h-full ${corHp} transition-all duration-300`} style={{ width: `${pctHp}%` }} />
          </div>
          <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-bold">
            <span className="text-slate-300">HP</span>
            <span className="text-forte tabular-nums">
              {p.hpAtual}/{p.stats.hp}
            </span>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2.5">
      {modalEquipar}
      <span className="relative shrink-0">
        <span className="relative w-14 h-14 rounded-full grid place-items-center bg-gradient-to-b from-slate-700 to-slate-900 border-2 border-slate-600 overflow-hidden">
          <FotoPreenchida p={p} />
        </span>
        {acoes && <span className="absolute -right-1.5 -top-1">{acoes}</span>}
      </span>
      <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-4 gap-y-1">
        <div className="flex items-center gap-1 min-w-0">
          <span className="shrink-0" title={p.captura ? `Capturado com ${bola.nome}` : bola.nome}>
            <ItemIcone item={bola} tamanho={20} />
          </span>
          <span className="text-sm font-extrabold text-forte truncate">
            {p.shiny && '✨'}
            {p.nome}
          </span>
          <span className="ml-auto nivel-cartao pl-1 text-xs font-black text-amber-300 whitespace-nowrap">Lv. {p.nivel}</span>
        </div>
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="flex gap-0.5 min-w-0">{p.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</span>
          {genero && (
            <SimboloSexo genero={genero} className="ml-auto shrink-0" />
          )}
        </div>
        <div className="h-1.5 rounded-full bg-slate-700/80 overflow-hidden self-center" title="HP">
          <div className={`h-full ${corHp} transition-all duration-300`} style={{ width: `${pctHp}%` }} />
        </div>
        <div className="h-1.5 rounded-full bg-slate-700/80 overflow-hidden self-center" title="EXP para o próximo nível">
          <div className="h-full bg-sky-400" style={{ width: `${meu ? Math.min(100, (p.xp / xpProx) * 100) : 0}%` }} />
        </div>
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-slate-300">HP</span>
          <span className="text-forte tabular-nums">
            {p.hpAtual}/{p.stats.hp}
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-slate-300 tabular-nums" title="EXP que falta para o próximo nível">
            {meu ? `↑ ${xpProx - p.xp}` : '—'}
          </span>
          <span className="h-5 grid place-items-center" title={p.item ? itemInfo(p.item).nome : 'Sem item'}>
            {p.item ? <ItemIcone item={itemInfo(p.item)} tamanho={22} /> : podeEquipar ? espacoVazio('') : <span className="text-slate-600">—</span>}
          </span>
        </div>
      </div>
    </div>
  )
}

/**
 * Classe da lista de cartões: no estilo compacto, dois por linha onde couber (`onde`: a largura do lugar; na partida, a
 * coluna fica estreita nas telas largas); no completo, um embaixo do outro.
 */
export function useGradeCartoes(onde: 'largo' | 'prepartida' | 'partida' = 'largo'): string {
  const compacto = useConfig((c) => c.cartaoPokemon) === 'compacto'
  if (!compacto) return 'space-y-1.5'
  return { largo: 'grid grid-cols-1 sm:grid-cols-2 gap-1.5', prepartida: 'grid grid-cols-1 xl:grid-cols-2 gap-1.5', partida: 'grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-1 gap-1.5' }[onde]
}

/** Símbolo do gênero desenhado com traço grosso, na cor dele (azul ♂, rosa ♀), sem fundo, para aparecer bem no cartão. */
export function SimboloSexo({ genero, className = '' }: { genero: 'M' | 'F'; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`w-[18px] h-[18px] ${SIMBOLO_GENERO[genero].classe} ${className}`} fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={genero === 'M' ? 'Macho' : 'Fêmea'}>
      <title>{genero === 'M' ? 'Macho' : 'Fêmea'}</title>
      {genero === 'M' ? (
        <>
          <circle cx="8" cy="12" r="5" />
          <path d="M11.6 8.4 17 3M12 3h5v5" />
        </>
      ) : (
        <>
          <circle cx="10" cy="7.5" r="5" />
          <path d="M10 12.5V19M7 16h6" />
        </>
      )}
    </svg>
  )
}

/**
 * Foto do Pokémon dentro do círculo, enquadrada pela parte visível do sprite (como no placar): os do HOME têm margens
 * diferentes, e um Kingler ficava pequeno ao lado de um Venusaur.
 */
function FotoPreenchida({ p }: { p: Pokemon }) {
  const adorno = p.adorno ? adornoInfo(p.adorno) : undefined
  const src = adorno ? imagemAdorno(adorno, p.shiny) : spriteHdUrl(p.dex, p.shiny)
  return <ImagemPreenchida src={src} ocupa={1.15} className={p.hpAtual === 0 ? 'grayscale opacity-50' : ''} />
}
