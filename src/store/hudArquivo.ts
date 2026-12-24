import { hudSeguro, type Hud } from '../data/huds'
import { ESTILOS_ICONE } from '../data/itens'
import { IDS_ABAS, IDS_MENU } from '../data/iconesHud'
import { deDataUrl, guardarImagem, lerImagem, novaChaveImagem, paraDataUrl } from './hudImagens'

/** Formato do arquivo de HUD (para reconhecer o arquivo ao importar). */
const FORMATO = 'jornada-dos-campeoes:hud'
/** Maior imagem aceita (fundo ou ícone), para o arquivo do HUD não ficar enorme. */
export const MAIOR_IMAGEM = 3 * 1024 * 1024

/** Chaves das imagens que o HUD usa (fundo e ícones próprios). */
export function imagensDoHud(h: Hud): string[] {
  return [h.imagemFundo, ...Object.values(h.iconesProprios ?? {})].filter((c): c is string => !!c)
}

/** Baixa o HUD num arquivo .json, com as imagens dentro (para mandar para outra pessoa ou guardar). */
export async function exportarHud(h: Hud): Promise<void> {
  const imagens: Record<string, string> = {}
  for (const chave of imagensDoHud(h)) {
    const img = await lerImagem(chave)
    if (img) imagens[chave] = await paraDataUrl(img)
  }
  const blob = new Blob([JSON.stringify({ formato: FORMATO, versao: 1, hud: h, imagens })], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `hud_${h.nome.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'jornada'}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Lê um arquivo de HUD: confere o formato, aproveita só os valores conhecidos (hudSeguro) e guarda as imagens dele no
 * navegador com chaves novas. Devolve o HUD pronto para salvar (com id novo), ou a mensagem do problema.
 */
export async function importarHud(arquivo: File): Promise<Hud | string> {
  let dados: { formato?: string; hud?: unknown; imagens?: Record<string, unknown> }
  try {
    dados = JSON.parse(await arquivo.text())
  } catch {
    return 'O arquivo não é um HUD do jogo.'
  }
  if (dados?.formato !== FORMATO) return 'O arquivo não é um HUD do jogo.'
  const hud = hudSeguro(dados.hud, ESTILOS_ICONE.map((e) => e.id))
  if (!hud) return 'O arquivo não é um HUD do jogo.'
  const original = dados.hud as Partial<Hud>
  // Só imagens de verdade (data:image/...), com chave nova; os ícones só dos itens do menu e das abas.
  const trazer = async (chave: unknown): Promise<string | undefined> => {
    const texto = typeof chave === 'string' ? dados.imagens?.[chave] : undefined
    if (typeof texto !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,/.test(texto)) return undefined
    const img = await deDataUrl(texto)
    if (img.size > MAIOR_IMAGEM) return undefined
    const nova = novaChaveImagem()
    await guardarImagem(nova, img)
    return nova
  }
  const fundo = await trazer(original.imagemFundo)
  if (fundo) hud.imagemFundo = fundo
  else if (hud.fundo.tipo === 'imagem') hud.fundo.tipo = 'degrade'
  const icones: Record<string, string> = {}
  for (const id of [...IDS_MENU, ...IDS_ABAS]) {
    const c = await trazer(original.iconesProprios?.[id])
    if (c) icones[id] = c
  }
  if (Object.keys(icones).length) hud.iconesProprios = icones
  hud.id = `hud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  return hud
}

/** Guarda uma imagem enviada pelo jogador e devolve a chave dela (erro com a mensagem, se não servir). */
export async function guardarImagemEnviada(arquivo: File): Promise<string> {
  if (!arquivo.type.startsWith('image/')) throw new Error('Escolha uma imagem.')
  if (arquivo.size > MAIOR_IMAGEM) throw new Error('A imagem passa de 3 MB.')
  const chave = novaChaveImagem()
  await guardarImagem(chave, arquivo)
  return chave
}
