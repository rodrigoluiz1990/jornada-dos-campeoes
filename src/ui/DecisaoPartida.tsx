import { useState } from 'react'
import { itemInfo, ITENS } from '../data/itens'
import { vantagem } from '../game/batalha'
import { ehDeCura } from '../game/lance'
import type { Batalha, Decisao } from '../game/modelo'
import type { Postura } from '../game/tatica'
import { useEstado, useJogo } from '../store/jogo'
import CartaoPokemon from './CartaoPokemon'
import { Avatar, Botao, Modal, Sprite } from './componentes'
import { ItemIcone } from './itens'
import { pokemonNoPasso } from './pokemonNoPasso'
import { SeletorPostura } from './postura'

/**
 * Pausa da partida num nocaute: quem entra em campo (ou se o atual fica), a postura e um item de cura da mochila. Quem
 * está em campo no adversário aparece em cima, e cada Pokémon seu mostra se leva vantagem de tipo contra ele.
 */
export default function DecisaoPartida({ batalha, passo, pausa, decisoes, aoDecidir }: {
  batalha: Batalha
  passo: number
  pausa: { caiu: boolean; item: boolean }
  decisoes: (Decisao | null)[]
  aoDecidir: (d: Decisao | null, semParar: boolean) => void
}) {
  const s = useEstado()
  const ocupado = useJogo((j) => j.ocupado)
  const linha = batalha.linhas[passo]
  const meus = batalha.a.equipe.map((p, i) => pokemonNoPasso(p, linha.a, i, passo))
  const dele = pokemonNoPasso(batalha.b.equipe[linha.b.ativo], linha.b, linha.b.ativo, passo)
  // Sem decidir nada: fica quem está em campo ou, se ele caiu, entra o próximo da ordem.
  const padrao = pausa.caiu ? meus.findIndex((p) => p.hpAtual > 0) : linha.a.ativo
  const posturaAntes = decisoes.findLast((d) => d?.postura)?.postura ?? batalha.a.postura ?? 'equilibrada'
  const [ativo, setAtivo] = useState(padrao)
  const [postura, setPostura] = useState<Postura>(posturaAntes)
  const [item, setItem] = useState<string | null>(null)
  const [em, setEm] = useState<number | null>(null)

  const efeito = item ? itemInfo(item).efeito : null
  const aceita = (i: number) => (efeito?.tipo === 'reviver' ? meus[i].hpAtual === 0 : meus[i].hpAtual > 0 && meus[i].hpAtual < meus[i].stats.hp)
  const usando = item !== null && em !== null
  const curas = pausa.item ? ITENS.filter((i) => (s.mochila[i.id] ?? 0) > 0 && ehDeCura(i.id)) : []
  /** Pode lutar: de pé ou reanimado agora pelo item. */
  const pode = (i: number) => meus[i].hpAtual > 0 || (usando && em === i && efeito?.tipo === 'reviver')

  function escolherItem(id: string | null) {
    setItem(id === item ? null : id)
    setEm(null)
    if (meus[ativo]?.hpAtual === 0) setAtivo(padrao)
  }
  function confirmar(semParar: boolean) {
    const d: Decisao = {
      ...(ativo !== padrao && { ativo }),
      ...(postura !== posturaAntes && { postura }),
      ...(usando && { item: { id: item, em } }),
    }
    aoDecidir(Object.keys(d).length > 0 ? d : null, semParar)
  }

  return (
    <Modal titulo={pausa.caiu ? 'Quem entra em campo?' : 'Manter ou trocar?'} aoFechar={() => aoDecidir(null, false)} largura="max-w-4xl">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar src={batalha.b.avatar} tamanho={40} />
          <div className="cartao-linha flex-1 min-w-0 p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-rose-500/40">
            <CartaoPokemon p={dele} semExp />
          </div>
        </div>

        <div role="radiogroup" aria-label="Pokémon em campo" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {meus.map((p, i) => {
            const v = vantagem(p, dele)
            return (
              <button
                key={i}
                type="button"
                role="radio"
                aria-checked={ativo === i}
                disabled={!pode(i)}
                onClick={() => setAtivo(i)}
                className={`cartao-linha relative text-left cursor-pointer disabled:cursor-default disabled:opacity-40 p-1.5 pr-2 rounded-2xl border transition ${
                  ativo === i ? 'cartao-campo bg-amber-500/10 border-amber-400/70' : 'bg-slate-900/60 border-slate-800 enabled:hover:border-slate-600'
                }`}
              >
                <CartaoPokemon p={p} />
                {v !== 0 && p.hpAtual > 0 && (
                  <span className={`absolute -top-2 right-3 px-1.5 rounded-md border text-[10px] font-black leading-4 bg-slate-900 ${v > 0 ? 'text-emerald-300 border-emerald-500/60' : 'text-rose-300 border-rose-500/60'}`}>
                    {v > 0 ? 'Vantagem' : 'Desvantagem'}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <SeletorPostura atual={postura} aoMudar={setPostura} />
          {curas.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {curas.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={item === i.id}
                  title={`${i.nome}: ${i.descricao}`}
                  onClick={() => escolherItem(i.id)}
                  className={`cursor-pointer relative w-10 h-10 grid place-items-center rounded-xl border transition ${item === i.id ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'}`}
                >
                  <ItemIcone item={i} tamanho={28} />
                  <span className="absolute -bottom-1 -right-1 px-1 rounded bg-slate-950 text-[10px] font-black text-sky-300 leading-4">{s.mochila[i.id]}</span>
                </button>
              ))}
              {item && <span className="mx-1 text-slate-500 font-black">→</span>}
              {item &&
                meus.map((p, i) =>
                  aceita(i) ? (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={em === i}
                      title={`${itemInfo(item).nome} em ${p.nome}`}
                      onClick={() => setEm(i)}
                      className={`cursor-pointer w-10 h-10 grid place-items-center rounded-full border transition ${em === i ? 'border-emerald-400 bg-emerald-500/20' : 'border-slate-700 bg-slate-900/60 hover:border-slate-500'}`}
                    >
                      <Sprite dex={p.dex} shiny={p.shiny} tamanho={32} />
                    </button>
                  ) : null,
                )}
              {item && !meus.some((_, i) => aceita(i)) && <span className="text-xs font-bold text-slate-500">{efeito?.tipo === 'reviver' ? 'Ninguém nocauteado' : 'Ninguém ferido'}</span>}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Botao disabled={ocupado} onClick={() => confirmar(true)} title="Aplica esta decisão e não para mais nesta partida">
            Seguir sem parar
          </Botao>
          <Botao variante="sucesso" disabled={ocupado} onClick={() => confirmar(false)}>
            CONTINUAR ▶
          </Botao>
        </div>
      </div>
    </Modal>
  )
}
