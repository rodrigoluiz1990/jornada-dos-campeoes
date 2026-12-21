import { especie } from '../data/especies'
import { PORTE_INFO, type Cidade } from '../data/regioes'
import { ANIME, montarEquipe, type PersonagemAnime } from '../data/treinadores'
import { INSIGNIAS, type InsigniaOficial } from '../data/insignias'
import { ligaDaRegiao } from '../data/ligas'
import { efetividade, type Tipo } from '../data/tipos'
import { RANK_LICENCA } from './divisao'
import type { Desafiante, EstadoJogo, Ginasio, InstalacaoId, Pokemon, PokemonResumo } from './modelo'
import { xpParaProximoNivel } from './pokemon'
import { chance, inteiro, limitar, novoId, sortear } from './util'

export const CUSTO_LICENCA = 5000
export const SEMANAS_ESPERA_DESAFIANTE = 2

// ---------- Campos de batalha ----------

export interface Campo {
  id: string
  nome: string
  icone: string
  tipos: Tipo[]
}

export const CAMPOS: Campo[] = [
  { id: 'padrao', nome: 'Campo Padrão', icone: '🏟️', tipos: ['Normal', 'Lutador'] },
  { id: 'vulcanico', nome: 'Campo Vulcânico', icone: '🌋', tipos: ['Fogo', 'Pedra', 'Terra'] },
  { id: 'aquatico', nome: 'Piscina Aquática', icone: '🌊', tipos: ['Água', 'Gelo'] },
  { id: 'floresta', nome: 'Floresta Interna', icone: '🌳', tipos: ['Planta', 'Inseto', 'Veneno'] },
  { id: 'rochoso', nome: 'Pedreira', icone: '⛰️', tipos: ['Pedra', 'Terra', 'Aço'] },
  { id: 'glacial', nome: 'Rinque Glacial', icone: '🧊', tipos: ['Gelo', 'Água'] },
  { id: 'usina', nome: 'Usina Elétrica', icone: '⚡', tipos: ['Elétrico', 'Aço'] },
  { id: 'ceu', nome: 'Plataforma Aérea', icone: '☁️', tipos: ['Voador', 'Dragão'] },
  { id: 'templo', nome: 'Templo Místico', icone: '🔮', tipos: ['Psíquico', 'Fada', 'Fantasma'] },
  { id: 'sombras', nome: 'Arena das Sombras', icone: '🌑', tipos: ['Sombrio', 'Fantasma', 'Veneno'] },
]

export function campo(id: string): Campo {
  return CAMPOS.find((c) => c.id === id) ?? CAMPOS[0]
}

export function camposRecomendados(tipo: Tipo): Campo[] {
  return CAMPOS.filter((c) => c.tipos.includes(tipo))
}

// ---------- Instalações ----------

export interface NivelInstalacao {
  custo: number
  semanas: number
  efeito: string
}

export interface InstalacaoInfo {
  id: InstalacaoId
  nome: string
  icone: string
  descricao: string
  nivelInicial: number
  /** niveis[n] descreve o nível n (o índice 0 vale para "não construído"). */
  niveis: NivelInstalacao[]
}

export const INSTALACOES: InstalacaoInfo[] = [
  {
    id: 'arena',
    nome: 'Arena de Batalha',
    icone: '🏟️',
    descricao: 'Melhora o campo. Pokémon dos tipos do campo causam mais dano nas defesas do ginásio.',
    nivelInicial: 1,
    niveis: [
      { custo: 0, semanas: 0, efeito: '—' },
      { custo: 0, semanas: 0, efeito: '+5% de dano em casa' },
      { custo: 3000, semanas: 2, efeito: '+10% de dano em casa' },
      { custo: 6000, semanas: 3, efeito: '+15% de dano em casa' },
    ],
  },
  {
    id: 'arquibancada',
    nome: 'Arquibancada',
    icone: '🎟️',
    descricao: 'Mais público assistindo. Aumenta a taxa recebida ao aceitar um desafio.',
    nivelInicial: 1,
    niveis: [
      { custo: 0, semanas: 0, efeito: '—' },
      { custo: 0, semanas: 0, efeito: 'Taxa ×1,0' },
      { custo: 2500, semanas: 2, efeito: 'Taxa ×1,4' },
      { custo: 5000, semanas: 3, efeito: 'Taxa ×1,8' },
    ],
  },
  {
    id: 'treino',
    nome: 'Centro de Treinamento',
    icone: '💪',
    descricao: 'Aumenta a EXP por dia dos Pokémon no treino (2 vagas sempre). Os do tipo do ginásio ganham 50% a mais.',
    nivelInicial: 0,
    niveis: [
      { custo: 0, semanas: 0, efeito: 'Não construído' },
      { custo: 2000, semanas: 2, efeito: '+15 XP/dia no treino' },
      { custo: 4000, semanas: 2, efeito: '+25 XP/dia no treino' },
      { custo: 7000, semanas: 3, efeito: '+40 XP/dia no treino' },
    ],
  },
  {
    id: 'centroPokemon',
    nome: 'Centro Pokémon',
    icone: '❤️',
    descricao: 'Recupera o HP dos seus Pokémon mais rápido a cada semana (sem ele, 50%).',
    nivelInicial: 0,
    niveis: [
      { custo: 0, semanas: 0, efeito: 'Recupera 50%/semana' },
      { custo: 3000, semanas: 2, efeito: 'Recupera 75%/semana' },
      { custo: 6000, semanas: 3, efeito: 'Recupera 100%/semana' },
    ],
  },
]

