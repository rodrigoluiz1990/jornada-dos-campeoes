/**
 * Onde o save fica guardado: um banco IndexedDB do navegador (sem o limite de ~5 MB do localStorage e sem travar a tela ao
 * gravar). Os saves de antes, no localStorage, são trazidos para cá na primeira vez. Sem IndexedDB, o localStorage continua.
 */

export const CHAVE_SAVE = 'jornada-dos-campeoes:save'
const BANCO = 'jornada-dos-campeoes:save'
const TABELA = 'saves'

/** 'atual' = o jogo em andamento; 'copia' = o save como estava antes da última conversão de versão. */
export type Gaveta = 'atual' | 'copia'

export interface Cofre {
  ler: (g: Gaveta) => Promise<string | null>
  /** Resolve quando o texto está guardado de verdade; falha se o navegador recusar. */
  gravar: (g: Gaveta, texto: string) => Promise<void>
  apagar: (g: Gaveta) => Promise<void>
}

const doLocal = (g: Gaveta) => (g === 'atual' ? CHAVE_SAVE : `${CHAVE_SAVE}-copia`)

export const cofreLocal: Cofre = {
  ler: async (g) => localStorage.getItem(doLocal(g)),
  gravar: async (g, texto) => localStorage.setItem(doLocal(g), texto),
  apagar: async (g) => localStorage.removeItem(doLocal(g)),
}

function abrirBanco(): Promise<IDBDatabase> {
  return new Promise((ok, falha) => {
    const req = indexedDB.open(BANCO, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(TABELA)
    req.onsuccess = () => ok(req.result)
    req.onerror = () => falha(req.error)
  })
}

function cofreDoBanco(db: IDBDatabase): Cofre {
  const escrever = (fazer: (t: IDBObjectStore) => void) =>
    new Promise<void>((ok, falha) => {
      const tx = db.transaction(TABELA, 'readwrite')
      fazer(tx.objectStore(TABELA))
      tx.oncomplete = () => ok()
      tx.onerror = tx.onabort = () => falha(tx.error)
      // Fecha já a transação: com a aba sendo fechada não há outra chance de confirmar.
      tx.commit?.()
    })
  const ler = (g: Gaveta) =>
    new Promise<string | null>((ok, falha) => {
      const req = db.transaction(TABELA).objectStore(TABELA).get(g)
      req.onsuccess = () => ok((req.result as string | undefined) ?? null)
      req.onerror = () => falha(req.error)
    })
  return {
    ler,
    gravar: (g, texto) => escrever((t) => t.put(texto, g)),
    apagar: (g) => escrever((t) => t.delete(g)),
  }
}

/** Abre o cofre deste navegador e traz o save que ainda estiver no localStorage (só o apaga de lá depois de guardado aqui). */
export async function abrirCofre(): Promise<Cofre> {
  let cofre: Cofre
  try {
    cofre = cofreDoBanco(await abrirBanco())
  } catch {
    return cofreLocal
  }
  const antigo = localStorage.getItem(CHAVE_SAVE)
  if (antigo !== null) {
    try {
      await cofre.gravar('atual', antigo)
      localStorage.removeItem(CHAVE_SAVE)
    } catch {
      return cofreLocal
    }
  }
  return cofre
}
