import { useMemo, useState } from 'react'
import type { CategoriaFinanceira, Transacao } from '../game/modelo'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Abas, Estatistica, Painel, TituloTela, Vazio } from '../ui/componentes'

/** Fonte de cada movimentação, pelo início da descrição (as descrições vêm de `movimentar`). */
const FONTES: { prefixo: string; fonte: string; icone: string }[] = [
  { prefixo: 'Vitória oficial', fonte: 'Prêmios de partidas oficiais', icone: '⚔️' },
  { prefixo: 'Cachê de participação', fonte: 'Cachês de partidas oficiais', icone: '🎟️' },
  { prefixo: 'Vitória no ginásio', fonte: 'Prêmios de ginásios da liga', icone: '🎖️' },
  { prefixo: 'Vitória sobre', fonte: 'Prêmios da Elite 4', icone: '👑' },
  { prefixo: 'Troféu da', fonte: 'Troféus da Elite 4', icone: '🏆' },
  { prefixo: 'Taxa de desafio', fonte: 'Taxas de desafiantes do ginásio', icone: '🏛️' },
  { prefixo: 'Loja:', fonte: 'Compras na loja', icone: '🏪' },
  { prefixo: 'Adorno:', fonte: 'Adornos', icone: '🎀' },
  { prefixo: 'Obra:', fonte: 'Obras do ginásio', icone: '🏗️' },
  { prefixo: 'Construção do ginásio', fonte: 'Construção do ginásio', icone: '🏗️' },
  { prefixo: 'Licença de Líder', fonte: 'Licença de Líder', icone: '📜' },
  { prefixo: 'Decoração:', fonte: 'Decoração do ginásio', icone: '🪴' },
]

function fonteDe(t: Transacao): { fonte: string; icone: string } {
  return FONTES.find((f) => t.descricao.startsWith(f.prefixo)) ?? { fonte: 'Outros', icone: '•' }
}

type Periodo = '12' | '26' | 'tudo'

