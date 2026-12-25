import type { ReactNode } from 'react'
import { tipoIconeUrl, type Tipo } from '../../data/tipos'
import { useConfig } from '../../store/config'

// Desenho das peças e dos pisos da planta do ginásio, em SVG vista de cima.
// Cada peça desenha dentro da sua caixa (largura × altura células de T unidades); girar fica com quem chama.

export const T = 32

export interface Tema {
  /** Cor da insígnia: bandeiras, tapetes e assentos. */
  cor: string
  tipo: Tipo
  campo: string
}

/** Cor do campo de batalha de cada tipo de arena. */
const COR_CAMPO: Record<string, [string, string]> = {
  padrao: ['#c8a46e', '#b48e58'],
  vulcanico: ['#7a3528', '#5e2519'],
  aquatico: ['#3d8fd1', '#2f77b3'],
  floresta: ['#5a9a43', '#4a8435'],
  rochoso: ['#9c8b72', '#86765e'],
  glacial: ['#c3e8f7', '#a6d8ee'],
  usina: ['#6b7686', '#596373'],
  ceu: ['#a9d4f5', '#8cc2ec'],
  templo: ['#b9a6d6', '#a28cc6'],
  sombras: ['#40375a', '#322a48'],
}

/** Ruído fixo (sempre o mesmo para a mesma semente), para variar público e detalhes sem piscar. */
function ruido(semente: number): () => number {
  let x = semente || 1
  return () => {
    x = (x * 16807) % 2147483647
    return x / 2147483647
  }
}

// ---------- Pisos ----------

/** Padrões de piso (uma célula cada), para usar como fill="url(#piso-<id>)". */
export function DefsPisos({ cor }: { cor: string }) {
  const pad = (id: string, fundo: string, conteudo: ReactNode) => (
    <pattern key={id} id={`piso-${id}`} width={T} height={T} patternUnits="userSpaceOnUse">
      <rect width={T} height={T} fill={fundo} />
      {conteudo}
    </pattern>
  )
  return (
    <defs>
      {pad('madeira', '#b98552', <>
        <path d="M0 8H32M0 16H32M0 24H32" stroke="#9c6b3c" strokeWidth="1" />
        <path d="M12 0V8M26 8V16M6 16V24M20 24V32" stroke="#9c6b3c" strokeWidth="1" />
      </>)}
      {pad('azulejo', '#d4ecf4', <>
        <path d="M0 .5H32M.5 0V32M0 16H32M16 0V32" stroke="#a9cfdc" strokeWidth="1" />
        <rect x="3" y="3" width="4" height="2" fill="#fff" opacity=".7" />
      </>)}
      {pad('pedra', '#9a978f', <>
        <path d="M0 0H15V11H0ZM15 0H32V14H15ZM0 11H10V24H0ZM10 11H24V24H10ZM24 14H32V24H24ZM0 24H18V32H0ZM18 24H32V32H18Z" fill="none" stroke="#7e7b74" strokeWidth="1.2" />
      </>)}
      {pad('grama', '#5fa54d', <>
        <path d="M5 9l1-4 1 4M20 6l1-4 1 4M13 22l1-4 1 4M26 26l1-4 1 4M4 28l1-3 1 3" stroke="#4b8a3b" strokeWidth="1.2" fill="none" />
      </>)}
      {pad('areia', '#e5cc91', <>
        <circle cx="6" cy="7" r="1" fill="#cfb274" /><circle cx="22" cy="12" r="1" fill="#cfb274" /><circle cx="13" cy="24" r="1" fill="#cfb274" /><circle cx="27" cy="27" r="1" fill="#cfb274" />
      </>)}
      {pad('agua', '#4aa3df', <>
        <path d="M2 10q4-3 8 0t8 0M14 24q4-3 8 0t8 0" stroke="#a6dbff" strokeWidth="1.5" fill="none" />
      </>)}
      {pad('lava', '#4a302a', <>
        <path d="M0 .5H32M.5 0V32" stroke="#3a2420" strokeWidth="1" />
        <path d="M6 20l6-2 4 4 7-3" stroke="#e8702a" strokeWidth="1.2" fill="none" opacity=".55" />
      </>)}
      {pad('gelo', '#dcf2fc', <>
        <path d="M2 30L30 2M18 30L30 18" stroke="#fff" strokeWidth="2" opacity=".8" />
        <path d="M0 .5H32M.5 0V32" stroke="#b5dff1" strokeWidth="1" />
      </>)}
      {pad('metal', '#8b96a4', <>
        <rect x="1" y="1" width="30" height="30" fill="none" stroke="#6f7987" strokeWidth="1.5" />
        <circle cx="4" cy="4" r="1.3" fill="#c4ccd6" /><circle cx="28" cy="4" r="1.3" fill="#c4ccd6" /><circle cx="4" cy="28" r="1.3" fill="#c4ccd6" /><circle cx="28" cy="28" r="1.3" fill="#c4ccd6" />
      </>)}
      {pad('nuvem', '#eaf3ff', <>
        <circle cx="10" cy="12" r="6" fill="#fff" /><circle cx="17" cy="10" r="7" fill="#fff" /><circle cx="24" cy="25" r="5" fill="#fff" />
      </>)}
      {pad('templo', '#ebe5f2', <>
        <path d="M0 .5H32M.5 0V32" stroke="#cfc5dc" strokeWidth="1" />
        <path d="M4 26q6-8 10-4t12-12" stroke="#d3c7e2" strokeWidth="1" fill="none" />
      </>)}
      {pad('sombra', '#2e2a3a', <>
        <path d="M0 .5H32M.5 0V32" stroke="#3d384c" strokeWidth="1" />
        <circle cx="16" cy="16" r="1.2" fill="#4c4660" />
      </>)}
      {pad('insignia', cor, <>
        <rect x="1" y="1" width="30" height="30" fill="none" stroke="#000" strokeOpacity=".18" strokeWidth="2" />
        <rect x="4" y="4" width="24" height="24" fill="#fff" opacity=".12" />
      </>)}
      <pattern id="obra-listras" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="12" height="12" fill="#facc15" />
        <rect width="6" height="12" fill="#1f2937" />
      </pattern>
      <radialGradient id="luz">
        <stop offset="0" stopColor="#fff7c2" stopOpacity=".9" />
        <stop offset="1" stopColor="#fff7c2" stopOpacity="0" />
      </radialGradient>
    </defs>
  )
}

