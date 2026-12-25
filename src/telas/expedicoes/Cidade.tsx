import { useState } from 'react'
import { createPortal } from 'react-dom'
import { itensDaLojaDaCidade, type ItemInfo } from '../../data/itens'
import { ginasioDaCidade, ligaDaRegiao } from '../../data/ligas'
import { especiesDaCidade, titulares } from '../../game/acoes'
import { DIAS_EXPEDICAO, eliteLiberada, escolherCidade } from '../../game/liga'
import { formatarDinheiro } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Insignia, Modal, Sprite, Vazio } from '../../ui/componentes'
import { ContadorMochila, ItemIcone } from '../../ui/itens'
import IconePredio from '../../ui/IconePredio'
import ModalCompra from '../../ui/ModalCompra'
import { useAcao } from '../../ui/useAcao'
import { BotaoCentro } from './EquipeDaExpedicao'
import { DesafioGinasio, DesafioElite } from './Desafios'

/** O que dá para fazer na cidade (Centro Pokémon, ginásio ou Elite 4) e os Pokémon que vivem nela; Escolher põe no trajeto. */
export function ModalCidade({ cidade, aoFechar }: { cidade: string; aoFechar: () => void }) {
  const s = useEstado()
  const acao = useAcao()
  const exp = s.expedicao!
  const liga = ligaDaRegiao(exp.regiao)
  const g = ginasioDaCidade(exp.regiao, cidade)
  const sede = liga?.sede === cidade
  const fechada = sede && !eliteLiberada(s, liga!)
  const vezes = (exp.trajeto ?? []).filter((c) => c === cidade).length
  const aqui = exp.cidade === cidade
  const semDias = exp.dia + (exp.trajeto ?? []).length >= DIAS_EXPEDICAO
  return (
    <Modal titulo={sede ? `🏆 ${cidade}` : cidade} aoFechar={aoFechar} largura="max-w-lg">
      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-2 text-slate-300">
          <IconePredio predio="centro" tamanho={30} className="-my-1" /> Centro Pokémon: recupera a equipe de graça, uma vez por dia (depois dele, o dia acaba).
        </div>
        <div className="text-slate-300">
          <div className="flex items-center gap-2">
            <IconePredio predio="mart" tamanho={30} className="-my-1" /> Loja:
          </div>
          <div className="flex flex-wrap gap-1 mt-1">
            {itensDaLojaDaCidade(exp.regiao, cidade).map((i) => (
              <span key={i.id} title={`${i.nome} • ${formatarDinheiro(i.preco)}`}>
                <ItemIcone item={i} tamanho={28} />
              </span>
            ))}
          </div>
        </div>
        {g && (
          <div className="flex items-center gap-2 text-slate-300">
            <Insignia id={g.insignia.id} tamanho={28} titulo={g.insignia.nome} />
            <span>
              Ginásio de {g.lider}: batalha pela {g.insignia.nome}
              {s.insignias.some((i) => i.id === g.insignia.id) && <span className="text-emerald-400 font-bold"> (conquistada)</span>}.
            </span>
          </div>
        )}
        {sede && (
          <div className="text-slate-300">
            {liga!.nomeElite} de {exp.regiao}: {fechada ? 'só recebe quem tem as 8 insígnias da região.' : 'quatro batalhas seguidas pelo troféu.'}
          </div>
        )}
        <div>
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">Pokémon que vivem aqui</div>
          <div className="flex flex-wrap gap-1">
            {especiesDaCidade(exp.regiao, cidade).map((e) => (
              <span key={e.dex} title={e.nome}>
                <Sprite dex={e.dex} tamanho={40} />
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
          {aqui && <span className="mr-auto text-xs font-bold text-emerald-400">📍 Você está aqui</span>}
          {vezes > 0 && <span className="text-xs font-bold text-sky-300">No trajeto {vezes === 1 ? '1 vez' : `${vezes} vezes`}</span>}
          <Botao onClick={aoFechar}>Voltar</Botao>
          <Botao
            variante="sucesso"
            disabled={fechada || semDias}
            title={semDias ? 'O trajeto já ocupa todos os dias até sábado' : undefined}
            onClick={() => {
              acao((e) => escolherCidade(e, cidade))
              aoFechar()
            }}
          >
            {vezes > 0 || aqui ? 'Pôr em mais um dia' : 'Escolher'}
          </Botao>
        </div>
      </div>
    </Modal>
  )
}

export function LocalAtual() {
  const s = useEstado()
  const [loja, setLoja] = useState(false)
  const exp = s.expedicao!
  if (!exp.cidade) return <Vazio>Escolha ao lado a primeira cidade da viagem.</Vazio>
  const liga = ligaDaRegiao(exp.regiao)
  const g = ginasioDaCidade(exp.regiao, exp.cidade)
  const equipe = titulares(s)
  const hp = equipe.reduce((t, p) => t + p.hpAtual, 0)
  const hpMax = equipe.reduce((t, p) => t + p.stats.hp, 0)
  const noDesafio = exp.elite !== null && exp.elite > 0

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
        <IconePredio predio="centro" tamanho={44} className="shrink-0" />
        <div className="flex-1 min-w-40">
          <div className="font-extrabold text-forte text-sm">Centro Pokémon</div>
          <div className="text-[11px] text-slate-400">
            HP da equipe: {Math.round((hp / Math.max(1, hpMax)) * 100)}%{noDesafio && ' • fechado durante o desafio da liga'}
            {' '}• uma vez por dia, encerra o dia
          </div>
        </div>
        <BotaoCentro rotulo="Recuperar Pokémons" />
      </div>
      <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800">
        <IconePredio predio="mart" tamanho={44} className="shrink-0" />
        <div className="flex-1 min-w-40">
          <div className="font-extrabold text-forte text-sm">Loja de {exp.cidade}</div>
          <div className="text-[11px] text-slate-400">{itensDaLojaDaCidade(exp.regiao, exp.cidade).length} itens, alguns só desta cidade</div>
        </div>
        <Botao onClick={() => setLoja(true)}>Abrir loja</Botao>
      </div>
      {/* No corpo da página: dentro do painel o modal ficaria preso a ele. */}
      {loja && createPortal(<LojaDaCidade regiao={exp.regiao} cidade={exp.cidade} aoFechar={() => setLoja(false)} />, document.body)}
      {liga && exp.cidade === liga.sede ? (
        <DesafioElite liga={liga} />
      ) : g ? (
        <DesafioGinasio g={g} />
      ) : (
        <p className="text-xs text-slate-400">{exp.cidade} não tem ginásio oficial.</p>
      )}
    </div>
  )
}

/**
 * Loja da cidade, no desenho da Loja principal: só o ícone de cada item num círculo, com o preço embaixo; o clique abre o
 * mesmo modal de compra (com a quantidade). A mochila e o dinheiro são os mesmos da Loja principal.
 */
function LojaDaCidade({ regiao, cidade, aoFechar }: { regiao: string; cidade: string; aoFechar: () => void }) {
  const s = useEstado()
  const [aberto, setAberto] = useState<ItemInfo | null>(null)
  return (
    <Modal titulo={`Loja de ${cidade}`} aoFechar={aoFechar} largura="max-w-2xl">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <IconePredio predio="mart" tamanho={48} />
        <span className="text-sm text-slate-300">
          Saldo: <b className="text-emerald-400">{formatarDinheiro(s.jogador.dinheiro)}</b>
        </span>
        <span className="ml-auto">
          <ContadorMochila mochila={s.mochila} />
        </span>
      </div>
      <div className="painel rounded-2xl p-4 flex flex-wrap gap-x-6 gap-y-4">
        {itensDaLojaDaCidade(regiao, cidade).map((i) => (
          <button key={i.id} type="button" onClick={() => setAberto(i)} title={i.nome} className="cursor-pointer group flex flex-col items-center gap-1">
            <span className="circulo-item w-16 h-16 rounded-full grid place-items-center bg-slate-900 border border-slate-700 group-hover:border-amber-200 group-hover:shadow-[0_0_12px_-2px_rgba(253,230,138,0.6)] transition">
              <ItemIcone item={i} tamanho={46} />
            </span>
            <span className="min-w-16 px-2 rounded-md bg-slate-950/70 text-[11px] font-black text-emerald-300 tabular-nums text-center">{formatarDinheiro(i.preco)}</span>
          </button>
        ))}
      </div>
      {aberto && createPortal(<ModalCompra item={aberto} aoFechar={() => setAberto(null)} />, document.body)}
    </Modal>
  )
}
