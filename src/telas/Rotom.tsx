import { useEffect } from 'react'
import { formatarData } from '../game/util'
import { useEstado, useJogo } from '../store/jogo'
import CartaoConvite from '../ui/CartaoConvite'
import CartaoTroca from '../ui/CartaoTroca'
import { Painel, TituloTela, Vazio } from '../ui/componentes'

export default function Rotom() {
  const s = useEstado()
  const executar = useJogo((j) => j.executar)
  const temNaoLidas = s.mensagens.some((m) => !m.lida)

  // Abrir a caixa marca tudo como lido (o destaque some na próxima visita).
  useEffect(() => {
    if (temNaoLidas) executar((e) => e.mensagens.forEach((m) => (m.lida = true)))
  }, [temNaoLidas, executar])

  return (
    <>
      <TituloTela titulo="Rotom Phone" />
      <Painel>
        {s.mensagens.length === 0 ? (
          <Vazio>Nenhuma mensagem.</Vazio>
        ) : (
          <div className="space-y-2.5">
            {s.mensagens.map((m) => (
              <div key={m.id} className="cartao-simples p-3.5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-rose-400 uppercase">{m.de}</span>
                  <span className="text-[10px] text-slate-500">{formatarData(m.data)}</span>
                </div>
                <div className="font-extrabold text-forte text-sm">{m.titulo}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{m.corpo}</p>
                {m.conviteIds?.map((id) => {
                  const c = s.convites.find((x) => x.id === id)
                  return c && <div key={id} className="pt-2"><CartaoConvite convite={c} /></div>
                })}
                {m.trocaId && <div className="pt-2"><CartaoTroca id={m.trocaId} /></div>}
              </div>
            ))}
          </div>
        )}
      </Painel>
    </>
  )
}
