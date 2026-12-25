let fonte: () => number = Math.random

/** O sorteio do jogo (0 a 1): o do navegador ou, dentro de `comSemente`, uma sequência que se repete. */
export const sorteio = (): number => fonte()

/** Roda `f` com os sorteios numa sequência que só depende da semente (mulberry32); depois volta à de antes. */
export function comSemente<T>(semente: number, f: () => T): T {
  const antes = fonte
  let a = semente | 0
  fonte = () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  try {
    return f()
  } finally {
    fonte = antes
  }
}

export function aleatorio(min: number, max: number): number {
  return min + sorteio() * (max - min)
}

export function inteiro(min: number, max: number): number {
  return Math.floor(aleatorio(min, max + 1))
}

export function sortear<T>(lista: readonly T[]): T {
  return lista[Math.floor(sorteio() * lista.length)]
}

/** Sorteia um item com chance proporcional ao peso. */
export function sortearPonderado<T>(lista: readonly T[], peso: (x: T) => number): T {
  const total = lista.reduce((t, x) => t + peso(x), 0)
  let r = sorteio() * total
  for (const x of lista) if ((r -= peso(x)) < 0) return x
  return lista[lista.length - 1]
}

/** Cópia da lista em ordem aleatória (Fisher-Yates). */
export function embaralhar<T>(lista: readonly T[]): T[] {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function chance(p: number): boolean {
  return sorteio() < p
}

export function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

let contador = 0
export function novoId(prefixo: string): string {
  contador += 1
  return `${prefixo}_${Date.now().toString(36)}_${contador}`
}

// Datas são guardadas como 'AAAA-MM-DD' para o save ser legível.
export function somarDias(data: string, dias: number): string {
  const d = new Date(`${data}T12:00:00`)
  d.setDate(d.getDate() + dias)
  return d.toISOString().slice(0, 10)
}

export function formatarData(data: string): string {
  const [a, m, d] = data.split('-')
  return `${d}/${m}/${a}`
}

export function formatarDinheiro(valor: number): string {
  return `₽ ${valor.toLocaleString('pt-BR')}`
}
