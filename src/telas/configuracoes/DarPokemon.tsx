import { useState } from 'react'
import { ESPECIES } from '../../data/especies'
import { entrarNoElenco, ok, falha } from '../../game/acoes'
import { criarPokemon } from '../../game/pokemon'
import { Botao } from '../../ui/componentes'
import { useAcao } from '../../ui/useAcao'

/** Ferramenta de teste: põe no elenco um Pokémon escolhido pelo nome, com o nível e, se marcado, shiny. */
export function DarPokemon() {
  const acao = useAcao()
  const [nome, setNome] = useState('')
  const [nivel, setNivel] = useState(5)
  const [shiny, setShiny] = useState(false)
  const achado = ESPECIES.find((e) => e.nome.toLowerCase() === nome.trim().toLowerCase())
  const campo = 'h-9 px-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input list="especies-teste" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Pokémon (ex.: Pichu)" className={`${campo} w-48`} />
      <datalist id="especies-teste">
        {ESPECIES.map((e) => (
          <option key={e.dex} value={e.nome} />
        ))}
      </datalist>
      <input type="number" min={1} max={100} value={nivel} onChange={(e) => setNivel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className={`${campo} w-20`} title="Nível" />
      <label className="flex items-center gap-1.5 text-sm text-slate-300">
        <input type="checkbox" checked={shiny} onChange={(e) => setShiny(e.target.checked)} /> Shiny
      </label>
      <Botao
        disabled={!achado}
        onClick={() =>
          acao((e) => {
            if (!achado) return falha('Pokémon não encontrado.')
            const p = criarPokemon(achado.dex, nivel)
            if (shiny) p.shiny = true
            entrarNoElenco(e, p)
            return ok(`${shiny ? '✨ ' : ''}${p.nome} (Lv. ${p.nivel}) entrou no elenco.`)
          })
        }
      >
        Pôr no elenco
      </Botao>
    </div>
  )
}
