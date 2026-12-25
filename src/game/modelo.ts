import type { StatsBase } from '../data/especies'
import type { Condicao } from '../data/efeitos'
import type { ItemId } from '../data/itens'
import type { Porte } from '../data/regioes'
import type { Tipo } from '../data/tipos'
import type { Postura } from './tatica'

/** Os seis stats dos jogos: HP, Ataque, Defesa, Ataque Especial, Defesa Especial e Velocidade. */
export type Stats = StatsBase

export interface Pokemon {
  uid: string
  dex: number
  nome: string
  tipos: Tipo[]
  nivel: number
  xp: number
  hpAtual: number
  stats: Stats
  /** Item de batalha que o Pokémon segura. */
  item: ItemId | null
  /** Golpes equipados (ids), até o número de espaços do nível; são os usados na batalha. */
  golpes: string[]
  /** Golpes aprendidos por TM (ids); ficam disponíveis para equipar a qualquer momento. */
  tms: string[]
  /** Presente enquanto o Pokémon está no Centro de Treinamento; xp = total ganho neste treino. */
  treino?: { xp: number }
  /** Escolhido para lutar (até MAX_TITULARES); a ordem entre os titulares é a do elenco. */
  titular?: boolean
  /** Cores alternativas (1% de chance no inicial e nas capturas); só muda o visual. */
  shiny?: boolean
  /** Adorno equipado (id em data/adornos); só muda o visual. */
  adorno?: string
  /** Macho, fêmea ou null (sem gênero); ausente em saves antigos (veja generoDe). */
  genero?: 'M' | 'F' | null
  /** Batalhas em que lutou, da mais recente para a mais antiga (até 30); ausente em saves antigos. */
  batalhas?: BatalhaDoPokemon[]
  /** Cansaço das batalhas, de 0 a 100 (game/tatica); ausente = descansado. */
  cansaco?: number
  /** Data e Pokébola da captura (ausentes no inicial, nos chocados e em saves antigos). */
  captura?: { data: string; bola: string }
  /** Veio de uma troca: com quem e quando. */
  trocadoCom?: { nome: string; data: string }
  /** Só na batalha: a forma Mega em que ele se transformou e a linha da narração em que isso aconteceu. */
  mega?: { id: number; nome: string; linha: number }
  /** Só na batalha: a condição dele na linha da narração. */
  cond?: Condicao | null
  /** Só na batalha: evoluiu no meio dela (subiu ao nível de evoluir); antes da `linha` da narração, era a espécie `dexAntes`. */
  evoluiuNaBatalha?: { linha: number; dexAntes: number; nomeAntes: string; tiposAntes: Tipo[]; adornoAntes?: string }
}

/** Pokémon de um treinador controlado pelo jogo; vira um Pokemon completo na hora da batalha. */
export interface PokemonResumo {
  dex: number
  nivel: number
  /** EXP acumulada para o próximo nível (Pokémon dos treinadores; a mesma tabela dos seus). */
  xp?: number
  /** Item segurado (Pokémon dos treinadores, ex.: o Exp. Share). */
  item?: string | null
}

/** Partida oficial de um rival (contra outro rival na rodada da semana ou contra você). */
export interface PartidaRival {
  /** Número da batalha na carreira do treinador (1, 2, 3...): a chave dela no histórico do navegador (store/historico). */
  n?: number
  data: string
  semana: number
  /** Id do adversário; 'jogador' quando foi contra você. */
  adversarioId: string
  venceu: boolean
  rankAntes: number
  rank: number
  /** EXP que cada Pokémon dele ganhou na partida (pelos nocautes), como [espécie, EXP]. Ausente nas partidas antigas. */
  xp?: [number, number][]
  /**
   * Tipo da batalha; ausente = partida oficial (só as oficiais contam nas vitórias e derrotas). Só batalhas entre
   * treinadores: as contra selvagens não ficam no histórico.
   */
  contexto?: 'oficial' | 'ginasio' | 'elite'
}