export function instalacaoInfo(id: InstalacaoId): InstalacaoInfo {
  return INSTALACOES.find((i) => i.id === id)!
}

export function nivelMaximo(id: InstalacaoId): number {
  return instalacaoInfo(id).niveis.length - 1
}

const BONUS_ARENA = [1, 1.05, 1.1, 1.15]
const MULT_ARQUIBANCADA = [1, 1, 1.4, 1.8]
/** XP que cada Pokémon em treino ganha por dia, por nível do Centro de Treinamento. */
export const XP_DIA_TREINO = [0, 15, 25, 40]
const RECUPERACAO_CENTRO = [0.5, 0.75, 1]

export function bonusCampo(g: Ginasio, p: Pokemon): number {
  return p.tipos.some((t) => campo(g.campo).tipos.includes(t)) ? BONUS_ARENA[g.instalacoes.arena] : 1
}

// ---------- Centro de Treinamento ----------

/** Vagas do treino: sempre 2 (dá para treinar e, com um casal, gerar ovos). */
export function vagasTreino(_g: Ginasio): number {
  return VAGAS_TREINO_FIXAS
}

const VAGAS_TREINO_FIXAS = 2
/** EXP por dia no treino sem o Centro de Treinamento do ginásio. */
export const XP_DIA_BASE = 6

/** EXP por dia no treino: uma base pequena, mais a do Centro do ginásio (e 50% a mais para o tipo do ginásio). */
export function xpDiarioTreino(g: Ginasio, p: Pokemon): number {
  if (!ginasioAtivo(g) || g.instalacoes.treino === 0) return XP_DIA_BASE
  return Math.round((XP_DIA_BASE + XP_DIA_TREINO[g.instalacoes.treino]) * (p.tipos.includes(g.tipo) ? 1.5 : 1))
}

/** Semanas (arredondadas para cima) até o próximo nível treinando. Como cada nível pede mais XP, o tempo cresce com o nível. */
export function semanasRestantesTreino(g: Ginasio, p: Pokemon): number {
  const porSemana = xpDiarioTreino(g, p) * 7
  if (porSemana <= 0) return Infinity
  return Math.max(1, Math.ceil((xpParaProximoNivel(p.nivel) - p.xp) / porSemana))
}

export function recuperacaoSemanal(g: Ginasio): number {
  return ginasioAtivo(g) ? RECUPERACAO_CENTRO[g.instalacoes.centroPokemon] : RECUPERACAO_CENTRO[0]
}

// ---------- Estado / fases ----------

export function ginasioInicial(): Ginasio {
  return {
    licenca: false,
    fundado: false,
    nome: '',
    cidade: '',
    regiao: '',
    porte: 'media',
    tipo: 'Normal',
    campo: 'padrao',
    insigniaNome: '',
    insigniaCor: '#f59e0b',
    insignia: null,
    instalacoes: { arena: 1, arquibancada: 1, treino: 0, centroPokemon: 0 },
    obra: null,
    prestigio: 0,
    defesasVencidas: 0,
    defesasPerdidas: 0,
    desafiantes: [],
    historico: [],
    planta: null,
    decoracoes: {},
  }
}

export function ginasioAtivo(g: Ginasio): boolean {
  return g.fundado && g.obra?.alvo !== 'fundacao'
}

export function podeComprarLicenca(s: EstadoJogo): { ok: boolean; motivo?: string } {
  if (s.ginasio.licenca) return { ok: false, motivo: 'Você já tem a licença.' }
  if (s.jogador.rank > RANK_LICENCA) return { ok: false, motivo: `Chegue ao rank #${RANK_LICENCA} (Classe Grande).` }
  if (s.jogador.dinheiro < CUSTO_LICENCA) return { ok: false, motivo: 'Dinheiro insuficiente.' }
  return { ok: true }
}

// ---------- Prestígio ----------

export interface FaixaPrestigio {
  nome: string
  min: number
  maxDesafiantes: number
  chanceSemanal: number
  insignias: [number, number]
}

export const FAIXAS_PRESTIGIO: FaixaPrestigio[] = [
  { nome: 'Desconhecido', min: 0, maxDesafiantes: 1, chanceSemanal: 0.6, insignias: [0, 2] },
  { nome: 'Regional', min: 50, maxDesafiantes: 2, chanceSemanal: 0.7, insignias: [1, 4] },
  { nome: 'Renomado', min: 150, maxDesafiantes: 3, chanceSemanal: 0.8, insignias: [3, 6] },
  { nome: 'Lendário', min: 300, maxDesafiantes: 3, chanceSemanal: 0.9, insignias: [5, 8] },
]

