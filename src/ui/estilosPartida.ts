import type { EstiloPartida } from '../store/config'

// Estilos do destaque da partida do jogador, inspirados nos placares das ligas do anime. Todos mostram a mesma coisa
// (treinadores, os Pokémon de cada lado e quem já caiu); muda só o desenho. A escolha fica nas Configurações.

export const ESTILOS_PARTIDA: { id: EstiloPartida; nome: string; descricao: string; amostra: string }[] = [
  { id: 'indigo', nome: 'Liga Indigo', descricao: 'Fundo preto, luzes vermelha e verde no alto e uma barra inclinada por Pokémon', amostra: 'linear-gradient(90deg, #dc2626 0 22%, #000 22% 78%, #16a34a 78%)' },
  { id: 'laranja', nome: 'Liga Laranja', descricao: 'Painéis azuis e duas colunas de quadros, creme para quem está de pé', amostra: 'linear-gradient(90deg, #1e3a8a 0 30%, #3b3561 30% 50%, #d6c08a 50% 70%, #1e3a8a 70%)' },
  { id: 'johto', nome: 'Liga Johto', descricao: 'Grade 1–6 com molduras encaixadas e a roda vermelha e verde no alto', amostra: 'linear-gradient(90deg, #c8393f 0 30%, #33353b 30% 70%, #3f9140 70%)' },
  { id: 'hoenn', nome: 'Liga Hoenn', descricao: 'Pista creme com os Pokémon em círculos e o relógio com os pontos', amostra: 'radial-gradient(ellipse at center, #1e3a8a 0 45%, #e8dcb0 46% 60%, #1e3a8a 61%)' },
  { id: 'sinnoh', nome: 'Liga Sinnoh', descricao: 'Anel de placas douradas e asas brancas sobre fundo de fogo', amostra: 'radial-gradient(circle at center, #fde68a, #ea580c 45%, #7c2d12)' },
  { id: 'unova', nome: 'Liga Unova', descricao: 'Cartões altos de luz ciano e feixes de luz no fundo', amostra: 'linear-gradient(90deg, #0c1a3a 0 20%, #22d3ee 20% 23%, #0c1a3a 23% 77%, #22d3ee 77% 80%, #0c1a3a 80%)' },
  { id: 'kalos', nome: 'Liga Kalos', descricao: 'Moldura metálica com o Pokémon em campo no hexágono grande e VS no meio', amostra: 'linear-gradient(115deg, #e0f2fe 0 47%, #f97316 47% 53%, #1d4ed8 53%)' },
  { id: 'alola', nome: 'Liga Alola', descricao: 'Tela dividida ao meio com o treinador e o Pokémon em campo em destaque', amostra: 'linear-gradient(90deg, #f59e0b 0 50%, #6366f1 50%)' },
]
