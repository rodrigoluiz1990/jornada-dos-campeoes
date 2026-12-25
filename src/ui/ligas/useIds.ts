import { useId } from 'react'

/** Prefixo único dos ids (degradês, recortes e filtros) de um placar, e a referência `url(#...)` a um deles. */
export function useIds(): [string, (nome: string) => string] {
  const uid = `p${useId().replace(/\W/g, '')}`
  return [uid, (nome) => `url(#${uid}-${nome})`]
}
