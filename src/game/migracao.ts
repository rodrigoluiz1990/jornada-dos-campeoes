import { compactarHistorico } from './rodada'
import { especie } from '../data/especies'
import { golpeExiste } from '../data/golpes'
import { itemExiste, mochilaVazia, tmDoGolpe } from '../data/itens'
import { avatarJogador, avatarUrl } from '../data/avatares'
import { MASTERS, MASTERS_JOGADOR } from '../data/masters'
import { PERSONAGENS } from '../data/personagens'
import { SEM_RETRATO } from '../data/rostos'
import { ANIME, avatarDoRival, SPRITE_SHOWDOWN_ANIME, equipeGerada, especiesCurado, forca, gerarRivais, nivelMinimoDe, idAnime, perfilRival, pontosParaRank, posicoesPorForca, rivalCurado, rivalDoAnime } from '../data/treinadores'
import { marcarPartidaSemanal } from './acoes'
import { refazerEquipe } from './elencoRival'
import { MAX_TITULARES, type EstadoJogo } from './modelo'
import { calcularStats, preencherGolpes, xpParaProximoNivel } from './pokemon'
import { garantirPlanta } from './planta'
import { numerarRanking } from './rodada'
import { novoId } from './util'

// Saves antigos não seguem o modelo atual, por isso as funções abaixo usam `any`.

/** v1 → v2: 6 stats dos jogos, mochila nova e ranking com os personagens (rivais gerados de novo). */
function v1paraV2(s: any): void {
  for (const p of s.equipe) {
    const fracao = p.stats.hp > 0 ? p.hpAtual / p.stats.hp : 1
    p.stats = calcularStats(p.dex, p.nivel)
    p.hpAtual = Math.round(p.stats.hp * fracao)
  }
  s.rivais = gerarRivais()
  s.calendario = s.calendario.filter((e: any) => !(e.tipo === 'oficial' && e.titulo.startsWith('WCS vs')))
  s.adversarioSemanaId = null
  s.ultimaBatalha = null
  s.versao = 2
}

/** v2 → v3: convites semanais, itens de batalha, TMs e histórico de partidas; doces saíram da loja. */
function v2paraV3(s: any): void {
  for (const p of s.equipe) {
    p.item ??= null
    p.tms ??= []
  }
  const mochila = mochilaVazia()
  for (const [id, qtd] of Object.entries(s.mochila ?? {})) if (itemExiste(id)) mochila[id] = qtd as number
  s.mochila = mochila
  s.historicoOficial = []
  s.convites = []
  // Uma partida já marcada continua valendo; senão é marcada a da semana.
  if (!s.adversarioSemanaId) marcarPartidaSemanal(s)
  s.versao = 3
}

/** TMs da v3 (um por tipo) → golpe real equivalente. */
const TM_V3: Record<string, string> = {
  tmGolpeCorpo: 'bodyslam', tmLancaChamas: 'flamethrower', tmCachoeira: 'waterfall', tmBombaDeEnergia: 'energyball',
  tmRelampago: 'thunderbolt', tmRaioDeGelo: 'icebeam', tmGolpeFechado: 'closecombat', tmBombaDeLodo: 'sludgebomb',
  tmTerremoto: 'earthquake', tmLaminaDeAr: 'airslash', tmPsiquico: 'psychic', tmTesouraX: 'xscissor',
  tmDeslizeDePedras: 'rockslide', tmBolaSombria: 'shadowball', tmPulsoDoDragao: 'dragonpulse', tmTriturar: 'crunch',
  tmCabecaDeFerro: 'ironhead', tmBrilhoMagico: 'dazzlinggleam',
}

/** v3 → v4: golpes reais com espaços por nível, TMs reais e treino por XP diário. */
function v3paraV4(s: any): void {
  for (const p of s.equipe) {
    p.tms = (p.tms ?? []).map((id: string) => TM_V3[id]).filter((id: string | undefined) => id && golpeExiste(id))
    p.golpes = []
    preencherGolpes(p)
    if (p.treino) {
      // O progresso do nível em treino vira XP.
      p.xp += Math.floor((p.treino.progresso ?? 0) * xpParaProximoNivel(p.nivel))
      p.treino = { xp: 0 }
    }
  }
  const mochila = mochilaVazia()
  for (const [id, qtd] of Object.entries(s.mochila ?? {})) {
    if (!qtd) continue
    const novo = TM_V3[id] ? tmDoGolpe(TM_V3[id]) : id
    if (itemExiste(novo)) mochila[novo] = (mochila[novo] ?? 0) + (qtd as number)
  }
  s.mochila = mochila
  // A batalha guardada usa o formato antigo dos Pokémon.
  s.ultimaBatalha = null
  s.versao = 4
}