/** Amostra de piso para a paleta. */
export function AmostraPiso({ id, cor, tamanho = 28 }: { id: string; cor: string; tamanho?: number }) {
  return (
    <svg viewBox={`0 0 ${T} ${T}`} width={tamanho} height={tamanho} className="rounded border border-slate-600">
      <DefsPisos cor={cor} />
      <rect width={T} height={T} fill={`url(#piso-${id})`} />
    </svg>
  )
}

// ---------- Instalações ----------

function Arena({ nivel, tema }: { nivel: number; tema: Tema }) {
  const W = 6 * T
  const H = 4 * T
  const [c1, c2] = COR_CAMPO[tema.campo] ?? COR_CAMPO.padrao
  const linha = tema.campo === 'glacial' || tema.campo === 'ceu' ? '#2563eb' : '#ffffff'
  return (
    <g>
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="6" fill={c2} stroke={nivel >= 3 ? '#f5c542' : '#1e293b'} strokeWidth={nivel >= 3 ? 4 : 3} />
      <rect x="10" y="10" width={W - 20} height={H - 20} rx="3" fill={c1} />
      {tema.campo === 'aquatico' && (
        <>
          <rect x="30" y="26" width="26" height="26" rx="3" fill="#c8a46e" stroke="#8a6a3d" />
          <rect x={W - 56} y={H - 52} width="26" height="26" rx="3" fill="#c8a46e" stroke="#8a6a3d" />
        </>
      )}
      <g stroke={linha} strokeOpacity=".75" strokeWidth="2" fill="none">
        <rect x="10" y="10" width={W - 20} height={H - 20} rx="3" />
        <line x1={W / 2} y1="10" x2={W / 2} y2={H - 10} />
        <circle cx={W / 2} cy={H / 2} r="18" />
        <rect x="10" y={H / 2 - 18} width="16" height="36" />
        <rect x={W - 26} y={H / 2 - 18} width="16" height="36" />
      </g>
      {/* Pokébola no centro */}
      <circle cx={W / 2} cy={H / 2} r="9" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
      <path d={`M${W / 2 - 9} ${H / 2}A9 9 0 0 1 ${W / 2 + 9} ${H / 2}Z`} fill="#ef4444" stroke="#1e293b" strokeWidth="1.5" />
      <circle cx={W / 2} cy={H / 2} r="3" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
      {nivel >= 2 &&
        [
          [8, 8],
          [W - 8, 8],
          [8, H - 8],
          [W - 8, H - 8],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="16" fill="url(#luz)" />
            <circle cx={x} cy={y} r="4" fill="#fde68a" stroke="#1e293b" />
          </g>
        ))}
      {nivel >= 3 && (
        <>
          <rect x={W / 2 - 14} y="-2" width="28" height="8" rx="2" fill={tema.cor} stroke="#1e293b" />
          <rect x={W / 2 - 14} y={H - 6} width="28" height="8" rx="2" fill={tema.cor} stroke="#1e293b" />
        </>
      )}
    </g>
  )
}

