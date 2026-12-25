/** O mesmo do jsx-runtime, para o servidor de desenvolvimento. */
import type { ElementType, Key } from 'react'
import * as react from 'react/jsx-dev-runtime'
import { trocarEmojis } from './jsx-runtime'

export { Fragment } from 'react/jsx-dev-runtime'

export const jsxDEV = (tipo: ElementType, props: Record<string, unknown>, key: Key | undefined, estatico: boolean, origem?: react.JSXSource, self?: unknown) =>
  react.jsxDEV(tipo, trocarEmojis(tipo, props), key, estatico, origem, self)