export interface Rival {
  id: string
  nome: string
  /** Ex.: "Líder de Pewter", "Elite 4 de Kanto", "Treinador". */
  titulo: string
  regiao: string
  rank: number
  pontos: number
  avatar: string
  /**
   * Equipe que ele escolheu do `elenco`: os mais fortes, até o tamanho da classe. É a do modal e a das batalhas dele
   * (a ordem de cada batalha ele escolhe na hora, conforme o adversário).
   */
  equipe: PokemonResumo[]
  /**
   * Todos os Pokémon do treinador, com o nível e a EXP de cada um (sobem pelos nocautes nas batalhas, como os seus).
   * Ausente em saves antigos: é montado da equipe e das espécies na primeira vez.
   */
  elenco?: PokemonResumo[]
  /** Itens guardados (Pokébolas, Exp. Share sem uso), como a sua mochila. */
  mochila?: Record<string, number>
  /** Expedição que ele marcou: a semana, a região e a cidade de cada dia (segunda a sábado). */
  expedicao?: { semana: number; regiao: string; roteiro: string[] } | null
  /** Insígnias que ele conquistou de verdade, vencendo os líderes (as do perfil inicial são estimadas). */
  conquistas?: InsigniaConquistada[]
  /** Elenco do personagem (dex); o primeiro é o parceiro. Cresce com capturas ao longo do jogo; a equipe em campo sai dele. */
  especies: number[]
  /** Dados da ficha, como os do jogador (estimados pela classe; o dinheiro cresce com os prêmios das partidas). */
  idade: number
  cidadeNatal: string
  dinheiro: number
  insignias: number
  ligas: number
  /**
   * Batalhas recentes (as mais recentes no fim): as últimas oficiais e as da semana. O histórico completo fica no banco
   * do navegador (store/historico); ausentes em saves antigos.
   */
  partidas?: PartidaRival[]
  /** Quantas batalhas ele já teve (numera as `partidas`). */
  batalhas?: number
  vitorias?: number
  derrotas?: number
  melhorRank?: number
  nomeado: boolean
}

export interface Jogador {
  nome: string
  idade: number
  cidadeNatal: string
  regiao: string
  avatar: string
  rank: number
  pontos: number
  dinheiro: number
}

export interface Mensagem {
  id: string
  de: string
  titulo: string
  corpo: string
  data: string
  lida: boolean
  /** Convites de desafio do ginásio anexados à mensagem (respondidos no Rotom Phone). */
  conviteIds?: string[]
  /** Proposta de troca anexada à mensagem. */
  trocaId?: string
}

/** Um treinador oferece um Pokémon dele por um seu; os níveis são os da proposta (ou os da troca, quando feita). */
export interface PropostaTroca {
  id: string
  rivalId: string
  /** O seu Pokémon. */
  uid: string
  meu: { dex: number; nivel: number }
  dele: { dex: number; nivel: number }
  semana: number
  /** Ela deixa de valer quando esta semana começa. */
  ateSemana: number
  status: 'pendente' | 'aceita' | 'recusada' | 'expirada'
}

/** Convite de um desafiante para disputar a insígnia do ginásio; pendente enquanto ele está na fila. */
export interface Convite {
  id: string
  desafianteId: string
  nome: string
  avatar: string
  semana: number
  status: 'pendente' | 'aceito' | 'recusado' | 'expirado'
}

/** Pokémon selvagem encontrado numa expedição. */
export interface Encontro {
  dex: number
  nivel: number
  shiny?: boolean
  status: 'livre' | 'capturado' | 'fugiu' | 'derrotado'
}

/** Semana fora explorando uma região: sem desafios de ginásio, com Pokémon para capturar e cidades para visitar. */
export interface Expedicao {
  regiao: string
  semana: number
  encontros: Encontro[]
  /** Dias de viagem já usados (uma cidade por dia, de segunda a sábado: o dia N é N dias depois do domingo da semana). */
  dia: number
  /** Cidade (ou sede da liga) onde o treinador está; null antes da primeira viagem. */
  cidade: string | null
  /** Já disputou a batalha de hoje (ginásio ou Elite 4) nesta visita. */
  batalhou: boolean
  /** Desafio da Elite 4 em andamento na sede da liga: quantos membros já venceu. */
  elite: number | null
  /** Cidades escolhidas para visitar, uma por dia, na ordem (podem se repetir); a primeira é o próximo destino. Ausente em saves antigos. */
  trajeto?: string[]
  /** Usou o Centro Pokémon hoje: o dia acabou (sem batalhas nem capturas até a próxima viagem). */
  diaEncerrado?: boolean
  /** Saiu de casa (depois da partida de domingo), sem roteiro: a tela da viagem abre para escolher a primeira cidade. */
  partiu?: boolean
  /** Cidades já visitadas, com o dia da viagem (para o calendário). Ausente em saves antigos. */
  visitadas?: { dia: number; cidade: string }[]
  /** Nomes dos Pokémon capturados na expedição (para o diário da volta). Ausente em saves antigos. */
  capturas?: string[]
}