function Arquibancada({ nivel, tema }: { nivel: number; tema: Tema }) {
  const W = 6 * T
  const H = 2 * T
  const fileiras = nivel + 1
  const alturaFileira = (H - 8) / fileiras
  const r = ruido(nivel * 97 + 13)
  const pele = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac']
  const roupa = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#14b8a6']
  return (
    <g>
      <rect x="1" y="1" width={W - 2} height={H - 2} rx="4" fill="#475569" stroke="#1e293b" strokeWidth="2" />
      {Array.from({ length: fileiras }, (_, f) => {
        const y = 4 + f * alturaFileira
        const assentos = Math.floor((W - 8) / 12)
        return (
          <g key={f}>
            <rect x="4" y={y} width={W - 8} height={alturaFileira - 2} rx="2" fill="#64748b" />
            {Array.from({ length: assentos }, (_, a) => {
              const x = 6 + a * 12
              const ocupado = r() < 0.35 + nivel * 0.15
              return (
                <g key={a}>
                  <rect x={x} y={y + 2} width="9" height={alturaFileira - 6} rx="2" fill={tema.cor} stroke="#0f172a" strokeOpacity=".3" />
                  {ocupado && (
                    <>
                      <circle cx={x + 4.5} cy={y + alturaFileira / 2} r="3.4" fill={roupa[Math.floor(r() * roupa.length)]} />
                      <circle cx={x + 4.5} cy={y + alturaFileira / 2 - 0.5} r="2" fill={pele[Math.floor(r() * pele.length)]} />
                    </>
                  )}
                </g>
              )
            })}
          </g>
        )
      })}
    </g>
  )
}

function Treino({ nivel }: { nivel: number }) {
  const W = 3 * T
  return (
    <g>
      <rect x="2" y="2" width={W - 4} height={W - 4} rx="5" fill="#1d4ed8" stroke="#1e293b" strokeWidth="2" />
      <rect x="8" y="8" width={W - 16} height={W - 16} rx="3" fill="#2563eb" stroke="#93c5fd" strokeOpacity=".6" />
      {/* Saco de pancada */}
      <circle cx="26" cy="26" r="10" fill="#b91c1c" stroke="#450a0a" strokeWidth="2" />
      <circle cx="26" cy="26" r="3" fill="#fca5a5" />
      {/* Halteres */}
      <g stroke="#0f172a" strokeWidth="1.5">
        <rect x="50" y="62" width="26" height="4" fill="#94a3b8" />
        <rect x="46" y="57" width="7" height="14" rx="1.5" fill="#334155" />
        <rect x="73" y="57" width="7" height="14" rx="1.5" fill="#334155" />
      </g>
      {nivel >= 2 && <rect x="52" y="14" width="30" height="24" rx="3" fill="#f59e0b" stroke="#78350f" strokeWidth="2" />}
      {nivel >= 3 && (
        <g>
          <circle cx="26" cy="70" r="11" fill="#e5e7eb" stroke="#334155" strokeWidth="2" />
          <path d="M18 70h16M26 62v16" stroke="#ef4444" strokeWidth="2.5" />
        </g>
      )}
    </g>
  )
}

function CentroPokemon({ nivel }: { nivel: number }) {
  const W = 3 * T
  const H = 2 * T
  return (
    <g>
      <rect x="2" y="2" width={W - 4} height={H - 4} rx="6" fill="#f87171" stroke="#7f1d1d" strokeWidth="2" />
      <path d={`M2 ${H / 2}H${W - 2}`} stroke="#fecaca" strokeWidth="2" />
      <rect x="10" y={H - 14} width={W - 20} height="8" rx="2" fill="#fde2e2" stroke="#7f1d1d" />
      <circle cx={W / 2} cy={H / 2 - 4} r="13" fill="#fff" stroke="#7f1d1d" strokeWidth="2" />
      <path d={`M${W / 2 - 7} ${H / 2 - 4}h14M${W / 2} ${H / 2 - 11}v14`} stroke="#ef4444" strokeWidth="4" />
      {nivel >= 2 && <circle cx={W - 12} cy="12" r="5" fill="#22c55e" stroke="#14532d" />}
    </g>
  )
}