const normalizar = (t: string) => t.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '')
const CURADO_POR_ID = new Map(PERSONAGENS.map((p) => [p.id, p]))
const CURADO_POR_NOME = new Map(PERSONAGENS.map((p) => [normalizar(p.nome), p]))
const ANIME_POR_ID = new Map(ANIME.map((p) => [p.id, p]))
/** Personagens do anime que, nos dados novos, entraram num curado de mesmo nome. */
const ALIAS_CURADOS: Record<string, string> = { 'Gary Oak': 't_gary', 'Steven Stone': 't_steven', 'Tracey Sketchit': 't_tracey', 'Chloe Cerise': 't_chloe' }

/**
 * Id atual de um rival de save antigo. Os curados mantêm o id. Os do anime perderam a região ou o episódio
 * no nome ("Alex (Paldea)" virou "Alex"), e os que têm o nome de um curado foram juntados a ele.
 */
function idAtual(r: any): string | null {
  if (CURADO_POR_ID.has(r.id)) return r.id
  if (!String(r.id).startsWith('t_an_')) return null
  const nome = String(r.nome).replace(/\s*\(.*\)$/, '')
  const curado = ALIAS_CURADOS[nome] ?? CURADO_POR_NOME.get(normalizar(nome))?.id
  if (curado) return curado
  const id = idAnime(nome)
  return ANIME_POR_ID.has(id) ? id : null
}

/** Rival montado com os dados atuais (elenco, avatar e título), no rank e com os pontos do save. */
function rivalAtual(id: string, rank: number, pontos?: number): any {
  const curado = CURADO_POR_ID.get(id)
  const r = curado ? rivalCurado(curado, rank) : rivalDoAnime(ANIME_POR_ID.get(id)!, rank)
  if (pontos !== undefined) r.pontos = pontos
  return r
}

/** Adversário da semana, convites e histórico de confrontos passam de um id para outro. */
function trocarId(s: any, antigo: string, novo: string): void {
  if (antigo === novo) return
  if (s.adversarioSemanaId === antigo) s.adversarioSemanaId = novo
  for (const c of s.convites ?? []) if (c.rivalId === antigo) c.rivalId = novo
  for (const h of s.historicoOficial ?? []) if (h.rivalId === antigo) h.rivalId = novo
}

/**
 * v4/v5/v6 → v7: um personagem por nome (homônimos juntados, curados com os Pokémon do anime), sem nomes
 * genéricos, e ranking contínuo (#1 até o último, sem buracos). A ordem do ranking do save é mantida.
 */
function paraV7(s: any): void {
  const usados = new Set<string>()
  const rivais: any[] = []
  const vagos: any[] = []
  for (const r of [...s.rivais].sort((a: any, b: any) => a.rank - b.rank)) {
    const id = idAtual(r)
    if (id && !usados.has(id)) {
      usados.add(id)
      rivais.push(rivalAtual(id, r.rank, r.pontos))
      trocarId(s, r.id, id)
    } else {
      // Nome genérico, nome sorteado (saves v4) ou homônimo já juntado: o lugar vai para quem falta.
      vagos.push(r)
    }
  }
  const faltam = [...PERSONAGENS.filter((p) => !usados.has(p.id)).map((p) => ({ id: p.id, especies: especiesCurado(p) })), ...ANIME.filter((p) => !usados.has(p.id))]
    .sort((a, b) => forca(b.especies) - forca(a.especies))
  vagos.forEach((r, i) => {
    const p = faltam[i]
    if (!p) return
    rivais.push(rivalAtual(p.id, r.rank, r.pontos))
    trocarId(s, r.id, p.id)
  })
  // Quem ainda falta entra abaixo da Classe Ultra, espalhado por força na escala do save.
  const resto = faltam.slice(vagos.length)
  const fundo = Math.max(s.jogador.rank, ...s.rivais.map((r: any) => r.rank))
  const posicoes = posicoesPorForca(resto as any, 100, fundo)
  for (const p of resto) rivais.push(rivalAtual(p.id, posicoes.get(p.id)!))
  s.rivais = rivais
  numerarRanking(s, true)
  // Convites e histórico de quem saiu do ranking sem substituto (não deveria acontecer) são descartados.
  const ids = new Set(s.rivais.map((r: any) => r.id))
  s.convites = (s.convites ?? []).filter((c: any) => ids.has(c.rivalId))
  s.historicoOficial = (s.historicoOficial ?? []).filter((h: any) => ids.has(h.rivalId))
  if (s.adversarioSemanaId && !ids.has(s.adversarioSemanaId)) s.adversarioSemanaId = null
  // A partida guardada mostra ranks da escala antiga.
  s.ultimaBatalha = null
  s.versao = 7
}

