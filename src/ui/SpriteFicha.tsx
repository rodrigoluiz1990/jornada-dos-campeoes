import { useState } from 'react'
import { createPortal } from 'react-dom'
import { especie } from '../data/especies'
import type { PokemonResumo, Rival } from '../game/modelo'
import { Sprite } from './componentes'
import FichaInicial from './FichaInicial'

/** Sprite de um Pokémon de outro treinador (espécie e nível); o clique abre a ficha da espécie naquele nível. */
export default function SpriteFicha({ p, tamanho = 32, rival }: { p: PokemonResumo; tamanho?: number; rival?: Rival }) {
  const [aberta, setAberta] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAberta(true)} title={`${especie(p.dex).nome} Nv. ${p.nivel} • ver a ficha`} className="cursor-pointer rounded-lg hover:bg-white/10 transition">
        <Sprite dex={p.dex} tamanho={tamanho} />
      </button>
      {/* No corpo da página: dentro do cartão o modal ficaria preso a ele (fora do centro e cortado). */}
      {aberta && createPortal(<FichaInicial dex={p.dex} nivel={p.nivel} rival={rival} aoFechar={() => setAberta(false)} />, document.body)}
    </>
  )
}
