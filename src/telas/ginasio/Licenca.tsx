import { comprarLicenca } from '../../game/acoes'
import { RANK_LICENCA, RANK_PISO } from '../../game/divisao'
import { CUSTO_LICENCA, podeComprarLicenca } from '../../game/ginasio'
import { formatarDinheiro } from '../../game/util'
import { useEstado } from '../../store/jogo'
import { Botao, Painel, TituloTela } from '../../ui/componentes'
import { useAcao } from '../../ui/useAcao'

export default function Licenca() {
  const s = useEstado()
  const acao = useAcao()
  const rankOk = s.jogador.rank <= RANK_LICENCA
  const dinheiroOk = s.jogador.dinheiro >= CUSTO_LICENCA
  const pode = podeComprarLicenca(s)
  // Progresso do fundo da Classe Normal até o rank exigido.
  const progresso = Math.min(100, Math.max(0, Math.round(((RANK_PISO - s.jogador.rank) / (RANK_PISO - RANK_LICENCA)) * 100)))

  return (
    <>
      <TituloTela titulo="Ginásio" subtitulo="Para fundar um ginásio você precisa da Licença de Líder da Liga Pokémon." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo="📜 Licença de Líder de Ginásio">
          <ul className="space-y-3 text-sm">
            <Requisito ok={rankOk} texto={`Estar na Classe Grande (rank #${RANK_LICENCA} ou melhor)`} detalhe={`Você está em #${s.jogador.rank}`} />
            <Requisito ok={dinheiroOk} texto={`Pagar a taxa de ${formatarDinheiro(CUSTO_LICENCA)}`} detalhe={`Saldo: ${formatarDinheiro(s.jogador.dinheiro)}`} />
          </ul>
          {!rankOk && (
            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                <span>Caminho até a Classe Grande</span>
                <span>{progresso}%</span>
              </div>
              <div className="h-2 rounded bg-slate-800 overflow-hidden">
                <div className="h-full bg-sky-500" style={{ width: `${progresso}%` }} />
              </div>
            </div>
          )}
          <Botao variante="primario" className="w-full mt-5 py-3 text-sm" disabled={!pode.ok} onClick={() => acao(comprarLicenca)}>
            Comprar Licença ({formatarDinheiro(CUSTO_LICENCA)})
          </Botao>
        </Painel>

        <Painel titulo="Como funciona o ginásio">
          <ol className="list-decimal pl-5 space-y-1.5 text-xs text-slate-300">
            <li>Com a licença, você escolhe a cidade, o tipo, o campo de batalha e a insígnia.</li>
            <li>A obra leva de 3 a 5 semanas, conforme o porte da cidade.</li>
            <li>Depois de inaugurado, desafiantes chegam pelo Rotom Phone. Aceitar rende a taxa do desafio e a batalha acontece na hora.</li>
            <li>Vencer aumenta o prestígio; perder diminui. Quanto mais prestígio, mais desafiantes e mais fortes eles ficam.</li>
            <li>Os seus titulares defendem o ginásio. Melhore as instalações para ganhar bônus.</li>
          </ol>
        </Painel>
      </div>
    </>
  )
}

function Requisito({ ok, texto, detalhe }: { ok: boolean; texto: string; detalhe: string }) {
  return (
    <li className="flex items-start gap-2">
      <span className={ok ? 'text-emerald-400' : 'text-slate-500'}>{ok ? '✅' : '⬜'}</span>
      <div>
        <div className={ok ? 'text-forte font-bold' : 'text-slate-300'}>{texto}</div>
        <div className="text-[11px] text-slate-500">{detalhe}</div>
      </div>
    </li>
  )
}
