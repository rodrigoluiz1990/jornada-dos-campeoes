/**
 * Ícone da Pokédex de cada região, no traço branco dos filtros do Pokémon GO (public/pokedex, extraídos pelo
 * PokeMiners; Kanto usa a Pokédex genérica do GO). Paldea não tem ícone no jogo: é desenhado no mesmo estilo.
 */
export function IconePokedex({ regiao, tamanho = 32 }: { regiao: string; tamanho?: number }) {
  if (regiao === 'Paldea') return <PokedexPaldea tamanho={tamanho} />
  return (
    <img
      src={`${import.meta.env.BASE_URL}pokedex/${regiao.toLowerCase()}.png`}
      alt=""
      style={{ height: tamanho }}
      className="w-auto object-contain"
    />
  )
}

/** Rotom Phone com a capa de Paldea: contorno branco, olhos do Rotom e a Pokébola na tela. */
function PokedexPaldea({ tamanho }: { tamanho: number }) {
  return (
    <svg viewBox="0 0 40 64" style={{ height: tamanho }} className="w-auto" fill="none" stroke="#fff" strokeWidth={3} strokeLinejoin="round" aria-hidden>
      <rect x="4" y="6" width="32" height="54" rx="7" />
      <path d="M10 13l6-4 2 7z M30 13l-6-4-2 7z" />
      <rect x="10" y="22" width="20" height="30" rx="3" />
      <circle cx="20" cy="37" r="6" />
      <path d="M14 37h12" />
    </svg>
  )
}
