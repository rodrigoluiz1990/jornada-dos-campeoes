import { useState } from 'react'
import { avatarUrl } from '../data/avatares'
import { PERSONAGENS } from '../data/personagens'
import { TREINADORES_SHOWDOWN } from '../data/treinadores-showdown'
import { Botao, Modal, Vazio } from './componentes'

const POR_PAGINA = 72

/** Nomes dos personagens conhecidos pelo id do sprite (ex.: 'roxanne' → 'Roxanne'). */
const NOMES = new Map(PERSONAGENS.map((p) => [p.id, p.nome]))

/** Variações do sprite, em português. */
const VARIANTES: Record<string, string> = {
  masters: 'Masters', masters2: 'Masters 2', masters3: 'Masters 3', lgpe: "Let's Go", anime: 'Anime', shuffle: 'Shuffle', isekai: 'Arceus',
  unmasked: 'sem máscara', gen1: 'Gen 1', gen1rb: 'Red/Blue', gen2: 'Gen 2', gen3: 'Gen 3', gen3rs: 'Ruby/Sapphire', gen3jp: 'Gen 3 (JP)',
  gen4: 'Gen 4', gen4dp: 'Diamond/Pearl', gen5: 'Gen 5', gen6: 'Gen 6', gen6xy: 'X/Y', gen7: 'Gen 7', gen8: 'Gen 8', gen9: 'Gen 9',
}

/** Classes genéricas de treinador mais comuns, em português. */
const CLASSES: Record<string, string> = {
  acetrainer: 'Treinador Ás', acetrainerf: 'Treinadora Ás', acetrainercouple: 'Casal Ás', youngster: 'Garoto', lass: 'Garota', hiker: 'Alpinista',
  camper: 'Campista', picnicker: 'Piquenique', bugcatcher: 'Caçador de Insetos', fisherman: 'Pescador', blackbelt: 'Faixa-Preta',
  battlegirl: 'Lutadora', beauty: 'Beldade', psychic: 'Médium', gentleman: 'Cavalheiro', schoolkid: 'Estudante', swimmer: 'Nadador',
  swimmerf: 'Nadadora', policeman: 'Policial', nurse: 'Enfermeira', scientist: 'Cientista', sailor: 'Marinheiro', veteran: 'Veterano',
  veteranf: 'Veterana', pokemonbreeder: 'Criador', pokemonbreederf: 'Criadora', pokefan: 'Pokéfã', pokefanf: 'Pokéfã', rocketgrunt: 'Recruta Rocket',
  rocketgruntf: 'Recruta Rocket',
}

/** Nome amigável do sprite: o personagem (ou a classe) com a variação entre parênteses. */
function rotulo(id: string): string {
  const [base, ...resto] = id.split('-')
  const nome = NOMES.get(base) ?? CLASSES[base] ?? base.charAt(0).toUpperCase() + base.slice(1)
  const variante = resto.join('-')
  return variante ? `${nome} (${VARIANTES[variante] ?? variante})` : nome
}

/** Janela com os cerca de 1.500 treinadores do Pokémon Showdown, com busca pelo nome (o amigável ou o do sprite). */
export default function GaleriaAvatares({ atual, aoEscolher, aoFechar }: { atual: string; aoEscolher: (url: string) => void; aoFechar: () => void }) {
  const [busca, setBusca] = useState('')
  const [limite, setLimite] = useState(POR_PAGINA)
  const termo = busca.trim().toLowerCase()
  const lista = TREINADORES_SHOWDOWN.filter((id) => !termo || id.includes(termo) || rotulo(id).toLowerCase().includes(termo))

  return (
    <Modal titulo="Escolher avatar" aoFechar={aoFechar} largura="max-w-4xl">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <input
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value)
            setLimite(POR_PAGINA)
          }}
          placeholder="Buscar treinador (ex.: Misty, Cynthia, Treinador Ás)..."
          className="campo-busca flex-1 min-w-56 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte"
          autoFocus
        />
        <span className="text-xs text-slate-500">{lista.length} treinadores</span>
      </div>
      {lista.length === 0 ? (
        <Vazio>Nenhum treinador com esse nome.</Vazio>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
          {lista.slice(0, limite).map((id) => {
            const url = avatarUrl(id)
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  aoEscolher(url)
                  aoFechar()
                }}
                title={rotulo(id)}
                className={`cursor-pointer rounded-xl border-2 p-1 flex flex-col items-center gap-0.5 transition ${atual === url ? 'escolhido border-rose-500 bg-rose-500/10' : 'border-slate-800 hover:border-slate-600 bg-slate-900'}`}
              >
                <img src={url} alt="" loading="lazy" className="w-16 h-16 object-contain [image-rendering:pixelated]" />
                <span className="text-[9px] font-bold text-slate-400 truncate max-w-full">{rotulo(id)}</span>
              </button>
            )
          })}
        </div>
      )}
      {lista.length > limite && (
        <div className="flex justify-center mt-3">
          <Botao onClick={() => setLimite((l) => l + POR_PAGINA)}>Mostrar mais ({lista.length - limite} restantes)</Botao>
        </div>
      )}
    </Modal>
  )
}
