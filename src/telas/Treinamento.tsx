import { colocarEmTreino, retirarDoTreino } from '../game/acoes'
import { ginasioAtivo, semanasRestantesTreino, vagasTreino, XP_DIA_TREINO, xpDiarioTreino } from '../game/ginasio'
import { xpParaProximoNivel } from '../game/pokemon'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { Botao, Estatistica, Painel, Sprite, TipoTag, TituloTela, Vazio } from '../ui/componentes'
import { useAcao } from '../ui/useAcao'

export default function Treinamento() {
  const s = useEstado()
  const acao = useAcao()
  const ir = useUi((u) => u.ir)
  const g = s.ginasio
  const vagas = vagasTreino(g)

  if (vagas === 0) {
    return (
      <>
        <TituloTela titulo="Centro de Treinamento" subtitulo="Treine seus Pokémon para subir de nível sem batalhar." />
        <Painel titulo="Ainda não disponível">
          <p className="text-sm text-slate-300 mb-3">
            {!ginasioAtivo(g)
              ? 'O Centro de Treinamento fica dentro do seu ginásio. Funde o ginásio e depois construa o Centro de Treinamento em Instalações.'
              : 'Construa o Centro de Treinamento na aba Instalações do seu ginásio.'}
          </p>
          <ul className="list-disc pl-5 text-xs text-slate-400 space-y-1 mb-4">
            <li>Pokémon em treino não lutam nas partidas oficiais nem nas defesas do ginásio.</li>
            <li>Cada Pokémon em treino ganha XP todo dia; como cada nível pede mais XP, Pokémon de nível alto levam mais tempo para subir.</li>
            <li>Melhorar o Centro dá mais vagas e mais XP por dia.</li>
          </ul>
          <Botao variante="primario" onClick={() => ir('ginasio')}>🏛️ Ir ao Ginásio</Botao>
        </Painel>
      </>
    )
  }

  const treinando = s.equipe.filter((p) => p.treino)
  const disponiveis = s.equipe.filter((p) => !p.treino)
  const cheio = treinando.length >= vagas

  return (
    <>
      <TituloTela titulo="Centro de Treinamento" subtitulo={`${g.nome} • Pokémon em treino não lutam até serem retirados.`} />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
        <Estatistica rotulo="Vagas" valor={`${treinando.length}/${vagas}`} />
        <Estatistica rotulo="XP por dia" valor={XP_DIA_TREINO[g.instalacoes.treino]} cor="text-sky-400" />
        <Estatistica rotulo="Bônus de tipo" valor={<span className="flex items-center gap-1.5"><TipoTag tipo={g.tipo} /> +50%</span>} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo="🏋️ Em treino">
          <div className="space-y-2">
            {Array.from({ length: vagas }, (_, i) => {
              const p = treinando[i]
              if (!p) {
                return (
                  <div key={`vaga${i}`} className="p-3 rounded-xl border border-dashed border-slate-700 text-xs text-slate-500 text-center">
                    Vaga livre
                  </div>
                )
              }
              const xpProx = xpParaProximoNivel(p.nivel)
              const progresso = p.xp / xpProx
              return (
                <div key={p.uid} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                  <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={48} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-extrabold text-forte">
                      {p.nome} <span className="text-amber-300 text-xs">Nv. {p.nivel} → {p.nivel + 1}</span>
                    </div>
                    <div className="h-2 rounded bg-slate-800 overflow-hidden mt-1">
                      <div className="h-full bg-sky-500 transition-all" style={{ width: `${Math.round(progresso * 100)}%` }} />
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {p.xp}/{xpProx} XP • +{xpDiarioTreino(g, p)} XP/dia • próximo nível em ~{semanasRestantesTreino(g, p)} semana(s) • total no treino: +{p.treino!.xp} XP
                    </div>
                  </div>
                  <Botao onClick={() => acao((e) => retirarDoTreino(e, p.uid))}>Retirar</Botao>
                </div>
              )
            })}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">O XP fica com o Pokémon: dá para retirar a qualquer momento sem perder nada.</p>
        </Painel>

        <Painel titulo="Colocar para treinar">
          {disponiveis.length === 0 ? (
            <Vazio>Nenhum Pokémon disponível.</Vazio>
          ) : (
            <div className="space-y-2">
              {disponiveis.map((p) => {
                return (
                  <div key={p.uid} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                    <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={40} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-extrabold text-forte">
                        {p.nome} <span className="text-amber-300 text-xs">Nv. {p.nivel}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        +{xpDiarioTreino(g, p)} XP/dia • próximo nível em ~{semanasRestantesTreino(g, p)} semana(s){p.tipos.includes(g.tipo) && ' • bônus de tipo'}
                      </div>
                    </div>
                    <Botao variante="sucesso" disabled={cheio || disponiveis.length <= 1} onClick={() => acao((e) => colocarEmTreino(e, p.uid))}>
                      Treinar
                    </Botao>
                  </div>
                )
              })}
            </div>
          )}
          <p className="text-[11px] text-slate-500 mt-3">
            XP para o próximo nível: Nv. 10: {xpParaProximoNivel(10)} • Nv. 30: {xpParaProximoNivel(30)} • Nv. 50: {xpParaProximoNivel(50)} • Nv. 100:{' '}
            {xpParaProximoNivel(100)}. Quanto maior o nível, mais dias de treino por nível.
          </p>
        </Painel>
      </div>
    </>
  )
}