/** v7 → v8: partida oficial obrigatória, convites só de desafiantes do ginásio e expedições. */
function v7paraV8(s: any): void {
  // O convite pendente da semana vira a partida marcada (se a partida da semana ainda não foi jogada).
  const pendente = (s.convites ?? []).find((c: any) => c.status === 'pendente' && c.rivalId)
  const jaJogou = (s.historicoOficial ?? []).some((h: any) => h.data === s.data)
  if (!s.adversarioSemanaId && pendente && !jaJogou) {
    s.adversarioSemanaId = pendente.rivalId
    const rival = s.rivais.find((r: any) => r.id === pendente.rivalId)
    if (rival) s.calendario.push({ id: novoId('ev'), data: s.data, titulo: `WCS vs ${rival.nome}`, tipo: 'oficial' })
  }
  s.convites = (s.ginasio?.desafiantes ?? []).map((d: any) => ({
    id: novoId('conv'), desafianteId: d.id, nome: d.nome, avatar: d.avatar, semana: s.semana, status: 'pendente',
  }))
  for (const m of s.mensagens ?? []) delete m.conviteIds
  s.expedicao = null
  s.versao = 8
}

/** v8 → v9: cidades na expedição, insígnias dos ginásios oficiais e Hall da Fama. */
function v8paraV9(s: any): void {
  if (s.expedicao) Object.assign(s.expedicao, { dia: 0, cidade: null, batalhou: false, elite: null })
  s.insignias = []
  s.hallDaFama = []
  s.versao = 9
}

/**
 * v9 → v10: o ranking passa a ser a ordem dos pontos. Os pontos de todos são refeitos pela posição atual,
 * para ninguém mudar de lugar ao abrir o save.
 */
function v9paraV10(s: any): void {
  for (const r of s.rivais) r.pontos = pontosParaRank(r.rank)
  s.jogador.pontos = pontosParaRank(s.jogador.rank)
  s.versao = 10
}

/**
 * Imagens do Pokémon Masters EX (sem mudar a versão): rivais e desafiantes que as têm passam a usar o ícone delas (e
 * os do anime com sprite do Showdown escolhido, o sprite), e o jogador troca o sprite do Showdown pelo ícone do mesmo
 * personagem (também na foto do Hall da Fama).
 */
function atualizarAvatares(s: any): void {
  const doJogador = new Map(Object.keys(MASTERS_JOGADOR).map((id) => [avatarUrl(id), avatarJogador(id)]))
  const trocar = (avatar: string) => doJogador.get(avatar) ?? avatar
  s.jogador.avatar = trocar(s.jogador.avatar)
  for (const h of s.hallDaFama ?? []) h.treinador.avatar = trocar(h.treinador.avatar)
  const escolhido = (id: string) => MASTERS[id] || SPRITE_SHOWDOWN_ANIME[id] || SEM_RETRATO.has(id)
  for (const r of s.rivais ?? []) if (escolhido(r.id)) r.avatar = avatarDoRival(r.id, r.nome)
  for (const d of s.ginasio?.desafiantes ?? []) if (escolhido(d.id)) d.avatar = avatarDoRival(d.id, d.nome)
}

/**
 * Personagens que entraram no jogo depois (sem mudar a versão): os curados que o save ainda não tem entram no ranking
 * logo abaixo de quem tem mais pontos que eles (pontos da posição inicial de cada um), sem insígnias.
 */
function garantirPersonagens(s: any): void {
  const ids = new Set((s.rivais ?? []).map((r: any) => r.id))
  const faltam = PERSONAGENS.filter((p) => !ids.has(p.id))
  if (faltam.length === 0) return
  for (const p of faltam) {
    const r: any = { ...rivalCurado(p, p.rank), insignias: 0 }
    const acima = s.rivais.filter((x: any) => x.pontos > r.pontos).length + (s.jogador.pontos > r.pontos ? 1 : 0)
    r.rank = acima + 0.5
    s.rivais.push(r)
  }
  numerarRanking(s)
}

/** Personagens que mudaram de região ou título (os de Hisui saíram de Sinnoh): a cidade natal vai junto. */
function sincronizarPersonagens(s: any): void {
  const porId = new Map(PERSONAGENS.map((p) => [p.id, p]))
  for (const r of s.rivais ?? []) {
    const p = porId.get(r.id)
    if (!p || (r.regiao === p.regiao && r.titulo === p.titulo)) continue
    const mudouRegiao = r.regiao !== p.regiao
    r.regiao = p.regiao
    r.titulo = p.titulo
    if (mudouRegiao && r.cidadeNatal) r.cidadeNatal = perfilRival(r).cidadeNatal
  }
}

