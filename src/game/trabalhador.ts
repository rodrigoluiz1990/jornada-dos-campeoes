import { rodarAcao } from './lance'
import type { Resultado } from './acoes'
import type { Batalha } from './modelo'
import { ACOES_PESADAS, type Pedido, type Resposta } from './pesadas'

// Web Worker: roda as ações demoradas (a rodada de centenas de treinadores) fora da tela, para ela não travar.
self.onmessage = (e: MessageEvent<Pedido>) => {
  const { acao, estado } = e.data
  let resposta: Resposta
  try {
    const retorno = rodarAcao<Batalha | Resultado>(estado, ACOES_PESADAS[acao])
    resposta = { ok: true, retorno, estado }
  } catch (erro) {
    resposta = { ok: false, erro: erro instanceof Error ? (erro.stack ?? erro.message) : String(erro) }
  }
  self.postMessage(resposta)
}
