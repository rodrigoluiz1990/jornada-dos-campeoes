import { useEffect, useState } from 'react'

/**
 * Imagens dos HUDs do jogador (fundo da tela e ícones do menu e das abas), num banco IndexedDB do navegador: ficam
 * fora das configurações porque podem ser grandes. Cada imagem tem uma chave, que o HUD guarda.
 */

const BANCO = 'jornada-dos-campeoes:hud'
const TABELA = 'imagens'

let banco: Promise<IDBDatabase> | null = null
function abrir(): Promise<IDBDatabase> {
  banco ??= new Promise((ok, falha) => {
    const req = indexedDB.open(BANCO, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(TABELA)
    req.onsuccess = () => ok(req.result)
    req.onerror = () => {
      banco = null
      falha(req.error)
    }
  })
  return banco
}

export const novaChaveImagem = () => `img_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

export async function guardarImagem(chave: string, imagem: Blob): Promise<void> {
  const db = await abrir()
  await new Promise<void>((ok, falha) => {
    const tx = db.transaction(TABELA, 'readwrite')
    tx.objectStore(TABELA).put(imagem, chave)
    tx.oncomplete = () => ok()
    tx.onerror = tx.onabort = () => falha(tx.error)
  })
  urls.delete(chave)
}

export async function lerImagem(chave: string): Promise<Blob | null> {
  const db = await abrir()
  return new Promise((ok, falha) => {
    const req = db.transaction(TABELA).objectStore(TABELA).get(chave)
    req.onsuccess = () => ok((req.result as Blob | undefined) ?? null)
    req.onerror = () => falha(req.error)
  })
}

export async function apagarImagens(chaves: string[]): Promise<void> {
  if (chaves.length === 0) return
  const db = await abrir()
  await new Promise<void>((ok, falha) => {
    const tx = db.transaction(TABELA, 'readwrite')
    for (const c of chaves) tx.objectStore(TABELA).delete(c)
    tx.oncomplete = () => ok()
    tx.onerror = tx.onabort = () => falha(tx.error)
  })
  for (const c of chaves) urls.delete(c)
}

/** Endereços já abertos (blob:), um por chave, para não abrir a mesma imagem de novo a cada desenho. */
const urls = new Map<string, Promise<string | null>>()

export function urlDaImagem(chave: string): Promise<string | null> {
  let u = urls.get(chave)
  if (!u) {
    u = lerImagem(chave).then((b) => (b ? URL.createObjectURL(b) : null)).catch(() => null)
    urls.set(chave, u)
  }
  return u
}

/** Endereço da imagem guardada (null enquanto carrega, se não existir ou sem chave). */
export function useImagemHud(chave: string | undefined): string | null {
  const [pronta, setPronta] = useState<{ chave: string; url: string | null } | null>(null)
  useEffect(() => {
    let vivo = true
    if (chave) void urlDaImagem(chave).then((url) => vivo && setPronta({ chave, url }))
    return () => {
      vivo = false
    }
  }, [chave])
  return pronta && pronta.chave === chave ? pronta.url : null
}

/** A imagem como texto (data:), para ir dentro do arquivo exportado. */
export function paraDataUrl(imagem: Blob): Promise<string> {
  return new Promise((ok, falha) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = () => falha(r.error)
    r.readAsDataURL(imagem)
  })
}

/** De volta de texto (data:) para imagem, ao importar. */
export async function deDataUrl(texto: string): Promise<Blob> {
  return (await fetch(texto)).blob()
}
