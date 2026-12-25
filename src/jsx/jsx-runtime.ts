/**
 * JSX do projeto: o do React, mas todo emoji escrito num elemento da tela vira o ícone do estilo em uso (data/iconesTexto).
 * Assim valem também os textos montados no jogo e os já gravados no save. O Vite usa este arquivo (vite.config.ts).
 */
import { createElement, type ElementType, type Key } from 'react'
import * as react from 'react/jsx-runtime'
import { Fragment } from 'react/jsx-runtime'
import { partirEmojis } from '../data/iconesTexto'
import IconeTexto from '../ui/IconeTexto'

export { Fragment } from 'react/jsx-runtime'

/** Elementos que só aceitam texto. */
const SO_TEXTO = new Set(['option', 'title', 'text', 'tspan', 'textarea', 'style', 'script'])

function comIcones(filho: unknown, i = 0): unknown {
  const partes = typeof filho === 'string' ? partirEmojis(filho) : null
  if (!partes) return filho
  const nos = partes.map((p) => (typeof p === 'string' ? p : createElement(IconeTexto, p)))
  // Dentro de um span, para o ícone e o texto continuarem juntos também num elemento flex.
  // A chave evita o aviso do React quando o texto chega numa lista de filhos repassada (ex.: Botao).
  return createElement(nos.length === 1 ? Fragment : 'span', { key: `icone-${i}` }, ...nos)
}

type Props = Record<string, unknown> & { children?: unknown }

export function trocarEmojis(tipo: ElementType, props: Props): Props {
  if (typeof tipo !== 'string' || SO_TEXTO.has(tipo) || props.children === undefined) return props
  const f = props.children
  const novos = Array.isArray(f) ? (f.some((x) => typeof x === 'string' && partirEmojis(x)) ? f.map((x, i) => comIcones(x, i)) : f) : comIcones(f)
  return novos === f ? props : { ...props, children: novos }
}

export const jsx = (tipo: ElementType, props: Props, key?: Key) => react.jsx(tipo, trocarEmojis(tipo, props), key)
export const jsxs = (tipo: ElementType, props: Props, key?: Key) => react.jsxs(tipo, trocarEmojis(tipo, props), key)
