import { useConfig } from '../store/config'

/**
 * Prédio do Centro Pokémon ou do Poké Mart no estilo dos ícones escolhido nas Configurações (public/<predio>/<estilo>.webp),
 * os dois da mesma época: Game Boy no Pixel art, GBA no 2D, DS no 3D e os modernos no Hisui e no Realista.
 */
export default function IconePredio({ predio, tamanho, className = '' }: { predio: 'centro' | 'mart'; tamanho: number; className?: string }) {
  const estilo = useConfig((c) => c.iconesItens)
  return (
    <img
      src={`${import.meta.env.BASE_URL}${predio}/${estilo}.webp`}
      alt=""
      style={{ width: tamanho, height: tamanho }}
      className={`inline-block object-contain ${className}`}
    />
  )
}