/** Insígnia de ginásio oficial conquistada numa expedição. */
export interface InsigniaConquistada {
  /** Id da insígnia (data/insignias.ts). */
  id: string
  regiao: string
  cidade: string
  lider: string
  data: string
}

/** Pokémon como estava na foto do Hall da Fama. */
export interface FotoPokemon {
  dex: number
  nome: string
  nivel: number
  shiny?: boolean
}

/** Registro do Hall da Fama: a equipe que venceu a Elite 4 de uma região. */
export interface RegistroHallDaFama {
  id: string
  regiao: string
  /** Nome do desafio vencido (Elite 4, Copa dos Campeões). */
  titulo: string
  data: string
  semana: number
  treinador: { nome: string; avatar: string; rank: number }
  equipe: FotoPokemon[]
}

export interface ResultadoOficial {
  data: string
  rivalId: string
  venceu: boolean
  wo: boolean
  /** Semana e rank antes/depois da partida (Carreira); ausentes em saves antigos. */
  semana?: number
  rankAntes?: number
  rank?: number
}

export type CategoriaFinanceira = 'treinador' | 'ginasio'

export interface Transacao {
  id: string
  data: string
  semana: number
  descricao: string
  valor: number
  categoria: CategoriaFinanceira
}

export type TipoEvento = 'oficial' | 'ginasio' | 'obra' | 'expedicao' | 'liga'

export interface EventoCalendario {
  id: string
  data: string
  titulo: string
  tipo: TipoEvento
}

// ---------- Ginásio ----------

export type InstalacaoId = 'arena' | 'arquibancada' | 'treino' | 'centroPokemon'

export interface Obra {
  alvo: 'fundacao' | InstalacaoId
  nivelAlvo: number
  semanasTotais: number
  semanasRestantes: number
}

export interface Desafiante {
  id: string
  nome: string
  avatar: string
  insignias: number
  equipe: PokemonResumo[]
  taxa: number
  semanasRestantes: number
}

/** Desafio aceito: o desafiante volta no dia marcado para a batalha. */
export interface DefesaAgendada extends Desafiante {
  data: string
}

export interface RegistroDefesa {
  data: string
  desafiante: string
  insignias: number
  venceu: boolean
  prestigioDelta: number
}

export interface Ginasio {
  licenca: boolean
  /** Preenchido quando o assistente de fundação é concluído (a obra começa nesse momento). */
  fundado: boolean
  nome: string
  cidade: string
  regiao: string
  porte: Porte
  tipo: Tipo
  campo: string
  insigniaNome: string
  insigniaCor: string
  /** Insígnia oficial escolhida (id de data/insignias.ts); null em saves antes delas. */
  insignia: string | null
  instalacoes: Record<InstalacaoId, number>
  obra: Obra | null
  prestigio: number
  defesasVencidas: number
  defesasPerdidas: number
  desafiantes: Desafiante[]
  /** Desafios aceitos, cada um marcado para um dia; ausente em saves antigos. */
  agendados?: DefesaAgendada[]
  historico: RegistroDefesa[]
  /** Mapa do ginásio visto de cima (gerado na fundação). */
  planta: Planta | null
  /** Decorações compradas e guardadas, fora do mapa (id → quantidade). */
  decoracoes: Record<string, number>
}

/** Peça posicionada na planta: uma instalação ('inst:arena') ou uma decoração ('deco:vaso'). */
export interface ObjetoPlanta {
  uid: string
  ref: string
  /** Canto superior esquerdo, em células. */
  x: number
  y: number
  rot: 0 | 90 | 180 | 270
}

export interface Planta {
  largura: number
  altura: number
  /** Piso de cada célula, linha a linha; vazio = piso padrão do campo. */
  piso: string[]
  objetos: ObjetoPlanta[]
}

// ---------- Batalha ----------

export interface EstadoLado {
  ativo: number
  hp: number[]
  /** Só do lado do jogador: nível, EXP e HP máximo de cada Pokémon nesta linha (mudam quando ele sobe de nível no meio da batalha). */
  nivel?: number[]
  xp?: number[]
  hpMax?: number[]
  /** Condição de cada Pokémon (queimado, dormindo...); ausente quando ninguém tem. */
  cond?: (Condicao | null)[]
}

