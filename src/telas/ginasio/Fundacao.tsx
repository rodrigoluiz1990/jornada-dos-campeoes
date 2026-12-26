import { useState, type ReactNode } from 'react'
import { CIDADES, PORTE_INFO, REGIOES_ATUAIS, type Cidade } from '../../data/regioes'
import { TIPO_COR, TIPOS, type Tipo } from '../../data/tipos'
import { fundarGinasio } from '../../game/acoes'
import { INSIGNIAS } from '../../data/insignias'
import { campo, CAMPOS, camposRecomendados, custoFundacao, insigniaOficial } from '../../game/ginasio'
import { formatarDinheiro } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Insignia, Painel, TipoIcone, TipoTag, TituloTela } from '../../ui/componentes'
import { useAcao } from '../../ui/useAcao'

const ETAPAS = ['Cidade', 'Tipo', 'Campo', 'Identidade', 'Confirmação']
const campoClasse = 'w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte focus:outline-none focus:border-rose-500'

export default function Fundacao() {
  const s = useEstado()
  const acao = useAcao()
  const [etapa, setEtapa] = useState(0)
  const [regiao, setRegiao] = useState(s.jogador.regiao)
  const [cidade, setCidade] = useState<Cidade | null>(null)
  const [tipo, setTipo] = useState<Tipo | null>(null)
  const [campoId, setCampoId] = useState<string | null>(null)
  const [nome, setNome] = useState('')
  const [insigniaNome, setInsigniaNome] = useState('')
  const [insignia, setInsignia] = useState<string | null>(null)

  const podeAvancar = [cidade !== null, tipo !== null, campoId !== null, nome.trim() !== '' && insigniaNome.trim() !== '' && insignia !== null, true][etapa]

  function escolherTipo(t: Tipo) {
    setTipo(t)
    setCampoId(camposRecomendados(t)[0]?.id ?? 'padrao')
  }

  function avancar() {
    // Sugere nomes ao entrar na etapa de identidade, sem sobrescrever o que o jogador digitou.
    if (etapa === 2 && cidade && tipo) {
      if (!nome) setNome(`Ginásio de ${cidade.nome}`)
      if (!insigniaNome) setInsigniaNome(`Insígnia ${tipo}`)
      // Começa com a primeira insígnia oficial do tipo do ginásio.
      if (!insignia) setInsignia((INSIGNIAS.find((i) => i.tipo === tipo) ?? INSIGNIAS[0]).id)
    }
    setEtapa(etapa + 1)
  }

  function fundar() {
    if (!cidade || !tipo || !campoId || !insignia) return
    acao((e) => fundarGinasio(e, { cidade, tipo, campo: campoId, nome, insigniaNome, insignia }))
  }

  return (
    <>
      <TituloTela titulo="Fundar Ginásio" subtitulo={`Saldo: ${formatarDinheiro(s.jogador.dinheiro)}`} />

      <ol className="flex flex-wrap gap-1.5 mb-4">
        {ETAPAS.map((nomeEtapa, i) => (
          <li
            key={nomeEtapa}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border ${
              i === etapa ? 'bg-rose-600/25 border-rose-500/50 text-forte' : i < etapa ? 'bg-emerald-600/15 border-emerald-500/30 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-500'
            }`}
          >
            {i + 1}. {nomeEtapa}
          </li>
        ))}
      </ol>

      {etapa === 0 && (
        <Painel
          titulo="Escolha a cidade"
          acoes={
            <select value={regiao} onChange={(e) => setRegiao(e.target.value)} className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-forte">
              {REGIOES_ATUAIS.map((r) => <option key={r}>{r}</option>)}
            </select>
          }
        >
          <p className="text-xs text-slate-400 mb-3">
            Cidades maiores custam mais e demoram mais para construir, mas pagam taxas maiores e atraem desafiantes com mais frequência.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {CIDADES.filter((c) => c.regiao === regiao).map((c) => {
              const info = PORTE_INFO[c.porte]
              const sel = cidade?.nome === c.nome
              return (
                <button
                  key={c.nome}
                  type="button"
                  onClick={() => setCidade(c)}
                  className={`p-3 rounded-xl border text-left transition ${sel ? 'escolhido bg-rose-500/15 border-rose-500' : 'bg-slate-900 border-slate-800 hover:border-slate-600'}`}
                >
                  <div className="font-extrabold text-forte text-sm">{c.nome}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Porte {info.rotulo} • {formatarDinheiro(info.custo)} • {info.semanas} semanas
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Taxas ×{info.multTaxa.toLocaleString('pt-BR')} • Desafiantes {info.bonusChance > 0 ? '+' : info.bonusChance < 0 ? '−' : '='}
                  </div>
                </button>
              )
            })}
          </div>
        </Painel>
      )}

      {etapa === 1 && (
        <Painel titulo="Escolha o tipo do ginásio">
          <p className="text-xs text-slate-400 mb-3">
            Pokémon do tipo do ginásio treinam 50% mais rápido no Centro de Treinamento. Os desafiantes estudam o seu tipo e trazem Pokémon com vantagem contra ele.
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {TIPOS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => escolherTipo(t)}
                className={`p-3 rounded-xl border-2 text-center transition ${tipo === t ? 'border-white' : 'border-transparent hover:border-slate-500'}`}
                style={{ backgroundColor: `${TIPO_COR[t]}40` }}
              >
                <TipoIcone tipo={t} tamanho={30} className="mx-auto" />
                <div className="text-xs font-extrabold text-forte mt-1">{t}</div>
              </button>
            ))}
          </div>
        </Painel>
      )}

      {etapa === 2 && tipo && (
        <Painel titulo="Escolha o campo de batalha">
          <p className="text-xs text-slate-400 mb-3">
            Nas defesas do ginásio, Pokémon dos tipos do campo causam mais dano (+5% no início; melhora com a Arena). Recomendados para {tipo} estão marcados com ⭐.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {CAMPOS.map((c) => {
              const recomendado = c.tipos.includes(tipo)
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCampoId(c.id)}
                  className={`p-3 rounded-xl border text-left transition ${campoId === c.id ? 'escolhido bg-rose-500/15 border-rose-500' : 'bg-slate-900 border-slate-800 hover:border-slate-600'}`}
                >
                  <div className="font-extrabold text-forte text-sm">
                    {c.icone} {c.nome} {recomendado && '⭐'}
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1.5">{c.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
                </button>
              )
            })}
          </div>
        </Painel>
      )}

      {etapa === 3 && (
        <Painel titulo="Identidade do ginásio">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="sm:col-span-2 space-y-3">
              <label className="block">
                <span className="block text-xs font-bold text-slate-300 mb-1">Nome do ginásio</span>
                <input className={campoClasse} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-slate-300 mb-1">Nome da insígnia</span>
                <input className={campoClasse} value={insigniaNome} onChange={(e) => setInsigniaNome(e.target.value)} maxLength={30} />
              </label>
              <div>
                <span className="block text-xs font-bold text-slate-300 mb-1">Desenho da insígnia</span>
                <GaleriaInsignias tipo={tipo} escolhida={insignia} aoEscolher={setInsignia} />
              </div>
            </div>
            <div className="cartao-simples flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-slate-900 border border-slate-800 self-start">
              <Insignia id={insignia} tamanho={88} />
              <div className="text-sm font-extrabold text-forte text-center">{insigniaNome || 'Insígnia'}</div>
              {insignia && <div className="text-[10px] text-slate-500 text-center">Inspirada na {insigniaOficial(insignia)?.nome}</div>}
              <div className="text-[11px] text-slate-400 text-center">{nome || 'Ginásio'}</div>
            </div>
          </div>
        </Painel>
      )}

      {etapa === 4 && cidade && tipo && campoId && (
        <Painel titulo="Confirmar fundação">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <dl className="space-y-2">
              <Linha rotulo="Ginásio" valor={nome} />
              <Linha rotulo="Cidade" valor={`${cidade.nome} (${cidade.regiao}) — porte ${PORTE_INFO[cidade.porte].rotulo}`} />
              <Linha rotulo="Tipo" valor={<TipoTag tipo={tipo} />} />
              <Linha rotulo="Campo" valor={`${campo(campoId).icone} ${campo(campoId).nome}`} />
              <Linha rotulo="Insígnia" valor={<span className="flex items-center gap-2"><Insignia id={insignia} tamanho={22} /> {insigniaNome}</span>} />
            </dl>
            <div className="cartao-simples p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <Linha rotulo="Custo da obra" valor={<span className="text-rose-300 font-black">{formatarDinheiro(custoFundacao(cidade))}</span>} />
              <Linha rotulo="Duração" valor={`${PORTE_INFO[cidade.porte].semanas} semanas`} />
              <Linha rotulo="Saldo após a obra" valor={formatarDinheiro(s.jogador.dinheiro - custoFundacao(cidade))} />
              {s.jogador.dinheiro < custoFundacao(cidade) && <p className="text-xs text-rose-400 font-bold">Dinheiro insuficiente. Vença mais partidas ou escolha uma cidade menor.</p>}
              <Botao variante="primario" className="w-full py-3 text-sm mt-2" disabled={s.jogador.dinheiro < custoFundacao(cidade)} onClick={fundar}>
                🏗️ Iniciar obra
              </Botao>
            </div>
          </div>
        </Painel>
      )}

      <div className="flex justify-between mt-4">
        <Botao disabled={etapa === 0} onClick={() => setEtapa(etapa - 1)}>← Anterior</Botao>
        {etapa < ETAPAS.length - 1 && (
          <Botao variante="primario" disabled={!podeAvancar} onClick={avancar}>
            Próximo →
          </Botao>
        )}
      </div>
    </>
  )
}

function Linha({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-slate-400 text-xs">{rotulo}</dt>
      <dd className="text-forte font-bold text-xs text-right">{valor}</dd>
    </div>
  )
}

/** Insígnias oficiais por grupo (região, Ilhas Laranja, Battle Frontier…), com as do tipo do ginásio primeiro. */
function GaleriaInsignias({ tipo, escolhida, aoEscolher }: { tipo: Tipo | null; escolhida: string | null; aoEscolher: (id: string) => void }) {
  const doTipo = INSIGNIAS.filter((i) => i.tipo === tipo)
  const grupos = [...new Set(INSIGNIAS.map((i) => i.grupo))]
  const botao = (id: string, nome: string, lider: string) => (
    <button
      key={id}
      type="button"
      onClick={() => aoEscolher(id)}
      title={`${nome} — ${lider}`}
      className={`p-1 rounded-lg border-2 cursor-pointer ${escolhida === id ? 'escolhido border-rose-500 bg-rose-500/15' : 'border-transparent hover:bg-slate-800'}`}
    >
      <Insignia id={id} tamanho={36} />
    </button>
  )
  return (
    <div className="max-h-72 overflow-y-auto pr-1 space-y-2 rounded-xl bg-slate-900/60 border border-slate-800 p-2">
      {doTipo.length > 0 && (
        <div>
          <div className="text-[10px] font-extrabold uppercase text-amber-300 mb-0.5">Do tipo {tipo}</div>
          <div className="flex flex-wrap gap-0.5">{doTipo.map((i) => botao(`${i.id}`, i.nome, i.lider))}</div>
        </div>
      )}
      {grupos.map((g) => (
        <div key={g}>
          <div className="text-[10px] font-extrabold uppercase text-slate-500 mb-0.5">{g}</div>
          <div className="flex flex-wrap gap-0.5">{INSIGNIAS.filter((i) => i.grupo === g).map((i) => botao(i.id, i.nome, i.lider))}</div>
        </div>
      ))}
    </div>
  )
}
