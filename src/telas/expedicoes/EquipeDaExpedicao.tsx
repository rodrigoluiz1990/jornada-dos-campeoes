import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { moverNaEquipe, titulares } from '../../game/acoes'
import { DIAS_EXPEDICAO, NOMES_DIAS, usarCentroPokemon } from '../../game/liga'
import { useEstado } from '../../store/jogo'
import { Botao, Modal, Painel } from '../../ui/componentes'
import CartaoPokemon from '../../ui/CartaoPokemon'
import { useGradeCartoes } from '../../ui/useGradeCartoes'
import FichaPokemon from '../../ui/FichaPokemon'
import { useAcao } from '../../ui/useAcao'

/** Botão do Centro Pokémon: uma vez por dia, e depois dele o dia acaba (pede confirmação). */
export function BotaoCentro({ rotulo, className }: { rotulo: ReactNode; className?: string }) {
  const s = useEstado()
  const acao = useAcao()
  const [confirmar, setConfirmar] = useState(false)
  const exp = s.expedicao!
  const noDesafio = exp.elite !== null && exp.elite > 0
  // O Centro cura todo o elenco: os feridos fora dos titulares também liberam o botão.
  const hpCheio = s.equipe.every((p) => p.hpAtual >= p.stats.hp)
  const motivo = !exp.cidade
    ? 'Chegue a uma cidade para usar o Centro Pokémon'
    : exp.diaEncerrado
      ? 'Já usado hoje: o dia acabou'
      : noDesafio
        ? 'Fechado durante o desafio da liga'
        : hpCheio
          ? 'A equipe já está com o HP cheio'
          : null
  return (
    <>
      <Botao className={className} disabled={motivo !== null} title={motivo ?? 'Recupera o HP da equipe, de graça; depois dele o dia acaba'} onClick={() => setConfirmar(true)}>
        {rotulo}
        {/* Com o HP cheio, o motivo fica à vista, não só no título. */}
        {!exp.diaEncerrado && hpCheio && <span className="ml-1.5 text-[10px] font-bold opacity-80">• HP cheio</span>}
      </Botao>
      {confirmar &&
        createPortal(
          <Modal titulo="🏥 Centro Pokémon" aoFechar={() => setConfirmar(false)} largura="max-w-md">
            <p className="text-sm text-slate-300">
              A Enfermeira Joy recupera toda a equipe, mas a equipe descansa e o dia acaba: sem batalhas nem capturas até seguir viagem
              {exp.dia < DIAS_EXPEDICAO ? ` (${NOMES_DIAS[exp.dia + 1]})` : ''}.
            </p>
            <div className="flex justify-end gap-2 mt-4">
              <Botao onClick={() => setConfirmar(false)}>Agora não</Botao>
              <Botao
                variante="sucesso"
                onClick={() => {
                  acao(usarCentroPokemon)
                  setConfirmar(false)
                }}
              >
                Recuperar Pokémons
              </Botao>
            </div>
          </Modal>,
          document.body,
        )}
    </>
  )
}

/**
 * Os Pokémon que foram na expedição (os titulares), no cartão da pré-partida: as setas em volta da posição mudam a ordem
 * (nas batalhas entram os primeiros com HP); o toque no cartão abre a ficha.
 */
export function EquipeDaExpedicao() {
  const s = useEstado()
  const acao = useAcao()
  const [aberto, setAberto] = useState<string | null>(null)
  const equipe = titulares(s)
  const grade = useGradeCartoes()
  return (
    <Painel titulo={`Equipe da expedição (${equipe.length})`}>
      <div className={grade}>
        {equipe.map((p, i) => (
          <div key={p.uid} className="flex items-center gap-2 cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 transition">
            <div className="w-5 shrink-0 flex flex-col items-center">
              <button type="button" disabled={i === 0} onClick={() => acao((e) => moverNaEquipe(e, p.uid, -1))} title="Subir" className="cursor-pointer text-[10px] leading-none text-slate-400 hover:text-forte disabled:opacity-25 disabled:cursor-default">
                ▲
              </button>
              <span className="text-xs font-black text-slate-500 leading-5">{i + 1}</span>
              <button type="button" disabled={i === equipe.length - 1} onClick={() => acao((e) => moverNaEquipe(e, p.uid, 1))} title="Descer" className="cursor-pointer text-[10px] leading-none text-slate-400 hover:text-forte disabled:opacity-25 disabled:cursor-default">
                ▼
              </button>
            </div>
            <div role="button" tabIndex={0} onClick={() => setAberto(p.uid)} title="Ver a ficha" className="cursor-pointer flex-1 min-w-0 text-left">
              <CartaoPokemon p={p} equipavel />
            </div>
          </div>
        ))}
      </div>
      {aberto && createPortal(<FichaPokemon uid={aberto} aoFechar={() => setAberto(null)} />, document.body)}
    </Painel>
  )
}
