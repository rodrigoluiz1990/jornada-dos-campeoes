import { adornoInfo, imagemAdorno } from '../data/adornos'
import { ehPixelArt } from '../data/avatares'
import { createContext, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { spriteHdUrl, spriteUrl } from '../data/especies'
import { TIPO_COR, tipoIconeUrl, type Tipo } from '../data/tipos'
import { divisaoDoRank } from '../game/divisao'
import type { Pokemon } from '../game/modelo'
import { useUi } from '../store/ui'

/** Modais abertos, do mais antigo ao mais recente: o Esc fecha só o de cima. */
const pilhaModais: symbol[] = []

/** Verdadeiro dentro de um Modal: telas abertas nele não repetem o título (já está no cabeçalho do modal). */
const DentroDeModal = createContext(false)

/**
 * `semCabecalho`: o conteúdo desenha o próprio título e o botão de fechar, e ocupa o modal de ponta a ponta.
 * `semFundo`: além disso, sem o painel (fundo e borda): o conteúdo é a própria janela (ex.: o estojo de insígnias).
 */
export function Modal({
  titulo,
  aoFechar,
  children,
  largura = 'max-w-2xl',
  semCabecalho = false,
  semFundo = false,
}: {
  titulo: ReactNode
  aoFechar: () => void
  children: ReactNode
  largura?: string
  semCabecalho?: boolean
  semFundo?: boolean
}) {
  const fechar = useRef(aoFechar)
  // Aberto por cima de outro modal: fundo leve e sem desfoque, para o de baixo continuar visível.
  const [empilhado] = useState(() => pilhaModais.length > 0)
  useEffect(() => {
    fechar.current = aoFechar
  })
  // Registra o modal uma vez só, para a ordem da pilha não mudar quando o pai renderiza de novo.
  useEffect(() => {
    const eu = Symbol()
    pilhaModais.push(eu)
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && pilhaModais.at(-1) === eu && fechar.current()
    window.addEventListener('keydown', tecla)
    return () => {
      window.removeEventListener('keydown', tecla)
      pilhaModais.splice(pilhaModais.indexOf(eu), 1)
    }
  }, [])

  return (
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${empilhado ? 'bg-slate-950/40' : 'bg-slate-950/80 backdrop-blur-sm'}`} onClick={aoFechar}>
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${largura} ${semFundo ? '' : 'painel rounded-3xl shadow-2xl overflow-hidden'} flex flex-col max-h-[88vh] text-left`}
        onClick={(e) => e.stopPropagation()}
      >
        {!semCabecalho && !semFundo && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
            <div className="font-black text-base text-forte">{titulo}</div>
            <button type="button" onClick={aoFechar} className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-rose-600 hover:text-white text-slate-300 font-bold transition" aria-label="Fechar">
              ✕
            </button>
          </div>
        )}
        <div className={`${semCabecalho || semFundo ? '' : 'p-5'} overflow-y-auto`}>
          <DentroDeModal.Provider value={true}>{children}</DentroDeModal.Provider>
        </div>
      </div>
    </div>
  )
}

/**
 * Barra de abas padrão do jogo: fundo escuro arredondado e a aba ativa preenchida em rosa.
 * `cheia`: as abas dividem a largura toda (ex.: numa coluna estreita).
 */
export function Abas<T extends string>({
  abas,
  atual,
  aoMudar,
  cheia = false,
  className = '',
}: {
  abas: { id: T; rotulo: ReactNode }[]
  atual: T
  aoMudar: (id: T) => void
  cheia?: boolean
  className?: string
}) {
  return (
    <div role="tablist" className={`aba-lista flex ${cheia ? '' : 'w-fit'} max-w-full gap-1 p-1 rounded-2xl bg-slate-900/80 border border-slate-800 overflow-x-auto ${className}`}>
      {abas.map((a) => {
        const ativa = a.id === atual
        return (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={ativa}
            onClick={() => aoMudar(a.id)}
            className={`cursor-pointer shrink-0 ${cheia ? 'flex-1 px-1.5' : 'px-3.5'} flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
              ativa ? 'aba-ativa bg-rose-500 text-white shadow-[0_4px_14px_-4px_rgba(244,63,94,0.8)]' : 'text-slate-400 hover:text-forte hover:bg-slate-800'
            }`}
          >
            {a.rotulo}
          </button>
        )
      })}
    </div>
  )
}

/** Quadro com as abas padrão no topo e o conteúdo da aba aberta embaixo. */
export function PainelAbas<T extends string>({ abas, atual, aoMudar, children }: { abas: { id: T; rotulo: ReactNode }[]; atual: T; aoMudar: (id: T) => void; children: ReactNode }) {
  return (
    <section className="painel rounded-2xl overflow-hidden">
      <div className="p-3 border-b border-slate-800">
        <Abas abas={abas} atual={atual} aoMudar={aoMudar} />
      </div>
      <div className="p-4">{children}</div>
    </section>
  )
}

