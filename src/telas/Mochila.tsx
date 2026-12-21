import { useState } from 'react'
import { itemInfo, ITENS, LIMITE_CONSUMIVEIS, totalConsumiveis, type CategoriaItem, type ItemId } from '../data/itens'
import { itemPrecisaDeAlvo, motivoNaoPodeUsar } from '../game/acoes'
import { useEstado } from '../store/jogo'
import { BarraHp, Botao, Modal, Painel, Sprite, TituloTela, Vazio } from '../ui/componentes'
import { AbasCategoria, ItemIcone } from '../ui/itens'
import { useUsarItem } from '../ui/usarItem'

export default function Mochila() {
  const s = useEstado()
  const usar = useUsarItem()
  const [categoria, setCategoria] = useState<CategoriaItem>('cura')
  const [usando, setUsando] = useState<ItemId | null>(null)

  const quantidade = (id: ItemId) => s.mochila[id] ?? 0
  const itens = ITENS.filter((i) => i.categoria === categoria && quantidade(i.id) > 0)
  const totalCategoria = (c: CategoriaItem) => ITENS.filter((i) => i.categoria === c).reduce((t, i) => t + quantidade(i.id), 0)

  return (
    <>
      <TituloTela titulo="Mochila" subtitulo={`Itens de cura e Pokébolas: ${totalConsumiveis(s.mochila)}/${LIMITE_CONSUMIVEIS}`} />
      <AbasCategoria atual={categoria} aoMudar={setCategoria} contagem={totalCategoria} />
      <Painel>
        {itens.length === 0 ? (
          <Vazio>Nenhum item desta categoria. Compre na Loja.</Vazio>
        ) : (
          <div className="space-y-2">
            {itens.map((i) => (
              <div key={i.id} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <ItemIcone item={i} />
                <div className="flex-1 min-w-0">
                  <div className="font-extrabold text-forte text-sm">
                    {i.nome} <span className="text-sky-400 text-xs">×{quantidade(i.id)}</span>
                  </div>
                  <div className="text-xs text-slate-400">{i.descricao}</div>
                </div>
                {i.categoria !== 'pokebolas' && (
                  <Botao variante="sucesso" onClick={() => (itemPrecisaDeAlvo(i.id) ? setUsando(i.id) : usar(i.id))}>
                    {i.efeito.tipo === 'mega' ? 'Equipar' : { batalha: 'Equipar', tm: 'Ensinar', cura: 'Usar', evolucao: 'Usar' }[i.categoria]}
                  </Botao>
                )}
              </div>
            ))}
          </div>
        )}
      </Painel>

      {usando && (
        <Modal titulo={`${itemInfo(usando).categoria === 'tm' ? 'Ensinar' : itemInfo(usando).categoria === 'batalha' ? 'Equipar' : 'Usar'} ${itemInfo(usando).nome} em…`} aoFechar={() => setUsando(null)} largura="max-w-lg">
          <div className="space-y-2">
            {s.equipe.map((p) => (
              <div key={p.uid} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={40} className={p.hpAtual === 0 ? 'grayscale opacity-50' : ''} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-forte">
                    {p.nome} <span className="text-amber-300 text-xs">Nv. {p.nivel}</span>
                  </div>
                  <BarraHp atual={p.hpAtual} max={p.stats.hp} />
                  {motivoNaoPodeUsar(usando, p) && <div className="text-[10px] text-slate-500 mt-0.5">{motivoNaoPodeUsar(usando, p)}</div>}
                </div>
                <Botao
                  variante="sucesso"
                  disabled={motivoNaoPodeUsar(usando, p) !== null}
                  onClick={() => {
                    usar(usando, p.uid)
                    if (quantidade(usando) <= 1) setUsando(null)
                  }}
                >
                  Usar
                </Botao>
              </div>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
