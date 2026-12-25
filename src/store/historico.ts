import type { EstadoJogo, PartidaRival, Rival } from '../game/modelo'

/**
 * Histórico completo das batalhas dos treinadores, num banco IndexedDB do navegador. Fica fora do save porque o save
 * precisa caber nos ~5 MB do localStorage e é regravado a cada ação. O save guarda só as batalhas recentes de cada
 * treinador, numeradas; aqui elas entram pelo número (gravar de novo a mesma não duplica) e ficam por mais tempo.
 * Um jogo por navegador: o histórico de outro jogo (de antes de um jogo novo ou de um save importado) é apagado.
 */

const BANCO = 'jornada-dos-campeoes:historico'
const TABELA = 'partidas'
/** Por quantas semanas as batalhas (oficiais, de ginásio e da Elite 4) ficam guardadas. */
const SEMANAS_GUARDADAS = 52

interface Linha {
  jogo: string
  rival: string
  n: number
  semana: number
  p: PartidaRival
}

const disponivel = () => typeof indexedDB !== 'undefined'

let banco: Promise<IDBDatabase> | null = null
function abrir(): Promise<IDBDatabase> {
  banco ??= new Promise((ok, falha) => {
    // Versão 2: sem as batalhas contra selvagens (a tabela da versão 1 é refeita; o save manda as recentes de novo).
    const req = indexedDB.open(BANCO, 2)
    req.onupgradeneeded = () => {
      if (req.result.objectStoreNames.contains(TABELA)) req.result.deleteObjectStore(TABELA)
      const t = req.result.createObjectStore(TABELA, { keyPath: ['jogo', 'rival', 'n'] })
      t.createIndex('poda', ['jogo', 'semana'])
    }
    req.onsuccess = () => ok(req.result)
    req.onerror = () => {
      banco = null
      falha(req.error)
    }
  })
  return banco
}

/** Roda uma transação de gravação e espera ela terminar. */
async function gravar(fazer: (t: IDBObjectStore) => void): Promise<void> {
  const db = await abrir()
  return new Promise((ok, falha) => {
    const tx = db.transaction(TABELA, 'readwrite')
    fazer(tx.objectStore(TABELA))
    tx.oncomplete = () => ok()
    tx.onerror = tx.onabort = () => falha(tx.error)
  })
}

async function lerLinhas(faixa: IDBKeyRange): Promise<Linha[]> {
  const db = await abrir()
  return new Promise((ok, falha) => {
    const req = db.transaction(TABELA).objectStore(TABELA).getAll(faixa)
    req.onsuccess = () => ok(req.result as Linha[])
    req.onerror = () => falha(req.error)
  })
}

/** As linhas de um jogo: [jogo] vem antes de [jogo, rival, n] e [jogo, []] depois (listas vêm depois de textos). */
const doJogo = (jogo: string) => IDBKeyRange.bound([jogo], [jogo, []])
const doRival = (jogo: string, rival: string) => IDBKeyRange.bound([jogo, rival, 0], [jogo, rival, Infinity])

/** As gravações vão em fila: a leitura espera as que estão pendentes. */
let fila: Promise<void> = Promise.resolve()
function enfileirar(f: () => Promise<void>): Promise<void> {
  fila = fila.then(f).catch(() => {})
  return fila
}

let jogoAtual: string | null = null
/** Maior número de batalha já mandado para o banco, por treinador (nesta sessão e neste jogo). */
const enviadas = new Map<string, number>()
let semanaPodada = 0

const linha = (jogo: string, rival: string, p: PartidaRival): Linha => ({ jogo, rival, n: p.n!, semana: p.semana, p })

/** A partida foi recalculada com uma decisão do jogador: as batalhas recentes vão de novo, por cima das que já foram. */
export const reenviarHistorico = () => enviadas.clear()

/** Manda para o banco as batalhas do save que ainda não foram e, uma vez por semana, apaga as que passaram do prazo. */
export function sincronizarHistorico(s: EstadoJogo): void {
  if (!disponivel() || !s.idJogo) return
  const jogo = s.idJogo
  const trocou = jogo !== jogoAtual
  if (trocou) {
    jogoAtual = jogo
    enviadas.clear()
    semanaPodada = 0
  }
  const novas: Linha[] = []
  for (const r of s.rivais) {
    const ja = enviadas.get(r.id) ?? 0
    let maior = ja
    for (const p of r.partidas ?? []) {
      if (p.n == null || p.n <= ja) continue
      novas.push(linha(jogo, r.id, p))
      maior = Math.max(maior, p.n)
    }
    if (maior > ja) enviadas.set(r.id, maior)
  }
  const podar = s.semana !== semanaPodada
  semanaPodada = s.semana
  if (!novas.length && !podar && !trocou) return
  void enfileirar(async () => {
    try {
      await gravar((t) => {
        if (trocou) {
          t.delete(IDBKeyRange.upperBound([jogo], true))
          t.delete(IDBKeyRange.lowerBound([jogo, []], true))
        }
        for (const l of novas) t.put(l)
        if (podar) podarAntigas(t, jogo, s.semana - SEMANAS_GUARDADAS)
      })
    } catch {
      // Não gravou: na próxima mudança manda de novo tudo o que está no save.
      jogoAtual = null
    }
  })
}

function podarAntigas(t: IDBObjectStore, jogo: string, ate: number): void {
  if (ate < 1) return
  const req = t.index('poda').openKeyCursor(IDBKeyRange.bound([jogo, 0], [jogo, ate]))
  req.onsuccess = () => {
    const c = req.result
    if (!c) return
    t.delete(c.primaryKey)
    c.continue()
  }
}

/** Batalhas guardadas do treinador, da mais antiga à mais recente (com as do save, caso alguma não tenha sido gravada). */
export async function lerHistorico(idJogo: string | undefined, r: Rival): Promise<PartidaRival[]> {
  const recentes = r.partidas ?? []
  if (!disponivel() || !idJogo) return recentes
  try {
    await fila
    const porNumero = new Map((await lerLinhas(doRival(idJogo, r.id))).map((l) => [l.n, l.p]))
    for (const p of recentes) if (p.n != null) porNumero.set(p.n, p)
    return [...porNumero.values()].sort((a, b) => a.n! - b.n!)
  } catch {
    return recentes
  }
}

/** Todo o histórico do jogo, por treinador (vai junto no save exportado). */
export async function exportarHistorico(idJogo: string | undefined): Promise<Record<string, PartidaRival[]>> {
  const historico: Record<string, PartidaRival[]> = {}
  if (!disponivel() || !idJogo) return historico
  try {
    await fila
    for (const l of await lerLinhas(doJogo(idJogo))) (historico[l.rival] ??= []).push(l.p)
  } catch {
    // Sem o banco, o save exportado leva só as batalhas recentes.
  }
  return historico
}

/** Troca o histórico do jogo pelo do save importado. */
export function importarHistorico(idJogo: string, historico: Record<string, PartidaRival[]>): Promise<void> {
  if (!disponivel()) return Promise.resolve()
  jogoAtual = null
  return enfileirar(() =>
    gravar((t) => {
      t.delete(doJogo(idJogo))
      for (const [rival, partidas] of Object.entries(historico)) for (const p of partidas) if (p.n != null) t.put(linha(idJogo, rival, p))
    }),
  )
}