export function Painel({ titulo, acoes, children, className = '' }: { titulo?: ReactNode; acoes?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`painel rounded-2xl ${className}`}>
      {(titulo || acoes) && (
        <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800">
          <h3 className="titulo-painel text-xs font-extrabold uppercase tracking-wider text-slate-300">{titulo}</h3>
          {acoes}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function TituloTela({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: ReactNode; acoes?: ReactNode }) {
  const emModal = useContext(DentroDeModal)
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
      <div>
        {!emModal && <h2 className="titulo-tela text-xl sm:text-2xl font-black text-forte">{titulo}</h2>}
        {subtitulo && <div className="subtitulo-tela text-xs text-slate-400 mt-0.5">{subtitulo}</div>}
      </div>
      {acoes}
    </div>
  )
}

type Variante = 'primario' | 'secundario' | 'perigo' | 'sucesso' | 'fantasma'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-rose-600 hover:bg-rose-500 text-white',
  secundario: 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700',
  perigo: 'bg-rose-900/60 hover:bg-rose-800 text-rose-100 border border-rose-700/60',
  sucesso: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  fantasma: 'bg-transparent hover:bg-slate-800 text-slate-300',
}

export function Botao({ variante = 'secundario', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...props}
      className={`botao botao-${variante} px-3.5 py-2 rounded-xl text-xs font-extrabold transition disabled:opacity-40 disabled:cursor-not-allowed ${VARIANTES[variante]} ${className}`}
    />
  )
}

export function TipoIcone({ tipo, tamanho = 14, className = '' }: { tipo: Tipo; tamanho?: number; className?: string }) {
  return <img src={tipoIconeUrl(tipo)} alt={tipo} title={tipo} width={tamanho} height={tamanho} className={`inline-block shrink-0 ${className}`} />
}

