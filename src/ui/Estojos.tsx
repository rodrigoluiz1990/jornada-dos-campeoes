import type { CSSProperties, ReactNode } from 'react'
import { Insignia } from './componentes'

/** Uma insígnia do estojo: conquistada ou não, e o que fazer ao passar o mouse/tocar. */
export interface VagaInsignia {
  id: string
  nome: string
  conquistada: boolean
  focar: () => void
  /** Ao clicar na insígnia conquistada (abre em destaque). */
  abrir?: () => void
}

/** Estojo de insígnias com o formato de cada região, inspirado nos estojos do anime. */
export function Estojo({ regiao, vagas, extra }: { regiao: string; vagas: VagaInsignia[]; extra?: ReactNode }) {
  const Desenho = ESTOJOS[regiao] ?? EstojoPadrao
  return <Desenho vagas={vagas} extra={extra} />
}

/** `extra`: algo posicionado por cima do estojo (ex.: o botão de fechar no canto). */
type PropsEstojo = { vagas: VagaInsignia[]; extra?: ReactNode }

/** A insígnia no encaixe: acesa quando conquistada, só a silhueta apagada quando não. */
function Peca({ v, tamanho }: { v: VagaInsignia; tamanho: number }) {
  return (
    <span
      onMouseEnter={v.focar}
      onClick={() => (v.focar(), v.conquistada && v.abrir?.())}
      className={`inline-flex cursor-pointer transition hover:scale-110 ${v.conquistada ? 'drop-shadow-[0_2px_3px_#000a]' : 'opacity-[0.12] grayscale brightness-0 invert'}`}
    >
      <Insignia id={v.id} tamanho={tamanho} titulo={v.nome} />
    </span>
  )
}

function Encaixe({ v, tamanho, className, style }: { v: VagaInsignia; tamanho: number; className: string; style?: CSSProperties }) {
  return (
    <div className={`grid place-items-center ${className}`} style={style}>
      <Peca v={v} tamanho={tamanho} />
    </div>
  )
}

/** Kanto: estojo de abrir com moldura laranja, bandeja azul com as insígnias e a tampa azul embaixo. */
function EstojoKanto({ vagas, extra }: PropsEstojo) {
  return (
    <div className="relative mx-auto w-full max-w-[460px] rounded-[22px] p-2.5 bg-gradient-to-b from-orange-300 via-orange-500 to-orange-700 shadow-[0_20px_50px_#000a]">
      <div className="rounded-2xl p-4 bg-gradient-to-b from-blue-600 to-blue-900 shadow-[inset_0_3px_10px_#0008] grid grid-cols-4 gap-3">
        {vagas.map((v) => (
          <Encaixe key={v.id} v={v} tamanho={46} className="aspect-square rounded-xl bg-blue-950/60 shadow-[inset_0_2px_6px_#000a]" />
        ))}
      </div>
      {/* Dobradiça */}
      <div className="flex justify-between px-8 py-1.5">
        <span className="w-16 h-2 rounded-full bg-orange-800/70" />
        <span className="w-16 h-2 rounded-full bg-orange-800/70" />
      </div>
      <div className="relative h-28 rounded-2xl bg-gradient-to-b from-blue-700 to-blue-900 shadow-[inset_0_3px_10px_#0007]">
        <span className="absolute inset-3 rounded-xl border border-blue-400/25" />
        {/* Fecho */}
        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 w-12 h-1.5 rounded-full bg-slate-300 shadow" />
      </div>
      {extra}
    </div>
  )
}

/** Johto: as insígnias presas no forro azul da jaqueta, em duas colunas, com a costura em volta. */
function EstojoJohto({ vagas, extra }: PropsEstojo) {
  return (
    <div
      className="relative mx-auto w-[280px] rounded-[36px] p-3 shadow-[0_20px_50px_#000a]"
      style={{ background: 'repeating-linear-gradient(115deg, #1d3a8a 0 6px, #1e40af 6px 12px)' }}
    >
      <div className="rounded-[28px] border-2 border-dashed border-sky-300/40 px-8 py-6 grid grid-cols-2 gap-x-10 gap-y-5 justify-items-center">
        {vagas.map((v) => (
          <Encaixe key={v.id} v={v} tamanho={50} className="w-14 h-14" />
        ))}
      </div>
      {extra}
    </div>
  )
}