/**
 * Formas regionais: os Pokémon do elenco do personagem que têm forma na região dele passam a ser a forma (o Ninetales do
 * Kukui vira o de Alola). Só as espécies do elenco escolhido para o personagem; as capturas dele ficam como estão.
 */
function trocarPorFormasRegionais(s: any): void {
  const elencos = new Map<string, number[]>([...PERSONAGENS.map((p) => [p.id, especiesCurado(p)] as const), ...ANIME.map((a) => [a.id, a.especies] as const)])
  for (const r of s.rivais ?? []) {
    const troca = new Map((elencos.get(r.id) ?? []).filter((d) => especie(d).regional).map((d) => [especie(d).nacional, d]))
    if (troca.size === 0) continue
    const forma = (dex: number) => troca.get(dex) ?? dex
    r.especies = [...new Set((r.especies ?? []).map(forma))]
    for (const p of [...(r.equipe ?? []), ...(r.elenco ?? [])]) p.dex = forma(p.dex)
  }
}

/** Por enquanto os treinadores não usam lendários nem míticos: saem do elenco e da equipe, e ele escolhe a equipe de novo. */
function removerLendarios(s: any): void {
  const elencos = new Map<string, number[]>([...PERSONAGENS.map((p) => [p.id, especiesCurado(p)] as const), ...ANIME.map((a) => [a.id, a.especies] as const)])
  const comum = (dex: number) => !especie(dex).lendario
  for (const r of s.rivais ?? []) {
    const tinha = [...(r.especies ?? []), ...(r.equipe ?? []).map((p: any) => p.dex), ...(r.elenco ?? []).map((p: any) => p.dex)]
    if (tinha.every(comum)) continue
    r.especies = (r.especies ?? []).filter(comum)
    if (r.especies.length === 0) r.especies = elencos.get(r.id) ?? []
    r.equipe = (r.equipe ?? []).filter((p: any) => comum(p.dex))
    if (r.elenco) r.elenco = r.elenco.filter((p: any) => comum(p.dex))
    // Sem ninguém no elenco, ele é montado de novo pelas espécies (elencoDe).
    if (r.elenco?.length === 0) delete r.elenco
    refazerEquipe(r)
  }
}

/** Dados da ficha dos rivais (sem mudar a versão): idade, cidade natal, dinheiro, insígnias e ligas. */
function garantirPerfilRivais(s: any): void {
  for (const r of s.rivais ?? []) if (r.idade == null) Object.assign(r, perfilRival(r))
}

/** Líderes de ginásio com a equipe abaixo do nível mínimo deles (saves de antes do piso): refaz a equipe. */
function ajustarLideres(s: any): void {
  for (const r of s.rivais ?? []) {
    const minimo = nivelMinimoDe(r.titulo ?? '')
    if (minimo > 0 && (r.equipe ?? []).some((p: any) => p.nivel < minimo - 3)) r.equipe = equipeGerada(r.rank, r.especies, minimo)
  }
}

/** Saves de antes da seleção de titulares: os que lutavam (os 6 primeiros fora do treino) ficam selecionados. */
function garantirTitulares(s: any): void {
  const equipe: any[] = s.equipe ?? []
  if (equipe.some((p) => p.titular !== undefined)) return
  equipe.filter((p) => !p.treino).slice(0, MAX_TITULARES).forEach((p) => (p.titular = true))
}

/** Atualiza um save de versão antiga para o formato atual. */
export function migrarSave(dados: unknown): EstadoJogo {
  const s = dados as any
  if (!s || typeof s !== 'object' || !s.jogador) throw new Error('Save inválido.')
  if (![1, 2, 3, 4, 5, 6, 7, 8, 9, 10].includes(s.versao)) throw new Error(`Versão de save desconhecida: ${s.versao}`)
  if (s.versao === 1) v1paraV2(s)
  if (s.versao === 2) v2paraV3(s)
  if (s.versao === 3) v3paraV4(s)
  if (s.versao >= 4 && s.versao <= 6) paraV7(s)
  if (s.versao === 7) v7paraV8(s)
  if (s.versao === 8) v8paraV9(s)
  if (s.versao === 9) v9paraV10(s)
  // Campos novos sem mudar a versão: planta do ginásio e depósito de decorações; imagens do Masters; personagens novos.
  garantirPlanta(s.ginasio)
  atualizarAvatares(s)
  garantirPersonagens(s)
  sincronizarPersonagens(s)
  trocarPorFormasRegionais(s)
  removerLendarios(s)
  garantirPerfilRivais(s)
  ajustarLideres(s)
  garantirTitulares(s)
  // Histórico dos treinadores no formato curto e numerado (o completo fica no banco do navegador: store/historico).
  for (const r of s.rivais ?? []) compactarHistorico(r)
  s.idJogo ??= novoId('jogo')
  return s as EstadoJogo
}
