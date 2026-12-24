import type { EstiloIcone } from './itens'

/** Telas do menu e abas da Loja e da Mochila que têm ícone (os ids das imagens em public/<pasta>/<estilo>/<id>.webp). */
export const IDS_MENU = ['painel', 'elenco', 'treinamento', 'calendario', 'ranking', 'ginasio', 'expedicoes', 'loja', 'mochila', 'financas', 'rotom', 'configuracoes', 'comoJogar'] as const
export const IDS_ABAS = ['cura', 'pokebolas', 'batalha', 'bagas', 'tm', 'evolucao', 'adornos'] as const

/**
 * Ícones do HUD (menu e abas) já desenhados em cada estilo de tela. Os que faltam aparecem como emoji, para não misturar
 * estilos na mesma tela. Ao desenhar um novo, ponha a imagem na pasta e o id aqui.
 */
export const ICONES_HUD: Record<EstiloIcone, { menu: readonly string[]; abas: readonly string[] }> = {
  pixel: {
    menu: ['painel', 'elenco', 'treinamento', 'calendario', 'ranking', 'ginasio', 'expedicoes', 'loja', 'mochila', 'financas', 'rotom', 'configuracoes', 'comoJogar'],
    abas: ['cura', 'pokebolas', 'batalha', 'bagas', 'tm', 'evolucao', 'adornos'],
  },
  '2d': {
    menu: ['painel', 'elenco', 'treinamento', 'calendario', 'ranking', 'ginasio', 'expedicoes', 'loja', 'mochila', 'financas', 'rotom', 'configuracoes', 'comoJogar'],
    abas: ['cura', 'pokebolas', 'batalha', 'bagas', 'tm', 'evolucao', 'adornos'],
  },
  '3d': {
    menu: ['painel', 'elenco', 'treinamento', 'calendario', 'ranking', 'ginasio', 'expedicoes', 'loja', 'mochila', 'financas', 'rotom', 'configuracoes', 'comoJogar'],
    abas: ['cura', 'pokebolas', 'batalha', 'bagas', 'tm', 'evolucao', 'adornos'],
  },
  hisui: {
    menu: ['painel', 'elenco', 'treinamento', 'calendario', 'ranking', 'ginasio', 'expedicoes', 'loja', 'mochila', 'financas', 'rotom', 'configuracoes', 'comoJogar'],
    abas: ['cura', 'pokebolas', 'batalha', 'bagas', 'tm', 'evolucao', 'adornos'],
  },
  realista: {
    menu: ['painel', 'elenco', 'treinamento', 'calendario', 'ranking', 'ginasio', 'expedicoes', 'loja', 'mochila', 'financas', 'rotom', 'configuracoes', 'comoJogar'],
    abas: ['cura', 'pokebolas', 'batalha', 'bagas', 'tm', 'evolucao', 'adornos'],
  },
}

export function temIconeHud(estilo: EstiloIcone, pasta: 'menu' | 'abas', id: string): boolean {
  return ICONES_HUD[estilo]?.[pasta].includes(id) ?? false
}
