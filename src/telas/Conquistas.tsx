import { RANK_LICENCA } from '../game/divisao'
import type { EstadoJogo } from '../game/modelo'
import { useEstadoFicha } from '../ui/estadoFicha'
import { Painel, TituloTela } from '../ui/componentes'

interface Conquista {
  icone: string
  nome: string
  descricao: string
  obtida: (s: EstadoJogo) => boolean
}

// Lista inicial de conquistas; cresce junto com os outros sistemas (torneios, títulos etc.).
const CONQUISTAS: Conquista[] = [
  { icone: '⚔️', nome: 'Primeira Vitória', descricao: 'Vença uma partida oficial.', obtida: (s) => s.calendario.some((e) => e.titulo.startsWith('Vitória')) },
  { icone: '📈', nome: 'Classe Grande', descricao: `Chegue ao rank #${RANK_LICENCA}.`, obtida: (s) => s.jogador.rank <= RANK_LICENCA },
  { icone: '🌟', nome: 'Classe Ultra', descricao: 'Chegue ao rank #99.', obtida: (s) => s.jogador.rank <= 99 },
  { icone: '👑', nome: 'Mestres Oito', descricao: 'Chegue ao top 8 mundial.', obtida: (s) => s.jogador.rank <= 8 },
  { icone: '🏆', nome: 'Campeão Mundial', descricao: 'Vença o Torneio dos Mestres Oito, na última semana do ano.', obtida: (s) => (s.campeoesMundiais ?? []).some((c) => c.id === 'jogador') },
  { icone: '📜', nome: 'Licenciado', descricao: 'Compre a Licença de Líder.', obtida: (s) => s.ginasio.licenca },
  { icone: '🏛️', nome: 'Líder de Ginásio', descricao: 'Inaugure o seu ginásio.', obtida: (s) => s.ginasio.fundado && s.ginasio.obra?.alvo !== 'fundacao' },
  { icone: '🛡️', nome: 'Primeira Defesa', descricao: 'Vença uma defesa do ginásio.', obtida: (s) => s.ginasio.defesasVencidas >= 1 },
  { icone: '🏰', nome: 'Muralha', descricao: 'Vença 10 defesas do ginásio.', obtida: (s) => s.ginasio.defesasVencidas >= 10 },
  { icone: '✨', nome: 'Ginásio Renomado', descricao: 'Alcance 150 de prestígio.', obtida: (s) => s.ginasio.prestigio >= 150 },
  { icone: '🐉', nome: 'Ginásio Lendário', descricao: 'Alcance 300 de prestígio.', obtida: (s) => s.ginasio.prestigio >= 300 },
  { icone: '📦', nome: 'Equipe Completa', descricao: 'Tenha 6 Pokémon no elenco.', obtida: (s) => s.equipe.length >= 6 },
  { icone: '🎖️', nome: 'Primeira Insígnia', descricao: 'Vença um líder de ginásio oficial.', obtida: (s) => s.insignias.length >= 1 },
  { icone: '🧳', nome: 'Estojo Completo', descricao: 'Tenha as 8 insígnias de uma região.', obtida: (s) => s.insignias.some((a) => s.insignias.filter((i) => i.regiao === a.regiao).length >= 8) },
  { icone: '🏆', nome: 'Hall da Fama', descricao: 'Vença a Elite 4 de uma região.', obtida: (s) => s.hallDaFama.length >= 1 },
  { icone: '🌍', nome: 'Lenda Mundial', descricao: 'Vença a Elite 4 de todas as regiões com liga.', obtida: (s) => new Set(s.hallDaFama.map((h) => h.regiao)).size >= 8 },
]

export default function Conquistas() {
  const s = useEstadoFicha()
  const obtidas = CONQUISTAS.filter((c) => c.obtida(s)).length

  return (
    <>
      <TituloTela titulo="Conquistas" subtitulo={`${obtidas} de ${CONQUISTAS.length} conquistas`} />
      <Painel>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CONQUISTAS.map((c) => {
            const ok = c.obtida(s)
            return (
              <div key={c.nome} className={`p-3 rounded-xl border flex items-center gap-3 ${ok ? 'bg-amber-500/10 border-amber-500/40' : 'cartao-simples bg-slate-900 border-slate-800 opacity-50'}`}>
                <span className={`text-3xl ${ok ? '' : 'grayscale'}`}>{c.icone}</span>
                <div>
                  <div className="font-extrabold text-forte text-sm">{c.nome}</div>
                  <div className="text-xs text-slate-400">{c.descricao}</div>
                </div>
              </div>
            )
          })}
        </div>
      </Painel>
    </>
  )
}
