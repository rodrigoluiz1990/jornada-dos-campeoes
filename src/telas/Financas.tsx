import { useState } from 'react'
import type { CategoriaFinanceira } from '../game/modelo'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Botao, Estatistica, Painel, TituloTela, Vazio } from '../ui/componentes'

export default function Financas() {
  const s = useEstado()
  const [filtro, setFiltro] = useState<CategoriaFinanceira | 'todas'>('todas')
  const lista = s.financas.filter((t) => filtro === 'todas' || t.categoria === filtro)

  const soma = (cat: CategoriaFinanceira, sinal: 1 | -1) =>
    s.financas.filter((t) => t.categoria === cat && Math.sign(t.valor) === sinal).reduce((tot, t) => tot + t.valor, 0)

  return (
    <>
      <TituloTela titulo="Finanças" subtitulo="Extrato de entradas e saídas do treinador e do ginásio." />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
        <Estatistica rotulo="Saldo atual" valor={formatarDinheiro(s.jogador.dinheiro)} cor="text-emerald-400" />
        <Estatistica rotulo="Treinador: entradas" valor={formatarDinheiro(soma('treinador', 1))} cor="text-emerald-300" />
        <Estatistica rotulo="Treinador: saídas" valor={formatarDinheiro(soma('treinador', -1))} cor="text-rose-300" />
        <Estatistica rotulo="Ginásio: entradas" valor={formatarDinheiro(soma('ginasio', 1))} cor="text-emerald-300" />
        <Estatistica rotulo="Ginásio: saídas" valor={formatarDinheiro(soma('ginasio', -1))} cor="text-rose-300" />
      </div>
      <div className="flex gap-1.5 mb-3">
        {(['todas', 'treinador', 'ginasio'] as const).map((f) => (
          <Botao key={f} variante={filtro === f ? 'primario' : 'secundario'} onClick={() => setFiltro(f)}>
            {f === 'todas' ? 'Todas' : f === 'treinador' ? 'Treinador' : 'Ginásio'}
          </Botao>
        ))}
      </div>
      <Painel>
        {lista.length === 0 ? (
          <Vazio>Nenhuma movimentação ainda.</Vazio>
        ) : (
          <table className="w-full text-left text-xs">
            <tbody className="divide-y divide-slate-800/70">
              {lista.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 pr-3 text-slate-400 whitespace-nowrap">{formatarData(t.data)}</td>
                  <td className="py-2 pr-3 text-slate-500">Sem. {t.semana}</td>
                  <td className="py-2 pr-3 text-slate-200">{t.descricao}</td>
                  <td className="py-2 pr-3 text-slate-500">{t.categoria === 'ginasio' ? '🏛️' : '🧢'}</td>
                  <td className={`py-2 text-right font-extrabold whitespace-nowrap ${t.valor >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {t.valor >= 0 ? '+' : ''}
                    {formatarDinheiro(t.valor)}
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