/** Hoenn: maleta prateada aberta, tampa em cima e veludo azul com duas fileiras de encaixes. */
function EstojoHoenn({ vagas, extra }: PropsEstojo) {
  return (
    <div className="relative mx-auto w-full max-w-[480px] drop-shadow-[0_20px_30px_#000a]">
      <div className="relative h-24 rounded-t-[22px] p-2.5 bg-gradient-to-b from-slate-200 via-slate-400 to-slate-500">
        <div className="h-full rounded-t-2xl bg-gradient-to-b from-slate-500 to-slate-700 shadow-[inset_0_3px_8px_#0006]" />
      </div>
      <div className="h-2 bg-slate-600" />
      <div className="rounded-b-[22px] p-2.5 bg-gradient-to-b from-slate-400 to-slate-500">
        <div className="rounded-xl p-4 bg-gradient-to-b from-blue-700 to-blue-900 shadow-[inset_0_4px_12px_#000a] grid grid-cols-4 gap-4">
          {vagas.map((v) => (
            <Encaixe key={v.id} v={v} tamanho={50} className="aspect-square rounded-2xl bg-blue-950/50 shadow-[inset_0_3px_8px_#000c]" />
          ))}
        </div>
      </div>
      {extra}
    </div>
  )
}

/** Sinnoh: estojo octogonal com a Pokébola no centro e as insígnias em volta. */
function EstojoSinnoh({ vagas, extra }: PropsEstojo) {
  const octogono = 'polygon(29% 0, 71% 0, 100% 29%, 100% 71%, 71% 100%, 29% 100%, 0 71%, 0 29%)'
  return (
    <div className="relative mx-auto w-full max-w-[420px] drop-shadow-[0_20px_30px_#000a]">
      <div className="relative aspect-square p-3 bg-gradient-to-br from-slate-300 via-slate-500 to-slate-700" style={{ clipPath: octogono }}>
        <div className="relative w-full h-full bg-[radial-gradient(circle,#475569_0%,#1e293b_70%)]" style={{ clipPath: octogono }}>
          {/* Pokébola alongada no meio */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-16 rounded-full overflow-hidden shadow-[0_4px_10px_#000a]">
            <div className="h-1/2 bg-gradient-to-b from-red-500 to-red-700" />
            <div className="h-1/2 bg-gradient-to-b from-red-700 to-red-900" />
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-2 bg-slate-900" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-slate-100 border-4 border-slate-900" />
          </div>
          {vagas.map((v, i) => {
            const a = -Math.PI / 2 + (i * Math.PI) / 4 - Math.PI / 8
            return (
              <Encaixe
                key={v.id}
                v={v}
                tamanho={50}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-2xl bg-slate-900/50 shadow-[inset_0_3px_8px_#000c]"
                style={{ left: `${50 + Math.cos(a) * 34}%`, top: `${50 + Math.sin(a) * 34}%` }}
              />
            )
          })}
        </div>
      </div>
      {extra}
    </div>
  )
}

/** Unova: dois painéis pretos lado a lado, cada um com quatro encaixes verticais. */
function EstojoUnova({ vagas, extra }: PropsEstojo) {
  const painel = (lista: VagaInsignia[]) => (
    <div className="flex-1 rounded-2xl p-3 bg-gradient-to-b from-zinc-700 to-zinc-950 border border-amber-300/30 shadow-[inset_0_1px_0_#ffffff20] flex justify-between gap-2">
      {lista.map((v) => (
        <Encaixe key={v.id} v={v} tamanho={40} className="w-12 h-32 rounded-full bg-black/70 shadow-[inset_0_3px_8px_#000] border border-zinc-600/60" />
      ))}
    </div>
  )
  return (
    <div className="relative mx-auto w-full max-w-[520px] flex items-stretch gap-1.5 drop-shadow-[0_20px_30px_#000a]">
      {painel(vagas.slice(0, 4))}
      <div className="w-2 my-4 rounded-full bg-zinc-600" />
      {painel(vagas.slice(4))}
      {extra}
    </div>
  )
}

/** Kalos: estojo preto de tampa aberta, com o forro escuro e duas fileiras de almofadas. */
function EstojoKalos({ vagas, extra }: PropsEstojo) {
  return (
    <div className="relative mx-auto w-full max-w-[480px] drop-shadow-[0_20px_30px_#000a]">
      <div className="h-20 rounded-t-[26px] p-2 bg-gradient-to-b from-zinc-600 to-zinc-900">
        <div className="h-full rounded-t-[20px] bg-gradient-to-b from-zinc-800 to-zinc-950 border-t border-white/10" />
      </div>
      <div className="h-1.5 bg-zinc-950" />
      <div className="rounded-b-[26px] p-2.5 bg-gradient-to-b from-zinc-800 to-black">
        <div className="rounded-2xl p-4 bg-[radial-gradient(ellipse_at_top,#3f3f46,#18181b)] shadow-[inset_0_4px_12px_#000] grid grid-cols-4 gap-x-4 gap-y-5">
          {vagas.map((v) => (
            <Encaixe key={v.id} v={v} tamanho={48} className="aspect-square rounded-[40%] bg-zinc-900 shadow-[inset_0_-3px_6px_#ffffff10,inset_0_3px_8px_#000]" />
          ))}
        </div>
      </div>
      {extra}
    </div>
  )
}

/** Galar: estilo de estádio, faixa escura com listras magenta e encaixes hexagonais. */
function EstojoGalar({ vagas, extra }: PropsEstojo) {
  const hexagono = 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)'
  return (
    <div className="relative mx-auto w-full max-w-[480px] rounded-[22px] p-[3px] bg-gradient-to-r from-fuchsia-500 via-sky-400 to-fuchsia-500 shadow-[0_20px_50px_#000a]">
      <div className="relative overflow-hidden rounded-[19px] p-5 bg-gradient-to-br from-indigo-950 via-slate-950 to-fuchsia-950">
        <span className="absolute -left-10 top-0 bottom-0 w-24 -skew-x-12 bg-fuchsia-500/10" />
        <span className="absolute -right-10 top-0 bottom-0 w-24 -skew-x-12 bg-sky-400/10" />
        <div className="relative grid grid-cols-4 gap-3">
          {vagas.map((v) => (
            <div key={v.id} className="aspect-[1.15] p-[2px] bg-gradient-to-b from-fuchsia-400/70 to-sky-400/70" style={{ clipPath: hexagono }}>
              <Encaixe v={v} tamanho={44} className="w-full h-full bg-slate-950" style={{ clipPath: hexagono }} />
            </div>
          ))}
        </div>
      </div>
      {extra}
    </div>
  )
}

/** Paldea: estojo de academia, metade laranja e metade roxa, com encaixes redondos de aro branco. */
function EstojoPaldea({ vagas, extra }: PropsEstojo) {
  return (
    <div className="relative mx-auto w-full max-w-[480px] rounded-[28px] p-2.5 bg-gradient-to-r from-orange-500 to-violet-600 shadow-[0_20px_50px_#000a]">
      <div className="rounded-[22px] p-5 bg-gradient-to-r from-orange-950 via-slate-950 to-violet-950 grid grid-cols-4 gap-4">
        {vagas.map((v) => (
          <Encaixe key={v.id} v={v} tamanho={46} className="aspect-square rounded-full bg-black/50 ring-2 ring-white/70 shadow-[inset_0_3px_8px_#000]" />
        ))}
      </div>
      {extra}
    </div>
  )
}

/** Região sem formato próprio: moldura dourada e forro escuro. */
function EstojoPadrao({ vagas, extra }: PropsEstojo) {
  return (
    <div className="relative mx-auto w-full max-w-[460px] rounded-[26px] p-[3px] bg-gradient-to-b from-amber-300 via-amber-600 to-amber-800 shadow-[0_20px_50px_#000a]">
      <div className="rounded-[23px] p-5 bg-[radial-gradient(ellipse_at_top,#312e81_0%,#1e1b4b_45%,#0b0a1f_100%)] grid grid-cols-4 gap-4">
        {vagas.map((v) => (
          <Encaixe key={v.id} v={v} tamanho={48} className="aspect-square rounded-full bg-black/45 shadow-[inset_0_4px_10px_#000a]" />
        ))}
      </div>
      {extra}
    </div>
  )
}

const ESTOJOS: Record<string, (p: PropsEstojo) => ReactNode> = {
  Kanto: EstojoKanto,
  Johto: EstojoJohto,
  Hoenn: EstojoHoenn,
  Sinnoh: EstojoSinnoh,
  Unova: EstojoUnova,
  Kalos: EstojoKalos,
  Galar: EstojoGalar,
  Paldea: EstojoPaldea,
}
