import type { ReactNode } from 'react'
import { HUD_REALISTA, hudPorId } from '../../data/huds'
import { ehClara, useConfig } from '../../store/config'

/** As linhas da lista; a que está em foco (mouse por cima ou clicada) é a da prévia, à direita. */
export type Linha =
  | 'treinador' | 'tema' | 'velocidade' | 'decisoes' | 'estiloTela' | 'hudProprio' | 'cartao' | 'giro' | 'placar' | 'jogo' | 'dev'
  // Linhas do editor, quando o HUD em uso é do jogador.
  | 'hudNome' | 'hudCores' | 'hudBase' | 'hudMoldura' | 'hudFonte' | 'hudFundo' | 'hudSprites' | 'hudIcones' | 'hudIconesMenu'

/**
 * Uma configuração por linha, como nas opções do Legends: Arceus: o nome à esquerda e o controle à direita. A linha em
 * foco ganha o nome numa flâmula clara.
 */
export function LinhaConfig({ rotulo, foco, aoFocar, children }: { id: Linha; rotulo: string; foco: boolean; aoFocar: () => void; children: ReactNode }) {
  // A flâmula contrasta com o fundo: creme com letra escura no escuro; escura com letra branca no claro (cores fixas,
  // fora da escala slate, que o tema claro inverte).
  const { tema, corTema, hud: idHud, hudsProprios } = useConfig()
  const hud = hudPorId(idHud, hudsProprios)
  const fundoClaro = hud.id !== HUD_REALISTA ? hud.base === 'claro' : tema === 'claro' || (tema === 'personalizado' && ehClara(corTema))
  const flamula = fundoClaro ? { background: '#1e293b', color: '#ffffff' } : { background: '#fbf3dc', color: hud.moldura === 'papel' ? 'var(--hud-destaque-texto)' : '#1c1a16' }
  return (
    <div
      onMouseEnter={aoFocar}
      onClick={aoFocar}
      className={`linha-config ${foco ? 'linha-config-foco' : ''} relative min-h-[52px] flex flex-wrap items-center gap-x-3 rounded-lg border transition ${foco ? 'bg-slate-800/70 border-slate-600' : 'bg-slate-900/60 border-slate-800'}`}
    >
      <div
        className={`self-stretch flex items-center w-full max-sm:py-2 sm:w-52 shrink-0 pl-4 pr-6 text-sm font-extrabold transition ${foco ? '' : 'text-forte'}`}
        style={foco ? { ...flamula, clipPath: 'polygon(0 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 0 100%)', borderRadius: '8px 0 0 8px' } : undefined}
      >
        {rotulo}
      </div>
      <div className="flex-1 min-w-0 flex flex-wrap items-center justify-center sm:justify-end gap-2 py-2 px-2 sm:pl-0 sm:pr-3">{children}</div>
    </div>
  )
}

/** Forma de seta dos dois lados, a da opção escolhida (como no Legends: Arceus). */
const SETA = 'polygon(14px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0 50%)'

/**
 * Opções de uma linha. Até 3 ficam todas à vista, com a escolhida em destaque; com mais, só a escolhida, entre as setas
 * ‹ › que passam para a anterior e a próxima. Na linha em foco, a escolhida fica azul.
 */
export function Opcoes<T extends string | number>({ opcoes, atual, aoMudar, foco }: { opcoes: { id: T; nome: string }[]; atual: T; aoMudar: (id: T) => void; foco: boolean }) {
  const i = Math.max(0, opcoes.findIndex((o) => o.id === atual))
  const passo = (d: number) => aoMudar(opcoes[(i + d + opcoes.length) % opcoes.length].id)
  const escolhida = (nome: string, setas: boolean) => (
    <span
      className={`h-9 min-w-28 sm:min-w-36 px-6 opcao-escolhida flex items-center justify-center gap-3 text-sm font-extrabold transition ${foco ? 'bg-sky-700 text-white' : 'bg-slate-700/80 text-forte'}`}
      style={{ clipPath: SETA }}
    >
      {setas && <BotaoSeta lado={-1} aoClicar={() => passo(-1)} />}
      <span className="flex-1 text-center">{nome}</span>
      {setas && <BotaoSeta lado={1} aoClicar={() => passo(1)} />}
    </span>
  )
  if (opcoes.length > 3) return <div className="w-72 flex justify-end">{escolhida(opcoes[i].nome, true)}</div>
  return (
    <div className="flex items-center gap-1">
      {opcoes.map((o) =>
        o.id === atual ? (
          <span key={o.id}>{escolhida(o.nome, false)}</span>
        ) : (
          <button key={o.id} type="button" onClick={() => aoMudar(o.id)} className="h-9 sm:min-w-28 px-2.5 sm:px-4 text-sm font-bold text-slate-500 hover:text-forte transition">
            {o.nome}
          </button>
        ),
      )}
    </div>
  )
}

function BotaoSeta({ lado, aoClicar }: { lado: -1 | 1; aoClicar: () => void }) {
  return (
    <button type="button" onClick={(e) => (e.stopPropagation(), aoClicar())} className="w-5 h-6 flex items-center justify-center opacity-80 hover:opacity-100" aria-label={lado < 0 ? 'Anterior' : 'Próxima'}>
      <svg viewBox="0 0 8 12" className="w-2.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={lado < 0 ? 'M6 1 L2 6 L6 11' : 'M2 1 L6 6 L2 11'} />
      </svg>
    </button>
  )
}
