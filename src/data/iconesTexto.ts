/**
 * Emojis que aparecem nos textos do jogo e o ícone que os representa em cada estilo de tela: os pequenos
 * (public/pequenos/<estilo>/<id>.webp) ou os do menu e das abas, quando o objeto é o mesmo.
 */
type Pasta = 'pequenos' | 'menu' | 'abas'

const PEQUENOS: Record<string, string> = {
  '⚔': 'batalha', '❌': 'nocaute', '🚫': 'impedido', '⬆': 'subir', '🌟': 'evoluiu', '✨': 'shiny', '⭐': 'estrela', '⚠': 'alerta', '🛡': 'defesa', '📺': 'rever', '▶': 'continuar',
  '✉': 'carta', '📩': 'carta-nova', '📍': 'local', '🗺': 'mapa', '🌙': 'lua', '☀': 'sol', '🏥': 'centro', '🚶': 'caminhar', '🥚': 'ovo', '🏗': 'obra', '🚧': 'obra', '🔍': 'lupa', '🚀': 'foguete',
  '📈': 'grafico', '📊': 'resumo', '🎖': 'insignia', '👑': 'coroa', '🥇': 'medalha', '🖼': 'quadro', '📜': 'licenca', '🎟': 'ingresso', '🏰': 'castelo', '🐉': 'lendario', '📦': 'caixa', '🧳': 'mala', '🌍': 'mundo',
  '🏟': 'estadio', '🌋': 'vulcao', '🌊': 'onda', '🌳': 'arvore', '⛰': 'montanha', '🧊': 'gelo', '⚡': 'raio', '☁': 'nuvem', '🔮': 'orbe', '🌑': 'eclipse', '❤': 'cura', '💪': 'forca',
  '💾': 'salvar', '✏': 'editar', '🖱': 'selecionar', '↶': 'desfazer', '🌿': 'decoracao', '🪴': 'decoracao', '🧱': 'pisos', '🪣': 'balde', '🖌': 'pincel',
  '🔒': 'cadeado', '✅': 'certo', '⬜': 'vazio', '🎨': 'paleta', '✋': 'cancelar', '🧰': 'ferramentas', '✕': 'fechar', '✖': 'fechar',
}
/** Os ids dos símbolos pequenos, sem repetir. */
export const ICONES_PEQUENOS = [...new Set(Object.values(PEQUENOS))]
const MENU: Record<string, string> = {
  '🏠': 'painel', '📋': 'elenco', '🏋': 'treinamento', '📅': 'calendario', '🏆': 'ranking', '🏛': 'ginasio', '🧭': 'expedicoes', '🏪': 'loja', '🎒': 'mochila', '💰': 'financas', '📱': 'rotom', '⚙': 'configuracoes', '📖': 'comoJogar',
}
const ABAS: Record<string, string> = { '🧪': 'cura', '🔴': 'pokebolas', '🎗': 'batalha', '🍓': 'bagas', '💿': 'tm', '💎': 'evolucao', '🎀': 'adornos' }

const ICONES = new Map<string, { pasta: Pasta; id: string }>(
  ([['pequenos', PEQUENOS], ['menu', MENU], ['abas', ABAS]] as const).flatMap(([pasta, m]) => Object.entries(m).map(([emoji, id]) => [emoji, { pasta, id }] as const)),
)
const EMOJI = new RegExp(`(${[...ICONES.keys()].join('|')})\\uFE0F?`, 'u')

/** O texto partido nos emojis: os pedaços de texto e os ícones, na ordem; `null` se não tem nenhum. */
export function partirEmojis(texto: string): (string | { pasta: Pasta; id: string })[] | null {
  if (!EMOJI.test(texto)) return null
  return texto.split(EMOJI).map((p, i) => (i % 2 ? ICONES.get(p)! : p)).filter((p) => p !== '')
}
