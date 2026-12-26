import { useState, type ReactNode } from 'react'
import { IDS_ABAS, IDS_MENU } from '../../data/iconesHud'
import { ICONES_PEQUENOS } from '../../data/iconesTexto'
import { INSIGNIAS } from '../../data/insignias'
import { CATEGORIAS_ITEM, golpeDoTm, ITENS, modeloDoItem, type CategoriaItem, type ItemInfo } from '../../data/itens'
import { TIPO_EN, TIPOS } from '../../data/tipos'
import { Abas, Insignia, TipoIcone } from '../../ui/componentes'
import IconePintado from '../../ui/IconePintado'
import IconePredio from '../../ui/IconePredio'
import IconeTexto from '../../ui/IconeTexto'
import { ItemIcone } from '../../ui/itens'
import { JanelaModelo, type TipoModelo } from '../../ui/Modelo3D'
import { useGiro360 } from '../../ui/useGiro360'
import { EMOJI_MENU, NOME_ICONE, NOME_SIMBOLO } from './nomesIcones'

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

/** Lado de todos os ícones da lista, menos os prédios, que são maiores. */
const LADO = 40

/** Um ícone que pode abrir em destaque, girando em 360°: `icone` o desenha no lado pedido. */
type Aberto = { modelo: TipoModelo; id: string; nome: string; icone: (lado: number) => ReactNode }

function Bloco({ titulo, lado = LADO + 4, children }: { titulo?: string; lado?: number; children: ReactNode }) {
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
  const giro = useGiro360()
  const [aberto, setAberto] = useState<Aberto | null>(null)
  const comModelo = (a: Aberto, lado = LADO) =>
    giro ? (
      <button key={a.id} type="button" title={a.nome} onClick={() => setAberto(a)} className="cursor-pointer inline-flex transition hover:scale-110">
        {a.icone(lado)}
      </button>
    ) : (
      <span key={a.id} title={a.nome} className="inline-flex">{a.icone(lado)}</span>
    )
  const pintado = (pasta: 'menu' | 'abas', id: string, lado: number) => <IconePintado pasta={pasta} id={id} emoji={EMOJI_MENU[id]} tamanho={lado} classeEmoji="text-2xl" />
  const regioes = [...new Set(INSIGNIAS.map((i) => i.grupo))]
  return (
    <div className="flex flex-col gap-4">
      <Abas abas={GRUPOS} atual={grupo} aoMudar={setGrupo} className="mx-auto" />
      {aberto && (
        <JanelaModelo titulo={aberto.nome} tipo={aberto.modelo} id={aberto.id} aoFechar={() => setAberto(null)}>
          {aberto.icone(300)}
        </JanelaModelo>
      )}
      {grupo === 'telas' && (
        <>
          <Bloco titulo="Menu">{IDS_MENU.map((id) => comModelo({ modelo: 'menu', id, nome: NOME_ICONE[id], icone: (l) => pintado('menu', id, l) }))}</Bloco>
          <Bloco titulo="Loja e Mochila">{IDS_ABAS.map((id) => comModelo({ modelo: 'aba', id, nome: NOME_ICONE[id], icone: (l) => pintado('abas', id, l) }))}</Bloco>
          <Bloco titulo="Prédios" lado={110}>
            {([['centro', 'Centro Pokémon'], ['mart', 'Poké Mart']] as const).map(([id, nome]) => comModelo({ modelo: 'predio', id, nome, icone: (l) => <IconePredio predio={id} tamanho={l} /> }, 96))}
          </Bloco>
        </>
      )}
      {grupo === 'itens' &&
        CATEGORIAS_ITEM.map((cat) => (
          <Bloco key={cat.id} titulo={cat.nome}>
            {itensDa(cat.id).map(({ item, nome }) => comModelo({ modelo: modeloDoItem(item), id: item.sprite, nome, icone: (l) => <ItemIcone item={item} tamanho={l} /> }))}
          </Bloco>
        ))}
      {grupo === 'tipos' && <Bloco>{TIPOS.map((t) => comModelo({ modelo: 'tipo', id: TIPO_EN[t], nome: t, icone: (l) => <TipoIcone tipo={t} tamanho={l} /> }))}</Bloco>}
      {grupo === 'insignias' &&
        regioes.map((r) => (
          <Bloco key={r} titulo={r}>
            {INSIGNIAS.filter((i) => i.grupo === r).map((i) => comModelo({ modelo: 'insignia', id: i.id, nome: i.nome, icone: (l) => <Insignia id={i.id} tamanho={l} /> }))}
          </Bloco>
        ))}
      {grupo === 'simbolos' && (
        <Bloco>
          {ICONES_PEQUENOS.map((id) =>
            comModelo({ modelo: 'simbolo', id, nome: NOME_SIMBOLO[id] ?? id, icone: (l) => <span className="inline-flex leading-none" style={{ fontSize: l / 1.4 }}><IconeTexto id={id} /></span> }),
          )}
        </Bloco>
      )}
    </div>
  )
}
