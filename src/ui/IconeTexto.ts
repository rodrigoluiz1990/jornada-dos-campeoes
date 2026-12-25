import { createElement } from 'react'
import { hudPorId } from '../data/huds'
import { useConfig } from '../store/config'
import { useImagemHud } from '../store/hudImagens'

/** Ícone no meio do texto, do tamanho da letra (index.css, .icone-texto), no estilo de tela em uso. */
export default function IconeTexto({ pasta = 'pequenos', id, className = '', titulo }: { pasta?: 'pequenos' | 'menu' | 'abas'; id: string; className?: string; titulo?: string }) {
  const estilo = useConfig((c) => c.iconesItens)
  const hud = hudPorId(useConfig((c) => c.hud), useConfig((c) => c.hudsProprios))
  const proprio = useImagemHud(pasta === 'pequenos' ? undefined : hud.iconesProprios?.[id])
  return createElement('img', {
    src: proprio ?? `${import.meta.env.BASE_URL}${pasta}/${estilo}/${id}.webp`,
    alt: titulo ?? '',
    title: titulo,
    className: `icone-texto ${pasta === 'pequenos' && estilo === 'pixel' ? 'icone-texto-pixel' : ''} ${className}`,
  })
}