export interface LinhaBatalha {
  texto: string
  destaque?: 'ko' | 'efetivo' | 'fraco' | 'fim' | 'info' | 'xp' | 'resumo'
  a: EstadoLado
  b: EstadoLado
  /** Nesta linha um Pokémon do lado do jogador começa a evoluir: a narração para e mostra a evolução. */
  evolucao?: { i: number; de: number; para: number; nome: string; shiny?: boolean }
  /** Depois desta linha a partida para e o jogador decide: `caiu` = foi um Pokémon dele; `item` = ainda pode usar um. */
  pausa?: { caiu: boolean; item: boolean }
}

/** O que o jogador decidiu numa pausa da partida; o que faltar fica como estava. */
export interface Decisao {
  /** Pokémon que entra em campo (índice na equipe da batalha). */
  ativo?: number
  postura?: Postura
  /** Item de cura da mochila e em quem (índice na equipe da batalha); um por partida. */
  item?: { id: ItemId; em: number }
}

/** Partida com decisões: a semente dos sorteios (a mesma partida se repete igual) e o decidido em cada pausa, na ordem. */
export interface Lance {
  semente: number
  /** Se a partida para nos nocautes para o jogador decidir. */
  parar: boolean
  decisoes: (Decisao | null)[]
}

/** O que aconteceu com um Pokémon do jogador na batalha, na ordem: EXP ganha ou evolução (para repetir na equipe real). */
export type EventoBatalha = { xp: number } | { evolui: number }

export interface LadoBatalha {
  nome: string
  avatar: string
  /** Texto abaixo do nome no placar (ex.: título do rival, insígnias do desafiante). */
  detalhe?: string
  /** Rank antes e depois da partida (partidas oficiais), para mostrar quanto subiu ou desceu. */
  rank?: number
  rankDepois?: number
  /** Como ele luta; ausente = equilibrada. */
  postura?: Postura
  equipe: Pokemon[]
}

/** Uma partida da rodada entre dois rivais, guardada de forma compacta para a tela de partida. */
export interface PartidaRodada {
  a: LadoRodada
  b: LadoRodada
  /** Nocautes em ordem: momento da batalha (0 a 1), lado e posição do Pokémon na equipe. */
  kos: { t: number; lado: 'a' | 'b'; i: number }[]
  vencedor: 'a' | 'b'
  rankDepois: { a: number; b: number }
}

export interface LadoRodada {
  id: string
  nome: string
  avatar: string
  /** Rank antes da partida. */
  rank: number
  /** Espécies da equipe, na ordem de entrada. */
  equipe: number[]
}

export interface Batalha {
  id: string
  contexto: 'oficial' | 'ginasio' | 'liga' | 'selvagem' | 'amistoso'
  titulo: string
  data: string
  a: LadoBatalha
  b: LadoBatalha
  linhas: LinhaBatalha[]
  vencedor: 'a' | 'b'
  resumo: string[]
  /** Outras partidas da rodada (ranks próximos), que andam junto com esta na tela. */
  outras?: PartidaRodada[]
  /** Confronto do Torneio dos Mestres Oito: ao sair, volta para a chave. */
  torneio?: boolean
  /** Partida entre dois rivais, que o jogador só assiste: nenhum dos lados é o dele. */
  assistida?: boolean
  /** Número da rodada (a semana em que foi jogada). */
  rodada?: number
  /** Resultado curto mostrado no placar ao fim (ex.: "+₽ 610", "Prestígio +5"). */
  destaque?: string
}

// ---------- Estado geral ----------

