import { useState, type ReactNode } from 'react'
import { ADORNOS, imagemAdorno, type Adorno } from '../data/adornos'
import { especie } from '../data/especies'
import { comprarAdorno, equiparAdorno } from '../game/acoes'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Abas, Botao, Painel, Vazio } from '../ui/componentes'
import { ImagemRecortada } from '../ui/caixaVisivel'
import { useAcao } from '../ui/useAcao'

type Origem = 'todas' | Adorno['origem']

const ROTULO_ORIGEM: Record<Adorno['origem'], { nome: string; classe: string }> = {
  go: { nome: 'Pokémon GO', classe: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  unite: { nome: 'Pokémon UNITE', classe: 'bg-orange-500/15 text-orange-300 border-orange-500/40' },
}

/** Quantos cartões aparecem de cada vez (o catálogo tem centenas). */
const POR_PAGINA = 40

/** Sem acentos e em minúsculas, para a busca achar "Flabebe" e "Flabébé". */
const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Aba de adornos da Loja: todos os adornos de todas as espécies, com filtro por origem e busca pelo nome do Pokémon. */
/** `abasPrincipais`: as abas da Loja (Itens / Adornos), na mesma linha dos filtros dos adornos. */
export default function LojaAdornos({ abasPrincipais }: { abasPrincipais?: ReactNode }) {
  const s = useEstado()
  const acao = useAcao()
  const [origem, setOrigem] = useState<Origem>('todas')
  const [busca, setBusca] = useState('')
  const [limite, setLimite] = useState(POR_PAGINA)

  const termo = normalizar(busca.trim())
  const lista = ADORNOS.filter((a) => (origem === 'todas' || a.origem === origem) && (!termo || normalizar(especie(a.dex).nome).includes(termo)))
    // Na ordem da Pokédex (no mesmo Pokémon, os do GO antes dos do UNITE).
    .sort((x, y) => x.dex - y.dex)

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-4">
        {abasPrincipais}
        <div className="ml-auto flex flex-wrap items-center gap-2">
        <Abas
          abas={[
            { id: 'todas', rotulo: 'Todos' },
            { id: 'go', rotulo: 'GO' },
            { id: 'unite', rotulo: 'UNITE' },
          ]}
          atual={origem}
          aoMudar={(o) => {
            setOrigem(o)
            setLimite(POR_PAGINA)
          }}
        />
        <div className="flex items-center gap-2">
          <input
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value)
              setLimite(POR_PAGINA)
            }}
            placeholder={`🔍 Buscar entre ${lista.length} adornos`}
            className="h-[42px] px-3 rounded-2xl bg-slate-900/80 border border-slate-700 text-xs text-forte w-48"
          />
        </div>
        </div>
      </div>

      {lista.length === 0 && <Vazio>Nenhum adorno encontrado.</Vazio>}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {lista.slice(0, limite).map((a) => {
          const tem = s.adornos?.includes(a.id) ?? false
          const donos = s.equipe.filter((p) => p.dex === a.dex)
          return (
            <Painel key={a.id}>
              <div className="h-32 grid place-items-center overflow-hidden">
                <ImagemRecortada src={imagemAdorno(a)} largura={150} altura={120} />
              </div>
              <div className="mt-2 text-[11px] font-bold text-slate-400">{especie(a.dex).nome}</div>
              <div className="text-sm font-extrabold text-forte leading-tight">{a.nome}</div>
              <span className={`inline-block mt-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold ${ROTULO_ORIGEM[a.origem].classe}`}>{ROTULO_ORIGEM[a.origem].nome}</span>
              <div className="mt-2 pt-2 border-t border-slate-800 space-y-1.5">
                {!tem ? (
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-emerald-400 text-sm">{formatarDinheiro(a.preco)}</b>
                    <Botao variante="primario" disabled={s.jogador.dinheiro < a.preco} onClick={() => acao((e) => comprarAdorno(e, a.id))}>
                      Comprar
                    </Botao>
                  </div>
                ) : donos.length === 0 ? (
                  <div className="text-[11px] font-bold text-emerald-400">✓ Comprado • nenhum {especie(a.dex).nome} no elenco</div>
                ) : (
                  donos.map((p) => (
                    <Botao
                      key={p.uid}
                      variante={p.adorno === a.id ? 'sucesso' : undefined}
                      className="w-full"
                      onClick={() => acao((e) => equiparAdorno(e, p.uid, p.adorno === a.id ? null : a.id))}
                      title={p.adorno === a.id ? 'Clique para tirar' : undefined}
                    >
                      {p.adorno === a.id ? `✓ Em ${p.nome} Lv. ${p.nivel}` : `Usar em ${p.nome} Lv. ${p.nivel}`}
                    </Botao>
                  ))
                )}
              </div>
            </Painel>
          )
        })}
      </div>
      {lista.length > limite && (
        <div className="flex justify-center mt-4">
          <Botao onClick={() => setLimite((l) => l + POR_PAGINA)}>Mostrar mais ({lista.length - limite} restantes)</Botao>
        </div>
      )}
    </>
  )
}