export default function Financas() {
  const s = useEstado()
  const [filtro, setFiltro] = useState<CategoriaFinanceira | 'todas'>('todas')
  const [periodo, setPeriodo] = useState<Periodo>('12')

  // Movimentações do período escolhido.
  const primeiraSemana = periodo === 'tudo' ? 1 : Math.max(1, s.semana - Number(periodo) + 1)
  const doPeriodo = s.financas.filter((t) => t.semana >= primeiraSemana)
  const receitas = doPeriodo.filter((t) => t.valor > 0).reduce((tot, t) => tot + t.valor, 0)
  const despesas = doPeriodo.filter((t) => t.valor < 0).reduce((tot, t) => tot - t.valor, 0)
  const extrato = doPeriodo.filter((t) => filtro === 'todas' || t.categoria === filtro)

  return (
    <>
      <TituloTela titulo="Finanças" />
      <Abas
        className="mb-4"
        abas={[
          { id: '12', rotulo: 'Últimas 12 semanas' },
          { id: '26', rotulo: 'Últimas 26 semanas' },
          { id: 'tudo', rotulo: 'Desde o início' },
        ]}
        atual={periodo}
        aoMudar={setPeriodo}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Estatistica rotulo="Saldo atual" valor={formatarDinheiro(s.jogador.dinheiro)} cor="text-emerald-400" />
        <Estatistica rotulo="Receitas no período" valor={formatarDinheiro(receitas)} cor="text-emerald-300" />
        <Estatistica rotulo="Despesas no período" valor={formatarDinheiro(despesas)} cor="text-rose-300" />
        <Estatistica rotulo="Resultado no período" valor={`${receitas - despesas >= 0 ? '+' : '−'}${formatarDinheiro(Math.abs(receitas - despesas))}`} cor={receitas >= despesas ? 'text-emerald-400' : 'text-rose-400'} />
      </div>

      <Painel titulo="Receitas e despesas por semana" className="mb-4">
        <GraficoSemanas transacoes={doPeriodo} de={primeiraSemana} ate={s.semana} />
      </Painel>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <Painel titulo="Fontes de receita">
          <Fontes transacoes={doPeriodo.filter((t) => t.valor > 0)} cor="bg-emerald-500" vazio="Nenhuma receita no período." />
        </Painel>
        <Painel titulo="Fontes de despesa">
          <Fontes transacoes={doPeriodo.filter((t) => t.valor < 0)} cor="bg-rose-500" vazio="Nenhuma despesa no período." />
        </Painel>
      </div>

      <Painel
        titulo="Extrato"
        acoes={
          <Abas
            abas={[
              { id: 'todas', rotulo: 'Todas' },
              { id: 'treinador', rotulo: 'Treinador' },
              { id: 'ginasio', rotulo: 'Ginásio' },
            ]}
            atual={filtro}
            aoMudar={setFiltro}
          />
        }
      >
        {extrato.length === 0 ? (
          <Vazio>Nenhuma movimentação no período.</Vazio>
        ) : (
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-800/70">
              {extrato.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 pr-3 text-slate-400 whitespace-nowrap">{formatarData(t.data)}</td>
                  <td className="py-2 pr-3 text-slate-500">Sem. {t.semana}</td>
                  <td className="py-2 pr-3 text-slate-200">
                    <span className="mr-1.5">{fonteDe(t).icone}</span>
                    {t.descricao}
                  </td>
                  <td className="py-2 pr-3 text-slate-500">{t.categoria === 'ginasio' ? 'Ginásio' : 'Treinador'}</td>
                  <td className={`py-2 text-right font-extrabold whitespace-nowrap ${t.valor >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {t.valor >= 0 ? '+' : '−'}
                    {formatarDinheiro(Math.abs(t.valor))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Painel>
    </>
  )
}

/**
 * Barras por semana: receitas para cima (verde) e despesas para baixo (vermelho), na mesma escala, a partir de uma
 * linha de base. Passar o mouse numa semana mostra os valores dela.
 */
function GraficoSemanas({ transacoes, de, ate }: { transacoes: Transacao[]; de: number; ate: number }) {
  const [foco, setFoco] = useState<number | null>(null)
  const semanas = useMemo(() => {
    const lista = Array.from({ length: Math.max(1, ate - de + 1) }, (_, i) => ({ semana: de + i, receita: 0, despesa: 0, data: '' }))
    for (const t of transacoes) {
      const w = lista[t.semana - de]
      if (!w) continue
      if (t.valor > 0) w.receita += t.valor
      else w.despesa -= t.valor
      w.data ||= t.data
    }
    return lista
  }, [transacoes, de, ate])

  const maior = Math.max(1, ...semanas.map((w) => Math.max(w.receita, w.despesa)))
  const temDespesa = semanas.some((w) => w.despesa > 0)
  const altura = 200
  // A base fica mais baixa quando não há despesas, para as receitas terem mais espaço.
  const base = temDespesa ? altura * 0.62 : altura - 4
  const escalaCima = base - 8
  const escalaBaixo = altura - base - 4
  const w = foco !== null ? semanas.find((x) => x.semana === foco) : null

  if (transacoes.length === 0) return <Vazio>Nenhuma movimentação no período.</Vazio>
  return (
    <div>
      <div className="relative" style={{ height: altura }} onMouseLeave={() => setFoco(null)}>
        {/* Linha de base e grade discreta. */}
        <div className="absolute inset-x-0 border-t border-slate-600" style={{ top: base }} />
        <div className="absolute inset-x-0 border-t border-dashed border-slate-800" style={{ top: base - escalaCima / 2 }} />
        <div className="absolute inset-0 flex items-stretch gap-[2px]">
          {semanas.map((x) => (
            <div key={x.semana} className="relative flex-1 min-w-0 cursor-default" onMouseEnter={() => setFoco(x.semana)}>
              {foco === x.semana && <div className="absolute inset-0 bg-slate-500/10 rounded" />}
              {x.receita > 0 && (
                <div
                  className="absolute left-1/2 -translate-x-1/2 w-[70%] max-w-6 bg-emerald-500 rounded-t"
                  style={{ bottom: altura - base, height: Math.max(2, (x.receita / maior) * escalaCima) }}
                />
              )}
              {x.despesa > 0 && (
                <div
                  className="absolute left-1/2 -translate-x-1/2 w-[70%] max-w-6 bg-rose-500 rounded-b"
                  style={{ top: base + 2, height: Math.max(2, (x.despesa / maior) * escalaBaixo) }}
                />
              )}
            </div>
          ))}
        </div>
        {w && (
          <div
            className="absolute z-10 -top-1 pointer-events-none rounded-lg bg-slate-950/95 border border-slate-700 px-2.5 py-1.5 text-[11px] shadow-xl whitespace-nowrap"
            style={{
              left: `${((w.semana - de + 0.5) / semanas.length) * 100}%`,
              transform: `translateX(${(w.semana - de) / semanas.length > 0.7 ? '-100%' : (w.semana - de) / semanas.length < 0.3 ? '0' : '-50%'})`,
            }}
          >
            <div className="font-extrabold text-forte">
              Semana {w.semana}
              {w.data && <span className="font-normal text-slate-400"> • {formatarData(w.data)}</span>}
            </div>
            <div className="text-slate-300">
              Receitas <b className="text-forte">{formatarDinheiro(w.receita)}</b>
            </div>
            <div className="text-slate-300">
              Despesas <b className="text-forte">{formatarDinheiro(w.despesa)}</b>
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-between text-[10px] text-slate-500 mt-1.5">
        <span>Semana {de}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Receitas
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Despesas
          </span>
        </span>
        <span>Semana {ate}</span>
      </div>
    </div>
  )
}

/** Total por fonte, da maior para a menor, com a fatia de cada uma. */
function Fontes({ transacoes, cor, vazio }: { transacoes: Transacao[]; cor: string; vazio: string }) {
  const total = transacoes.reduce((t, x) => t + Math.abs(x.valor), 0)
  const grupos = new Map<string, { icone: string; valor: number; vezes: number }>()
  for (const t of transacoes) {
    const f = fonteDe(t)
    const g = grupos.get(f.fonte) ?? { icone: f.icone, valor: 0, vezes: 0 }
    g.valor += Math.abs(t.valor)
    g.vezes += 1
    grupos.set(f.fonte, g)
  }
  const lista = [...grupos.entries()].sort((a, b) => b[1].valor - a[1].valor)
  if (lista.length === 0) return <Vazio>{vazio}</Vazio>
  return (
    <div className="space-y-2.5">
      {lista.map(([fonte, g]) => (
        <div key={fonte}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-200 truncate">
              <span className="mr-1.5">{g.icone}</span>
              {fonte} <span className="text-slate-500">({g.vezes}×)</span>
            </span>
            <span className="shrink-0">
              <b className="text-forte">{formatarDinheiro(g.valor)}</b>
              <span className="text-slate-500 ml-1.5">{Math.round((g.valor / total) * 100)}%</span>
            </span>
          </div>
          <div className="h-1.5 rounded bg-slate-800 overflow-hidden mt-1">
            <div className={`h-full rounded ${cor}`} style={{ width: `${(g.valor / total) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}
