import type { EstiloPartida } from '../store/config'

// Estilos do destaque da partida do jogador, inspirados nos placares das ligas do anime. Todos mostram a mesma coisa
// (treinadores, os 6 Pokémon de cada lado com HP e o placar); muda só o desenho. A escolha fica nas Configurações.

export const ESTILOS_PARTIDA: { id: EstiloPartida; nome: string; descricao: string; amostra: string }[] = [
  { id: 'indigo', nome: 'Liga Indigo', descricao: 'Fundo preto, retratos em molduras vermelha e verde e uma barra diagonal por Pokémon', amostra: 'linear-gradient(90deg, #dc2626 0 22%, #000 22% 78%, #16a34a 78%)' },
  { id: 'laranja', nome: 'Liga Laranja', descricao: 'Duas colunas de quadros sobre fundo azul', amostra: 'linear-gradient(90deg, #1e3a8a 0 30%, #3b3561 30% 50%, #d6c08a 50% 70%, #1e3a8a 70%)' },
  { id: 'johto', nome: 'Liga Johto', descricao: 'Grade 1–6 com molduras inclinadas e placar redondo', amostra: 'linear-gradient(90deg, #10b981 0 30%, #1e293b 30% 70%, #f43f5e 70%)' },
  { id: 'hoenn', nome: 'Liga Hoenn', descricao: 'Pista oval com os Pokémon em volta', amostra: 'radial-gradient(ellipse at center, #1e3a8a 0 45%, #e8dcb0 46% 60%, #1e3a8a 61%)' },
  { id: 'sinnoh', nome: 'Liga Sinnoh', descricao: 'Asas douradas sobre fundo em chamas', amostra: 'radial-gradient(circle at center, #fde68a, #ea580c 45%, #7c2d12)' },
  { id: 'unova', nome: 'Liga Unova', descricao: 'Cartões altos com luzes ciano', amostra: 'linear-gradient(90deg, #0c1a3a 0 20%, #22d3ee 20% 23%, #0c1a3a 23% 77%, #22d3ee 77% 80%, #0c1a3a 80%)' },
  { id: 'kalos', nome: 'Liga Kalos', descricao: 'Hexágonos e VS em diagonal', amostra: 'linear-gradient(115deg, #e0f2fe 0 47%, #f97316 47% 53%, #1d4ed8 53%)' },
  { id: 'alola', nome: 'Liga Alola', descricao: 'Cores vivas com o Pokémon em campo em destaque', amostra: 'linear-gradient(90deg, #f59e0b 0 50%, #6366f1 50%)' },
]
