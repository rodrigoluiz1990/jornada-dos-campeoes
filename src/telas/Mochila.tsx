import { useState } from 'react'
import { CATEGORIAS_ITEM, ITENS, type CategoriaItem, type ItemId, type ItemInfo } from '../data/itens'
import { itemPrecisaDeAlvo, motivoNaoPodeUsar } from '../game/acoes'
import { useEstado } from '../store/jogo'
import { Abas, BarraHp, Botao, Painel, Sprite, TituloTela, Vazio } from '../ui/componentes'
import ModalItem from '../ui/ModalItem'
import IconePintado from '../ui/IconePintado'
import { ContadorMochila, ItemIcone } from '../ui/itens'
import { useUsarItem } from '../ui/usarItem'

/** O que dá para fazer com o item: usar, equipar ou ensinar (as Pokébolas só servem nas expedições). */
function verbo(i: ItemInfo): string | null {
  if (i.efeito.tipo === 'mega') return 'Equipar'
  return { batalha: 'Equipar', bagas: 'Equipar', tm: 'Ensinar', cura: 'Usar', evolucao: 'Usar', pokebolas: null }[i.categoria]
}

/**
 * Mochila no estilo dos jogos: as categorias no topo como filtro (ou todas) e os itens lado a lado em círculos (só o
 * ícone e a quantidade). Clicar num item abre a tela para usar.
 */
export default function Mochila() {
  const s = useEstado()
  const [aberto, setAberto] = useState<ItemId | null>(null)
  const [filtro, setFiltro] = useState<CategoriaItem | 'todos'>('todos')
  const quantidade = (id: ItemId) => s.mochila[id] ?? 0
  const naMochila = ITENS.filter((i) => quantidade(i.id) > 0)
  const itens = naMochila.filter((i) => filtro === 'todos' || i.categoria === filtro)
  const total = (c: CategoriaItem | 'todos') => naMochila.filter((i) => c === 'todos' || i.categoria === c).reduce((t, i) => t + quantidade(i.id), 0)

  return (
    <>
      <TituloTela titulo="Mochila" />
      {/* As categorias à esquerda e o total de itens do lado contrário. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-4">
      <Abas
        className=""
        atual={filtro}
        aoMudar={setFiltro}
        abas={[
          { id: 'todos' as const, rotulo: <>Todos ({total('todos')})</> },
          ...CATEGORIAS_ITEM.map((c) => ({
            id: c.id,
            rotulo: (
              <>
                <IconePintado pasta="abas" id={c.id} emoji={c.icone} tamanho={22} classeImagem="-my-1" /> {c.nome} ({total(c.id)})
              </>
            ),
          })),
        ]}
      />
      <ContadorMochila mochila={s.mochila} className="ml-auto" />
      </div>
      <Painel>
        {itens.length === 0 && <Vazio>Nenhum item aqui. Compre na Loja.</Vazio>}
        <div className="flex flex-wrap gap-x-7 gap-y-5">
          {itens.map((i) => {
            return (
              <button
                key={i.id}
                type="button"
                onClick={() => setAberto(i.id)}
                title={i.nome}
                className="cursor-pointer relative w-16 h-16 rounded-full grid place-items-center bg-slate-900 border border-slate-700 hover:border-amber-200 hover:shadow-[0_0_12px_-2px_rgba(253,230,138,0.6)] transition"
              >
                <ItemIcone item={i} tamanho={46} />
                <span className="absolute -bottom-1.5 -right-0.5 text-xs font-black text-forte tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{quantidade(i.id)}</span>
              </button>
            )
          })}
        </div>
      </Painel>

      {aberto && quantidade(aberto) > 0 && <UsarItem id={aberto} aoFechar={() => setAberto(null)} />}
    </>
  )
}

/** Tela do item: o que ele faz e, se precisa de um Pokémon, em quem usar (ou o botão de usar direto). */
function UsarItem({ id, aoFechar }: { id: ItemId; aoFechar: () => void }) {
  const s = useEstado()
  const usar = useUsarItem()
  const item = ITENS.find((i) => i.id === id)!
  const acao = verbo(item)
  const qtd = s.mochila[id] ?? 0
  const categoria: CategoriaItem = item.categoria
  return (
    <ModalItem item={item} aoFechar={aoFechar} extra={<div className="text-sm font-black text-sky-300 mt-0.5">×{qtd}</div>}>
      {!acao ? (
        <p className="text-xs text-slate-300">{categoria === 'pokebolas' ? 'Use nas expedições, para capturar Pokémon selvagens.' : 'Este item não é usado assim.'}</p>
      ) : !itemPrecisaDeAlvo(id) ? (
        <div className="mt-auto pt-3 border-t border-white/10 flex justify-end">
          <Botao variante="sucesso" onClick={() => usar(id)}>
            {acao}
          </Botao>
        </div>
      ) : (
        <div className="mt-1 pt-3 border-t border-white/10 space-y-1.5 max-h-80 overflow-y-auto pr-1">
          {s.equipe.map((p) => {
            const motivo = motivoNaoPodeUsar(id, p)
            return (
              <div key={p.uid} className="p-2 rounded-xl bg-black/25 border border-white/10 flex items-center gap-2.5">
                <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={36} className={p.hpAtual === 0 ? 'grayscale opacity-50' : ''} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-forte">
                    {p.nome} <span className="text-amber-300 text-xs">Lv. {p.nivel}</span>
                  </div>
                  <BarraHp atual={p.hpAtual} max={p.stats.hp} />
                  {motivo && <div className="text-[10px] text-slate-400 mt-0.5">{motivo}</div>}
                </div>
                <Botao
                  variante="sucesso"
                  disabled={motivo !== null}
                  onClick={() => {
                    usar(id, p.uid)
                    if (qtd <= 1) aoFechar()
                  }}
                >
                  {acao}
                </Botao>
              </div>
            )
          })}
        </div>
      )}
    </ModalItem>
  )
}