// ---------- Decorações ----------

function Decoracao({ id, tema }: { id: string; tema: Tema }) {
  switch (id) {
    case 'vaso':
      return (
        <g>
          <circle cx="16" cy="18" r="10" fill="#9a5b2e" stroke="#5c3517" strokeWidth="2" />
          <circle cx="12" cy="14" r="6" fill="#3f9e4a" /><circle cx="20" cy="13" r="6" fill="#4cb35a" /><circle cx="16" cy="19" r="6" fill="#358a3f" />
        </g>
      )
    case 'arbusto':
      return (
        <g>
          <ellipse cx="16" cy="20" rx="12" ry="7" fill="#000" opacity=".18" />
          <circle cx="11" cy="15" r="8" fill="#3d8b3d" /><circle cx="21" cy="14" r="8" fill="#4aa14a" /><circle cx="16" cy="19" r="8" fill="#337a33" />
          <circle cx="19" cy="11" r="2" fill="#f472b6" /><circle cx="11" cy="18" r="2" fill="#f472b6" />
        </g>
      )
    case 'arvore':
      return (
        <g>
          <ellipse cx="34" cy="42" rx="26" ry="16" fill="#000" opacity=".2" />
          <circle cx="22" cy="26" r="16" fill="#2f7d32" /><circle cx="42" cy="24" r="16" fill="#388e3c" /><circle cx="32" cy="40" r="16" fill="#276b2a" />
          <circle cx="32" cy="28" r="12" fill="#43a047" />
          <circle cx="27" cy="22" r="4" fill="#66bb6a" opacity=".8" />
        </g>
      )
    case 'pedra':
      return (
        <g>
          <path d="M5 22l4-12 9-5 9 6 1 11-6 6H11z" fill="#8d8a84" stroke="#4b4944" strokeWidth="2" />
          <path d="M11 12l6-3 5 4" stroke="#b5b2ab" strokeWidth="2" fill="none" />
        </g>
      )
    case 'cristal':
      return (
        <g stroke="#3b0764" strokeWidth="1.5">
          <path d="M16 3l6 12-6 14-6-14z" fill="#c084fc" />
          <path d="M8 13l4 6-4 9-4-9z" fill="#a78bfa" />
          <path d="M25 11l4 7-4 9-4-9z" fill="#67e8f9" />
          <path d="M16 3l2 12-2 14" stroke="#f5f3ff" strokeWidth="1" fill="none" />
        </g>
      )
    case 'poste':
      return (
        <g>
          <circle cx="16" cy="16" r="15" fill="url(#luz)" />
          <circle cx="16" cy="16" r="6" fill="#334155" stroke="#0f172a" strokeWidth="2" />
          <circle cx="16" cy="16" r="3.5" fill="#fde68a" />
        </g>
      )
    case 'tocha':
      return (
        <g>
          <circle cx="16" cy="16" r="15" fill="url(#luz)" />
          <circle cx="16" cy="17" r="8" fill="#57534e" stroke="#1c1917" strokeWidth="2" />
          <path d="M16 7c4 5 5 8 2 12-1-3-3-3-4-1-3-4-2-7 2-11z" fill="#f97316" />
          <path d="M16 12c2 3 2 5 0 7-1-1-2-2-1-3 0-2 0-3 1-4z" fill="#fde047" />
        </g>
      )
    case 'bandeira':
      return (
        <g>
          <circle cx="8" cy="26" r="3" fill="#334155" />
          <rect x="7" y="4" width="2.5" height="22" fill="#94a3b8" stroke="#334155" strokeWidth=".8" />
          <path d="M9.5 5h18l-4 6 4 6h-18z" fill={tema.cor} stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="17" cy="11" r="2.6" fill="#fff" opacity=".85" />
        </g>
      )
    case 'estatua':
      return (
        <g>
          <rect x="3" y="3" width="26" height="26" rx="3" fill="#a8a29e" stroke="#44403c" strokeWidth="2" />
          <rect x="7" y="7" width="18" height="18" rx="9" fill="#d6d3d1" />
          <image href={tipoIconeUrl(tema.tipo, useConfig.getState().iconesItens)} x="8" y="8" width="16" height="16" />
        </g>
      )
    case 'banco':
      return (
        <g>
          <rect x="4" y="9" width="56" height="14" rx="2" fill="#a16207" stroke="#422006" strokeWidth="2" />
          <path d="M4 14H60M4 18H60" stroke="#713f12" strokeWidth="1" />
          <rect x="8" y="22" width="4" height="4" fill="#422006" /><rect x="52" y="22" width="4" height="4" fill="#422006" />
        </g>
      )
    case 'trofeus':
      return (
        <g>
          <rect x="2" y="4" width="60" height="24" rx="2" fill="#78350f" stroke="#431407" strokeWidth="2" />
          <rect x="5" y="7" width="54" height="18" fill="#451a03" />
          {[14, 32, 50].map((x, i) => (
            <g key={x}>
              <path d={`M${x - 5} 11h10l-2 6h-6z`} fill={i === 1 ? '#facc15' : i === 0 ? '#cbd5e1' : '#d97706'} />
              <rect x={x - 1} y="17" width="2" height="4" fill="#facc15" />
              <rect x={x - 4} y="21" width="8" height="2" fill="#facc15" />
            </g>
          ))}
        </g>
      )
    case 'maquina':
      return (
        <g>
          <rect x="4" y="3" width="24" height="26" rx="2" fill="#dc2626" stroke="#450a0a" strokeWidth="2" />
          <rect x="7" y="6" width="12" height="16" fill="#e0f2fe" />
          <circle cx="23" cy="9" r="1.6" fill="#fde047" /><circle cx="23" cy="14" r="1.6" fill="#86efac" /><circle cx="23" cy="19" r="1.6" fill="#93c5fd" />
          <rect x="7" y="24" width="18" height="3" fill="#1f2937" />
        </g>
      )
    case 'fonte':
      return (
        <g>
          <circle cx="32" cy="32" r="29" fill="#a8a29e" stroke="#44403c" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="23" fill="#38bdf8" />
          <path d="M18 34q7-5 14 0t14 0" stroke="#e0f2fe" strokeWidth="2" fill="none" />
          <circle cx="32" cy="32" r="7" fill="#d6d3d1" stroke="#44403c" strokeWidth="2" />
          <circle cx="32" cy="32" r="3" fill="#bae6fd" />
        </g>
      )
    case 'tapete':
      return (
        <g>
          <rect x="2" y="3" width="92" height="26" rx="3" fill={tema.cor} stroke="#0f172a" strokeOpacity=".4" strokeWidth="2" />
          <rect x="7" y="8" width="82" height="16" rx="2" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" strokeDasharray="4 3" />
        </g>
      )
    case 'tapeteLongo':
      return (
        <g>
          <rect x="4" y="2" width="56" height="124" rx="3" fill={tema.cor} stroke="#0f172a" strokeOpacity=".4" strokeWidth="2" />
          <path d="M12 2V126M52 2V126" stroke="#facc15" strokeWidth="2.5" />
        </g>
      )
    default:
      return <rect x="4" y="4" width="24" height="24" fill="#94a3b8" />
  }
}

/** Desenha a peça na sua caixa (sem girar). */
export function DesenhoPeca({ refPeca, nivel = 1, tema }: { refPeca: string; nivel?: number; tema: Tema }) {
  const [tipo, id] = refPeca.split(':')
  if (tipo === 'deco') return <Decoracao id={id} tema={tema} />
  if (id === 'arena') return <Arena nivel={nivel} tema={tema} />
  if (id === 'arquibancada') return <Arquibancada nivel={nivel} tema={tema} />
  if (id === 'treino') return <Treino nivel={nivel} />
  return <CentroPokemon nivel={nivel} />
}

/** Faixas de obra por cima de uma peça. */
export function Andaime({ largura, altura }: { largura: number; altura: number }) {
  return (
    <g pointerEvents="none">
      <rect x="1" y="1" width={largura - 2} height={altura - 2} rx="4" fill="#0f172a" opacity=".45" />
      <rect x="2" y="2" width={largura - 4} height={altura - 4} rx="4" fill="none" stroke="url(#obra-listras)" strokeWidth="6" />
      <text x={largura / 2} y={altura / 2 + 7} textAnchor="middle" fontSize="20">🚧</text>
    </g>
  )
}
