import { useState, type ReactNode } from 'react'
import { IDS_ABAS, IDS_MENU } from '../../data/iconesHud'
import { ICONES_PEQUENOS } from '../../data/iconesTexto'
import { INSIGNIAS } from '../../data/insignias'
import { CATEGORIAS_ITEM, golpeDoTm, ITENS, type CategoriaItem, type ItemInfo } from '../../data/itens'
import { TIPOS } from '../../data/tipos'
import { Abas, Insignia, TipoTag } from '../../ui/componentes'
import IconePintado from '../../ui/IconePintado'
import IconePredio from '../../ui/IconePredio'
import IconeTexto from '../../ui/IconeTexto'
import { ItemIcone } from '../../ui/itens'
import { EMOJI_MENU, NOME_ICONE } from './nomesIcones'

/** Os itens de uma categoria; dos TMs, um por tipo, porque todos os do mesmo tipo têm o mesmo ícone. */
const itensDa = (categoria: CategoriaItem): { item: ItemInfo; nome: string }[] => {
  const lista = ITENS.filter((i) => i.categoria === categoria)
  if (categoria !== 'tm') return lista.map((item) => ({ item, nome: item.nome }))
  return TIPOS.flatMap((tipo) => {
    const item = lista.find((i) => golpeDoTm(i.id).tipo === tipo)
    return item ? [{ item, nome: `TM ${tipo}` }] : []
  })
}

type Grupo = 'telas' | 'itens' | 'tipos' | 'insignias' | 'simbolos'
const GRUPOS: { id: Grupo; rotulo: string }[] = [
  { id: 'telas', rotulo: 'Menu' },
  { id: 'itens', rotulo: 'Itens' },
  { id: 'tipos', rotulo: 'Tipos' },
  { id: 'insignias', rotulo: 'Insígnias' },
  { id: 'simbolos', rotulo: 'Símbolos' },
]

function Bloco({ titulo, lado = 44, children }: { titulo?: string; lado?: number; children: ReactNode }) {
  return (
    <section>
      {titulo && <div className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">{titulo}</div>}
      <div className="grid gap-2 place-items-center" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${lado}px, 1fr))` }}>
        {children}
      </div>
    </section>
  )
}

/** Todos os ícones do jogo no estilo de tela em uso, por grupo; o nome de cada um aparece ao passar o mouse. */
export function TodosOsIcones() {
  const [grupo, setGrupo] = useState<Grupo>('telas')
  const pintado = (pasta: 'menu' | 'abas') => (id: string) => (
    <span key={id} title={NOME_ICONE[id]}>
      <IconePintado pasta={pasta} id={id} emoji={EMOJI_MENU[id]} tamanho={44} classeEmoji="text-2xl" />
    </span>
  )
  const regioes = [...new Set(INSIGNIAS.map((i) => i.grupo))]
  return (
    <div className="flex flex-col gap-4">
      <Abas abas={GRUPOS} atual={grupo} aoMudar={setGrupo} className="mx-auto" />
      {grupo === 'telas' && (
        <>
          <Bloco titulo="Menu" lado={54}>{IDS_MENU.map(pintado('menu'))}</Bloco>
          <Bloco titulo="Loja e Mochila" lado={54}>{IDS_ABAS.map(pintado('abas'))}</Bloco>
          <Bloco titulo="Prédios" lado={110}>
            <span title="Centro Pokémon"><IconePredio predio="centro" tamanho={96} /></span>
            <span title="Poké Mart"><IconePredio predio="mart" tamanho={96} /></span>
          </Bloco>
        </>
      )}
      {grupo === 'itens' &&
        CATEGORIAS_ITEM.map((cat) => (
          <Bloco key={cat.id} titulo={cat.nome}>
            {itensDa(cat.id).map(({ item, nome }) => (
              <span key={item.id} title={nome}>
                <ItemIcone item={item} tamanho={40} />
              </span>
            ))}
          </Bloco>
        ))}
      {grupo === 'tipos' && <Bloco lado={92}>{TIPOS.map((t) => <TipoTag key={t} tipo={t} larguraFixa />)}</Bloco>}
      {grupo === 'insignias' &&
        regioes.map((r) => (
          <Bloco key={r} titulo={r}>
            {INSIGNIAS.filter((i) => i.grupo === r).map((i) => (
              <Insignia key={i.id} id={i.id} tamanho={40} titulo={i.nome} />
            ))}
          </Bloco>
        ))}
      {grupo === 'simbolos' && (
        <div className="text-[28px] leading-none">
          <Bloco>{ICONES_PEQUENOS.map((id) => <IconeTexto key={id} id={id} titulo={id.replace(/-/g, ' ')} />)}</Bloco>
        </div>
      )}
    </div>
  )
}
