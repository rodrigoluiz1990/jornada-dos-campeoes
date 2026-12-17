import { titulares } from '../../game/acoes'
import { bonusCampo, campo, faixaPrestigio, FAIXAS_PRESTIGIO, instalacaoInfo, proximaFaixa, taxaDesafio } from '../../game/ginasio'
import { formatarDinheiro } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { useUi } from '../../store/ui'
import { Botao, Estatistica, Painel, PokemonLinha, TipoTag } from '../../ui/componentes'

export default function VisaoGeral() {
  const s = useEstado()
  const ir = useUi((u) => u.ir)
  const g = s.ginasio
  const faixa = faixaPrestigio(g.prestigio)
  const prox = proximaFaixa(g.prestigio)
  const pct = prox ? Math.round(((g.prestigio - faixa.min) / (prox.min - faixa.min)) * 100) : 100
  const c = campo(g.campo)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Estatistica rotulo="Prestígio" valor={g.prestigio} cor="text-purple-300" />
        <Estatistica rotulo="Fama" valor={faixa.nome} />
        <Estatistica rotulo="Defesas" valor={<><span className="text-emerald-400">{g.defesasVencidas}V</span> / <span className="text-rose-400">{g.defesasPerdidas}D</span></>} />
        <Estatistica rotulo="Taxa por desafio" valor={`${formatarDinheiro(taxaDesafio(g, faixa.insignias[0]))}–${formatarDinheiro(taxaDesafio(g, faixa.insignias[1])).replace('₽ ', '')}`} cor="text-emerald-400" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo="Prestígio">
          <div className="flex justify-between text-xs text-slate-300 mb-1">
            <span>{faixa.nome}</span>
            <span>{prox ? `${prox.nome} em ${prox.min}` : 'Nível máximo'}</span>
          </div>
          <div className="h-2.5 rounded bg-slate-800 overflow-hidden mb-3">
            <div className="h-full bg-purple-500" style={{ width: `${pct}%` }} />
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-slate-500 text-[10px] uppercase">
                <th className="font-bold py-1 text-center">Fama</th>
                <th className="font-bold text-center">Prestígio</th>
                <th className="font-bold text-center">Desafiantes</th>
                <th className="font-bold text-center">Insígnias</th>
              </tr>
            </thead>
            <tbody>
              {FAIXAS_PRESTIGIO.map((f) => (
                <tr key={f.nome} className={f.nome === faixa.nome ? 'text-forte font-bold' : 'text-slate-400'}>
                  <td className="py-0.5">{f.nome}</td>
                  <td className="text-center">{f.min}+</td>
                  <td className="text-center">até {f.maxDesafiantes} por vez</td>
                  <td className="text-center">{f.insignias[0]}–{f.insignias[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-slate-500 mt-2">Vencer uma defesa aumenta o prestígio; perder diminui (perder para desafiantes com poucas insígnias pesa mais).</p>
        </Painel>

        <Painel titulo="Equipe de defesa" acoes={<Botao onClick={() => ir('elenco')}>Mudar ordem</Botao>}>
          <p className="text-xs text-slate-400 mb-3 flex flex-wrap items-center gap-1">
            Seus titulares defendem o ginásio. Campo: {c.icone} {c.nome} — bônus para {c.tipos.map((t) => <TipoTag key={t} tipo={t} />)}
          </p>
          <div className="space-y-2">
            {titulares(s).map((p) => {
              const bonus = bonusCampo(g, p)
              return (
                <div key={p.uid} className="flex items-center gap-2">
                  <div className="flex-1">
                    <PokemonLinha p={p} />
                  </div>
                  {bonus > 1 && <span className="text-[10px] font-black text-amber-300">+{Math.round((bonus - 1) * 100)}% campo</span>}
                </div>
              )
            })}
          </div>
        </Painel>
      </div>

      {g.obra && g.obra.alvo !== 'fundacao' && (
        <Painel titulo="🏗️ Obra em andamento">
          <p className="text-xs text-slate-300">
            {instalacaoInfo(g.obra.alvo).nome} → nível {g.obra.nivelAlvo}. Faltam {g.obra.semanasRestantes} semana(s).
          </p>
        </Painel>
      )}
    </div>
  )
}
