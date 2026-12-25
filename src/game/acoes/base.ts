import type { CategoriaFinanceira, EstadoJogo, TipoEvento } from '../modelo'
import { novoId } from '../util'

export interface Resultado {
  ok: boolean
  msg: string
}

export const ok = (msg: string): Resultado => ({ ok: true, msg })

export const falha = (msg: string): Resultado => ({ ok: false, msg })

export function enviarMensagem(s: EstadoJogo, de: string, titulo: string, corpo: string, conviteIds?: string[]): void {
  s.mensagens.unshift({ id: novoId('msg'), de, titulo, corpo, data: s.data, lida: false, conviteIds })
}

export function movimentar(s: EstadoJogo, valor: number, descricao: string, categoria: CategoriaFinanceira): void {
  s.jogador.dinheiro += valor
  s.financas.unshift({ id: novoId('fin'), data: s.data, semana: s.semana, descricao, valor, categoria })
}

export function registrarEvento(s: EstadoJogo, titulo: string, tipo: TipoEvento, data = s.data): void {
  s.calendario.push({ id: novoId('ev'), data, titulo, tipo })
}
