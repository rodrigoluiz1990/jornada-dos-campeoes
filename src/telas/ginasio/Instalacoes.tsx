import { melhorarInstalacao } from '../../game/acoes'
import { INSTALACOES, nivelMaximo } from '../../game/ginasio'
import { formatarDinheiro } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Painel } from '../../ui/componentes'
import IconePredio from '../../ui/IconePredio'
import { useAcao } from '../../ui/useAcao'

export default function Instalacoes() {
  const s = useEstado()
  const acao = useAcao()
  const g = s.ginasio

  return (
    <>
      <p className="text-xs text-slate-400 mb-3">
        O ginásio é um prédio só: dá para fazer uma obra por vez. O ginásio continua recebendo desafiantes durante as obras.
      </p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {INSTALACOES.map((info) => {
          const nivel = g.instalacoes[info.id]
          const max = nivelMaximo(info.id)
          const prox = nivel < max ? info.niveis[nivel + 1] : null
          const emObra = g.obra?.alvo === info.id
          return (
            <Painel
              key={info.id}
              titulo={
                <span className="flex items-center gap-1.5">
                  {/* O Centro Pokémon é o prédio, no estilo dos ícones; as outras instalações, o emoji. */}
                  {info.id === 'centroPokemon' ? <IconePredio predio="centro" tamanho={26} className="-my-1.5" /> : info.icone} {info.nome}
                </span>
              }
              acoes={
                <div className="flex gap-1" aria-label={`Nível ${nivel} de ${max}`}>
                  {Array.from({ length: max }, (_, i) => (
                    <span key={i} className={`w-3 h-3 rounded-sm ${i < nivel ? 'bg-amber-400' : emObra && i === nivel ? 'bg-amber-400/40 animate-pulse' : 'bg-slate-700'}`} />
                  ))}
                </div>
              }
            >
              <p className="text-xs text-slate-400 mb-3">{info.descricao}</p>
              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div className="cartao-simples p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Agora (nível {nivel})</div>
                  <div className="font-bold text-forte">{info.niveis[nivel].efeito}</div>
                </div>
                <div className="cartao-simples p-2 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] uppercase font-bold text-slate-500">Próximo nível</div>
                  <div className="font-bold text-emerald-300">{prox ? prox.efeito : '—'}</div>
                </div>
              </div>
              {emObra ? (
                <div className="text-xs font-bold text-amber-300">🏗️ Em obra — faltam {g.obra!.semanasRestantes} semana(s)</div>
              ) : prox ? (
                <Botao
                  variante="primario"
                  className="w-full"
                  disabled={g.obra !== null || s.jogador.dinheiro < prox.custo}
                  onClick={() => acao((e) => melhorarInstalacao(e, info.id))}
                >
                  {nivel === 0 ? 'Construir' : 'Melhorar'} — {formatarDinheiro(prox.custo)} • {prox.semanas} semanas
                </Botao>
              ) : (
                <div className="text-xs font-bold text-amber-300">⭐ Nível máximo</div>
              )}
            </Painel>
          )
        })}
      </div>
    </>
  )
}
