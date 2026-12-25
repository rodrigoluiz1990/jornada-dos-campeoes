import { useConfig } from '../store/config'

/** Se os destaques viram modelos 3D que giram: só no estilo Realista e com o giro ligado nas Configurações. */
export function useGiro360(): boolean {
  return useConfig((c) => c.giro360 && c.iconesItens === 'realista')
}
