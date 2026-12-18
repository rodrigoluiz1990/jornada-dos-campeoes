import { useState } from 'react'
import { ginasioAtivo } from '../../game/ginasio'
import { useEstado } from '../../store/jogo'
import { Abas, Insignia, TituloTela } from '../../ui/componentes'
import Desafiantes from './Desafiantes'
import EmObra from './EmObra'
import Fundacao from './Fundacao'
import Historico from './Historico'
import Instalacoes from './Instalacoes'
import Licenca from './Licenca'
import Planta from './Planta'
import VisaoGeral from './VisaoGeral'

const ABAS = [
  { id: 'geral', rotulo: '🏛️ Visão Geral', tela: VisaoGeral },
  { id: 'planta', rotulo: '🗺️ Planta', tela: Planta },
  { id: 'instalacoes', rotulo: '🏗️ Instalações', tela: Instalacoes },
  { id: 'desafiantes', rotulo: '⚔️ Desafiantes', tela: Desafiantes },
  { id: 'historico', rotulo: '📜 Histórico', tela: Historico },
] as const

type AbaId = (typeof ABAS)[number]['id']

export default function Ginasio() {
  const s = useEstado()
  const g = s.ginasio
  const [aba, setAba] = useState<AbaId>('geral')

  if (!g.licenca) return <Licenca />
  if (!g.fundado) return <Fundacao />
  if (!ginasioAtivo(g)) return <EmObra />

  const Tela = ABAS.find((a) => a.id === aba)!.tela
  return (
    <>
      <TituloTela
        titulo={g.nome}
        subtitulo={`${g.cidade} (${g.regiao}) • Ginásio do tipo ${g.tipo}`}
        acoes={
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Insignia id={g.insignia} cor={g.insigniaCor} tamanho={32} /> {g.insigniaNome}
          </div>
        }
      />
      <Abas
        className="mb-4"
        abas={ABAS.map((a) => ({ id: a.id, rotulo: a.id === 'desafiantes' && g.desafiantes.length > 0 ? `${a.rotulo} (${g.desafiantes.length})` : a.rotulo }))}
        atual={aba}
        aoMudar={setAba}
      />
      <Tela />
    </>
  )
}
