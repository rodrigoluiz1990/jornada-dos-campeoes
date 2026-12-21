import { useState } from 'react'
import { adornosDaEspecie, imagemAdorno, type Adorno } from '../data/adornos'
import { especie } from '../data/especies'
import { comprarAdorno, equiparAdorno } from '../game/acoes'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Abas, Botao, Painel, Sprite, Vazio } from '../ui/componentes'
import { useAcao } from '../ui/useAcao'

type Origem = 'todas' | Adorno['origem']

const ROTULO_ORIGEM: Record<Adorno['origem'], { nome: string; classe: string }> = {
  go: { nome: 'Pokémon GO', classe: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  unite: { nome: 'Pokémon UNITE', classe: 'bg-orange-500/15 text-orange-300 border-orange-500/40' },
}

/** Aba de adornos da Loja: escolhe uma espécie do elenco e vê as fantasias (GO) e Holowear (UNITE) dela. */
export default function LojaAdornos() {
  const s = useEstado()
  const acao = useAcao()
  // Espécies do elenco que têm algum adorno, na ordem da equipe.
  const especies = [...new Set(s.equipe.map((p) => p.dex))].filter((dex) => adornosDaEspecie(dex).length > 0)
  const [dex, setDex] = useState<number | null>(null)
  const [origem, setOrigem] = useState<Origem>('todas')
  const atual = dex !== null && especies.includes(dex) ? dex : (especies[0] ?? null)

  if (atual === null) return <Vazio>Nenhum Pokémon do seu elenco tem adornos ainda. Capture ou evolua outras espécies para ver mais.</Vazio>

  const lista = adornosDaEspecie(atual).filter((a) => origem === 'todas' || a.origem === origem)
  const donos = s.equipe.filter((p) => p.dex === atual)

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-3">
        {especies.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDex(d)}
            className={`cursor-pointer flex items-center gap-1.5 pl-1 pr-3 py-1 rounded-xl border-2 text-xs font-extrabold text-forte transition ${
              d === atual ? 'border-rose-500 bg-rose-500/10' : 'border-slate-800 hover:border-slate-600'
            }`}
          >
            <Sprite dex={d} tamanho={30} />
            {especie(d).nome}
            <span className="text-slate-500 font-bold">{adornosDaEspecie(d).length}</span>
          </button>
        ))}
      </div>
      <Abas
        className="mb-4"
        abas={[
          { id: 'todas', rotulo: 'Todos' },
          { id: 'go', rotulo: 'Pokémon GO' },
          { id: 'unite', rotulo: 'Pokémon UNITE' },
        ]}
        atual={origem}
        aoMudar={setOrigem}
      />
      {lista.length === 0 && <Vazio>Nenhum adorno dessa origem para {especie(atual).nome}.</Vazio>}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {lista.map((a) => {
          const tem = s.adornos?.includes(a.id) ?? false
          return (
            <Painel key={a.id}>
              <div className="h-32 rounded-xl bg-slate-900 border border-slate-800 grid place-items-center overflow-hidden">
                <img src={imagemAdorno(a)} alt="" loading="lazy" className="max-h-[92%] max-w-[92%] object-contain" />
              </div>
              <div className="mt-2 text-sm font-extrabold text-forte leading-tight">{a.nome}</div>
              <span className={`inline-block mt-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${ROTULO_ORIGEM[a.origem].classe}`}>{ROTULO_ORIGEM[a.origem].nome}</span>
              <div className="mt-2 pt-2 border-t border-slate-800 space-y-1.5">
                {!tem ? (
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-emerald-400 text-sm">{formatarDinheiro(a.preco)}</b>
                    <Botao variante="primario" disabled={s.jogador.dinheiro < a.preco} onClick={() => acao((e) => comprarAdorno(e, a.id))}>
                      Comprar
                    </Botao>
                  </div>
                ) : (
                  donos.map((p) => (
                    <Botao
                      key={p.uid}
                      variante={p.adorno === a.id ? 'sucesso' : undefined}
                      className="w-full"
                      onClick={() => acao((e) => equiparAdorno(e, p.uid, p.adorno === a.id ? null : a.id))}
                      title={p.adorno === a.id ? 'Clique para tirar' : undefined}
                    >
                      {p.adorno === a.id ? `✓ Em ${p.nome} Nv. ${p.nivel}` : `Usar em ${p.nome} Nv. ${p.nivel}`}
                    </Botao>
                  ))
                )}
              </div>
            </Painel>
          )
        })}
      </div>
    </>
  )
}
