import { useState } from 'react'
import { especie } from '../../data/especies'
import type { ItemId } from '../../data/itens'
import { chanceDeCaptura, lancarPokebola } from '../../game/acoes'
import { useEstado, useJogo } from '../../store/jogo'
import { Botao, Modal, Sprite } from '../../ui/componentes'
import { ItemIcone } from '../../ui/itens'
import { STATUS_ENCONTRO } from './encontros'
import { POKEBOLAS } from './bolas'

/** Escolher a Pokébola para tentar a captura, com a chance de cada uma para o nível dele. */
export function ModalCaptura({ indice, aoFechar }: { indice: number; aoFechar: () => void }) {
  const s = useEstado()
  const executar = useJogo((j) => j.executar)
  // O resultado de cada Pokébola aparece aqui no modal (não no aviso do topo), com quantas já foram lançadas.
  const [tentativas, setTentativas] = useState<{ msg: string; ok: boolean }[]>([])
  const e = s.expedicao!.encontros[indice]
  const esp = especie(e.dex)
  const ultima = tentativas[tentativas.length - 1]
  const resultado = ultima && (
    <div
      className={`w-full p-2.5 rounded-xl border text-sm font-bold text-center ${
        ultima.ok ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300' : e.status === 'fugiu' ? 'bg-rose-500/15 border-rose-500/50 text-rose-300' : 'bg-amber-500/15 border-amber-500/50 text-amber-200'
      }`}
    >
      {ultima.msg}
      {tentativas.length > 1 && <div className="text-[11px] font-semibold opacity-80 mt-0.5">{tentativas.length} Pokébolas lançadas</div>}
    </div>
  )
  const lancar = (bola: ItemId) => {
    const r = executar((x) => lancarPokebola(x, indice, bola))
    setTentativas((t) => [...t, { msg: r.msg, ok: r.ok }])
  }
  if (e.status !== 'livre') {
    return (
      <Modal titulo={`Capturar ${esp.nome}`} aoFechar={aoFechar} largura="max-w-md">
        <div className="flex flex-col items-center gap-2 py-2">
          <Sprite dex={e.dex} shiny={e.shiny} tamanho={96} className={e.status === 'fugiu' ? 'grayscale opacity-60' : ''} />
          {resultado ?? (
            <p className={`text-sm font-black ${STATUS_ENCONTRO[e.status].classe}`}>{e.status === 'capturado' ? `${esp.nome} foi capturado!` : `${esp.nome} fugiu.`}</p>
          )}
          <Botao onClick={aoFechar}>Fechar</Botao>
        </div>
      </Modal>
    )
  }
  return (
    <Modal titulo={`Capturar ${esp.nome}`} aoFechar={aoFechar} largura="max-w-md">
      <div className="flex flex-col items-center gap-1 mb-3">
        <Sprite dex={e.dex} shiny={e.shiny} tamanho={96} />
        <div className="font-extrabold text-forte">
          {e.shiny && '✨ '}
          {esp.nome} <span className="text-amber-300 text-xs">Lv. {e.nivel}</span>
        </div>
        {resultado && <div className="w-full mt-2">{resultado}</div>}
      </div>
      <div className="space-y-2">
        {POKEBOLAS.map((b) => (
          <div key={b.id} className="cartao-simples p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
            <ItemIcone item={b} tamanho={32} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-extrabold text-forte">
                {b.nome} <span className="text-sky-400 text-xs">×{s.mochila[b.id] ?? 0}</span>
              </div>
              {b.efeito.tipo === 'captura' && <div className="text-[11px] text-emerald-300 font-bold">{Math.round(chanceDeCaptura(b.efeito.chance, e.nivel) * 100)}% de chance</div>}
            </div>
            <Botao variante="sucesso" disabled={(s.mochila[b.id] ?? 0) <= 0} onClick={() => lancar(b.id as ItemId)}>
              Lançar
            </Botao>
          </div>
        ))}
      </div>
    </Modal>
  )
}