export interface EstadoJogo {
  versao: 10
  /** Identifica o jogo no histórico das batalhas guardado no navegador (store/historico); ausente em saves antigos. */
  idJogo?: string
  jogador: Jogador
  semana: number
  data: string
  /** Os 6 primeiros são os titulares; o resto fica no banco. */
  equipe: Pokemon[]
  mochila: Record<ItemId, number>
  rivais: Rival[]
  /** Convites de desafio do ginásio (histórico; os pendentes são os desafiantes na fila). */
  convites: Convite[]
  /** Rival da partida oficial da semana (obrigatória), ainda não jogada. */
  adversarioSemanaId: string | null
  /** Dias já passados nesta semana (0 = o dia da partida oficial, s.data); ausente em saves antigos. */
  diaSemana?: number
  /** Pokémon por lado na partida oficial da semana (1, 2, 3 ou 6); ausente em saves antigos. */
  formatoSemana?: number
  /** Postura do jogador nas batalhas; ausente = equilibrada. */
  postura?: Postura
  /** Só enquanto uma ação roda (game/lance): os sorteios e as decisões da partida. */
  lance?: Lance
  /** Semana do último amistoso (um por semana). */
  amistosoSemana?: number
  /** Formato da rodada da semana (1x1, 2x2 ou 3x3), sorteado uma vez e o mesmo em todas as partidas dela. */
  formatoRodada?: { semana: number; n: number }
  /** Expedição em andamento (o treinador está fora até a semana virar). */
  expedicao: Expedicao | null
  /** Insígnias dos ginásios oficiais conquistadas, na ordem. */
  insignias: InsigniaConquistada[]
  /** Vitórias sobre a Elite 4, com a foto da equipe campeã. */
  hallDaFama: RegistroHallDaFama[]
  historicoOficial: ResultadoOficial[]
  /** Semana da última rodada do ranking já jogada pelos rivais. */
  rodadaSemana?: number
  calendario: EventoCalendario[]
  mensagens: Mensagem[]
  financas: Transacao[]
  ginasio: Ginasio
  ultimaBatalha: Batalha | null
  /** Evoluções esperando o jogador assistir (e confirmar ou cancelar); ausente em saves antigos. */
  evolucoes?: EvolucaoPendente[]
  /** Expedição marcada para começar na semana seguinte (região); ausente se não houver. */
  expedicaoAgendada?: string | null
  /** Cidades da expedição marcada, uma por dia a partir de segunda (até sábado); ausente em saves antigos. */
  trajetoAgendado?: string[]
  /** Propostas de troca recebidas (as 20 mais recentes); ausente em saves antigos. */
  trocas?: PropostaTroca[]
  /** Ovos gerados no treino, esperando chocar (cada cidade visitada numa expedição conta um passo). */
  ovos?: Ovo[]
  /** Adornos comprados na Loja (ids); ausente em saves antigos. */
  adornos?: string[]
  /** Rank e pontos no fim de cada semana (para a variação no Painel); ausente em saves antigos. */
  historicoSemanal?: { semana: number; rank: number; pontos: number }[]
  /** Torneio dos Mestres Oito (o da última semana do ano); fica guardado o mais recente. */
  mundial?: TorneioMundial | null
  /** Campeões mundiais de cada ano (vencedores do Torneio dos Mestres Oito). */
  campeoesMundiais?: { ano: number; id: string; nome: string; vice: string }[]
}

/** Mata-mata 6x6 dos 8 melhores do ranking na última semana do ano ('jogador' é você). */
export interface TorneioMundial {
  ano: number
  semana: number
  /** Os 8 na ordem da chave: 1x8, 4x5, 2x7, 3x6. */
  chave: string[]
  /** Quem segue vivo, na ordem da chave (cada par é um confronto da fase atual). */
  vivos: string[]
  /** 0 = quartas de final, 1 = semifinal, 2 = final. */
  fase: number
  /** Os confrontos jogados, com os nocautes de cada lado (ausentes nos saves de antes das partidas uma por vez). */
  partidas: { fase: number; a: string; b: string; vencedor: string; placar?: [number, number] }[]
  campeao?: string
}

/** Uma batalha na história de um Pokémon: quando, contra quem, que tipo, o resultado e o que ele fez. */
export interface BatalhaDoPokemon {
  data: string
  adversario: string
  contexto: 'oficial' | 'ginasio' | 'liga' | 'selvagem' | 'amistoso'
  venceu: boolean
  /** Pokémon adversários que ele nocauteou. */
  nocautes: number
  /** Terminou a batalha nocauteado. */
  caiu: boolean
}

/** Ovo: a espécie que vai nascer e quantas cidades ainda faltam visitar para chocar. */
export interface Ovo {
  id: string
  dex: number
  cidades: number
  data: string
}

/** Pokémon prestes a evoluir: por nível (ao subir) ou com a pedra usada (que volta para a mochila se cancelar). */
export interface EvolucaoPendente {
  uid: string
  para: number
  pedra?: ItemId
}

export const MAX_TITULARES = 6
