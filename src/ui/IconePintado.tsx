import { hudPorId } from '../data/huds'
import { temIconeHud } from '../data/iconesHud'
import { useConfig } from '../store/config'
import { useImagemHud } from '../store/hudImagens'

/**
 * Ícone do menu (pasta 'menu', id da tela) ou de uma aba da Loja/Mochila (pasta 'abas', id da categoria) no estilo de tela
 * escolhido: o que o jogador enviou para o HUD dele; senão o desenhado no estilo (public/<pasta>/<estilo>/<id>.webp), com
 * `tamanho` px; se o estilo ainda não tem, o emoji.
 * `className` vale para os dois; `classeEmoji` e `classeImagem`, só para um deles.
 */
export default function IconePintado({
  pasta = 'menu',
  id,
  emoji,
  tamanho,
  className = '',
  classeEmoji = '',
  classeImagem = '',
}: {
  pasta?: 'menu' | 'abas'
  id: string
  emoji: string
  tamanho: number
  className?: string
  classeEmoji?: string
  classeImagem?: string
}) {
  const estilo = useConfig((c) => c.iconesItens)
  const hud = hudPorId(useConfig((c) => c.hud), useConfig((c) => c.hudsProprios))
  const proprio = useImagemHud(hud.iconesProprios?.[id])
  if (!proprio && !temIconeHud(estilo, pasta, id)) return <span className={`${className} ${classeEmoji}`}>{emoji}</span>
  return <img src={proprio ?? `${import.meta.env.BASE_URL}${pasta}/${estilo}/${id}.webp`} alt="" style={{ width: tamanho, height: tamanho }} className={`${className} ${classeImagem} inline-block object-contain`} />
}
