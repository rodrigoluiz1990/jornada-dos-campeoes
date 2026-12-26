import type { EstadoJogo } from '../game/modelo'
import type { Cofre } from './cofre'

/**
 * Versão do save guardado no navegador. Ao subir, ele passa por migrarSave (10: imagens do Masters; 11: ranking pelos pontos;
 * 12: perfil dos rivais; 13: equipes dos líderes de ginásio no nível mínimo; 14: titulares selecionados; 15: histórico dos
 * treinadores enxuto; 16: histórico completo no banco do navegador; 17: sem as batalhas contra selvagens no histórico;
 * 18: Mr. Briney e Xerosic com o sprite do Showdown; 19: Uschi e Shulin com a silhueta genérica; 20: personagens do Pokémon
 * Masters que faltavam no ranking; 21: personagens de Hisui na região deles; 22: formas regionais nos elencos dos
 * personagens; 23: treinadores sem lendários e míticos).
 */
export const VERSAO_SAVE = 23

export const textoDoSave = (jogo: EstadoJogo | null): string => JSON.stringify({ state: { jogo }, version: VERSAO_SAVE })

/**
 * O save guarda o endereço das fotos dos treinadores como era onde ele foi feito ("/masters/…" no computador, "./masters/…"
 * no site): passa para o do lugar onde o jogo está aberto. Um save levado de um para o outro ficava com as fotos quebradas.
 */
export const fotosDaqui = (texto: string, base = import.meta.env?.BASE_URL ?? '/'): string =>
  texto.replace(/"(?:\.?\/)(masters|treinadores)\/(?=[\w-]+\.webp")/g, (_, pasta: string) => `"${base}${pasta}/`)

export interface SaveCarregado {
  jogo: EstadoJogo | null
  /** O save que não pôde ser aberto, como está guardado (o jogo avisa e deixa baixar). */
  comProblema: string | null
}

/**
 * Abre o save guardado. O de uma versão antiga é convertido, e antes disso fica uma cópia dele. Se a conversão falhar, nada
 * é apagado: o save continua guardado como estava.
 */
export async function carregarSave(cofre: Cofre): Promise<SaveCarregado> {
  const texto = await cofre.ler('atual')
  if (texto === null) return { jogo: null, comProblema: null }
  try {
    const { state, version } = JSON.parse(fotosDaqui(texto)) as { state?: { jogo?: unknown }; version?: number }
    const jogo = state?.jogo ?? null
    if (jogo === null) return { jogo: null, comProblema: null }
    if (version === VERSAO_SAVE) return { jogo: jogo as EstadoJogo, comProblema: null }
    // Sem espaço para a cópia ou para o convertido, o jogo abre assim mesmo (as próximas gravações avisam).
    await cofre.gravar('copia', texto).catch(() => undefined)
    // A conversão só é baixada quando precisa.
    const { migrarSave } = await import('../game/migracao')
    const convertido = migrarSave(jogo)
    await cofre.gravar('atual', textoDoSave(convertido)).catch(() => undefined)
    return { jogo: convertido, comProblema: null }
  } catch (e) {
    console.error('Não foi possível abrir o save', e)
    return { jogo: null, comProblema: texto }
  }
}

/** Grava com um pequeno atraso, juntando as mudanças seguidas: várias ações em sequência viram uma gravação só. */
export function criarGravador(gravar: (jogo: EstadoJogo | null) => Promise<void>, aoFalhar: () => void, atraso = 300) {
  let pendente: { jogo: EstadoJogo | null } | null = null
  let espera: ReturnType<typeof setTimeout> | undefined
  let fila: Promise<void> = Promise.resolve()

  /** Grava já o que estiver esperando (ao fechar a aba, por exemplo). */
  function descarregar(): Promise<void> {
    clearTimeout(espera)
    espera = undefined
    if (pendente) {
      const { jogo } = pendente
      pendente = null
      // Começa agora mesmo, sem esperar a anterior: o banco faz as gravações na ordem em que foram pedidas.
      const esta = gravar(jogo).catch(aoFalhar)
      fila = Promise.all([fila, esta]).then(() => undefined)
    }
    return fila
  }

  return {
    agendar(jogo: EstadoJogo | null) {
      pendente = { jogo }
      espera ??= setTimeout(() => void descarregar(), atraso)
    },
    descarregar,
  }
}