/** Etiqueta do tipo. `larguraFixa`: todas do mesmo comprimento (o do nome mais longo), para alinhar em tabelas. */
export function TipoTag({ tipo, larguraFixa = false }: { tipo: Tipo; larguraFixa?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 pl-0.5 pr-2 py-0.5 rounded-full text-[10px] font-bold text-white ${larguraFixa ? 'w-[78px]' : ''}`}
      style={{ backgroundColor: TIPO_COR[tipo] }}
    >
      <TipoIcone tipo={tipo} tamanho={14} className="ring-1 ring-white/40 rounded-full" />
      {tipo}
    </span>
  )
}

export function DivisaoTag({ rank }: { rank: number }) {
  const d = divisaoDoRank(rank)
  return <span className={`selo-classe px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${d.classe}`}>{d.nome}</span>
}

/**
 * Imagem do Pokémon. Usa a arte em alta resolução do Pokémon HOME (fica nítida em qualquer
 * tamanho) e, se ela não existir, o sprite clássico de 96px.
 */
/** Com `adorno` (id), mostra a imagem do Pokémon com o adorno em vez do sprite. */
export function Sprite({ dex, tamanho = 40, className = '', shiny = false, adorno }: { dex: number; tamanho?: number; className?: string; shiny?: boolean; adorno?: string }) {
  const a = adorno ? adornoInfo(adorno) : undefined
  // Guarda qual dex falhou: o mesmo componente pode passar a mostrar outro Pokémon (ex.: na batalha).
  const [falhou, setFalhou] = useState<number | null>(null)
  const reserva = falhou === dex
  return (
    <span className="inline-flex shrink-0 items-center justify-center" style={{ width: tamanho, height: tamanho }}>
      <img
        src={a ? imagemAdorno(a, shiny) : reserva ? spriteUrl(dex, shiny) : spriteHdUrl(dex, shiny)}
        alt=""
        width={tamanho}
        height={tamanho}
        loading="lazy"
        decoding="async"
        className={`max-w-none object-contain ${className}`}
        onError={() => setFalhou(dex)}
      />
    </span>
  )
}

/** Imagem do treinador. Com `treinador` ('jogador' ou id de rival), o clique abre a ficha dele. */
export function Avatar({ src, tamanho = 44, className = '', treinador }: { src: string; tamanho?: number; className?: string; treinador?: string | null }) {
  const abrirFicha = useUi((u) => u.abrirFicha)
  const imagem = (
    // Quadrado fixo pelo estilo: os ícones do Masters são mais altos que largos, e o width/height do HTML perde para o
    // height: auto do CSS base, esticando a caixa de cada avatar de um jeito.
    <img
      src={src}
      alt=""
      width={tamanho}
      height={tamanho}
      style={{ width: tamanho, height: tamanho }}
      className={`shrink-0 rounded-xl bg-slate-900 border border-slate-700 object-contain p-0.5 ${ehPixelArt(src) ? '[image-rendering:pixelated]' : ''} ${className}`}
      onError={(e) => {
        e.currentTarget.style.visibility = 'hidden'
      }}
    />
  )
  if (!treinador) return imagem
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        abrirFicha(treinador)
      }}
      title="Ver a ficha do treinador"
      className="cursor-pointer shrink-0 rounded-xl hover:ring-2 hover:ring-rose-500/60 transition"
    >
      {imagem}
    </button>
  )
}

export function BarraHp({ atual, max, compacta = false }: { atual: number; max: number; compacta?: boolean }) {
  const pct = max > 0 ? Math.round((atual / max) * 100) : 0
  const cor = pct > 50 ? 'bg-emerald-500' : pct > 25 ? 'bg-amber-500' : 'bg-rose-600'
  return (
    <div className={`relative w-full ${compacta ? 'h-2' : 'h-5'} rounded bg-slate-800 overflow-hidden border border-slate-700/80`}>
      <div className={`absolute inset-y-0 left-0 ${cor} transition-all duration-300`} style={{ width: `${pct}%` }} />
      {!compacta && (
        <span className="relative z-10 flex h-full items-center justify-center text-[10px] font-black text-forte drop-shadow">
          {atual}/{max}
        </span>
      )}
    </div>
  )
}

export function PokemonLinha({ p }: { p: Pokemon }) {
  return (
    <div className="flex items-center gap-2">
      <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={36} className={p.hpAtual === 0 ? 'grayscale opacity-50' : ''} />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-extrabold text-forte truncate">
          {p.nome} <span className="text-amber-300">Lv. {p.nivel}</span>
        </div>
        <BarraHp atual={p.hpAtual} max={p.stats.hp} compacta />
      </div>
    </div>
  )
}

/** Insígnia: a imagem oficial quando há `id`; senão o hexágono na cor dada. */
export function Insignia({ cor = '#f59e0b', id, tamanho = 40, titulo }: { cor?: string; id?: string | null; tamanho?: number; titulo?: string }) {
  if (id)
    return (
      <img src={`${import.meta.env.BASE_URL}insignias/${id}.webp`} alt={titulo ?? ''} title={titulo} width={tamanho} height={tamanho} className="inline-block object-contain" />
    )
  return (
    <svg viewBox="0 0 40 40" width={tamanho} height={tamanho} aria-hidden>
      <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" fill={cor} stroke="#0f172a" strokeWidth="2.5" />
      <polygon points="20,9 30,14.5 30,25.5 20,31 10,25.5 10,14.5" fill="#ffffff" opacity="0.28" />
      <circle cx="20" cy="20" r="4" fill="#ffffff" opacity="0.9" />
    </svg>
  )
}

/** Botão redondo ‹ ou › para passar à região anterior ou à seguinte (estojo, Hall da Fama). */
export function SetaRegiao({ lado, rotulo, aoClicar, className = '' }: { lado: 'esquerda' | 'direita'; rotulo: string; aoClicar: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={aoClicar}
      title={rotulo}
      aria-label={rotulo}
      className={`shrink-0 w-10 h-10 rounded-full bg-slate-950/85 border border-white/30 text-white text-2xl leading-none font-black shadow-lg hover:bg-white/20 transition ${className}`}
    >
      {lado === 'esquerda' ? '‹' : '›'}
    </button>
  )
}

/** As setas ← e → do teclado chamam `mudar(-1)` e `mudar(1)` enquanto o componente estiver na tela. */
export function useSetasTeclado(mudar: (delta: number) => void) {
  const ref = useRef(mudar)
  useEffect(() => {
    ref.current = mudar
  })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') ref.current(-1)
      if (e.key === 'ArrowRight') ref.current(1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="text-xs text-slate-400 text-center py-6">{children}</p>
}

/** Número em destaque; `extra` aparece ao lado do valor (ex.: a variação na semana). */
export function Estatistica({ rotulo, valor, cor = 'text-forte', extra }: { rotulo: string; valor: ReactNode; cor?: string; extra?: ReactNode }) {
  return (
    <div className="estatistica rounded-xl bg-slate-900/80 border border-slate-800 px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{rotulo}</div>
      <div className="flex items-baseline gap-2 flex-wrap">
        <span className={`text-base font-black ${cor}`}>{valor}</span>
        {extra}
      </div>
    </div>
  )
}