export function faixaPrestigio(prestigio: number): FaixaPrestigio {
  return [...FAIXAS_PRESTIGIO].reverse().find((f) => prestigio >= f.min)!
}

export function proximaFaixa(prestigio: number): FaixaPrestigio | null {
  return FAIXAS_PRESTIGIO.find((f) => f.min > prestigio) ?? null
}

export function prestigioPorVitoria(insignias: number): number {
  return 5 + insignias * 2
}

/** Perder para alguém com poucas insígnias pesa mais. */
export function prestigioPorDerrota(insignias: number): number {
  return -Math.max(4, 12 - insignias)
}

// ---------- Desafiantes ----------

/** Tamanho da equipe que um desafiante com essas insígnias traz. */
function tamanhoEquipeDesafiante(insignias: number): number {
  return limitar(2 + Math.floor(insignias / 2), 2, 6)
}

/**
 * Personagem do anime que vem desafiar (quem não está esperando na fila), com elenco do tamanho que as
 * insígnias pedem (sem ninguém assim, os de elenco maior).
 */
function escolherDesafiante(s: EstadoJogo, insignias: number): PersonagemAnime {
  const naFila = new Set(s.ginasio.desafiantes.map((d) => d.nome))
  const livres = ANIME.filter((p) => !naFila.has(p.nome))
  const tamanho = tamanhoEquipeDesafiante(insignias)
  let pool = livres.filter((p) => p.especies.length >= tamanho)
  if (pool.length === 0) {
    const maior = Math.max(...livres.map((p) => p.especies.length))
    pool = livres.filter((p) => p.especies.length === maior)
  }
  // Desafiantes estudam o ginásio: metade das vezes vem alguém que tem Pokémon com vantagem de tipo contra ele.
  const counters = pool.filter((p) => p.especies.some((dex) => especie(dex).tipos.some((t) => efetividade(t, [s.ginasio.tipo]) > 1)))
  return counters.length > 0 && chance(0.5) ? sortear(counters) : sortear(pool)
}

function equipeDesafiante(p: PersonagemAnime, insignias: number): PokemonResumo[] {
  const nivelBase = 8 + insignias * 7
  return montarEquipe(p.especies, tamanhoEquipeDesafiante(insignias)).map((dex) => ({ dex, nivel: limitar(nivelBase + inteiro(-3, 3), 3, 100) }))
}

export function taxaDesafio(g: Ginasio, insignias: number): number {
  const base = 300 + insignias * 150
  return Math.round((base * MULT_ARQUIBANCADA[g.instalacoes.arquibancada] * PORTE_INFO[g.porte].multTaxa) / 10) * 10
}

export function gerarDesafiante(s: EstadoJogo): Desafiante {
  const g = s.ginasio
  const faixa = faixaPrestigio(g.prestigio)
  const insignias = inteiro(...faixa.insignias)
  const p = escolherDesafiante(s, insignias)
  return {
    id: novoId('des'),
    nome: p.nome,
    avatar: p.avatar,
    insignias,
    equipe: equipeDesafiante(p, insignias),
    taxa: taxaDesafio(g, insignias),
    semanasRestantes: SEMANAS_ESPERA_DESAFIANTE,
  }
}

/** Quantos desafiantes novos chegam nesta semana. */
export function sortearChegadas(g: Ginasio): number {
  const faixa = faixaPrestigio(g.prestigio)
  const vagas = faixa.maxDesafiantes - g.desafiantes.length
  const p = limitar(faixa.chanceSemanal + PORTE_INFO[g.porte].bonusChance, 0.2, 0.95)
  let chegadas = 0
  for (let i = 0; i < vagas; i++) if (chance(p)) chegadas += 1
  return chegadas
}

// ---------- Fundação ----------

export interface ConfigFundacao {
  cidade: Cidade
  tipo: Tipo
  campo: string
  nome: string
  insigniaNome: string
  /** Id da insígnia oficial; a cor do ginásio vem dela. */
  insignia: string
}

export function custoFundacao(cidade: Cidade): number {
  return PORTE_INFO[cidade.porte].custo
}

// ---------- Insígnias oficiais ----------

export function insigniaOficial(id: string | null | undefined): InsigniaOficial | null {
  return INSIGNIAS.find((i) => i.id === id) ?? null
}

/** As 8 insígnias da liga da região (Kanto quando a região não tem liga com insígnias, como Alola). */
export function insigniasDaRegiao(regiao: string): InsigniaOficial[] {
  return (ligaDaRegiao(regiao) ?? ligaDaRegiao('Kanto')!).ginasios.map((g) => g.insignia)
}

/** Insígnia de cor mais parecida (para ginásios fundados antes das insígnias oficiais). */
export function insigniaPorCor(cor: string): InsigniaOficial {
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const [r, g, b] = rgb(cor)
  const distancia = (i: InsigniaOficial) => {
    const [r2, g2, b2] = rgb(i.cor)
    return (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2
  }
  return [...INSIGNIAS].sort((x, y) => distancia(x) - distancia(y))[0]
}

export const CORES_INSIGNIA = ['#f59e0b', '#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#ec4899', '#14b8a6', '#94a3b8', '#eab308', '#f97316']
