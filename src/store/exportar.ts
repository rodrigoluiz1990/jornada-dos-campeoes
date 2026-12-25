import type { EstadoJogo } from '../game/modelo'
import { exportarHistorico } from './historico'

/** Baixa um texto como arquivo. */
export function baixarTexto(texto: string, nome: string): void {
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  a.click()
  URL.revokeObjectURL(url)
}

/** Baixa o save em arquivo, com o histórico das batalhas dos treinadores (guardado à parte no navegador). */
export async function exportarSave(s: EstadoJogo): Promise<void> {
  const historico = await exportarHistorico(s.idJogo)
  // O save vai com recuo (legível); o histórico, que é grande, vai compacto.
  const texto = JSON.stringify({ ...s, historico: 0 }, null, 2).replace(/"historico": 0(\s*)}$/, (_, fim: string) => `"historico": ${JSON.stringify(historico)}${fim}}`)
  baixarTexto(texto, `jornada_${(s.jogador?.nome ?? 'jogo').toLowerCase().replace(/\s+/g, '_')}_sem${s.semana}.json`)
}

/** Baixa o save que não pôde ser aberto, no formato do Carregar Jogo Salvo quando dá. */
export function baixarSaveComProblema(texto: string): void {
  let conteudo = texto
  try {
    conteudo = JSON.stringify((JSON.parse(texto) as { state: { jogo: unknown } }).state.jogo, null, 2) ?? texto
  } catch {
    // Nem o texto abre: vai como está.
  }
  baixarTexto(conteudo, 'jornada_save_guardado.json')
}
